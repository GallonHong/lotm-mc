import { isPvpPlayer, isPvpArea, isPvpExcluded } from "./pvpIsolation.js";
import { isWeeklyArea, isWeeklyExcluded } from "./weeklyIsolation.js";
import { world, system, ItemStack, EquipmentSlot } from "@minecraft/server";
import { CONFIG, MOB_PROFILES, ZONE_POOLS, ZONE_DIFFICULTY, ARMOR_POOLS } from "./config.js";
import { ZoneRegistry } from "./zones.js";
import { PATROL, assemblePatrol } from "./imperialPatrol.js";
import { assignSpawnArmor } from "./spawnArmor.js";

const GLOBALLY_BLOCKED_MOBS = new Set([
 "minecraft:zombie",
 "minecraft:zombie_villager",
 "minecraft:skeleton",
 "minecraft:stray",
 "minecraft:husk",
 "minecraft:drowned"
]);

const SAFE_WHITELIST_TYPES = new Set([
 "minecraft:player",
 "minecraft:npc",
 "minecraft:item",
 "minecraft:xp_orb",
 "minecraft:xp_bottle",
 "minecraft:armor_stand",
 "minecraft:arrow",
 "minecraft:splash_potion",
 "minecraft:lingering_potion",
 "minecraft:snowball",
 "minecraft:egg",
 "minecraft:ender_pearl",
 "minecraft:lightning_bolt",
 "minecraft:area_effect_cloud",
 "minecraft:fishing_hook",
 "minecraft:boat",
 "minecraft:chest_boat",
 "minecraft:minecart",
 "minecraft:hopper_minecart",
 "minecraft:chest_minecart",
 "minecraft:tnt_minecart",
 "minecraft:command_block_minecart"
]);

const VANILLA_HOSTILE_MOBS = new Set([
 "minecraft:creeper", "minecraft:spider", "minecraft:cave_spider", "minecraft:enderman",
 "minecraft:witch", "minecraft:slime", "minecraft:magma_cube", "minecraft:phantom",
 "minecraft:silverfish", "minecraft:endermite", "minecraft:pillager", "minecraft:vindicator",
 "minecraft:evoker", "minecraft:evocation_illager", "minecraft:ravager", "minecraft:vex",
 "minecraft:blaze", "minecraft:ghast", "minecraft:guardian", "minecraft:elder_guardian",
 "minecraft:shulker", "minecraft:warden", "minecraft:piglin_brute", "minecraft:zombified_piglin",
 "minecraft:hoglin", "minecraft:zoglin", "minecraft:breeze", "minecraft:bogged"
]);

function isSafeZoneVanillaMob(entity) {
 if (!entity || !entity.typeId) return false;
 const id = entity.typeId;
 if (VANILLA_HOSTILE_MOBS.has(id)) return true;
 if (!id.startsWith("minecraft:")) return false;
 if (SAFE_WHITELIST_TYPES.has(id)) return false;
 try {
  if (entity.hasTag("daily_event_entity") || entity.hasTag("sapi_npc") || entity.hasTag("vendor")) return false;
 } catch {}
 return true;
}

const VANILLA_HOSTILES = new Set([
 "minecraft:zombie", "minecraft:zombie_villager", "minecraft:husk", "minecraft:drowned",
 "minecraft:skeleton", "minecraft:stray", "minecraft:creeper", "minecraft:spider",
 "minecraft:cave_spider", "minecraft:witch", "minecraft:phantom", "minecraft:pillager",
 "minecraft:vindicator", "minecraft:ravager", "minecraft:evocation_illager"
]);

function isAir(block) {
 if (!block) return false;
 const id = String(block.typeId || "");
 return block.isAir === true || id === "minecraft:air" || id === "minecraft:cave_air" || id === "minecraft:void_air";
}

function isLiquid(block) {
 const id = String(block?.typeId || "");
 return id.includes("water") || id.includes("lava");
}

function isRoofOrBlockedFloor(block) {
 if (!block || isAir(block) || isLiquid(block)) return true;
 const id = String(block.typeId || "");
 return id.includes("leaves") || id.includes("slab") || id.includes("stairs") ||
  id.includes("glass") || id.includes("fence") || id.includes("wall") ||
  id.includes("iron_bars") || id.includes("trapdoor") || id.includes("carpet") ||
  id.includes("bed") || id.includes("wool") || id.includes("rail") ||
  id.includes("torch") || id.includes("lantern") || id.includes("chest") ||
  id.includes("barrel") || id.includes("loot_crate") || id.includes("spawner");
}

