import { isWeeklyArea } from "../weekly/isolation.js";
import { world } from "@minecraft/server";
import { CONFIG } from "../config.js";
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
 { name: "安全区 1", type: "safe", dimension: "minecraft:overworld", min: { x: 1949, y: -64, z: 1463 }, max: { x: 3035, y: 320, z: 2469 }, priority: 500 },
 { name: "安全区 2", type: "safe", dimension: "minecraft:overworld", min: { x: 2352, y: -64, z: 1165 }, max: { x: 2585, y: 320, z: 1303 }, priority: 500 },
 { name: "安全区 3", type: "safe", dimension: "minecraft:overworld", min: { x: 1942, y: -64, z: 1273 }, max: { x: 2087, y: 320, z: 1465 }, priority: 500 },
 { name: "法制区 1", type: "law", dimension: "minecraft:overworld", min: { x: 3450, y: -64, z: 2033 }, max: { x: 3869, y: 320, z: 2478 }, priority: 300 },
 { name: "法制区 2", type: "law", dimension: "minecraft:overworld", min: { x: 1687, y: -64, z: 2509 }, max: { x: 2250, y: 320, z: 3127 }, priority: 300 }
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
  const local = [...APOCALYPSE_PRESET_ZONES, ...parseArray(world.getDynamicProperty(CONFIG.apocalypseZonesKey))];
  const localZone = local.filter(zone => zone?.min && zone?.max && contains(zone, dimensionId, location))
   .sort((a, b) => (b.priority || 0) - (a.priority || 0))[0];
  if (localZone) {
   const type = ["safe", "law", "outlaw"].includes(localZone.type) ? localZone.type : "law";
   return { type, name: localZone.name || (type === "outlaw" ? "非法制区" : type === "safe" ? "安全区" : "法制区"), source: "apocalypse" };
  }
  const sapi = parseArray(world.getDynamicProperty(CONFIG.sapiRegionsKey));
  const sapiRegion = sapi.filter(region => region?.min && region?.max && contains(region, dimensionId, location))
   .sort((a, b) => (b.priority || 0) - (a.priority || 0))[0];
  if (sapiRegion) {
   if (sapiRegion.flags?.allowHostileSpawn !== true) return { type: "safe", name: sapiRegion.name || "SAPI 保护区", source: "sapi" };
   const configured = sapiRegion.flags?.zoneType || sapiRegion.zoneType || sapiRegion.type;
   const outlaw = configured === "outlaw" || sapiRegion.flags?.outlaw === true || sapiRegion.flags?.lawless === true;
   return { type: outlaw ? "outlaw" : "law", name: sapiRegion.name || (outlaw ? "非法制区" : "法制区"), source: "sapi" };
  }
  let spawn = parseArray(world.getDynamicProperty(CONFIG.sapiWarpsKey)).find(warp => warp?.id === "spawn" || warp?.isSpawn);
  if (!spawn) {
   try { spawn = { dimension: "minecraft:overworld", ...world.getDefaultSpawnLocation() }; } catch {}
  }
  if (!spawn || !sameDimension(spawn.dimension, dimensionId)) return { type: "outlaw", name: "非法制荒原", source: "default" };
  const dx = Number(location.x) - Number(spawn.x || 0);
  const dz = Number(location.z) - Number(spawn.z || 0);
  if (dx * dx + dz * dz <= CONFIG.fallbackSafeRadius * CONFIG.fallbackSafeRadius) return { type: "safe", name: "主城出生点", source: "spawn" };
  return { type: "outlaw", name: "非法制荒原", source: "default" };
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

 static spawnEventMobs(dimension, center, mobKey, count, tags, minDistance, maxDistance) {
  if (isWeeklyArea(dimension.id, center, maxDistance ?? 15)) return 0;
  if (APOCALYPSE_MOBS[mobKey] === "apoc:imperial_patrol")
   return this.spawnGroundEventMobs(dimension,center,mobKey,count,tags,minDistance,maxDistance,false);
  if (this.isApocalypseAvailable() && this.enqueueSpawn(dimension.id, center, mobKey, count, [...tags, "daily_event_entity"], minDistance, maxDistance)) return count;
  return this.spawnFallback(dimension, center, mobKey, count, tags, minDistance, maxDistance);
 }

 static spawnSafeZoneEventMobs(dimension, center, mobKey, count, tags, minDistance, maxDistance) {
  return this.spawnGroundEventMobs(dimension,center,mobKey,count,tags,minDistance,maxDistance,true);
 }

 static spawnGroundEventMobs(dimension, center, mobKey, count, tags, minDistance = 7, maxDistance = 16, allowSafe = false) {
  let spawned = 0;
  for (let index = 0; index < count; index++) {
   const angle = Math.random() * Math.PI * 2;
   const radius = minDistance + Math.random() * Math.max(1, maxDistance - minDistance);
   const location = findFallbackGround(dimension, center, angle, radius);
   if (!location || isWeeklyArea(dimension.id, location)) continue;
   if (!allowSafe && this.isSafeZone(dimension.id,location)) continue;
   let entity = null;
   try { entity = dimension.spawnEntity(APOCALYPSE_MOBS[mobKey] || APOCALYPSE_MOBS.basic, location); } catch {}
   try { entity ||= dimension.spawnEntity(VANILLA_MOBS[mobKey] || VANILLA_MOBS.basic, location); } catch {}
   if (!entity) continue;
   try {
    for (const tag of tags) entity.addTag(tag);
    entity.addTag("daily_event_entity");
    if (allowSafe) entity.addTag("daily_allow_safe_zone");
    if (mobKey === "imperial_captain") entity.addTag("daily_imperial_captain");
    if (String(entity.typeId).startsWith("apoc:")) {
     entity.addTag("apoc_hostile");
     entity.addTag("apoc_director");
    }
    spawned++;
   } catch {}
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
  for (let index = 0; index < count; index++) {
   const location = {
    x: Number(center.x) + ((index % 3) - 1) * 0.35,
    y: Number(center.y),
    z: Number(center.z) + (Math.floor(index / 3) % 3) * 0.35
   };
   if (isWeeklyArea(dimension.id, location)) continue;
   let entity = null;
   if (preferApocalypse) {
    const apocalypseId = apocalypseBossOnly ? APOCALYPSE_DUNGEON_BOSSES[mobKey] : (APOCALYPSE_MOBS[mobKey] || APOCALYPSE_MOBS.basic);
    if (apocalypseId) try { entity = dimension.spawnEntity(apocalypseId, location); } catch {}
   }
   if (!apocalypseBossOnly && !requireApocalypse) try { entity ||= dimension.spawnEntity(VANILLA_MOBS[mobKey] || VANILLA_MOBS.basic, location); } catch {}
   if (!entity) continue;
   try {
    for (const tag of tags) entity.addTag(tag);
    if (armorMaximum !== null) {
     const maximum = Math.max(0, Math.min(40, Math.floor(Number(armorMaximum) || 0)));
     entity.addTag(`apoc:armor_max:${maximum}`);
     assignMobArmor(entity, "dungeon", maximum);
    }
    if (String(entity.typeId).startsWith("apoc:") || String(entity.typeId).startsWith("apoc_boss:")) {
     entity.addTag("apoc_hostile");
     entity.addTag("apoc_director");
    }
    const label = DUNGEON_MOB_LABELS[mobKey] || mobKey;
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
