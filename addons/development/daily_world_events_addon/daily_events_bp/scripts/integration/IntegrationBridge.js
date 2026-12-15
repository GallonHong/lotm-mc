import { classify } from "../regionLevels.js";
import { isWeeklyArea } from "../weekly/isolation.js";
import { world, system } from "@minecraft/server";
import { CONFIG } from "../config.js";
import { patrolSpace } from "../dungeons/valleyPlacement.js";
import { assignMobArmor } from "../mobArmor.js";

const DUNGEON_MOB_LABELS = Object.freeze({
 imperial_soldier: "帝国士兵", imperial_captain: "帝国巡逻队长",
 basic: "普通感染者", runner: "疾行感染者", spitter: "喷吐者", shrieker: "尖啸者",
 charger: "冲锋者", hunter: "猎手", mutant: "变异感染者", heavy: "重型感染者", raider: "持枪掠夺者",
 tyrant: "重装暴君", broodmother: "召唤母体", fog_man: "雾中人", goatman: "山羊人", siren_head: "警笛头",
 mutant_drowned: "暴食者", mutant_zombie: "血肉缝合体", mutant_skeleton: "僵尸博士",
 mutant_lobber: "爆破拆迁者", mutant_enderman: "死亡天使", mutant_iron_golem: "死亡天使女王",
});

function parseArray(raw) {
 try {
  const value = typeof raw === "string" ? JSON.parse(raw) : [];
  return Array.isArray(value) ? value : [];
 } catch { return []; }
}

function sameDimension(a, b) {
 return String(a || "").replace("minecraft:", "") === String(b || "").replace("minecraft:", "");
}

function contains(region, dimensionId, location) {
 return sameDimension(region.dimension, dimensionId) && location.x >= region.min.x && location.x <= region.max.x &&
  location.y >= region.min.y && location.y <= region.max.y && location.z >= region.min.z && location.z <= region.max.z;
}