function isHollowRoof(dimension, x, floorY, z) {
 try {
  const b1 = dimension.getBlock({ x, y: floorY - 1, z });
  const b2 = dimension.getBlock({ x, y: floorY - 2, z });
  return isAir(b1) || isAir(b2);
 } catch {
  return true;
 }
}

function mobStandingSpot(dimension,x,floorY,z,floor,requireThickFloor=true) {
 const layer = "minecraft:snow_layer";
 if (floor?.typeId === layer) {
  floorY--;
  floor = dimension.getBlock({x,y:floorY,z});
 }
 if (isRoofOrBlockedFloor(floor) || floor.typeId === "minecraft:powder_snow" ||
     (requireThickFloor && isHollowRoof(dimension,x,floorY,z))) return null;
 let y = floorY + 1;
 let feet = dimension.getBlock({x,y,z});
 if (feet?.typeId === layer) {
  y++;
  feet = dimension.getBlock({x,y,z});
 }
 if (!isAir(feet) || !isAir(dimension.getBlock({x,y:y+1,z}))) return null;
 return {x:x+0.5,y,z:z+0.5};
}

function chooseWeighted(pool) {
 const entries = Object.entries(pool).filter(([, weight]) => weight > 0);
 const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
 let roll = Math.random() * total;
 for (const [key, weight] of entries) {
  roll -= weight;
  if (roll <= 0) return key;
 }
 return entries[0]?.[0] || "basic";
}

function distanceSquared(a, b) {
 const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
 return dx * dx + dy * dy + dz * dz;
}

const PROFILE_BY_TYPE = new Map(Object.entries(MOB_PROFILES).map(([key, value]) => [value.typeId, { key, ...value }]));

const VANILLA_ARMOR_FALLBACKS = Object.freeze({
 law: {
  head: "minecraft:leather_helmet",
  chest: "minecraft:leather_chestplate",
  legs: "minecraft:leather_leggings",
  feet: "minecraft:leather_boots"
 },
 outlaw: {
  head: "minecraft:iron_helmet",
  chest: "minecraft:iron_chestplate",
  legs: "minecraft:iron_leggings",
  feet: "minecraft:iron_boots"
 },
 extraction: {
  head: "minecraft:diamond_helmet",
  chest: "minecraft:diamond_chestplate",
  legs: "minecraft:diamond_leggings",
  feet: "minecraft:diamond_boots"
 }
});

function valid(entity) {
 try { return !!entity && (typeof entity.isValid !== "function" || entity.isValid()); } catch { return false; }
}

function allowedSafeZoneEvent(entity) {
 try { return entity.hasTag("daily_event_entity") && entity.hasTag("daily_allow_safe_zone"); }
 catch { return false; }
}

function choose(list) { return list[Math.floor(Math.random() * list.length)]; }

export class SpawnDirector {
 static configureEntity(entity, forcedZoneType = null, spawnOrigin = null) {
  if (!valid(entity)) return;
  assignSpawnArmor(entity, spawnOrigin);
  if (entity.hasTag("apoc_spawn_configured")) return;
  const profile = PROFILE_BY_TYPE.get(entity.typeId);
  if (!profile) return;
  if (isPvpArea(entity.dimension.id, entity.location)) { entity.remove(); return; }
  let zoneType = forcedZoneType;
  try {
   if (!zoneType) zoneType = entity.dimension.id === CONFIG.extractionDimension
    ? "extraction"
    : ZoneRegistry.resolve(entity.dimension.id, entity.location).type;
  } catch { zoneType = "law"; }
  if (!ZONE_DIFFICULTY[zoneType]) zoneType = "law";
  entity.addTag("apoc_spawn_configured");
  entity.addTag(`apoc_zone_${zoneType}`);
  if (entity.typeId.startsWith("apoc:infected_")) {
   try { entity.setProperty("apoc:appearance", Math.floor(Math.random() * 8)); } catch {}
  } else if (entity.typeId === "apoc:raider_rifleman") {
   const guns = ["test_gun:ak47", "test_gun:bizon", "test_gun:shotgun", "test_gun:glock"];
   const randomGun = guns[Math.floor(Math.random() * guns.length)];
   try {
    const equippable = entity.getComponent("minecraft:equippable");
    if (equippable) equippable.setEquipment("Mainhand", new ItemStack(randomGun, 1));
   } catch {}
  } else if (entity.typeId === "apoc:shelter_guard") {
   const guardGuns = ["test_gun:ak47", "test_gun:shotgun"];
   const randomGun = guardGuns[Math.floor(Math.random() * guardGuns.length)];
   try {
    const equippable = entity.getComponent("minecraft:equippable");
    if (equippable) equippable.setEquipment("Mainhand", new ItemStack(randomGun, 1));
   } catch {}
  }

  const targetHealth = Number(profile.health?.[zoneType] || profile.health?.law || 20);
  const baseHealth = Number(profile.health?.law || targetHealth);
  if (targetHealth > baseHealth) {
   const amplifier = Math.max(0, Math.round((targetHealth - baseHealth) / 4) - 1);
   try { entity.addEffect("health_boost", 20000000, { amplifier, showParticles: false }); } catch {}
   system.run(() => {
    if (!valid(entity)) return;
    try {
     const health = entity.getComponent("minecraft:health");
     if (health) health.setCurrentValue(health.effectiveMax);
    } catch {}
   });
  }
  this.equipRandomArmor(entity, profile, zoneType);
 }

