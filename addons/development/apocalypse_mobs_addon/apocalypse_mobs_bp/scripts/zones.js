import { classify } from "./regionLevels.js";
import { world } from "@minecraft/server";
import { tickPlayers } from "./actorIndex.js";
import { CONFIG } from "./config.js";

function parseArray(raw) {
 try {
  const value = typeof raw === "string" ? JSON.parse(raw) : [];
  return Array.isArray(value) ? value : [];
 } catch {
  return [];
 }
}

function dimensionMatches(a, b) {
 return String(a || "").replace("minecraft:", "") === String(b || "").replace("minecraft:", "");
}

function contains(region, dimensionId, location) {
 return dimensionMatches(region.dimension, dimensionId) &&
  location.x >= region.min.x && (region.id?.startsWith("apoc_zone_plan_") ? Math.floor(location.x) : location.x) <= region.max.x &&
  location.y >= region.min.y && location.y <= region.max.y &&
  location.z >= region.min.z && (region.id?.startsWith("apoc_zone_plan_") ? Math.floor(location.z) : location.z) <= region.max.z;
}

export const PRESET_ZONES = Object.freeze([
 // Derived from 地图规划/主世界地域分布草案.json.
 { id: "apoc_zone_plan_1", name: "快乐101", type: "safe", dimension: "minecraft:overworld", min: { x: 2253, y: -64, z: 1753 }, max: { x: 2730, y: 320, z: 2118 }, priority: 500 },
 { id: "apoc_zone_plan_2", name: "营地", type: "safe", dimension: "minecraft:overworld", min: { x: 1934, y: -64, z: 1244 }, max: { x: 2107, y: 320, z: 1465 }, priority: 500 },
 { id: "apoc_zone_plan_3", name: "离岛", type: "law", dimension: "minecraft:overworld", min: { x: 1537, y: -64, z: 248 }, max: { x: 2535, y: 320, z: 1010 }, priority: 300 },
 { id: "apoc_zone_plan_4", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 1515, y: -64, z: 906 }, max: { x: 2741, y: 320, z: 2132 }, priority: 300 },
 { id: "apoc_zone_plan_5", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 2749, y: -64, z: 1048 }, max: { x: 3055, y: 320, z: 1820 }, priority: 300 },
 { id: "apoc_zone_plan_6", name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", min: { x: 1664, y: -64, z: 2127 }, max: { x: 2756, y: 320, z: 3319 }, priority: 300 },
 { id: "apoc_zone_plan_7", name: "秋日森林", type: "law", dimension: "minecraft:overworld", min: { x: 2751, y: -64, z: 1857 }, max: { x: 3871, y: 320, z: 3313 }, priority: 300 },
 { id: "apoc_zone_plan_8", name: "密斯卡大学", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2267, y: -64, z: 3333 }, max: { x: 2739, y: 320, z: 3881 }, priority: 200 },
 { id: "apoc_zone_plan_9", name: "远星城", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2757, y: -64, z: 3316 }, max: { x: 4251, y: 320, z: 4698 }, priority: 200 },
 { id: "apoc_zone_plan_10", name: "沙石堡", type: "outlaw", dimension: "minecraft:overworld", min: { x: 4, y: -64, z: 502 }, max: { x: 1524, y: 320, z: 2150 }, priority: 200 },
 { id: "apoc_zone_plan_11", name: "茅斯沼泽深腹", type: "outlaw", dimension: "minecraft:overworld", min: { x: 20, y: -64, z: 2146 }, max: { x: 1672, y: 320, z: 3354 }, priority: 200 },
 { id: "apoc_zone_plan_12", name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3072, y: -64, z: 1034 }, max: { x: 4460, y: 320, z: 1862 }, priority: 200 },
 { id: "apoc_zone_plan_13", name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3880, y: -64, z: 1858 }, max: { x: 4324, y: 320, z: 2894 }, priority: 200 },
 { id: "apoc_zone_plan_14", name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2552, y: -64, z: -2 }, max: { x: 4476, y: 320, z: 1022 }, priority: 200 },
 { id: "apoc_zone_plan_15", name: "快乐101", type: "safe", dimension: "minecraft:overworld", min: { x: 2253, y: -64, z: 2119 }, max: { x: 2730, y: 320, z: 2122 }, priority: 150 },
 { id: "apoc_zone_plan_16", name: "离岛", type: "law", dimension: "minecraft:overworld", min: { x: 2536, y: -64, z: 248 }, max: { x: 2543, y: 320, z: 1010 }, priority: 150 },
 { id: "apoc_zone_plan_17", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 2742, y: -64, z: 1048 }, max: { x: 2745, y: 320, z: 1820 }, priority: 150 },
 { id: "apoc_zone_plan_18", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 2746, y: -64, z: 1048 }, max: { x: 2748, y: 320, z: 1820 }, priority: 150 },
 { id: "apoc_zone_plan_19", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 2742, y: -64, z: 1857 }, max: { x: 2746, y: 320, z: 2132 }, priority: 150 },
 { id: "apoc_zone_plan_20", name: "秋日森林", type: "law", dimension: "minecraft:overworld", min: { x: 2747, y: -64, z: 1857 }, max: { x: 2750, y: 320, z: 2132 }, priority: 150 },
 { id: "apoc_zone_plan_21", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 3056, y: -64, z: 1048 }, max: { x: 3063, y: 320, z: 1820 }, priority: 150 },
 { id: "apoc_zone_plan_22", name: "秋日森林", type: "law", dimension: "minecraft:overworld", min: { x: 3872, y: -64, z: 1858 }, max: { x: 3875, y: 320, z: 2894 }, priority: 150 },
 { id: "apoc_zone_plan_23", name: "离岛", type: "law", dimension: "minecraft:overworld", min: { x: 1531, y: -64, z: 502 }, max: { x: 1536, y: 320, z: 1010 }, priority: 150 },
 { id: "apoc_zone_plan_24", name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", min: { x: 2253, y: -64, z: 2123 }, max: { x: 2730, y: 320, z: 2126 }, priority: 150 },
 { id: "apoc_zone_plan_25", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 1515, y: -64, z: 2133 }, max: { x: 1672, y: 320, z: 2139 }, priority: 150 },
 { id: "apoc_zone_plan_26", name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", min: { x: 2267, y: -64, z: 3320 }, max: { x: 2739, y: 320, z: 3326 }, priority: 150 },
 { id: "apoc_zone_plan_27", name: "秋日森林", type: "law", dimension: "minecraft:overworld", min: { x: 2757, y: -64, z: 3314 }, max: { x: 3871, y: 320, z: 3314 }, priority: 150 },
 { id: "apoc_zone_plan_28", name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2544, y: -64, z: 248 }, max: { x: 2551, y: 320, z: 1010 }, priority: 50 },
 { id: "apoc_zone_plan_29", name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3064, y: -64, z: 1048 }, max: { x: 3071, y: 320, z: 1820 }, priority: 50 },
 { id: "apoc_zone_plan_30", name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3876, y: -64, z: 1858 }, max: { x: 3879, y: 320, z: 2894 }, priority: 50 },
 { id: "apoc_zone_plan_31", name: "沙石堡", type: "outlaw", dimension: "minecraft:overworld", min: { x: 1525, y: -64, z: 502 }, max: { x: 1530, y: 320, z: 1010 }, priority: 50 },
 { id: "apoc_zone_plan_32", name: "茅斯沼泽深腹", type: "outlaw", dimension: "minecraft:overworld", min: { x: 1515, y: -64, z: 2140 }, max: { x: 1672, y: 320, z: 2145 }, priority: 50 },
 { id: "apoc_zone_plan_33", name: "密斯卡大学", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2267, y: -64, z: 3327 }, max: { x: 2739, y: 320, z: 3332 }, priority: 50 },
 { id: "apoc_zone_plan_34", name: "远星城", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2757, y: -64, z: 3315 }, max: { x: 3871, y: 320, z: 3315 }, priority: 50 },
 { id: "apoc_zone_plan_35", name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3072, y: -64, z: 1023 }, max: { x: 4460, y: 320, z: 1028 }, priority: 50 },
 { id: "apoc_zone_plan_36", name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3072, y: -64, z: 1029 }, max: { x: 4460, y: 320, z: 1033 }, priority: 50 },
 {
  id: "apoc_zone_dungeon_slots",
  name: "副本隔离区",
  type: "safe",
  dimension: "minecraft:overworld",
  min: { x: 5904, y: 240, z: 976 },
  max: { x: 6831, y: 320, z: 3439 },
  priority: 500
 }
]);