// Mirrors the built-in zones exported by Apocalypse Mobs. Administrator-created
// zones are still loaded from the shared dynamic property and take precedence.
const APOCALYPSE_PRESET_ZONES = Object.freeze([
 // Derived from 地图规划/主世界地域分布草案.json.
 { name: "快乐101", type: "safe", dimension: "minecraft:overworld", min: { x: 2253, y: -64, z: 1753 }, max: { x: 2730, y: 320, z: 2118 }, priority: 500 },
 { name: "营地", type: "safe", dimension: "minecraft:overworld", min: { x: 1934, y: -64, z: 1244 }, max: { x: 2107, y: 320, z: 1465 }, priority: 500 },
 { name: "离岛", type: "law", dimension: "minecraft:overworld", min: { x: 1537, y: -64, z: 248 }, max: { x: 2535, y: 320, z: 1010 }, priority: 300 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 1515, y: -64, z: 906 }, max: { x: 2741, y: 320, z: 2132 }, priority: 300 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 2749, y: -64, z: 1048 }, max: { x: 3055, y: 320, z: 1820 }, priority: 300 },
 { name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", min: { x: 1664, y: -64, z: 2127 }, max: { x: 2756, y: 320, z: 3319 }, priority: 300 },
 { name: "秋日森林", type: "law", dimension: "minecraft:overworld", min: { x: 2751, y: -64, z: 1857 }, max: { x: 3871, y: 320, z: 3313 }, priority: 300 },
 { name: "密斯卡大学", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2267, y: -64, z: 3333 }, max: { x: 2739, y: 320, z: 3881 }, priority: 200 },
 { name: "远星城", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2757, y: -64, z: 3316 }, max: { x: 4251, y: 320, z: 4698 }, priority: 200 },
 { name: "沙石堡", type: "outlaw", dimension: "minecraft:overworld", min: { x: 4, y: -64, z: 502 }, max: { x: 1524, y: 320, z: 2150 }, priority: 200 },
 { name: "茅斯沼泽深腹", type: "outlaw", dimension: "minecraft:overworld", min: { x: 20, y: -64, z: 2146 }, max: { x: 1672, y: 320, z: 3354 }, priority: 200 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3072, y: -64, z: 1034 }, max: { x: 4460, y: 320, z: 1862 }, priority: 200 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3880, y: -64, z: 1858 }, max: { x: 4324, y: 320, z: 2894 }, priority: 200 },
 { name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2552, y: -64, z: -2 }, max: { x: 4476, y: 320, z: 1022 }, priority: 200 },
 { name: "快乐101", type: "safe", dimension: "minecraft:overworld", min: { x: 2253, y: -64, z: 2119 }, max: { x: 2730, y: 320, z: 2122 }, priority: 150 },
 { name: "离岛", type: "law", dimension: "minecraft:overworld", min: { x: 2536, y: -64, z: 248 }, max: { x: 2543, y: 320, z: 1010 }, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 2742, y: -64, z: 1048 }, max: { x: 2745, y: 320, z: 1820 }, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 2746, y: -64, z: 1048 }, max: { x: 2748, y: 320, z: 1820 }, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 2742, y: -64, z: 1857 }, max: { x: 2746, y: 320, z: 2132 }, priority: 150 },
 { name: "秋日森林", type: "law", dimension: "minecraft:overworld", min: { x: 2747, y: -64, z: 1857 }, max: { x: 2750, y: 320, z: 2132 }, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 3056, y: -64, z: 1048 }, max: { x: 3063, y: 320, z: 1820 }, priority: 150 },
 { name: "秋日森林", type: "law", dimension: "minecraft:overworld", min: { x: 3872, y: -64, z: 1858 }, max: { x: 3875, y: 320, z: 2894 }, priority: 150 },
 { name: "离岛", type: "law", dimension: "minecraft:overworld", min: { x: 1531, y: -64, z: 502 }, max: { x: 1536, y: 320, z: 1010 }, priority: 150 },
 { name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", min: { x: 2253, y: -64, z: 2123 }, max: { x: 2730, y: 320, z: 2126 }, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 1515, y: -64, z: 2133 }, max: { x: 1672, y: 320, z: 2139 }, priority: 150 },
 { name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", min: { x: 2267, y: -64, z: 3320 }, max: { x: 2739, y: 320, z: 3326 }, priority: 150 },
 { name: "秋日森林", type: "law", dimension: "minecraft:overworld", min: { x: 2757, y: -64, z: 3314 }, max: { x: 3871, y: 320, z: 3314 }, priority: 150 },
 { name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2544, y: -64, z: 248 }, max: { x: 2551, y: 320, z: 1010 }, priority: 50 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3064, y: -64, z: 1048 }, max: { x: 3071, y: 320, z: 1820 }, priority: 50 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3876, y: -64, z: 1858 }, max: { x: 3879, y: 320, z: 2894 }, priority: 50 },
 { name: "沙石堡", type: "outlaw", dimension: "minecraft:overworld", min: { x: 1525, y: -64, z: 502 }, max: { x: 1530, y: 320, z: 1010 }, priority: 50 },
 { name: "茅斯沼泽深腹", type: "outlaw", dimension: "minecraft:overworld", min: { x: 1515, y: -64, z: 2140 }, max: { x: 1672, y: 320, z: 2145 }, priority: 50 },
 { name: "密斯卡大学", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2267, y: -64, z: 3327 }, max: { x: 2739, y: 320, z: 3332 }, priority: 50 },
 { name: "远星城", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2757, y: -64, z: 3315 }, max: { x: 3871, y: 320, z: 3315 }, priority: 50 },
 { name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3072, y: -64, z: 1023 }, max: { x: 4460, y: 320, z: 1028 }, priority: 50 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3072, y: -64, z: 1029 }, max: { x: 4460, y: 320, z: 1033 }, priority: 50 },
]);

const APOCALYPSE_MOBS = Object.freeze({
 basic: "apoc:infected_basic",
 runner: "apoc:infected_runner",
 mutant: "apoc:infected_mutant",
 heavy: "apoc:infected_heavy",
 spitter: "apoc:infected_spitter",
 shrieker: "apoc:infected_shrieker",
 charger: "apoc:infected_charger",
 hunter: "apoc:infected_hunter",
 tyrant: "apoc:infected_tyrant",
 broodmother: "apoc:infected_broodmother",
 imperial_soldier: "apoc:imperial_patrol", imperial_captain: "apoc:imperial_patrol",
 raider: "apoc:raider_rifleman"
});