 static equipRandomArmor(entity, profile, zoneType) {
  if (!profile.armorEligible) return;
  const setting = ZONE_DIFFICULTY[zoneType];
  const pool = ARMOR_POOLS[zoneType] || {};
  const tierBonus = Math.min(0.16, Number(profile.tier || 1) * 0.025);
  const slots = Object.entries(pool).filter(([, items]) => Array.isArray(items) && items.length);
  if (!slots.length || Math.random() >= setting.armorChance + tierBonus) return;
  let equipment;
  try { equipment = entity.getComponent("minecraft:equippable"); } catch { return; }
  if (!equipment) return;
  const pieces = 1 + (Math.random() < 0.28 ? 1 : 0) + (zoneType === "extraction" && Math.random() < 0.18 ? 1 : 0);
  const available = [...slots];
  let equippedPieces = 0;
  for (let i = 0; i < pieces; i++) {
   const pickIndex = Math.floor(Math.random() * available.length);
   const entry = available.splice(pickIndex, 1)[0];
   if (!entry) break;
   const [slotName, items] = entry;
   const slot = EquipmentSlot[slotName[0].toUpperCase() + slotName.slice(1)] || slotName;
   const preferred = choose(items);
   const fallback = VANILLA_ARMOR_FALLBACKS[zoneType]?.[slotName];
   const candidates = [...new Set([preferred, ...items, fallback].filter(Boolean))];
   for (const itemId of candidates) {
    try {
     equipment.setEquipment(slot, new ItemStack(itemId, 1));
     equippedPieces++;
     break;
    } catch {}
   }
  }
  if (equippedPieces > 0) entity.addTag("apoc_armored");
  else console.warn(`[Apocalypse][Armor] ${entity.typeId} 未找到可用护甲，已跳过装备。`);
 }

 static registerSpawnConfiguration() {
  const signal = world.afterEvents?.entitySpawn;
  if (!signal || typeof signal.subscribe !== "function") return;
  signal.subscribe(event => {
   let spawnOrigin = null;
   try { spawnOrigin = { dimensionId: event.entity.dimension.id, location: { ...event.entity.location } }; } catch {}
   // Preserve the existing deferred configuration so dungeon/city creators can
   // attach authoritative metadata first. Snapshot the birth location now.
   system.run(() => {
   try {
    const entity = event.entity;
    if (!valid(entity)) return;
    if (entity.typeId === "apoc:infected_shrieker") {
     const zone = ZoneRegistry.resolve(entity.dimension.id, entity.location);
     if (zone.type === "law") {
      entity.remove();
      return;
     }
    }
    if (entity.typeId === PATROL) {
     assemblePatrol(entity,mobStandingSpot);
     return;
    }
    this.configureEntity(entity, null, spawnOrigin);
   } catch {}
   });
  });
 }
 /** 可选跨包总线：由 Daily & Events Addon 请求，仍由本 SpawnDirector 落地实体。 */
 static processExternalRequests() {
  let requests = [];
  try {
   const raw = world.getDynamicProperty(CONFIG.externalSpawnRequestsKey);
   requests = typeof raw === "string" ? JSON.parse(raw) : [];
   if (!Array.isArray(requests) || requests.length === 0) return;
   world.setDynamicProperty(CONFIG.externalSpawnRequestsKey, "[]");
  } catch (error) {
   console.warn(`[Apocalypse][SpawnBus] 读取请求失败: ${error}`);
   return;
  }
  for (const request of requests.slice(0, 50)) {
   try {
    const dimension = world.getDimension(request.dimension || "overworld");
    const center = request.center;
    const count = Math.max(1, Math.min(20, Math.floor(Number(request.count) || 1)));
    const tags = Array.isArray(request.tags) ? request.tags.map(String).slice(0, 6) : [];
    for (let index = 0; index < count; index++) {
     const location = request.placement === "exact"
      ? {
        x: Number(center.x) + ((index % 3) - 1) * 0.35,
        y: Number(center.y),
        z: Number(center.z) + (Math.floor(index / 3) % 3) * 0.35
       }
      : this.findGround(dimension, center, Number(request.minDistance) || 6, Number(request.maxDistance) || 14);
     if (location) this.spawnAt(dimension, location, String(request.mobKey || "basic"), tags);
    }
   } catch (error) {
    console.warn(`[Apocalypse][SpawnBus] 请求 ${request?.id || "unknown"} 失败: ${error}`);
   }
  }
 }

