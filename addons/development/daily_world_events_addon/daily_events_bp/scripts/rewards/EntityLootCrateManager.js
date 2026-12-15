import {ordinaryLoot} from "./lootCratePools.js";
import { convoyReward } from "./convoyReward.js";
import {trimCrate} from "./crateYield.js";
import {scaleLoot} from "../regionalSupply.js";
import { notice } from "./toast.js";
import { dungeonCrateOnly } from "../dungeons/cratePolicy.js";
import { isPvpPlayer, isPvpArea, isPvpExcluded } from "../pvpIsolation.js";
import { ItemStack, world } from "@minecraft/server";
import { CONFIG } from "../config.js";
import { DailyQuestManager } from "../daily/DailyQuestManager.js";
import { HopePostManager } from "../events/HopePostManager.js";
import { IntegrationBridge } from "../integration/IntegrationBridge.js";
import { RewardManager } from "./RewardManager.js";
import { ENTITY_LOOT_CRATE_POOLS } from "./lootCratePools.js";
import { inCharlesTown, resolveSite, rareReward } from "./regionalCrateLoot.js";

const INSURED_MATERIAL_CHANCE = 0.30;
const ADVANCED_PARTS = new Set([
 "test_gun:part_heavy_barrel",
 "test_gun:part_ceramic_plate",
 "test_gun:part_kevlar_sheet",
 "test_gun:part_shield_frame"
]);
const insuredPool = {
 ...ENTITY_LOOT_CRATE_POOLS.advanced,
 label: "保险物资箱",
 cooldownMinutes: 120,
 entries: ENTITY_LOOT_CRATE_POOLS.advanced.entries.filter(entry => !ADVANCED_PARTS.has(entry.id))
};
const cratePool = tier => tier === "insured" ? insuredPool : ENTITY_LOOT_CRATE_POOLS[tier];

const ENTITY_TIER_BY_ID = Object.freeze({
 "daily:random_crate_common": "common",
 "daily:random_crate_advanced": "advanced",
 "daily:random_crate_insured": "insured"
});

const ENTITY_ID_BY_TIER = Object.freeze({
 common: "daily:random_crate_common",
 advanced: "daily:random_crate_advanced",
 insured: "daily:random_crate_insured"
});

const FORBIDDEN_SURFACE_MARKERS = ["water", "lava", "leaves", "snow_layer", "fire", "cactus"];
const INSURED_GUARD_READY = "daily_insured_boss_ready";
const horizontal = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const townHints = new Map();
const INSURED_GUARDS = ["apoc_boss:mutant_drowned", "apoc_boss:mutant_zombie"];
const INSURED_GUARD_OFFSETS = [[4, 0], [0, 4], [-4, 0], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]];

function randomInt(min, max) {
 const low = Math.floor(Number(min) || 0);
 const high = Math.max(low, Math.floor(Number(max) || low));
 return low + Math.floor(Math.random() * (high - low + 1));
}

function chooseWeighted(entries) {
 const valid = (entries || []).filter(entry => Number(entry.weight) > 0);
 const total = valid.reduce((sum, entry) => sum + Number(entry.weight), 0);
 if (!total) return null;
 let roll = Math.random() * total;
 for (const entry of valid) {
  roll -= Number(entry.weight);
  if (roll <= 0) return entry;
 }
 return valid.at(-1) || null;
}

function rollCoins(ranges) {
 const range = chooseWeighted(ranges);
 return range ? randomInt(range.min, range.max) : 0;
}

function hashChunk(chunkX, chunkZ, salt = 0) {
 let value = Math.imul(chunkX | 0, 0x45d9f3b) ^ Math.imul(chunkZ | 0, 0x119de1f3) ^ Math.imul(salt | 0, 0x27d4eb2d);
 value ^= value >>> 16;
 value = Math.imul(value, 0x7feb352d);
 value ^= value >>> 15;
 return value >>> 0;
}

function chunkKey(location) {
 return `${Math.floor(Number(location.x) / 16)}:${Math.floor(Number(location.z) / 16)}`;
}

function sameOverworld(dimensionId) {
 return String(dimensionId || "").replace("minecraft:", "") === "overworld";
}

function isAir(block) {
 const id = String(block?.typeId || "");
 return block?.isAir === true || id === "minecraft:air" || id === "minecraft:cave_air" || id === "minecraft:void_air";
}

