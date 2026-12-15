import { applyRegionalKnockback } from "./regionalKnockback.js";
import { isPvpPlayer, isPvpArea, isPvpExcluded } from "./pvpIsolation.js";
import { isWeeklyArea, isWeeklyExcluded } from "./weeklyIsolation.js";
import { world, system, ItemStack, EquipmentSlot } from "@minecraft/server";
import { CONFIG, MOB_PROFILES, ZONE_POOLS, ZONE_DIFFICULTY, ARMOR_POOLS } from "./config.js";
import { ZoneRegistry } from "./zones.js";
import { tryConvoy, convoyExcludes } from "./supplyConvoy.js";
import { PATROL, assemblePatrol } from "./imperialPatrol.js";
import { assignSpawnArmor, isArmorHostile } from "./spawnArmor.js";
import { tickPlayers } from "./actorIndex.js";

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

// Spawn cause alone does not identify a spawn egg. Match the successful
// interaction to one spawn in the same dimension and block, without polling.
const faceOffsets = {Up:[0,1,0],Down:[0,-1,0],North:[0,0,-1],South:[0,0,1],West:[-1,0,0],East:[1,0,0]};
const eggAliases = new Map([['minecraft:zombie_villager_v2','minecraft:zombie_villager'],
 ['minecraft:evocation_illager','minecraft:evoker'],['minecraft:zombie_pigman','minecraft:zombified_piglin']]);
const eggUses = new Map();
function recordEggUse({beforeItemStack,block,blockFace}) {
 const item=beforeItemStack?.typeId;
 if (!item?.startsWith('minecraft:') || !item.endsWith('_spawn_egg')) return;
 const type=item.slice(0,-10);
 const [dx,dy,dz]=faceOffsets[blockFace] || [0,0,0];
 const {x,y,z}=block.location;
 const use={dim:block.dimension.id,x,y,z,dx,dy,dz,tick:system.currentTick};
 const uses=eggUses.get(type) || [];
 uses.push(use);
 eggUses.set(type,uses);
 system.runTimeout(()=>{
  const i=uses.indexOf(use);
  if(i>=0) uses.splice(i,1);
  if(!uses.length) eggUses.delete(type);
 },3);
}
function consumeEgg(type,origin) {
 const uses=eggUses.get(eggAliases.get(type) || type);
 if(!uses) return false;
 const {x,y,z}=origin.location;
 const i=uses.findIndex(u=>u.dim===origin.dimensionId && Math.abs(u.tick-origin.tick)<=1 &&
  ((u.x===Math.floor(x) && u.z===Math.floor(z) && Math.abs(y-u.y)<1) ||
   (u.x+u.dx===Math.floor(x) && u.z+u.dz===Math.floor(z) && Math.abs(y-u.y-u.dy)<1)));
 if(i<0) return false;
 uses.splice(i,1);
 return true;
}
// Three former slime-clearing clock blocks. Only inspect natural slime spawns.
const slimeFree=[[2011,21,1369],[2472,18,1995],[2501,16,1270]];
function suppressSpawn(entity,origin,cause) {
 if(!entity.typeId.startsWith('minecraft:')) return false;
 if(consumeEgg(entity.typeId,origin) || (cause && cause!=='Spawned') ||
    entity.hasTag('manual_placed') || entity.hasTag('vendor') || entity.hasTag('sapi_npc') ||
    allowedSafeZoneEvent(entity)) return false;
 if(entity.typeId==='minecraft:slime'&&(origin.dimensionId===CONFIG.overworld||origin.dimensionId==='overworld')){
  const p=origin.location;
  if(slimeFree.some(([x,y,z])=>(x+.5-p.x)**2+(y+.5-p.y)**2+(z+.5-p.z)**2<=1225))return true;
 }
 // Use the captured spawn point, even if the phantom has crossed a border before this batch runs.
 if(entity.typeId==='minecraft:phantom' && (origin.dimensionId===CONFIG.overworld || origin.dimensionId==='overworld')){
  const zone=ZoneRegistry.resolve(origin.dimensionId,origin.location);
  return zone.type==='safe' || zone.type==='law';
 }
 return GLOBALLY_BLOCKED_MOBS.has(entity.typeId) || ZoneRegistry.isSafe(origin.dimensionId,origin.location);
}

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