 static findGround(dimension, center, minDistance = CONFIG.spawnMinDistance, maxDistance = CONFIG.spawnMaxDistance) {
  const baseY = Math.floor(center.y);
  for (let attempt = 0; attempt < 10; attempt++) {
   const angle = Math.random() * Math.PI * 2;
   const radius = minDistance + Math.random() * (maxDistance - minDistance);
   const x = Math.floor(center.x + Math.cos(angle) * radius);
   const z = Math.floor(center.z + Math.sin(angle) * radius);
   try {
    const top = dimension.getTopmostBlock({ x, z });
    if (top) {
     const topY = Math.floor(top.location.y);
     // 1. 优先地表实心地面（非屋顶/树叶/半砖，且脚下两格非中空）
     if (Math.abs(topY - baseY) <= 28) {
      const spot = mobStandingSpot(dimension,x,topY,z,top);
      if (spot) return spot;
     }
     // 2. 仅当玩家位于地下洞穴时，才在玩家同层附近找实心洞穴地面
     if (baseY < topY - 4) {
      for (let offset = 2; offset >= -8; offset--) {
       const y = baseY + offset;
       if (y >= topY - 2) continue;
       const floor = dimension.getBlock({ x, y: y - 1, z });
       const spot = mobStandingSpot(dimension,x,y-1,z,floor);
       if (spot) return spot;
      }
     }
    }
   } catch {}
  }
  return null;
 }

 static spawnAt(dimension, location, mobKey, tags = [], forcedZoneType = null) {
  if (isPvpArea(dimension.id, location) || isWeeklyArea(dimension.id, location)) return null;
  const profile = MOB_PROFILES[mobKey];
  if (!profile || ZoneRegistry.isSafe(dimension.id, location)) return null;
  const targetZoneType = forcedZoneType || ZoneRegistry.resolve(dimension.id, location).type;
  if (mobKey === "shrieker" && targetZoneType === "law") return null;
  try {
   const entity = dimension.spawnEntity(profile.typeId, location);
   entity.addTag("apoc_hostile");
   entity.addTag("apoc_director");
   entity.addTag(`apoc_tier_${profile.tier}`);
   for (const tag of tags) entity.addTag(tag);
   this.configureEntity(entity, forcedZoneType);
   return entity;
  } catch (error) {
   console.warn(`[Apocalypse][Spawn] ${profile.typeId} 生成失败: ${error}`);
   return null;
  }
 }

 static spawnNearPlayer(player, mobKey = null, tags = [], minDistance, maxDistance) {
  if (player.hasTag("daily_in_dungeon") || isPvpExcluded(player) || isWeeklyExcluded(player)) return null;
  const zone = ZoneRegistry.resolve(player.dimension.id, player.location);
  if (zone.type === "safe") return null;
  const pool = ZONE_POOLS[zone.type] || ZONE_POOLS.law;
  const key = mobKey || chooseWeighted(pool.pool);
  if (key === "shrieker" && zone.type === "law") return null;
  const location = this.findGround(player.dimension, player.location, minDistance, maxDistance);
  return location ? this.spawnAt(player.dimension, location, key, tags, zone.type) : null;
 }