function distanceSquared(a, b) {
 const dx = Number(a.x) - Number(b.x);
 const dy = Number(a.y) - Number(b.y);
 const dz = Number(a.z) - Number(b.z);
 return dx * dx + dy * dy + dz * dz;
}

export class EntityLootCrateManager {
 static cooldowns = new Map();
 static claiming = new Set();

 static initialize() {
  try {
   const saved = JSON.parse(String(world.getDynamicProperty(CONFIG.entityCrateCooldownsKey) || "[]"));
   if (Array.isArray(saved)) this.cooldowns = new Map(saved.filter(entry => Array.isArray(entry) && Number(entry[1]) > Date.now()));
  } catch { this.cooldowns = new Map(); }
 }

 static saveCooldowns() {
  const now = Date.now();
  const active = [...this.cooldowns].filter(([, readyAt]) => Number(readyAt) > now).slice(-CONFIG.entityCrateCooldownLimit);
  this.cooldowns = new Map(active);
  try { world.setDynamicProperty(CONFIG.entityCrateCooldownsKey, JSON.stringify(active)); } catch {}
 }

 static tier(entity) {
  return ENTITY_TIER_BY_ID[entity?.typeId] || null;
 }

 static isCrate(entity) {
  return !!this.tier(entity);
 }

 static closeEnough(player, entity) {
  try {
   return player.dimension.id === entity.dimension.id && distanceSquared(player.location, entity.location) <= CONFIG.entityCrateInteractionDistance ** 2 + 0.000001;
  } catch { return false; }
 }

 static bundle(tier, site) {
  const pool = cratePool(tier);
  if (!pool) return null;
  const countRule = chooseWeighted(pool.rollCounts);
  const itemLimit = Math.max(1, Math.floor(Number(pool.maxItems) || 1));
  const rolledCount = Math.min(itemLimit, Math.max(1, Math.floor(Number(countRule?.count) || 1)));
  const chance = tier === "insured" ? 0.05 : Number(pool.bonusEpicBlueprintChance || 0);
  const bonus = (site?.level == null || site.level >= 4) && Math.random() < chance ? rareReward(tier, site) : null;
  const material = tier === "common" ? site?.commonMaterial : site?.material;
  const includeMaterial = material && (tier !== "insured" || Math.random() < INSURED_MATERIAL_CHANCE);
  const items = includeMaterial ? [{ id: material, amount: 1 }] : [];
  const regularSlots = Math.max(0, rolledCount - items.length - (bonus ? 1 : 0));
  for (let index = 0; index < regularSlots; index++) {
   const entry = ordinaryLoot(tier,pool.entries,chooseWeighted);
   if (!entry) continue;
   const amount = randomInt(entry.min, entry.max);
   const existing = items.find(item => item.id === entry.id && String(item.name || "") === String(entry.name || ""));
   if (existing) existing.amount = Math.min(64, existing.amount + amount);
   else items.push({ id: entry.id, amount, ...(entry.name ? { name: entry.name } : {}) });
  }
  if (bonus) items.push(bonus);
  return { id: `entity_loot_crate_${tier}`, coins: rollCoins(pool.coins), items, epic: Boolean(bonus) };
 }

 static spawnDrop(dimension, location, entry) {
  if (isPvpArea(dimension.id, location)) return false;
  try {
   const stack = RewardManager.makeStack(entry);
   dimension.spawnItem(stack, { x: location.x, y: location.y + 0.45, z: location.z });
   return true;
  } catch {
   try {
    dimension.spawnItem(new ItemStack("minecraft:iron_nugget", 1), { x: location.x, y: location.y + 0.45, z: location.z });
   } catch {}
   return false;
  }
 }

 static openConvoy(player,box) {
  if(!this.closeEnough(player,box) || player.hasTag("daily_in_dungeon") || player.hasTag("apoc:downed") ||
     player.hasTag("weekly:participant") || box.hasTag("daily_entity_crate_claimed")) return true;
  if(!box.hasTag("apoc_convoy_open") || !box.getProperty("daily:unsealed")){
   player.sendMessage("§6[帝国军需箱] §f请先击败全部守卫并摧毁装甲车。");
   return true;
  }
  const level=[3,4,5,6].find(n=>box.hasTag("apoc_convoy_lv"+n));
  if(!level || box.dimension.id!=="minecraft:overworld" || !box.addTag("daily_entity_crate_claimed"))return true;
  try{
   if(RewardManager.grantBundle(player,convoyReward(level),"convoy:"+box.id,"convoy:rare")){
    DailyQuestManager.onLootCrateOpened(player,"rare");
    HopePostManager.record(player,"crates",1);
   }
  }finally{box.remove();}
  return true;
 }

