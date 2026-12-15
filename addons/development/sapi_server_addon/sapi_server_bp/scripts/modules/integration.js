import { onlinePlayers } from "../runtime/online.js";
import { allowOrdinaryAction, isExtractionLocked, isWeeklyLocked, isMatchLocked } from "./match_access.js";
import { world, system } from "@minecraft/server";
import { PlotSafeZone } from "./plot_safe_zone.js";
import { RegionManager } from "./region.js";

function playerUsable(player) {
 try { return typeof player?.isValid === "function" ? player.isValid() : !!player?.isValid; }
 catch { return false; }
}

const SERVER_HEARTBEAT = "interop:sapi_server_heartbeat";
const LOTM_HEARTBEAT = "interop:lotm_heartbeat";
const DAILY_EVENTS_HEARTBEAT = "interop:daily_events_heartbeat";
const DAILY_SALES_KEY = "interop:daily_sales:v1";
const APOCALYPSE_HEARTBEAT = "apoc:heartbeat";
const EXTRACTION_HEARTBEAT = "interop:apoc_extraction_heartbeat";
const EXTRACTION_ACK = "interop:apoc_extraction_ack";
const EXTRACTION_MENU_REQUEST = "interop:apoc_extraction_menu_request:v1";
const APOCALYPSE_ZONES_KEY = "apoc:zones:v1";
const SAPI_WARPS_KEY = "sapi:server:warps:v1";
const HEARTBEAT_MAX_AGE_MS = 15000;

// Read-only health probes are protocol traffic, not player menu actions. In
// particular, this probe can run while its carrier
// player is fighting. Do not route it through a user-facing operation denial.
function lockIndependentEvent(player, eventId) {
 return String(eventId).startsWith("pvp:") || eventId === "daily:weekly" || eventId === "sapi:daily_probe" ||
  (eventId === "extract:menu" && isExtractionLocked(player) && !player?.hasTag("extract:admission")) ||
  ((eventId === "drone:open_hangar" || eventId === "vehicle:open_garage") && isExtractionLocked(player) && !isMatchLocked(player)) ||
  (eventId === "drone:open_hangar" && isWeeklyLocked(player) && !isMatchLocked(player));
}
const APOCALYPSE_FALLBACK_SAFE_RADIUS = 64;