 static tick() {
  for (const player of world.getAllPlayers()) {
   if (player.hasTag("daily_in_dungeon") || isPvpExcluded(player) || isWeeklyExcluded(player)) continue;
   if (player.dimension.id !== CONFIG.overworld) continue;
   let gameMode = "survival";
   try { gameMode = String(player.getGameMode()).toLowerCase(); } catch {}
   if (gameMode === "spectator") continue;
   const zone = ZoneRegistry.resolve(player.dimension.id, player.location);
   if (zone.type === "safe") continue;
   const setting = ZONE_POOLS[zone.type] || ZONE_POOLS.law;
   const nearby = player.dimension.getEntities({ location: player.location, maxDistance: 48, tags: ["apoc_hostile"] });
   const cap = Math.min(setting.maxPerPlayer, 16);
   if (nearby.length >= cap) continue;
   const totalMonsters = player.dimension.getEntities({ location: player.location, maxDistance: 48, families: ["monster"] });
   if (totalMonsters.length >= 24) continue;
   const count = nearby.length < Math.floor(cap / 2) ? 2 : 1;
   let free = Math.min(cap-nearby.length,24-totalMonsters.length);
   for (let i = 0; i < count && free > 0; i++) {
    const key = chooseWeighted(setting.pool);
    if (key === "raider" && zone.type === "outlaw") {
     if (free < 2 || nearby.some(e => e.typeId === PATROL)) continue;
     const pos = this.findGround(player.dimension,player.location);
     if (!pos || ZoneRegistry.resolve(player.dimension.id,pos).type !== "outlaw" ||
         isWeeklyArea(player.dimension.id,pos) || isPvpArea(player.dimension.id,pos)) continue;
     const captain = player.dimension.spawnEntity(PATROL,pos);
     captain.addTag("apoc_director");

     assemblePatrol(captain,mobStandingSpot,free);
     break;
    }
    if (this.spawnNearPlayer(player,key)) free--;
   }
  }
 }

 static guardSafeZones() {
  // 性能优化：已彻底停用主动轮询与全图实体扫描
 }

 static cleanupFarEntities() {
  const players = world.getAllPlayers().filter(player => !isPvpExcluded(player));
  let overworld;
  try { overworld = world.getDimension("overworld"); } catch { return; }
  const maxSq = CONFIG.despawnDistance * CONFIG.despawnDistance;
  for (const entity of overworld.getEntities({ tags: ["apoc_director"] })) {
   try {
    if (typeof entity.isValid === "function" && !entity.isValid()) continue;
    const entityDimension = entity.dimension.id;
    const entityLocation = entity.location;
    if (!players.some(player => player.dimension.id === entityDimension && distanceSquared(player.location, entityLocation) <= maxSq)) entity.remove();
   } catch {}
  }
 }

 static registerVanillaSuppression() {
  const signal = world.afterEvents?.entitySpawn;
  if (!signal || typeof signal.subscribe !== "function") return;

  signal.subscribe(event => {
   const entity = event.entity;
   if (!entity || (typeof entity.isValid === "function" && !entity.isValid())) return;
   const typeId = entity.typeId;
   const dimensionId = entity.dimension.id;

   // 玩家手动放置、繁殖或脚本事件生成，直接放行
   try {
    if (entity.hasTag("manual_placed")) return;
    if (event.cause && (event.cause === "Born" || event.cause === "Event" || event.cause === "Transformed")) return;
   } catch {}

   // 1. 全局彻底禁止原版僵尸、僵尸村民与小白自然生成
   if (GLOBALLY_BLOCKED_MOBS.has(typeId)) {
    system.run(() => {
     try {
      if (valid(entity) && !entity.hasTag("manual_placed")) entity.remove();
     } catch {}
    });
    return;
   }

   // 2. 安全区禁止原版敌对生物与动物自然生成
   if (isSafeZoneVanillaMob(entity)) {
    system.run(() => {
     try {
      if (!valid(entity) || entity.hasTag("manual_placed")) return;
      if (ZoneRegistry.isSafe(dimensionId, entity.location) && !allowedSafeZoneEvent(entity)) {
       entity.remove();
      }
     } catch {}
    });
    return;
   }

   // 3. 原有其他原版敌对生物自然生成压制
   if (CONFIG.suppressVanillaHostiles && dimensionId === CONFIG.overworld && (VANILLA_HOSTILES.has(typeId) || VANILLA_HOSTILE_MOBS.has(typeId))) {
    system.run(() => {
     try {
      if (valid(entity) && !entity.hasTag("manual_placed")) entity.remove();
     } catch {}
    });
   }
  });
 }
}