 static interact(player, entity) {
  if (isPvpExcluded(player)) return false;
  if(entity?.typeId==="daily:imperial_supply")return this.openConvoy(player,entity);
  const tier = this.tier(entity);
  if (!tier || !player) return false;
  if (!this.closeEnough(player, entity)) {
   try { player.sendMessage("§c必须站在随机物资箱 1 格以内才能开启。"); } catch {}
   return true;
  }
  const location = { ...entity.location };
  const zone = IntegrationBridge.resolveZone(entity.dimension.id, location);
  if (zone.type === "safe") {
   try { entity.remove(); } catch {}
   return true;
  }
  if (this.claiming.has(entity.id)) return true;
  try {
   if (entity.hasTag("daily_entity_crate_claimed")) return true;
   entity.addTag("daily_entity_crate_claimed");
  } catch { return true; }
  this.claiming.add(entity.id);
  const pool = cratePool(tier);
  const site={...resolveSite(zone,location),level:zone.level};
  const bundle = scaleLoot(this.bundle(tier,site),zone.level,zone.name,tier==="insured"?2:1);
  trimCrate(bundle);
  const uniqueId = `entity_crate:${entity.id}`;
  if (!bundle || !RewardManager.reserve(player, uniqueId)) {
   try { entity.remove(); } catch {}
   this.claiming.delete(entity.id);
   return true;
  }
  const coinResult = RewardManager.addCoins(player, bundle.coins);
  for (const entry of bundle.items) if (this.spawnDrop(entity.dimension, location, entry)) notice(player,entry.amount,entry,true,tier);
  RewardManager.log(player, uniqueId, bundle.id, `entity_loot_crate:${tier}`, coinResult);
  DailyQuestManager.onLootCrateOpened(player, tier === "common" ? "common" : "rare",location);
  HopePostManager.record(player, "crates", 1);
  const key = chunkKey(location);
  const readyAt = Date.now() + Number(pool.cooldownMinutes || 30) * 60000;
  this.cooldowns.set(key, readyAt);
  this.saveCooldowns();
  try { entity.dimension.spawnParticle("minecraft:totem_particle", { x: location.x, y: location.y + 0.6, z: location.z }); } catch {}
  try { entity.remove(); } catch {}
  this.claiming.delete(entity.id);
  if(coinResult?.sapi===false)player.sendMessage("§c金币入账失败，请联系管理员。");
  return true;
 }

 static findSurface(dimension, chunkX, chunkZ, visitors = []) {
  let fallback;
  for (let attempt = 0; attempt < 4; attempt++) {
   const value = hashChunk(chunkX, chunkZ, 0x51f15e + attempt);
   const x = chunkX * 16 + 2 + (value % 12);
   const z = chunkZ * 16 + 2 + ((value >>> 8) % 12);
   try {
    const top = dimension.getTopmostBlock({ x, z });
    if (!top) continue;
    const supportId = String(top.typeId || "");
    if (FORBIDDEN_SURFACE_MARKERS.some(marker => supportId.includes(marker))) continue;
    const feet = dimension.getBlock({ x, y: top.location.y + 1, z });
    const head = dimension.getBlock({ x, y: top.location.y + 2, z });
    if (!isAir(feet) || !isAir(head)) continue;
    const pos={ x: x + 0.5, y: top.location.y + 1, z: z + 0.5 };
    if (!visitors.length || !inCharlesTown(pos) || visitors.some(p=>Math.abs(pos.y-p.y)<=6)) return pos;
    fallback ??= pos;
   } catch {}
  }
  return fallback ?? null;
 }