const weights=new WeakMap();
function chooseWeighted(pool) {
 let table=weights.get(pool);
 if(!table){
  const entries=Object.entries(pool).filter(([,weight])=>weight>0);
  table={entries,total:entries.reduce((sum,[,weight])=>sum+weight,0)};
  weights.set(pool,table);
 }
 const {entries,total}=table;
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

const surfaceTypes = new Set(["basic", "runner", "spitter", "shrieker", "hunter", "charger", "mutant", "heavy"]);
const surfacePools = [null,
 {maxPerPlayer:3,pool:{basic:82,runner:18}},
 {maxPerPlayer:4,pool:{basic:59,runner:30,spitter:11}},
 {maxPerPlayer:5,pool:{basic:40,runner:24,spitter:12,shrieker:3,charger:5,hunter:7,mutant:6}},
 {maxPerPlayer:7,pool:{basic:34,runner:22,spitter:12,shrieker:3,charger:8,hunter:8,mutant:8,heavy:3}},
 {maxPerPlayer:8,pool:{basic:30,runner:22,spitter:12,shrieker:4,charger:9,hunter:9,mutant:9,heavy:5}},
 {maxPerPlayer:9,pool:{basic:26,runner:20,spitter:12,shrieker:5,charger:10,hunter:9,mutant:11,heavy:7}}
];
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
 try { return !!entity && (typeof entity.isValid === "function" ? entity.isValid() : entity.isValid !== false); } catch { return false; }
}

// Chapter one shares one encounter across the road. No extra tick loop.
let westRoadUntil=-1;
system.afterEvents?.scriptEventReceive?.subscribe(ev=>{
 if(ev.id==="hope:west_road" && ev.message==="active" && !ev.sourceEntity && !ev.sourceBlock)
  westRoadUntil=system.currentTick+140;
},{namespaces:["hope"]});
// Inclusive manor volumes mirrored from SAPI propertyCatalog. Indexed once, no player polls.
const manorChunks=new Map();
for(const rect of [[1886,518,1915,557,15],[1823,602,1862,631,19],[2181,608,2220,637,18],[1672,908,1711,937,21],[1967,470,2015,518,15],[2047,535,2094,577,18],[2167,684,2214,726,18],[2060,669,2102,716,18],[1849,694,1896,736,19],[2107,737,2155,785,18],[1891,755,1939,803,19],[1786,957,1833,999,20],[1652,973,1694,1020,10],[1715,999,1762,1041,10],[1664,1051,1706,1098,10],[1808,1054,1856,1102,20],[1729,1095,1771,1142,17],[1802,1134,1844,1181,17],[1975,1145,2017,1192,21],[1866,1185,1914,1233,18],[1672,1285,1711,1314,19],[1766,1335,1805,1364,16],[1837,1336,1876,1365,16],[1665,1355,1704,1384,18],[1637,1433,1666,1472,15],[1775,1434,1817,1481,21],[1894,1439,1942,1487,16],[1644,1504,1673,1543,15],[1595,1518,1624,1557,18],[1908,1532,1947,1561,16],[1734,1545,1773,1574,17],[1861,1589,1908,1631,14],[2007,1629,2046,1658,16],[1820,1649,1862,1696,16],[2006,1701,2045,1730,16],[1809,1721,1848,1750,17],[2018,1757,2047,1796,16],[1944,1782,1983,1811,16],[1811,1796,1840,1835,18],[1951,1855,1990,1884,17]]){
 const [x,z,X,Z]=rect;
 for(let i=x>>4;i<=X>>4;i++)for(let j=z>>4;j<=Z>>4;j++){
  const k=i*65536+j;
  if(!manorChunks.has(k))manorChunks.set(k,[]);
  manorChunks.get(k).push(rect);
 }
}
function manorSpawn(id,p){
 if(id!=='minecraft:overworld'&&id!=='overworld')return false;
 const local=manorChunks.get((p.x>>4)*65536+(p.z>>4));
 return !!local&&local.some(([x,z,X,Z,y])=>p.x>=x&&p.x<X+1&&p.z>=z&&p.z<Z+1&&p.y>=y-1&&p.y<y+33);
}
function roadReserved(id,loc){
 return westRoadUntil>system.currentTick && id==="minecraft:overworld" &&
  Math.abs(loc.y-23)<12 && (loc.x-2225)**2+(loc.z-2027)**2<28**2;
}
function allowedSafeZoneEvent(entity) {
 try { return entity.hasTag("daily_event_entity") && entity.hasTag("daily_allow_safe_zone"); }
 catch { return false; }
}