const PLOT_SAFE_TAG_PREFIX = "sapi_plot_safe:";
let plotRoster;
let plots=[];

function containsPlotSafeTag(dimensionId, location) {
 const roster=tickPlayers();
 if(plotRoster!==roster){
  plotRoster=roster;plots=[];
  for(const player of roster){
   try{
    for(const tag of player.getTags()){
     if(!tag.startsWith(PLOT_SAFE_TAG_PREFIX))continue;
     try{const bounds=JSON.parse(tag.slice(PLOT_SAFE_TAG_PREFIX.length));if(bounds)plots.push(bounds);}catch{}
    }
   }catch{}
  }
 }
 const now=Date.now();
 for(const b of plots)if((!b.expires||now<=b.expires)&&dimensionMatches(b.dimension,dimensionId)&&
   location.x>=b.minX&&location.x<=b.maxX&&location.z>=b.minZ&&location.z<=b.maxZ)return true;
 return false;
}

// Dynamic region edits must take effect even within a spawn batch. Key the
// sorted view by the original serialized value; keep menu insertion order.
const regionCache=new Map();
function regions(key,presets=[]){
 const raw=world.getDynamicProperty(key);
 const cached=regionCache.get(key);
 if(cached&&cached.raw===raw)return cached;
 const list=presets.concat(parseArray(raw).filter(r=>r?.id&&r?.min&&r?.max));
 const result={raw,list,priority:list.slice().sort((a,b)=>(b.priority||0)-(a.priority||0))};
 regionCache.set(key,result);
 return result;
}