 static selectedTier(chunkX, chunkZ, zoneType, site) {
  if (zoneType === "safe") return null;
  // Keep one third of previously active sites. The extra hash is stable across
  // scans and leaves the two island sites on opposite sides of the island.
  if (zoneType === "severe" && site?.insured && hashChunk(chunkX, chunkZ, 0x1a54e) % 28 === 0) {
   return hashChunk(chunkX, chunkZ, 0x46b1d) % 100 < 85 &&
    hashChunk(chunkX, chunkZ, 12) % 3 === 0 ? "insured" : null;
  }
  // Thin only ordinary sites. Keep coordinates stable between scans and
  // leave the fixed story and guarded sites alone.
  if (hashChunk(chunkX, chunkZ, 0x674c012) % 8 === 0) return null;
  if ((zoneType === "outlaw" || zoneType === "severe") && hashChunk(chunkX, chunkZ, 0xada11ced) % (zoneType === "severe" ? 14 : 20) === 0) return "advanced";
  if (hashChunk(chunkX, chunkZ, 0xc011ec7) % 6 === 0) return "common";
  return null;
 }

 static spawnInsuredGuard(dimension, crate, players) {
  if (crate.hasTag(INSURED_GUARD_READY)) return true;
  const origin = crate.location;
  if (!sameOverworld(dimension.id) || isPvpArea(dimension.id, origin) ||
      IntegrationBridge.resolveZone(dimension.id, origin).type !== "severe") return false;
  const guardTag = `daily_insured_guard:${chunkKey(origin)}`;
  const previousGuards = dimension.getEntities({ tags: [guardTag] });
  if (previousGuards.some(guard => INSURED_GUARDS.includes(guard.typeId))) {
   return crate.addTag(INSURED_GUARD_READY);
  }
  for (const [dx, dz] of INSURED_GUARD_OFFSETS) {
   const x = Math.floor(origin.x) + dx;
   const z = Math.floor(origin.z) + dz;
   let guard;
   try {
    const floor = dimension.getTopmostBlock({ x, z });
    if (!floor || floor.isLiquid || FORBIDDEN_SURFACE_MARKERS.some(marker => floor.typeId.includes(marker))) continue;
    const y = floor.location.y + 1;
    if (Math.abs(y - origin.y) > 2) continue;
    const location = { x: x + 0.5, y, z: z + 0.5 };
    if (players.some(player => distanceSquared(player.location, location) < 8 ** 2) ||
        isPvpArea(dimension.id, location) || IntegrationBridge.resolveZone(dimension.id, location).type !== "severe") continue;
    let clearance = true;
    for (let ox = -1; ox <= 1 && clearance; ox++) {
     for (let oz = -1; oz <= 1 && clearance; oz++) {
      for (let oy = 0; oy < 4 && clearance; oy++) {
       clearance = isAir(dimension.getBlock({ x: x + ox, y: y + oy, z: z + oz }));
      }
     }
    }
    if (!clearance) continue;
    const index = hashChunk(Math.floor(origin.x / 16), Math.floor(origin.z / 16), 0xb055) % INSURED_GUARDS.length;
    guard = dimension.spawnEntity(INSURED_GUARDS[index], location);
    guard.triggerEvent("apoc:insured_crate_guard");
    guard.addTag("apoc_hostile");
    guard.addTag("apoc_no_rewards");
    guard.addTag(guardTag);
    if (crate.addTag(INSURED_GUARD_READY)) {
     for (const oldGuard of previousGuards) {
      try { oldGuard.remove(); } catch {}
     }
     return true;
    }
   } catch {}
   if (guard) {
    try { guard.remove(); } catch {}
    return false;
   }
  }
  return false;
 }

 static hintTown(players, crates) {
  const now = Date.now();
  for (const [id,until] of townHints) if (until <= now) townHints.delete(id);
  for (const player of players) {
   if (townHints.has(player.id) || !inCharlesTown(player.location)) continue;
   const here = player.location;
   let nearest, range = 65;
   for (const crate of crates) {
    const distance = horizontal(crate.location,here);
    if (distance < range) { nearest=crate.location; range=distance; }
   }
   if (!nearest) continue;
   const angle = Math.atan2(nearest.z-here.z, nearest.x-here.x);
   const direction = ["东","东南","南","西南","西","西北","北","东北"][(Math.round(angle*4/Math.PI)+8)%8];
   try { player.sendMessage("§6[夏尔镇] "+direction+"侧约 "+Math.round(range)+" 格发现保险物资箱，附近有守卫。"); } catch {}
   townHints.set(player.id,now+120000);
  }
 }