// Dedicated dungeon bosses. These keys never fall back to vanilla entities:
// a boss stage must use the real Apocalypse Mobs entity and its native AI,
// boss bar, skills and loot table.
const APOCALYPSE_DUNGEON_BOSSES = Object.freeze({
 tyrant: "apoc:infected_tyrant",
 broodmother: "apoc:infected_broodmother",
 fog_man: "apoc_boss:fog_man",
 goatman: "apoc_boss:goatman",
 siren_head: "apoc_boss:siren_head",
 mutant_drowned: "apoc_boss:mutant_drowned",
 mutant_zombie: "apoc_boss:mutant_zombie",
 mutant_skeleton: "apoc_boss:mutant_skeleton",
 mutant_lobber: "apoc_boss:mutant_lobber",
 mutant_enderman: "apoc_boss:mutant_enderman",
 mutant_iron_golem: "apoc_boss:mutant_iron_golem"
});

const VANILLA_MOBS = Object.freeze({
 basic: "minecraft:zombie",
 runner: "minecraft:husk",
 mutant: "minecraft:zombie",
 heavy: "minecraft:zombie",
 spitter: "minecraft:skeleton",
 shrieker: "minecraft:zombie",
 charger: "minecraft:ravager",
 hunter: "minecraft:husk",
 tyrant: "minecraft:ravager",
 broodmother: "minecraft:ravager",
 imperial_soldier: "minecraft:pillager", imperial_captain: "minecraft:pillager",
 raider: "minecraft:pillager"
});

function isAir(block) {
 const id = String(block?.typeId || "");
 return block?.isAir === true || id === "minecraft:air" || id === "minecraft:cave_air" || id === "minecraft:void_air";
}

function findFallbackGround(dimension, center, angle, radius) {
 const x = Math.floor(center.x + Math.cos(angle) * radius);
 const z = Math.floor(center.z + Math.sin(angle) * radius);
 const baseY = Math.floor(center.y);
 for (let offset = 12; offset >= -24; offset--) {
  const y = baseY + offset;
  try {
   const floor = dimension.getBlock({ x, y: y - 1, z });
   const feet = dimension.getBlock({ x, y, z });
   const head = dimension.getBlock({ x, y: y + 1, z });
   const floorId = String(floor?.typeId || "");
   if (floor && !isAir(floor) && !floorId.includes("water") && !floorId.includes("lava") && isAir(feet) && isAir(head)) {
    return { x: x + 0.5, y, z: z + 0.5 };
   }
  } catch {}
 }
 return null;
}

// Property reads stay live; decode and order only when an administrator changes
// a definition. Presets use block coordinates, custom regions use precise ones.
const zoneSources = new Map();
function orderedRegions(key, presets = []) {
 const raw = world.getDynamicProperty(key);
 const previous = zoneSources.get(key);
 if (previous && previous.raw === raw) return previous.ordered;
 const ordered = presets.concat(parseArray(raw)).filter(zone => zone?.min && zone?.max)
  .sort((a,b) => (b.priority || 0) - (a.priority || 0));
 zoneSources.set(key, { raw, ordered });
 return ordered;
}
const presetsByIdentity = new Set(APOCALYPSE_PRESET_ZONES);
let cachedWarpSource, cachedSpawnWarp;
function spawnWarp() {
 const raw = world.getDynamicProperty(CONFIG.sapiWarpsKey);
 if (raw !== cachedWarpSource) {
  cachedWarpSource = raw;
  cachedSpawnWarp = parseArray(raw).find(warp => warp?.id === "spawn" || warp?.isSpawn);
 }
 return cachedSpawnWarp;
}

export class IntegrationBridge {
 static cleanupStaleDailySpawnRequests() {
  try {
   const raw = world.getDynamicProperty(CONFIG.apocalypseSpawnQueueKey);
   const queue = parseArray(raw);
   const kept = queue.filter(request => !(request.tags || []).includes("daily_event_entity"));
   if (kept.length !== queue.length) world.setDynamicProperty(CONFIG.apocalypseSpawnQueueKey, JSON.stringify(kept));
  } catch {}
 }