function choose(list) { return list[Math.floor(Math.random() * list.length)]; }

// A personal objective affects only its designated location. A nearby
// party shares one cap (never multiply the reductions per participant).
function questSpawnCap(player,zone,base){
 const a=player.location;
 if(zone.level!==1 && zone.level!==2)return base;
 if(zone.name==="秋日森林"||zone.name==="茅斯沼泽"){
  const tag=zone.name==="秋日森林"?"hope_job_forest":"hope_job_swamp";
  if(player.hasTag(tag+"_hunt"))return Math.ceil(base*.7);
  if(player.hasTag(tag))return Math.ceil(base*.5);
 }else if((a.x-2369)**2+(a.z-1259)**2<=128**2 && player.hasTag("hope_job_district") ||
   a.x>=2186&&a.x<2253&&a.z>=1976&&a.z<2065&&player.hasTag("hope_job_road"))return Math.ceil(base*.5);
 return base;
}
let firstExplorer=0;
export class SpawnDirector {
 static configureEntity(entity, forcedZoneType = null, spawnOrigin = null, knownZone = null) {
  if (!valid(entity)) return;
  if(entity.hasTag("apoc_spawn_configured") && entity.hasTag("apoc_director") && entity.typeId.startsWith("apoc:infected_") && entity.hasTag("apoc_hostile"))return;
  const originDim=spawnOrigin?.dimensionId ?? entity.dimension.id;
  const surface=originDim===CONFIG.overworld && entity.typeId.startsWith("apoc:infected_") &&
   !entity.hasTag("daily_dungeon_enemy") && !entity.hasTag("apoc_zone_extraction") &&
   !isWeeklyArea(originDim,spawnOrigin?.location ?? entity.location)
   ? knownZone || ZoneRegistry.resolve(originDim,spawnOrigin?.location ?? entity.location) : null;
  assignSpawnArmor(entity, spawnOrigin, surface);
  applyRegionalKnockback(entity, spawnOrigin,false,surface);
  if (entity.hasTag("apoc_spawn_configured")) return;
  const profile = PROFILE_BY_TYPE.get(entity.typeId);
  if (!profile) return;
  if (isPvpArea(entity.dimension.id, entity.location)) { entity.remove(); return; }
  let zoneType = forcedZoneType || surface?.type;
  try {
   if (!zoneType) zoneType = entity.hasTag("apoc_zone_extraction") || entity.dimension.id === CONFIG.extractionDimension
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

  if (entity.typeId.startsWith("apoc:infected_") && ZONE_POOLS[zoneType]) {
   const level=surface?.level;
   if(level && surface.type===zoneType && surfaceTypes.has(profile.key)){
    entity.triggerEvent("apoc:surface_"+level);
    entity.addTag("apoc:surface_level_"+level);
   }else entity.triggerEvent("apoc:regional_"+zoneType);
   this.equipRandomArmor(entity, profile, zoneType);
   return;
  }

  if (zoneType === "extraction" && entity.typeId.startsWith("apoc:infected_") && entity.typeId !== "apoc:infected_spitter") {
   entity.triggerEvent("apoc:regional_extraction");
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
  world.afterEvents.playerInteractWithBlock?.subscribe(recordEggUse);
  let pending = [];
  const configurePending = () => {
   const batch = pending;
   pending = [];
   for (const { entity, origin, cause } of batch) {
    try {
     if (!valid(entity)) continue;
     if(entity.typeId.startsWith("apoc:infected_") && !entity.hasTag("apoc_admin_spawn") &&
        manorSpawn(origin.dimensionId,origin.location)){entity.remove();continue;}
     if (entity.typeId.startsWith("apoc:infected_") && !entity.hasTag("daily_event_entity") &&
         !entity.hasTag("apoc_admin_spawn") && !entity.hasTag("apoc_director") &&
         (roadReserved(origin.dimensionId,origin.location) || convoyExcludes(origin.dimensionId,origin.location))) { entity.remove(); continue; }
     if (suppressSpawn(entity,origin,cause)) { entity.remove(); continue; }
     if (entity.typeId === "apoc:infected_shrieker" &&
         ZoneRegistry.resolve(entity.dimension.id, entity.location).type === "law") {
      entity.remove();
      continue;
     }
     if (entity.typeId === PATROL) { assemblePatrol(entity, mobStandingSpot); continue; }
     this.configureEntity(entity, null, origin);
    } catch {}
   }
  };
  signal.subscribe(({ entity, cause }) => {
   let origin = null;
   try {
    const type = entity.typeId;
    // Dropped items, players, projectiles and other non-hostile vanilla
    // entities have no regional armor or spawn configuration to apply.
    if (SAFE_WHITELIST_TYPES.has(type) || type.startsWith("apoc:imperial_round_") ||
        (type.startsWith("minecraft:") && !GLOBALLY_BLOCKED_MOBS.has(type) && !VANILLA_HOSTILE_MOBS.has(type) && !isArmorHostile(entity))) return;
    if (!valid(entity)) return;
    const dimensionId = entity.dimension.id;
    origin = { tick:system.currentTick, dimensionId, location: { ...entity.location } };
   } catch { return; }
   // Preserve creation order and give dungeon/city scripts one tick to tag
   // their own entities. New spawns during this callback enter the next batch.
   const first = !pending.length;
   pending.push({ entity, origin, cause });
   if (first) system.run(configurePending);
  });
 }
 /** 可选跨包总线：由 Daily & Events Addon 请求，仍由本 SpawnDirector 落地实体。 */
 static processExternalRequests() {
  let requests = [];
  try {
   const raw = world.getDynamicProperty(CONFIG.externalSpawnRequestsKey);
   if (!raw || raw === "[]") return;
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

 static findGround(dimension, center, minDistance = CONFIG.spawnMinDistance, maxDistance = CONFIG.spawnMaxDistance, tries = 10) {
  const baseY = Math.floor(center.y);
  for (let attempt = 0; attempt < tries; attempt++) {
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
     if (tries===10 && baseY < topY - 4) {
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

 static spawnAt(dimension, location, mobKey, tags = [], forcedZoneType = null, manual = false) {
  if (isPvpArea(dimension.id, location) || isWeeklyArea(dimension.id, location)) return null;
  const profile = MOB_PROFILES[mobKey];
  if (!profile) return null;
  if(!manual && profile.typeId.startsWith("apoc:infected_") && manorSpawn(dimension.id,location))return null;
  if (!manual && profile.typeId.startsWith("apoc:infected_") && !tags.includes("daily_event_entity") &&
      (roadReserved(dimension.id,location) || convoyExcludes(dimension.id,location))) return null;
  const zone = ZoneRegistry.resolve(dimension.id, location);
  if (zone.type === "safe" && !manual) return null;
  // Natural spawns close to a boundary must respect the actual spawn side.
  if(!manual && !forcedZoneType && !tags.length && surfacePools[zone.level] && !surfacePools[zone.level].pool[mobKey])return null;
  const targetZoneType = forcedZoneType || (dimension.id === CONFIG.extractionDimension ? "extraction" : zone.type);
  if (mobKey === "shrieker" && targetZoneType === "law") return null;
  try {
   const entity = dimension.spawnEntity(profile.typeId, location);
   entity.addTag("apoc_hostile");
   entity.addTag("apoc_director");
   entity.addTag(`apoc_tier_${profile.tier}`);
   for (const tag of tags) entity.addTag(tag);
   this.configureEntity(entity, targetZoneType,null,zone);
   return entity;
  } catch (error) {
   console.warn(`[Apocalypse][Spawn] ${profile.typeId} 生成失败: ${error}`);
   return null;
  }
 }

 static spawnNearPlayer(player, mobKey = null, tags = [], minDistance, maxDistance, knownZone = null) {
  if (player.hasTag("daily_in_dungeon") || isPvpExcluded(player) || isWeeklyExcluded(player)) return null;
  const zone = knownZone || ZoneRegistry.resolve(player.dimension.id, player.location);
  const manual = tags.includes("apoc_admin_spawn");
  if (zone.type === "safe" && !manual) return null;
  const pool = surfacePools[zone.level] || ZONE_POOLS[zone.type] || ZONE_POOLS.law;
  const key = mobKey || chooseWeighted(pool.pool);
  if (key === "shrieker" && zone.type === "law") return null;
  const location = this.findGround(player.dimension, player.location, minDistance, maxDistance);
  return location ? this.spawnAt(player.dimension, location, key, tags, null, manual) : null;
 }

 static tick() {
  const players=tickPlayers();
  if(!players.length)return;
  const start=firstExplorer%players.length;
  firstExplorer=(start+1)%players.length;
  // One spatial bucket per 24-block cell, reused for everyone in it.
  const groups=new Map(),active=[];
  for (let step=0;step<players.length;step++) {
   const player=players[(start+step)%players.length];
   if (player.hasTag("daily_in_dungeon") || isPvpExcluded(player) || isWeeklyExcluded(player)) continue;
   if (player.dimension.id !== CONFIG.overworld) continue;
   let gameMode = "survival";
   try { gameMode = String(player.getGameMode()).toLowerCase(); } catch {}
   if (gameMode === "spectator") continue;
   const zone = ZoneRegistry.resolve(player.dimension.id, player.location);
   if (zone.type === "safe") continue;
   const loc=player.location;
   const key=zone.name+"|"+Math.floor(loc.x/24)+"|"+Math.floor(loc.z/24);
   const setting=surfacePools[zone.level] || ZONE_POOLS[zone.type] || ZONE_POOLS.law;
   const base=Math.min(setting.maxPerPlayer,12);
   const cap=questSpawnCap(player,zone,base);
   if(cap<base)groups.set(key,Math.min(groups.get(key)??base,cap));
   active.push({player,zone,setting,base,key});
  }
  for(const {player,zone,setting,base,key:cell} of active){
   // Convoy slots have their own regional/global limits, even at a full mob cap.
   if(zone.level>=3 && tryConvoy(player,zone,this.findGround,mobStandingSpot))continue;
   const nearby = player.dimension.getEntities({ location: player.location, maxDistance: 48, tags: ["apoc_hostile"] });
   const cap=groups.get(cell)??base;
   if (nearby.length >= cap) continue;
   const totalMonsters = player.dimension.getEntities({ location: player.location, maxDistance: 48, families: ["monster"] });
   if (totalMonsters.length >= 18) continue;
   this.spawnNearPlayer(player,chooseWeighted(setting.pool),[],undefined,undefined,zone);
  }
 }

 static cleanupFarEntities() {
  const players = tickPlayers().filter(player => !isPvpExcluded(player));
  let overworld;
  try { overworld = world.getDimension("overworld"); } catch { return; }
  const maxSq = CONFIG.despawnDistance * CONFIG.despawnDistance;
  for (const entity of overworld.getEntities({ tags: ["apoc_director"] })) {
   try {
    if (typeof entity.isValid === "function" && !entity.isValid()) continue;
    if(entity.hasTag("apoc_convoy"))continue;
    const entityDimension = entity.dimension.id;
    const entityLocation = entity.location;
    if (!players.some(player => player.dimension.id === entityDimension && distanceSquared(player.location, entityLocation) <= maxSq)) entity.remove();
   } catch {}
  }
 }
}