 static scanAndSpawn(online=world.getAllPlayers()) {
  const players = online.filter(player => !isPvpExcluded(player) && sameOverworld(player.dimension?.id));
  if (!players.length) return 0;
  let dimension;
  try { dimension = world.getDimension("minecraft:overworld"); } catch { return 0; }
  let loadedCrates = [];
  try { loadedCrates = dimension.getEntities({ tags: ["daily_random_crate"] }); } catch {}
  loadedCrates=loadedCrates.filter(crate=>{
   if(!dungeonCrateOnly(dimension.id,crate.location))return true;
   try{crate.remove();}catch{}
   return false;
  });
  let guardAttempts = 0;
  for (const crate of loadedCrates) {
   if (guardAttempts >= 2) break;
   if (this.tier(crate) !== "insured" || crate.hasTag(INSURED_GUARD_READY) ||
       !players.some(player => distanceSquared(player.location, crate.location) <= 40 ** 2)) continue;
   guardAttempts++;
   try { this.spawnInsuredGuard(dimension, crate, players); } catch {}
  }
  const townCrates = loadedCrates.filter(c => this.tier(c)==="insured" && inCharlesTown(c.location));
  if (loadedCrates.length >= CONFIG.entityCrateMaxLoaded) { this.hintTown(players,townCrates); return 0; }
  const occupied = new Set(loadedCrates.map(entity => chunkKey(entity.location)));
  const candidates = new Map();
  for (const player of players) {
   if(dungeonCrateOnly(dimension.id,player.location))continue;
   const centerX = Math.floor(Number(player.location.x) / 16);
   const centerZ = Math.floor(Number(player.location.z) / 16);
   for (let dx = -CONFIG.entityCrateScanRadiusChunks; dx <= CONFIG.entityCrateScanRadiusChunks; dx++) {
    for (let dz = -CONFIG.entityCrateScanRadiusChunks; dz <= CONFIG.entityCrateScanRadiusChunks; dz++) {
     const key = `${centerX + dx}:${centerZ + dz}`;
     if (!candidates.has(key)) candidates.set(key, { chunkX: centerX + dx, chunkZ: centerZ + dz });
    }
   }
  }
  const visitors=players.map(p=>p.location).filter(inCharlesTown);
  let spawned = 0;
  for (const candidate of candidates.values()) {
   if (spawned >= CONFIG.entityCrateSpawnsPerScan || loadedCrates.length + spawned >= CONFIG.entityCrateMaxLoaded) break;
   const key = `${candidate.chunkX}:${candidate.chunkZ}`;
   if (occupied.has(key) || Number(this.cooldowns.get(key) || 0) > Date.now()) continue;
   const location = this.findSurface(dimension, candidate.chunkX, candidate.chunkZ, visitors);
   if (!location || isPvpArea(dimension.id, location) || dungeonCrateOnly(dimension.id,location)) continue;
   if (players.some(player => distanceSquared(player.location, location) < CONFIG.entityCrateMinSpawnDistance ** 2)) continue;
   const zone = IntegrationBridge.resolveZone(dimension.id, location);
   const site = resolveSite(zone, location);
   const roll = this.selectedTier(candidate.chunkX, candidate.chunkZ, zone.type, site);
   if (!roll) continue;
   const tier = roll;
   let entity;
   try {
    entity = dimension.spawnEntity(ENTITY_ID_BY_TIER[tier], location);
    entity.addTag("daily_random_crate");
    entity.addTag(`daily_random_crate_${tier}`);
    entity.nameTag = site.name ? `${site.name} · ${cratePool(tier).label}` : cratePool(tier).label;
    if (tier === "insured" && !this.spawnInsuredGuard(dimension, entity, players)) {
     entity.remove();
     continue;
    }
    if (tier === "insured" && inCharlesTown(location)) townCrates.push(entity);
    occupied.add(key);
    spawned++;
   } catch (error) {
    try { entity?.remove(); } catch {}
    console.warn(`[DailyEvents][EntityCrate] ${tier} spawn failed: ${error}`);
   }
  }
  this.hintTown(players,townCrates);
  if (this.cooldowns.size > CONFIG.entityCrateCooldownLimit) this.saveCooldowns();
  return spawned;
 }
}