 static isApocalypseAvailable() {
  try {
   const beat = Number(world.getDynamicProperty(CONFIG.apocalypseHeartbeatKey) || 0);
   return beat > 0 && Date.now() - beat < CONFIG.heartbeatMaxAgeMs;
  } catch { return false; }
 }

 static resolveZone(dimensionId, location) {
  const zone = this.rawZone(dimensionId,location);
  return dimensionId==="minecraft:overworld" || dimensionId==="overworld" ? classify(zone,location) : zone;
 }

 static rawZone(dimensionId, location) {
  const sapiRegion = orderedRegions(CONFIG.sapiRegionsKey).find(region => contains(region, dimensionId, location));
  if (sapiRegion) {
   if (sapiRegion.flags?.allowHostileSpawn !== true) return { type: "safe", name: sapiRegion.name || "SAPI 保护区", source: "sapi" };
  }
  const block = { x: Math.floor(location.x), y: location.y, z: Math.floor(location.z) };
  const localZone = orderedRegions(CONFIG.apocalypseZonesKey, APOCALYPSE_PRESET_ZONES)
   .find(zone => contains(zone, dimensionId, presetsByIdentity.has(zone) ? block : location));
  if (localZone) {
   const type = ["safe", "law", "outlaw", "severe"].includes(localZone.type) ? localZone.type : "law";
   return { type, name: localZone.name || (type === "severe" ? "重度感染区" : type === "outlaw" ? "非法制区" : type === "safe" ? "安全区" : "法制区"), source: "apocalypse" };
  }
  if (sapiRegion) {
   const configured = sapiRegion.flags?.zoneType || sapiRegion.zoneType || sapiRegion.type;
   const outlaw = configured === "outlaw" || sapiRegion.flags?.outlaw === true || sapiRegion.flags?.lawless === true;
   return { type: outlaw ? "outlaw" : "law", name: sapiRegion.name || (outlaw ? "非法制区" : "法制区"), source: "sapi" };
  }
  const fallback = sameDimension(dimensionId, "minecraft:overworld")
   ? { type: "severe", name: "重度感染区", source: "default" }
   : { type: "outlaw", name: "非法制荒原", source: "default" };
  let spawn = spawnWarp();
  if (!spawn) {
   try { spawn = { dimension: "minecraft:overworld", ...world.getDefaultSpawnLocation() }; } catch {}
  }
  if (!spawn || !sameDimension(spawn.dimension, dimensionId)) return fallback;
  const dx = Number(location.x) - Number(spawn.x || 0);
  const dz = Number(location.z) - Number(spawn.z || 0);
  if (dx * dx + dz * dz <= CONFIG.fallbackSafeRadius * CONFIG.fallbackSafeRadius) return { type: "safe", name: "主城出生点", source: "spawn" };
  return fallback;
 }

 static isSafeZone(dimensionId, location) {
  return this.resolveZone(dimensionId, location).type === "safe";
 }

 static enqueueSpawn(dimensionId, center, mobKey, count, tags, minDistance = 7, maxDistance = 15, placement = "ground") {
  if (isWeeklyArea(dimensionId, center, placement === "exact" ? 1 : maxDistance)) return false;
  try {
   const raw = world.getDynamicProperty(CONFIG.apocalypseSpawnQueueKey);
   const queue = parseArray(raw);
   queue.push({
    id: `daily_spawn_${Date.now().toString(36)}_${Math.floor(Math.random() * 10000)}`,
    dimension: dimensionId,
    center,
    mobKey,
    count,
    tags,
    minDistance,
    maxDistance,
    placement
   });
   world.setDynamicProperty(CONFIG.apocalypseSpawnQueueKey, JSON.stringify(queue.slice(-50)));
   return true;
  } catch { return false; }
 }

 static spawnFallback(dimension, center, mobKey, count, tags, minDistance = 7, maxDistance = 15) {
  let spawned = 0;
  for (let index = 0; index < count; index++) {
   const angle = Math.random() * Math.PI * 2;
   const radius = minDistance + Math.random() * Math.max(1, maxDistance - minDistance);
   const location = findFallbackGround(dimension, center, angle, radius);
   if (!location || isWeeklyArea(dimension.id, location)) continue;
   try {
    const entity = dimension.spawnEntity(VANILLA_MOBS[mobKey] || VANILLA_MOBS.basic, location);
    for (const tag of tags) entity.addTag(tag);
    entity.addTag("daily_event_entity");
    if (mobKey === "runner") entity.addEffect("speed", 999999, { amplifier: 1, showParticles: false });
    if (mobKey === "heavy") entity.addEffect("resistance", 999999, { amplifier: 1, showParticles: false });
    spawned++;
   } catch {}
  }
  return spawned;
 }