export class ZoneRegistry {
 static selections = new Map();

 static getLocalZones() {
  return regions(CONFIG.zonesKey,PRESET_ZONES).list.slice();
 }

 static saveLocalZones(zones) {
  try {
   // 过滤掉静态内置区域，仅持久化动态创建的区域
   const dynamicOnly = zones.filter(z => !PRESET_ZONES.some(preset => preset.id === z.id) && !/^apoc_zone_(safe|law)_\d+$/.test(z.id));
   world.setDynamicProperty(CONFIG.zonesKey, JSON.stringify(dynamicOnly.slice(0, 100)));
   return true;
  } catch (error) {
   console.warn(`[Apocalypse][Zones] 保存区域失败: ${error}`);
   return false;
  }
 }

 static getSapiRegions() {
  return regions(CONFIG.sapiRegionsKey).list.slice();
 }

 static getSpawnCenter() {
  const warps = parseArray(world.getDynamicProperty(CONFIG.sapiWarpsKey));
  const spawn = warps.find(warp => warp?.id === "spawn" || warp?.isSpawn);
  if (spawn) return { dimension: spawn.dimension, x: spawn.x, y: spawn.y, z: spawn.z, source: "sapi" };
  try {
   const location = world.getDefaultSpawnLocation();
   return { dimension: CONFIG.overworld, ...location, source: "world" };
  } catch {
   return { dimension: CONFIG.overworld, x: 0, y: 64, z: 0, source: "fallback" };
  }
 }

 static resolve(dimensionId, location) {
  const zone = this.rawZone(dimensionId,location);
  return dimensionId==="minecraft:overworld" || dimensionId==="overworld" ? classify(zone,location) : zone;
 }

 static rawZone(dimensionId, location) {
  if (containsPlotSafeTag(dimensionId, location)) {
   return { type: "safe", name: "领地安全区", source: "plot", data: null };
  }

  const sapi=regions(CONFIG.sapiRegionsKey).priority.find(region=>contains(region,dimensionId,location));
  if (sapi && sapi.flags?.allowHostileSpawn !== true) {
   return { type: "safe", name: sapi.name || "SAPI 保护区", source: "sapi", data: sapi };
  }

  const local=regions(CONFIG.zonesKey,PRESET_ZONES).priority.find(zone=>contains(zone,dimensionId,location));
  if (local) return { type: local.type || "outlaw", name: local.name, source: "apoc", data: local };

  const spawn = this.getSpawnCenter();
  if (dimensionMatches(spawn.dimension, dimensionId)) {
   const dx = location.x - Number(spawn.x || 0);
   const dz = location.z - Number(spawn.z || 0);
   if ((dx * dx + dz * dz) <= CONFIG.fallbackSafeRadius * CONFIG.fallbackSafeRadius) {
    return { type: "safe", name: "主城出生点", source: spawn.source, data: spawn };
   }
  }
  if (dimensionMatches(dimensionId, CONFIG.overworld)) return { type: "severe", name: "重度感染区", source: "default", data: null };
  return { type: "outlaw", name: "非法制荒原", source: "default", data: null };
 }

 static isSafe(dimensionId, location) {
  return this.resolve(dimensionId, location).type === "safe";
 }

 static setPoint(player, key) {
  const selection = this.selections.get(player.id) || {};
  selection[key] = {
   dimension: player.dimension.id,
   x: Math.floor(player.location.x), y: Math.floor(player.location.y), z: Math.floor(player.location.z)
  };
  this.selections.set(player.id, selection);
  return selection[key];
 }

 static create(player, name, type, priority = 200) {
  const selection = this.selections.get(player.id);
  if (!selection?.a || !selection?.b || !dimensionMatches(selection.a.dimension, selection.b.dimension)) return false;
  const min = {}, max = {};
  for (const axis of ["x", "y", "z"]) {
   min[axis] = Math.min(selection.a[axis], selection.b[axis]);
   max[axis] = Math.max(selection.a[axis], selection.b[axis]);
  }
  const zone = {
   id: `apoc_zone_${Date.now().toString(36)}`,
   name: String(name || "新区域").replace(/[\n\r§]/g, "").slice(0, 24),
   type: ["safe", "law", "outlaw", "severe"].includes(type) ? type : "law",
   dimension: selection.a.dimension,
   min, max,
   priority: Math.max(0, Math.min(1000, Number(priority) || 200)),
   createdBy: player.name,
   createdAt: Date.now()
  };
  const zones = this.getLocalZones();
  zones.push(zone);
  const saved = this.saveLocalZones(zones);
  if (saved) this.selections.delete(player.id);
  return saved ? zone : false;
 }

 static remove(id) {
  const zones = this.getLocalZones();
  const next = zones.filter(zone => zone.id !== id);
  return next.length !== zones.length && this.saveLocalZones(next);
 }
}