const APOCALYPSE_PRESET_ZONES = Object.freeze([
 // Derived from 地图规划/主世界地域分布草案.json.
 { name: "快乐101", type: "safe", dimension: "minecraft:overworld", minX: 2253, minZ: 1753, maxX: 2730, maxZ: 2118, priority: 500 },
 { name: "营地", type: "safe", dimension: "minecraft:overworld", minX: 1934, minZ: 1244, maxX: 2107, maxZ: 1465, priority: 500 },
 { name: "离岛", type: "law", dimension: "minecraft:overworld", minX: 1537, minZ: 248, maxX: 2535, maxZ: 1010, priority: 300 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 1515, minZ: 906, maxX: 2741, maxZ: 2132, priority: 300 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 2749, minZ: 1048, maxX: 3055, maxZ: 1820, priority: 300 },
 { name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", minX: 1664, minZ: 2127, maxX: 2756, maxZ: 3319, priority: 300 },
 { name: "秋日森林", type: "law", dimension: "minecraft:overworld", minX: 2751, minZ: 1857, maxX: 3871, maxZ: 3313, priority: 300 },
 { name: "密斯卡大学", type: "outlaw", dimension: "minecraft:overworld", minX: 2267, minZ: 3333, maxX: 2739, maxZ: 3881, priority: 200 },
 { name: "远星城", type: "outlaw", dimension: "minecraft:overworld", minX: 2757, minZ: 3316, maxX: 4251, maxZ: 4698, priority: 200 },
 { name: "沙石堡", type: "outlaw", dimension: "minecraft:overworld", minX: 4, minZ: 502, maxX: 1524, maxZ: 2150, priority: 200 },
 { name: "茅斯沼泽深腹", type: "outlaw", dimension: "minecraft:overworld", minX: 20, minZ: 2146, maxX: 1672, maxZ: 3354, priority: 200 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", minX: 3072, minZ: 1034, maxX: 4460, maxZ: 1862, priority: 200 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", minX: 3880, minZ: 1858, maxX: 4324, maxZ: 2894, priority: 200 },
 { name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", minX: 2552, minZ: -2, maxX: 4476, maxZ: 1022, priority: 200 },
 { name: "快乐101", type: "safe", dimension: "minecraft:overworld", minX: 2253, minZ: 2119, maxX: 2730, maxZ: 2122, priority: 150 },
 { name: "离岛", type: "law", dimension: "minecraft:overworld", minX: 2536, minZ: 248, maxX: 2543, maxZ: 1010, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 2742, minZ: 1048, maxX: 2745, maxZ: 1820, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 2746, minZ: 1048, maxX: 2748, maxZ: 1820, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 2742, minZ: 1857, maxX: 2746, maxZ: 2132, priority: 150 },
 { name: "秋日森林", type: "law", dimension: "minecraft:overworld", minX: 2747, minZ: 1857, maxX: 2750, maxZ: 2132, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 3056, minZ: 1048, maxX: 3063, maxZ: 1820, priority: 150 },
 { name: "秋日森林", type: "law", dimension: "minecraft:overworld", minX: 3872, minZ: 1858, maxX: 3875, maxZ: 2894, priority: 150 },
 { name: "离岛", type: "law", dimension: "minecraft:overworld", minX: 1531, minZ: 502, maxX: 1536, maxZ: 1010, priority: 150 },
 { name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", minX: 2253, minZ: 2123, maxX: 2730, maxZ: 2126, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 1515, minZ: 2133, maxX: 1672, maxZ: 2139, priority: 150 },
 { name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", minX: 2267, minZ: 3320, maxX: 2739, maxZ: 3326, priority: 150 },
 { name: "秋日森林", type: "law", dimension: "minecraft:overworld", minX: 2757, minZ: 3314, maxX: 3871, maxZ: 3314, priority: 150 },
 { name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", minX: 2544, minZ: 248, maxX: 2551, maxZ: 1010, priority: 50 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", minX: 3064, minZ: 1048, maxX: 3071, maxZ: 1820, priority: 50 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", minX: 3876, minZ: 1858, maxX: 3879, maxZ: 2894, priority: 50 },
 { name: "沙石堡", type: "outlaw", dimension: "minecraft:overworld", minX: 1525, minZ: 502, maxX: 1530, maxZ: 1010, priority: 50 },
 { name: "茅斯沼泽深腹", type: "outlaw", dimension: "minecraft:overworld", minX: 1515, minZ: 2140, maxX: 1672, maxZ: 2145, priority: 50 },
 { name: "密斯卡大学", type: "outlaw", dimension: "minecraft:overworld", minX: 2267, minZ: 3327, maxX: 2739, maxZ: 3332, priority: 50 },
 { name: "远星城", type: "outlaw", dimension: "minecraft:overworld", minX: 2757, minZ: 3315, maxX: 3871, maxZ: 3315, priority: 50 },
 { name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", minX: 3072, minZ: 1023, maxX: 4460, maxZ: 1028, priority: 50 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", minX: 3072, minZ: 1029, maxX: 4460, maxZ: 1033, priority: 50 },
 { name: "副本隔离区", type: "safe", dimension: "minecraft:overworld", minX: 5904, maxX: 6831, minZ: 976, maxZ: 3439, minY: 240, priority: 500 },
]);

function parseArray(raw) {
 try {
  const value = typeof raw === "string" ? JSON.parse(raw) : [];
  return Array.isArray(value) ? value : [];
 } catch {
  return [];
 }
}

const _worldArrayCache = new Map();
function readWorldArray(key) {
 try {
  const now = system.currentTick;
  const cached = _worldArrayCache.get(key);
  if (cached && now < cached.exp) return cached.data;
  const data = parseArray(world.getDynamicProperty(key));
  _worldArrayCache.set(key, { data, exp: now + 60 });
  return data;
 } catch {
  return [];
 }
}

function normalizeDimension(value) {
 return String(value || "").replace("minecraft:", "");
}

function rectanglesOverlap(a, b) {
 return a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ;
}

/** 独立 Add-on 之间不使用源码导入，只通过心跳、动态属性与 scriptevent 联动。 */
export class Integration {
 static pendingExtractionRequests = new Map();
 static pendingDailyProbes = new Map();
 static dailyEventsPongAt = 0;
 static _zoneCache = new Map();

 static invalidateZoneCache() {
  this._zoneCache.clear();
  _worldArrayCache.clear();
 }

 static readHeartbeat(key) {
  try {
   return Number(world.getDynamicProperty(key) || 0);
  } catch {
   return 0;
  }
 }

 static isAlive(key) {
  const heartbeat = this.readHeartbeat(key);
  return heartbeat > 0 && Date.now() - heartbeat <= HEARTBEAT_MAX_AGE_MS;
 }

 static isServerAvailable() {
  return this.isAlive(SERVER_HEARTBEAT);
 }

 static isLotmAvailable() {
  return this.isAlive(LOTM_HEARTBEAT);
 }

 static isDailyEventsAvailable() {
  // Dynamic Properties may be scoped to the behavior pack UUID on some
  // Bedrock builds. Prefer an explicit cross-pack ping/pong and retain
  // the old heartbeat only as a compatibility fallback.
  return Date.now() - this.dailyEventsPongAt <= HEARTBEAT_MAX_AGE_MS || this.isAlive(DAILY_EVENTS_HEARTBEAT);
 }

 static isApocalypseAvailable() {
  // Apocalypse 每 10 秒刷新一次心跳，额外留出一轮调度余量。
  const heartbeat = this.readHeartbeat(APOCALYPSE_HEARTBEAT);
  return heartbeat > 0 && Date.now() - heartbeat <= 30000;
 }

 static isExtractionAvailable() {
  return this.isAlive(EXTRACTION_HEARTBEAT);
 }

 /**
  * 判断整个 16x16 地皮区块是否与 Apocalypse 安全区相交。
  * 包含内置安全区、管理员动态安全区和主城出生点 64 格保险范围。
  */
 static isApocalypseSafeChunk(dimensionId, chunkX, chunkZ) {
  const dimension = normalizeDimension(dimensionId);
  const chunk = {
   minX: Math.floor(Number(chunkX)) * 16,
   maxX: Math.floor(Number(chunkX)) * 16 + 15,
   minZ: Math.floor(Number(chunkZ)) * 16,
   maxZ: Math.floor(Number(chunkZ)) * 16 + 15,
  };
  if (![chunk.minX, chunk.maxX, chunk.minZ, chunk.maxZ].every(Number.isFinite)) return true;

  const presetOverlap = APOCALYPSE_PRESET_ZONES.filter(z => z.type === "safe").some(zone =>
   normalizeDimension(zone.dimension) === dimension && rectanglesOverlap(chunk, zone)
  );
  if (presetOverlap) return true;

  const dynamicZones = readWorldArray(APOCALYPSE_ZONES_KEY);
  const dynamicOverlap = dynamicZones.some(zone => {
   if (zone?.type !== "safe" || !zone.min || !zone.max) return false;
   if (normalizeDimension(zone.dimension) !== dimension) return false;
   const bounds = {
    minX: Number(zone.min.x), maxX: Number(zone.max.x),
    minZ: Number(zone.min.z), maxZ: Number(zone.max.z),
   };
   if (![bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ].every(Number.isFinite)) return false;
   return rectanglesOverlap(chunk, bounds);
  });
  if (dynamicOverlap) return true;

  const warps = readWorldArray(SAPI_WARPS_KEY);
  const spawnWarp = warps.find(warp => warp?.id === "spawn" || warp?.isSpawn);
  let spawn;
  if (spawnWarp) {
   spawn = {
    dimension: spawnWarp.dimension,
    x: Number(spawnWarp.x),
    z: Number(spawnWarp.z),
   };
  } else {
   try {
    const location = world.getDefaultSpawnLocation();
    spawn = { dimension: "minecraft:overworld", x: Number(location.x), z: Number(location.z) };
   } catch {
    spawn = { dimension: "minecraft:overworld", x: 2423.49, z: 2019.55 };
   }
  }
  if (normalizeDimension(spawn.dimension) !== dimension || !Number.isFinite(spawn.x) || !Number.isFinite(spawn.z)) return false;

  // 圆形安全区与矩形区块的最近点距离。
  const nearestX = Math.max(chunk.minX, Math.min(spawn.x, chunk.maxX));
  const nearestZ = Math.max(chunk.minZ, Math.min(spawn.z, chunk.maxZ));
  const dx = nearestX - spawn.x;
  const dz = nearestZ - spawn.z;
  return dx * dx + dz * dz <= APOCALYPSE_FALLBACK_SAFE_RADIUS * APOCALYPSE_FALLBACK_SAFE_RADIUS;
 }

 /**
  * 解析玩家当前位置所属的末日/服务器区域类型与名称
  * @param {string} dimensionId 
  * @param {{x: number, y: number, z: number}} location 
  * @returns {{type: string, name: string, color: string}}
  */
 static resolveCurrentZone(dimensionId, location) {
  const dim = normalizeDimension(dimensionId);
  const pt = { x: Number(location.x), y: Number(location.y), z: Number(location.z) };
  const now = system.currentTick;
  const cacheKey = `${dim}:${Math.floor(pt.x)}:${Math.floor(pt.y / 16)}:${Math.floor(pt.z)}`;
  const cached = this._zoneCache.get(cacheKey);
  if (cached && now < cached.exp) return cached.zone;

  const zone = this._computeCurrentZone(dim, pt);
  if (this._zoneCache.size > 1024) this._zoneCache.clear();
  this._zoneCache.set(cacheKey, { zone, exp: now + 60 });
  return zone;
 }

 static _computeCurrentZone(dim, pt) {

  if (PlotSafeZone.find(dim, pt)) return { type: "safe", name: "地皮周边安全区", color: "§a", source: "plot" };

  // 0. 检查 SAPI 管理员保护区
  try {
   const sapiRegion = RegionManager.getRegionAt(dim, pt);
   if (sapiRegion && (sapiRegion.flags?.allowHostileSpawn === false || sapiRegion.flags?.allowPvp === false)) {
    return { type: "safe", name: sapiRegion.name || "SAPI 保护区", color: "§a", source: "sapi_region" };
   }
  } catch {}

  const dynamicZones = readWorldArray(APOCALYPSE_ZONES_KEY);
  const dynamicSafe = dynamicZones.find(z => z.type === "safe" && normalizeDimension(z.dimension) === dim &&
   z.min && z.max && pt.x >= z.min.x && pt.x <= z.max.x && pt.y >= z.min.y && pt.y <= z.max.y && pt.z >= z.min.z && pt.z <= z.max.z);
  if (dynamicSafe) return { type: "safe", name: dynamicSafe.name || "末日区域", color: "§a" };

  // 1. 检查预设区域
  const preset = APOCALYPSE_PRESET_ZONES.find(z =>
   normalizeDimension(z.dimension) === dim &&
   (z.minY===undefined || pt.y>=z.minY) && pt.x >= z.minX && Math.floor(pt.x) <= z.maxX &&
   pt.z >= z.minZ && Math.floor(pt.z) <= z.maxZ
  );
  if (preset) {
   if (preset.type === "safe") return { type: "safe", name: preset.name, color: "§a" };
   if (preset.type === "law") return { type: "law", name: preset.name, color: "§e" };
   return { type: preset.type, name: preset.name, color: "§6" };
  }

  // 2. 检查动态末日区域
  const dyn = dynamicZones.find(z =>
   normalizeDimension(z.dimension) === dim &&
   z.min && z.max &&
   pt.x >= Number(z.min.x) && pt.x <= Number(z.max.x) &&
   pt.y >= Number(z.min.y) && pt.y <= Number(z.max.y) &&
   pt.z >= Number(z.min.z) && pt.z <= Number(z.max.z)
  );
  if (dyn) {
   const color = dyn.type === "safe" ? "§a" : dyn.type === "law" ? "§e" : "§c";
   return { type: dyn.type || "outlaw", name: dyn.name || "末日区域", color };
  }

  // 3. 检查出生点主城安全区
  const warps = readWorldArray(SAPI_WARPS_KEY);
  const spawnWarp = warps.find(warp => warp?.id === "spawn" || warp?.isSpawn);
  let spawn = { dimension: "minecraft:overworld", x: 2423.49, z: 2019.55 };
  if (spawnWarp) {
   spawn = { dimension: spawnWarp.dimension, x: Number(spawnWarp.x), z: Number(spawnWarp.z) };
  } else {
   try {
    const loc = world.getDefaultSpawnLocation();
    spawn = { dimension: "minecraft:overworld", x: Number(loc.x), z: Number(loc.z) };
   } catch {}
  }
  if (normalizeDimension(spawn.dimension) === dim) {
   const dx = pt.x - spawn.x;
   const dz = pt.z - spawn.z;
   if (dx * dx + dz * dz <= APOCALYPSE_FALLBACK_SAFE_RADIUS * APOCALYPSE_FALLBACK_SAFE_RADIUS) {
    return { type: "safe", name: "主城保护区", color: "§a" };
   }
  }

  if (dim === normalizeDimension("minecraft:overworld")) return { type: "severe", name: "重度感染区", color: "§4" };
  return { type: "outlaw", name: "非法制荒原", color: "§c" };
 }

 /** Conservative movement allowance around proof endpoints. Distance to every
  * potentially relevant boundary is a lower bound, never an optimistic radius.
  * Uses the same resolver data as segmentCrossesSafeZone. */
 static safeMovementMargin(dimensionId, points, regions = []) {
  const dim=normalizeDimension(dimensionId);let margin=0.5;
  if(!Array.isArray(points)||!points.length)return 0;
  const plane=(point,axis,value)=>{if(Number.isFinite(value))margin=Math.min(margin,Math.abs(point[axis]-value));};
  const dynamic=readWorldArray(APOCALYPSE_ZONES_KEY);
  const spawnWarp=readWorldArray(SAPI_WARPS_KEY).find(w=>w?.id==='spawn'||w?.isSpawn);
  let spawn={dimension:'minecraft:overworld',x:2423.49,z:2019.55};
  if(spawnWarp)spawn={dimension:spawnWarp.dimension,x:Number(spawnWarp.x),z:Number(spawnWarp.z)};
  else try{const p=world.getDefaultSpawnLocation();spawn={dimension:'minecraft:overworld',x:Number(p.x),z:Number(p.z)};}catch{}
  for(const point of points){
   if(!['x','y','z'].every(a=>Number.isFinite(point?.[a])))return 0;
   for(const r of regions){if(!r.min||!r.max)return 0;for(const a of ['x','y','z']){plane(point,a,r.min[a]);plane(point,a,r.max[a]);}}
   for(const z of APOCALYPSE_PRESET_ZONES.filter(z=>normalizeDimension(z.dimension)===dim)){
    plane(point,'x',z.minX);plane(point,'x',z.maxX);plane(point,'z',z.minZ);plane(point,'z',z.maxZ);
   }
   for(const z of dynamic.filter(z=>normalizeDimension(z?.dimension)===dim)){
    if(!z?.min||!z?.max)continue;for(const a of ['x','y','z']){plane(point,a,Number(z.min[a]));plane(point,a,Number(z.max[a]));}
   }
   if(normalizeDimension(spawn.dimension)===dim)margin=Math.min(margin,Math.abs(Math.hypot(point.x-spawn.x,point.z-spawn.z)-APOCALYPSE_FALLBACK_SAFE_RADIUS));
   // Only claims capable of intersecting the endpoint's half-block movement
   // ball matter. PlotSafeZone uses floor coordinates, so max edge is +1.
   for(let cx=Math.ceil((Math.floor(point.x-0.5)-45)/16);cx<=Math.floor((Math.floor(point.x+0.5)+30)/16);cx++){
    for(let cz=Math.ceil((Math.floor(point.z-0.5)-45)/16);cz<=Math.floor((Math.floor(point.z+0.5)+30)/16);cz++){
     try{const raw=world.getDynamicProperty(`plt_${dim}_${cx}_${cz}`);if(typeof raw!=='string')continue;const plot=JSON.parse(raw);
      if(!plot?.ownerId||plot.chunkX!==cx||plot.chunkZ!==cz||normalizeDimension(plot.dimension)!==dim)continue;
      plane(point,'x',cx*16-30);plane(point,'x',cx*16+46);plane(point,'z',cz*16-30);plane(point,'z',cz*16+46);
     }catch{return 0;}
    }
   }
  }
  // Stay strictly inside the same boundary cell, even under float round-off.
  return Math.max(0,margin-0.0001);
 }

 /** Exact segment safety query. Partition at every resolver boundary, including
  * integer claim columns and spawn-circle roots; thin regions cannot be skipped. */
 static segmentCrossesSafeZone(dimensionId, start, end) {
  if (!['x','y','z'].every(a => Number.isFinite(start?.[a]) && Number.isFinite(end?.[a]))) return true;
  const delta = {x:end.x-start.x,y:end.y-start.y,z:end.z-start.z};
  if (Math.hypot(delta.x,delta.y,delta.z) > 100) return true;
  const cuts = [0,1], add = t => { if (Number.isFinite(t) && t>0 && t<1) cuts.push(t); };
  const plane = (axis, value) => { if (delta[axis]) add((value-start[axis])/delta[axis]); };
  // PlotSafeZone resolves floor(x/z). Each open interval stays in one column.
  for (const axis of ['x','z']) {
   for(let n=Math.ceil(Math.min(start[axis],end[axis]));n<=Math.floor(Math.max(start[axis],end[axis]));n++) plane(axis,n);
  }
  for (const z of APOCALYPSE_PRESET_ZONES) {
   plane('x',z.minX);plane('x',z.maxX);plane('z',z.minZ);plane('z',z.maxZ);
  }
  for (const z of readWorldArray(APOCALYPSE_ZONES_KEY)) {
   if (!z?.min || !z?.max) continue;
   for(const axis of ['x','y','z']) { plane(axis,Number(z.min[axis]));plane(axis,Number(z.max[axis])); }
  }
  const spawnWarp=readWorldArray(SAPI_WARPS_KEY).find(w=>w?.id==='spawn'||w?.isSpawn);
  let spawn={dimension:'minecraft:overworld',x:2423.49,z:2019.55};
  if(spawnWarp)spawn={dimension:spawnWarp.dimension,x:Number(spawnWarp.x),z:Number(spawnWarp.z)};
  else try{const p=world.getDefaultSpawnLocation();spawn={dimension:'minecraft:overworld',x:Number(p.x),z:Number(p.z)};}catch{}
  if(normalizeDimension(spawn.dimension)===normalizeDimension(dimensionId)){
   const x=start.x-spawn.x,z=start.z-spawn.z,a=delta.x**2+delta.z**2,b=2*(x*delta.x+z*delta.z),c=x*x+z*z-APOCALYPSE_FALLBACK_SAFE_RADIUS**2;
   const disc=b*b-4*a*c;
   if(a>0&&disc>=0){add((-b-Math.sqrt(disc))/(2*a));add((-b+Math.sqrt(disc))/(2*a));}
  }
  cuts.sort((a,b)=>a-b);
  const checks=[...cuts];for(let i=1;i<cuts.length;i++)checks.push((cuts[i-1]+cuts[i])/2);
  return checks.some(t=>this.resolveCurrentZone(dimensionId,{x:start.x+delta.x*t,y:start.y+delta.y*t,z:start.z+delta.z*t}).type==='safe');
 }

 /** 累计成交额桥接：日常 Add-on 只读取差值，不介入 SAPI 交易。 */
 static recordDailySale(playerName, amount) {
  const value = Math.max(0, Math.floor(Number(amount) || 0));
  if (!playerName || !value) return;
  try {
   const raw = world.getDynamicProperty(DAILY_SALES_KEY);
   const totals = typeof raw === "string" ? JSON.parse(raw) : {};
   totals[playerName] = Math.max(0, Math.floor(Number(totals[playerName]) || 0)) + value;
   world.setDynamicProperty(DAILY_SALES_KEY, JSON.stringify(totals));
  } catch (error) {
   console.warn(`[Integration] Failed to record daily sale: ${error}`);
  }
 }

 static startServerHeartbeat() {
  this.probeCarrier = onlinePlayers()[0];
  this.queueDailyProbe();
  this.startHeartbeat(SERVER_HEARTBEAT);
 }

 static queueDailyProbe(player) {
  if (player && (!this.probeCarrier || this.probeCarrier.id === player.id)) this.probeCarrier = player;
  if (!this.probeCarrier || this.probeQueued) return;
  this.probeQueued = true;
  system.runTimeout(() => {
   this.probeQueued = false;
   if (this.probeCarrier && Date.now() - this.dailyEventsPongAt >= 4000) this.probeDailyEvents(this.probeCarrier);
  }, 20);
 }

 static playerLeft(id) {
  this.pendingExtractionRequests.delete(id);
  if (this.probeCarrier?.id === id) {
   this.probeCarrier = undefined;
   system.run(() => {
    this.probeCarrier ??= onlinePlayers().find(p => p.id !== id);
    this.queueDailyProbe();
   });
  }
 }

 static probeDailyEvents(player) {
  if (!player) return false;
  const nonce = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  this.pendingDailyProbes.set(nonce, Date.now() + 10000);
  for (const [key, expiresAt] of this.pendingDailyProbes) {
   if (expiresAt < Date.now()) this.pendingDailyProbes.delete(key);
  }
  return this.send(player, "sapi:daily_probe", nonce);
 }

 static receiveDailyPong(message) {
  const nonce = String(message || "").trim();
  if (!nonce || !this.pendingDailyProbes.has(nonce)) return false;
  this.pendingDailyProbes.delete(nonce);
  this.dailyEventsPongAt = Date.now();
  return true;
 }

 static startLotmHeartbeat() {
  this.startHeartbeat(LOTM_HEARTBEAT);
 }

 static startHeartbeat(key) {
  const beat = () => {
   try { world.setDynamicProperty(key, Date.now()); } catch {}
   if (key === SERVER_HEARTBEAT && this.probeCarrier && !this.probeQueued) {
    if (!playerUsable(this.probeCarrier)) this.probeCarrier = onlinePlayers()[0];
    if (this.probeCarrier && Date.now() - this.dailyEventsPongAt >= 4000) this.probeDailyEvents(this.probeCarrier);
   }
  };
  beat();
  system.runInterval(beat, 100);
 }

 static send(player, eventId, message = "") {
  if (!lockIndependentEvent(player, eventId) && !allowOrdinaryAction(player)) return false;
  try {
   // 等上一张服务器表单彻底关闭后再触发另一个 Addon 的 UI，
   // 避免 Bedrock 返回 UserBusy 后静默吞掉目标菜单。
   system.runTimeout(() => {
    try {
     // runCommand 触发的 scriptevent 在部分 Bedrock 版本中会被标为
     // Server 来源，目标 Add-on 收不到 sourceEntity。把玩家名放入
     // 联动信封，目标包可在多人服务器中准确找回发起者。
     const envelope = `__sapi_player__=${encodeURIComponent(player.name)}&data=${encodeURIComponent(String(message || ""))}`;
     if (!lockIndependentEvent(player, eventId) && !allowOrdinaryAction(player)) return false;
     player.runCommand(`scriptevent ${eventId} ${envelope}`);
    } catch (error) {
     console.warn(`[Integration] Failed to send ${eventId}: ${error}`);
     if (eventId !== "sapi:daily_probe") try { player.sendMessage("§c联动菜单打开失败，请确认目标 Addon 已启用。"); } catch {}
    }
   }, 3);
   return true;
  } catch {
   return false;
  }
 }

 static receiveExtractionAck(source,message) {
  try{
   const values = JSON.parse(message.startsWith("v1:") ? decodeURIComponent(message.slice(3)) : message);
   if (!Array.isArray(values) || values.length !== 2) return;
   const [id,request] = values;
   if(typeof id!=="string"||!Number.isSafeInteger(request)||this.pendingExtractionRequests.get(id)!==request)return;
   if(source&&(source.typeId!=="minecraft:player"||source.id!==id))return;
   this.pendingExtractionRequests.delete(id);
   const player=source||world.getEntity(id);
   if(player?.typeId==="minecraft:player"){
    player.setDynamicProperty(EXTRACTION_ACK,request);
    player.setDynamicProperty(EXTRACTION_MENU_REQUEST,undefined);
   }
  }catch{}
 }

 static openExtractionMenu(player) {
  if (!allowOrdinaryAction(player)) return;
  const pending = this.pendingExtractionRequests.get(player.id);
  if (pending) {
   try {
    if (Number(player.getDynamicProperty(EXTRACTION_ACK) || 0) !== pending) {
     player.sendMessage("§e摸金都市仍在初始化，请稍候，不要重复点击入口。");
     return;
    }
   } catch {}
   this.pendingExtractionRequests.delete(player.id);
  }
  const requestId = Date.now();
  const id=player.id;
  this.pendingExtractionRequests.set(player.id, requestId);
  try { player.setDynamicProperty(EXTRACTION_ACK, 0); } catch {}
  try { player.setDynamicProperty(EXTRACTION_MENU_REQUEST, requestId); } catch {}
  try { player.sendMessage("§e正在连接摸金都市。首次建城用时较长，进度会在聊天栏更新。"); } catch {}
  this.send(player, "extract:menu", String(requestId));
  const check = elapsedTicks => {
   if(this.pendingExtractionRequests.get(id)!==requestId)return;
   try {
    if (Number(player.getDynamicProperty(EXTRACTION_ACK) || 0) === requestId) {
     this.pendingExtractionRequests.delete(player.id);
     return;
    }
    if (elapsedTicks === 60) player.sendMessage("§6摸金都市仍在加载，后台会继续等待；首次进入生成城区时可能需要更久。");
    if (elapsedTicks < 400) {
     // Late pack startup: resend the same id, which the city deduplicates.
     this.send(player,"extract:menu",String(requestId));
     const next=elapsedTicks===60?200:400;
     system.runTimeout(() => check(next),next-elapsedTicks);
     return;
    }
    this.pendingExtractionRequests.delete(id);
    let dimensionRegistered = false;
    try { dimensionRegistered = !!world.getDimension("apoc_extract:city"); } catch {}
    player.sendMessage(dimensionRegistered
     ? "§c摸金都市维度已注册，但玩法脚本没有确认菜单请求。请检查内容日志中是否出现 [ExtractionCity] v0.3.4 initialized，以及是否同时启用了 Beta APIs。"
     : "§c摸金都市行为脚本没有启动。请在当前世界的行为包列表启用 Apocalypse Extraction City BP v0.3.4，并开启 Beta APIs；仅导入 .mcaddon 不会自动给已有世界启用行为包。");
   } catch {
    this.pendingExtractionRequests.delete(id);
   }
  };
  system.runTimeout(() => check(60),60);
 }

}