 // A queue acknowledgement cannot prove that a wave exists. Return only tagged entities.
 static spawnEventMobs(dimension, center, mobKey, count, tags, minDistance, maxDistance, tracked) {
  return this.spawnGroundEventMobs(dimension,center,mobKey,count,tags,minDistance,maxDistance,false,tracked);
 }

 static spawnSafeZoneEventMobs(dimension, center, mobKey, count, tags, minDistance, maxDistance, tracked) {
  return this.spawnGroundEventMobs(dimension,center,mobKey,count,tags,minDistance,maxDistance,true,tracked);
 }

 static spawnGroundEventMobs(dimension, center, mobKey, count, tags, minDistance = 7, maxDistance = 16, allowSafe = false, tracked) {
  const isImperial = APOCALYPSE_MOBS[mobKey] === "apoc:imperial_patrol";
  let spawned = 0;
  for (let index = 0; index < count; index++) {
   const angle = Math.random() * Math.PI * 2;
   const radius = minDistance + Math.random() * Math.max(1, maxDistance - minDistance);
   const location = findFallbackGround(dimension, center, angle, radius);
   if (!location || isWeeklyArea(dimension.id, location)) continue;
   const zone = this.resolveZone(dimension.id, location);
   if (!allowSafe && zone.type === "safe") continue;
   const spawnKey = isImperial && (dimension.id !== "minecraft:overworld" || zone.type !== "outlaw")
    ? (mobKey === "imperial_captain" ? "heavy" : "mutant")
    : mobKey;
   let entity = null;
   try { entity = dimension.spawnEntity(APOCALYPSE_MOBS[spawnKey] || APOCALYPSE_MOBS.basic, location); } catch {}
   try { entity ||= dimension.spawnEntity(VANILLA_MOBS[spawnKey] || VANILLA_MOBS.basic, location); } catch {}
   if (!entity) continue;
   try {
    for (const tag of tags) entity.addTag(tag);
    entity.addTag("daily_event_entity");
    if (allowSafe) entity.addTag("daily_allow_safe_zone");
    if (spawnKey === "imperial_captain") entity.addTag("daily_imperial_captain");
    if (String(entity.typeId).startsWith("apoc:")) {
     entity.addTag("apoc_hostile");
     entity.addTag("apoc_director");
    }
    tracked?.set(entity.id,entity);
    spawned++;
   } catch { try { entity.remove(); } catch {} }
  }
  return spawned;
 }

 /**
  * 副本坐标由地图模板人工验证。副本必须立即知道实际生成数量，
  * 因此不经过异步请求队列，直接尝试生成 Apocalypse 实体并以原版实体兜底。
  */
 static spawnDungeonMobs(dimension, center, mobKey, count, tags, armorMaximum = 0, requireApocalypse = false) {
  return this.spawnExact(dimension, center, mobKey, count, [...tags, "daily_event_entity"], true, false, armorMaximum, requireApocalypse);
 }

 /** 最后的确认性补刷：优先直接生成 Apocalypse 实体，避免异步总线丢包导致空阶段。 */
 static forceDungeonMobs(dimension, center, mobKey, count, tags, armorMaximum = 0, requireApocalypse = false) {
  return this.spawnExact(dimension, center, mobKey, count, [...tags, "daily_event_entity"], true, false, armorMaximum, requireApocalypse);
 }

 static spawnDungeonBosses(dimension, center, bossKey, count, tags, armorMaximum = 0) {
  return this.spawnExact(dimension, center, bossKey, count, [...tags, "daily_event_entity"], true, true, armorMaximum);
 }

 static forceDungeonBosses(dimension, center, bossKey, count, tags, armorMaximum = 0) {
  return this.spawnExact(dimension, center, bossKey, count, [...tags, "daily_event_entity"], true, true, armorMaximum);
 }

 static spawnExact(dimension, center, mobKey, count, tags, preferApocalypse, apocalypseBossOnly = false, armorMaximum = null, requireApocalypse = false) {
  let spawned = 0;
  const archive=tags.find(t=>t.startsWith("daily_archive_hp_"));
  const occupied=tags.includes("daily_valley_patrol")||archive?new Set():null;
  for (let index = 0; index < count; index++) {
   const location = occupied ? (patrolSpace(dimension,center,index,occupied) || (archive ? center : null)) : {
    x: Number(center.x) + ((index % 3) - 1) * 0.35,
    y: Number(center.y),
    z: Number(center.z) + (Math.floor(index / 3) % 3) * 0.35
   };
   if (!location || isWeeklyArea(dimension.id, location)) continue;
   let entity = null;
   if (preferApocalypse) {
    const apocalypseId = apocalypseBossOnly ? APOCALYPSE_DUNGEON_BOSSES[mobKey] : (APOCALYPSE_MOBS[mobKey] || APOCALYPSE_MOBS.basic);
    if (apocalypseId) try { entity = dimension.spawnEntity(apocalypseId, location); } catch {}
   }
   if (!apocalypseBossOnly && !requireApocalypse) try { entity ||= dimension.spawnEntity(VANILLA_MOBS[mobKey] || VANILLA_MOBS.basic, location); } catch {}
   if (!entity) continue;
   try {
    for (const tag of tags) entity.addTag(tag);
    if(apocalypseBossOnly && tags.includes("daily_dungeon_enemy")){
     entity.addTag("apoc:regional_knockback_immune");
     entity.addTag("apoc:regional_knockback_native");
     entity.addTag("daily:boss_steady");
     if(tags.includes("daily_valley_infected") && entity.typeId==="apoc:infected_tyrant")entity.triggerEvent("apoc:regional_knockback_immune");
    }
    if (tags.includes("daily_valley_infected") && entity.typeId.startsWith("apoc:infected_")) {
     entity.addTag("apoc_spawn_configured");
     entity.triggerEvent(tags.includes("daily_valley_gate")?"apoc:valley_gate":"apoc:valley_tutorial");
    }
    if(archive){
     entity.addTag("apoc_spawn_configured");
     try {
      const hp=Number(archive.slice("daily_archive_hp_".length));
      entity.triggerEvent("apoc:archive_"+hp);
      system.run(()=>{try{
       const health=entity.getComponent("minecraft:health");
       if(health?.effectiveMax===hp && health.currentValue<hp)health.setCurrentValue(hp);
      }catch{}});
     } catch(error){console.warn("[Archive] health: "+error);}
    }
    if (armorMaximum !== null) {
     const maximum = Math.max(0, Math.min(40, Math.floor(Number(armorMaximum) || 0)));
     entity.addTag(`apoc:armor_max:${maximum}`);
     assignMobArmor(entity, "dungeon", maximum);
    }
    if (String(entity.typeId).startsWith("apoc:") || String(entity.typeId).startsWith("apoc_boss:")) {
     entity.addTag("apoc_hostile");
     entity.addTag("apoc_director");
    }
    const label = tags.find(t=>t.startsWith("archive_name:"))?.slice(13) || DUNGEON_MOB_LABELS[mobKey] || mobKey;
    entity.nameTag = apocalypseBossOnly ? `§4[副本首领] §c${label}` : `§c[副本敌人] §f${label}`;
    entity.nameTagVisible = true;
    if (mobKey === "runner" && !String(entity.typeId).startsWith("apoc:")) entity.addEffect("speed", 999999, { amplifier: 1, showParticles: false });
    if (mobKey === "heavy" && !String(entity.typeId).startsWith("apoc:")) entity.addEffect("resistance", 999999, { amplifier: 1, showParticles: false });
    spawned++;
   } catch {}
  }
  return spawned;
 }

 static getSalesTotal(playerName) {
  try {
   const raw = world.getDynamicProperty(CONFIG.sapiSalesKey);
   const totals = typeof raw === "string" ? JSON.parse(raw) : {};
   return Math.max(0, Math.floor(Number(totals[playerName]) || 0));
  } catch { return 0; }
 }
}
