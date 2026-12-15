import {surfaceZone} from "./surfaceMap.js";
import {regions} from "./regionLevels.js";
import {occupied,notifyRegion} from "./regionActivity.js";

// 100% uses the server's configured baseline. Preserve the motion of existing meteors.
function power(){return (activeAutoRegion?.weather?.[2] ?? 100)/100;}
function pulse(base){return Math.ceil(base/power());}
import { isInstanceArea, isInstanceExcluded, touchesInstanceProtection } from "./instanceIsolation.js";
import { isPvpPlayer, isPvpArea, isPvpExcluded } from "./pvpIsolation.js";
import { world, system, BlockPermutation } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { STANDALONE_CONFIG } from "./config.js";

const CFG = {
 warningSeconds: 0,
 disasterSeconds: 30,
 cooldownSeconds: 12,
 maxTrackedMeteors: 18,
 maxFloodBlocks: 180,
 maxEarthquakeQueue: 120,
 maxEntitiesAffectedByTornado: 18,
 floodRestorePerTick: 12,
 maxSurfaceCache: 280,
};

const SETTINGS_KEY = "sando_standalone:settings:v6";
const STATE_KEY = "sando_standalone:state:v2";
const HEARTBEAT_KEY = "sando_standalone:heartbeat:v1";

console.warn("[NaturalDisastersStandalone] v1.3.15 initializing; Extraction City automatic disasters enabled...");

const DEFAULT_SETTINGS = Object.freeze({
 enabled: STANDALONE_CONFIG.enabled,
 autoEnabled: STANDALONE_CONFIG.autoEnabled,
 overworldEnabled: true,
 extractionCityEnabled: STANDALONE_CONFIG.extractionCityEnabled,
 protectSafeZones: STANDALONE_CONFIG.protectSpawn,
 blockDamage: STANDALONE_CONFIG.blockDamage,
 warningSeconds: STANDALONE_CONFIG.warningSeconds,
 disasterSeconds: STANDALONE_CONFIG.disasterSeconds,
 cooldownSeconds: STANDALONE_CONFIG.cooldownSeconds,
 difficulty: STANDALONE_CONFIG.difficulty,
 weights: { ...STANDALONE_CONFIG.weights }
});

const DISASTERS = [
 { id: "tornado", name: "§fTORNADO" },
 { id: "meteors", name: "§cMETEOR SHOWER" },
 { id: "lightning", name: "§dELECTRIC STORM" },
];

const SCORE_OBJECTIVES = [
 ["ds_wins", "Wins"],
 ["ds_streak", "Wave_Streak"],
 ["ds_best", "Best_Waves"],
 ["ds_cycle", "Cycle_Progress"],
 ["ds_global", "Disaster_Global"],
];

let initialized = false;
let bootMessageShown = false;
let gameStarted = false;
let phase = "warning";
let remaining = CFG.warningSeconds;
let disasterIndex = 0;
let disasterLevel = 0;
let disaster = DISASTERS[0];
let phaseTimer;
let autoTimer;
let rosterTick = -1;
let roster = [];
let spawnTick = -1;
let spawnThisTick = null;
const fogOwners = new Map();
let opening = null;
const OPENING_BATCH = 4;
let activeTick = 0;
let activeDimensionId = "minecraft:overworld";
let settings = { ...DEFAULT_SETTINGS, weights: { ...DEFAULT_SETTINGS.weights } };
let nextAutoTick = Number.POSITIVE_INFINITY;

let tornado = null;
let meteors = [];
let floodBlocks = new Map();
let floodByPlayer = new Map();
let floodRestoreQueue = [];
let earthquakeQueue = [];
let earthquakeQueuedKeys = new Set();
const runParticipants = new Map();
const deadParticipants = new Set();
const deathChecks = new Map();
const protectedPlayers = [];
let surfaceCache = new Map();
let activeAutoRegion = null;
let scheduledAutoRegion = null;
let manualCenter = null;

// Read-only, shared only within a tick. Death, cleanup and the next schedule
// can all run synchronously in the same event.
function onlinePlayers() {
 if (rosterTick !== system.currentTick) {
  roster = world.getAllPlayers();
  rosterTick = system.currentTick;
 }
 return roster;
}

function clearFog(player) {
 safeCmd(player, "fog @s remove sando_standalone_disaster");
 fogOwners.delete(player.id);
}

function refreshFog() {
 for (const [id, player] of fogOwners) {
  try {
   if (isPvpPlayer(player) || isInstanceExcluded(player) || isBackroomsExcluded(player)) clearFog(player);
  } catch { fogOwners.delete(id); }
 }
}

function clamp(value, min, max, fallback) {
 const numeric = Number(value);
 return Number.isFinite(numeric) ? Math.max(min, Math.min(max, numeric)) : fallback;
}

function parseJson(raw, fallback) {
 try { return typeof raw === "string" ? JSON.parse(raw) : fallback; } catch (_) { return fallback; }
}

function normalizeSettings(value) {
 const source = value && typeof value === "object" ? value : {};
 const weights = source.weights && typeof source.weights === "object" ? source.weights : {};
 return {
  enabled: source.enabled !== false,
  autoEnabled: source.autoEnabled === true,
  overworldEnabled: source.overworldEnabled !== false,
  extractionCityEnabled: source.extractionCityEnabled !== false,
  protectSafeZones: source.protectSafeZones !== false,
  blockDamage: source.blockDamage === true,
  warningSeconds: 0,
  disasterSeconds: Math.floor(clamp(source.disasterSeconds, 10, 600, DEFAULT_SETTINGS.disasterSeconds)),
  cooldownSeconds: Math.floor(clamp(source.cooldownSeconds, 10, 3600, DEFAULT_SETTINGS.cooldownSeconds)),
  difficulty: Math.floor(clamp(source.difficulty, 0, 10, DEFAULT_SETTINGS.difficulty)),
  weights: Object.fromEntries(DISASTERS.map(entry => [entry.id, Math.floor(clamp(weights[entry.id], 0, 1000, DEFAULT_SETTINGS.weights[entry.id]))]))
 };
}

function loadSettings() {
 try {
  const raw = world.getDynamicProperty(SETTINGS_KEY);
  settings = normalizeSettings(parseJson(raw, DEFAULT_SETTINGS));
  const normalized = JSON.stringify(settings);
  if (raw !== normalized) world.setDynamicProperty(SETTINGS_KEY, normalized);
 } catch (_) {
  settings = normalizeSettings(DEFAULT_SETTINGS);
 }
 return settings;
}

function armAuto(delay) {
 if (autoTimer !== undefined) system.clearRun(autoTimer);
 autoTimer = undefined;
 nextAutoTick = Number.POSITIVE_INFINITY;
 if (!Number.isFinite(delay) || gameStarted) return;
 nextAutoTick = system.currentTick + delay;
 autoTimer = system.runTimeout(() => {
  autoTimer = undefined;
  nextAutoTick = Number.POSITIVE_INFINITY;
  if (!gameStarted && settings.enabled && settings.autoEnabled) startGame(null);
 }, delay);
}

// One normalized budget per explorer. A change of district changes only the
// rate of earning progress. City and surface never spend one another's time.
const exploration = new Map();
const clockKey = "sando_standalone:exploration_v1";
function clockState(player) {
 let row=exploration.get(player.id);
 if(row)return row;
 row={last:system.currentTick,saveAt:system.currentTick+1200};
 try {
  const saved=JSON.parse(player.getDynamicProperty(clockKey)||"{}");
  for(const key of ["surface","city"]){
   const c=saved[key];
   if(c && Number.isFinite(c.done) && Number.isFinite(c.roll)){
    row[key]={done:Math.max(0,Math.min(1,c.done)),roll:Math.max(0,Math.min(1,c.roll)),first:key==="surface"&&c.first===true};
   }
  }
 }catch{}
 exploration.set(player.id,row);
 return row;
}
function checkpoint(player,row) {
 row.saveAt=system.currentTick+1200;
 try{player.setDynamicProperty(clockKey,JSON.stringify({surface:row.surface,city:row.city}));}catch{}
}
function intervalTicks(region,c){
 const bounds=c.first ? STANDALONE_CONFIG.firstSurfaceMinutes : region.weather;
 const lo=bounds?.[0]??STANDALONE_CONFIG.intervalMinutes.city.min;
 const hi=bounds?.[1]??STANDALONE_CONFIG.intervalMinutes.city.max;
 return Math.round(1200*(lo+(hi-lo)*c.roll));
}
let autoRoster;
function chooseOccupiedAutoRegion(reuse=false){
 const tick=system.currentTick;
 let best=null;
 // Reuse one roster between native spawn/leave events. Revalidate at expiry.
 if(!reuse || !autoRoster)autoRoster=onlinePlayers();
 for(const player of autoRoster){
  // Occupied districts can earn progress, but cannot start until the event ends.
  const region=automaticRegionForPlayer(player,true);
  const row=region ? clockState(player):exploration.get(player.id);
  if(!row)continue;
  if(row.active){
   const c=row[row.active];
   const elapsed=Math.min(100,Math.max(0,tick-row.last));
   c.done=Math.min(1,c.done+elapsed/row.duration);
   if(c.done>=1-1e-9){c.done=1;c.due??=tick;}
  }
  row.last=tick;
  if(!region){
   if(row.active)checkpoint(player,row);
   row.active=null;
   continue;
  }
  const key=region.type==="city"?"city":"surface";
  const c=row[key] ??= {roll:Math.random(),first:key==="surface",done:0};
  row.active=key;
  row.duration=intervalTicks(region,c);
  if(tick>=row.saveAt)checkpoint(player,row);
  if(region.level && occupied(region.name))continue;
  const delay=Math.max(0,Math.round(row.duration*(1-c.done)));
  const due=c.due??(tick+delay);
  if(!best || due<best.due)best={region,delay,due};
 }
 return best;
}
function recordAutomaticStart(players,region){
 const key=region.type==="city"?"city":"surface";
 for(const player of players){
  const row=clockState(player);
  row[key]={first:false,roll:Math.random(),done:0};
  row.active=null;
  checkpoint(player,row);
 }
}
function scheduleNextAuto(reuse=false) {
 if (!settings.enabled || !settings.autoEnabled) {
  armAuto();
  scheduledAutoRegion=null;
  return;
 }
 const next=chooseOccupiedAutoRegion(reuse);
 if(gameStarted)return;
 if(!next)return scheduleAutoRegionRetry();
 scheduledAutoRegion=next.region;
 const delay=Math.max(1,next.delay);
 if(autoTimer===undefined || Math.abs(nextAutoTick-system.currentTick-delay)>1)armAuto(delay);
}
function scheduleAutoRegionRetry(){
 const waiting=!scheduledAutoRegion && autoTimer!==undefined;
 scheduledAutoRegion=null;
 if(!waiting)armAuto(Math.max(1,STANDALONE_CONFIG.emptyRegionRetryMinutes)*1200);
}

function weightedDisaster() {
 const area=activeAutoRegion?.name;
 const bias=area==="沙石堡"?"tornado":area==="秋日森林"||area==="茅斯沼泽"?"lightning":null;
 const weighted = DISASTERS.map(entry => ({ ...entry, weight: (entry.id===bias?3:1)*Math.max(0, Number(settings.weights?.[entry.id]) || 0) }));
 const total = weighted.reduce((sum, entry) => sum + entry.weight, 0);
 if (total <= 0) return DISASTERS[Math.floor(Math.random() * DISASTERS.length)];
 let roll = Math.random() * total;
 for (const entry of weighted) {
  roll -= entry.weight;
  if (roll <= 0) return entry;
 }
 return weighted[weighted.length - 1];
}

function allowedDimensionIds() {
 const dimensions = [];
 if (settings.overworldEnabled) dimensions.push("minecraft:overworld");
 if (settings.extractionCityEnabled) dimensions.push("apoc_extract:city");
 return dimensions;
}

function dimensionLabel(dimensionId) {
 if (dimensionId === "minecraft:overworld" || dimensionId === "overworld") return "主世界";
 if (dimensionId === "apoc_extract:city") return "摸金都市";
 return String(dimensionId || "未知维度");
}

function inBounds(entry, dimensionId, location) {
 const dimension = String(entry?.dimension || "minecraft:overworld");
 if (dimension !== dimensionId && dimension.replace("minecraft:", "") !== dimensionId.replace("minecraft:", "")) return false;
 const min = entry.min || { x: entry.minX, y: -64, z: entry.minZ };
 const max = entry.max || { x: entry.maxX, y: 320, z: entry.maxZ };
 return location.x >= Number(min.x) && location.x <= Number(max.x) &&
  location.y >= Number(min.y ?? -64) && location.y <= Number(max.y ?? 320) &&
  location.z >= Number(min.z) && location.z <= Number(max.z);
}

function isBackroomsArea(dimensionId) {
 return dimensionId === "apoc_backrooms:liminal";
}

function isBackroomsExcluded(player) {
 try {
  if (!player || !player.isValid) return false;
  if (player.hasTag("apoc_backrooms:in_backrooms")) return true;
  return isBackroomsArea(player.dimension?.id, player.location);
 } catch { return false; }
}

function automaticRegionForPlayer(player,includeBusy=false) {
 if (isPvpExcluded(player) || isInstanceExcluded(player) || isBackroomsExcluded(player) || rescueLocked(player)) return null;
 try {
  if (player.dimension.id === "apoc_extract:city") {
   if (!settings.extractionCityEnabled) return null;
   const radius = Math.max(16, Number(STANDALONE_CONFIG.automaticRadius) || 96);
   return {
    id: `city_${player.name}`,
    name: `摸金都市（${player.name}附近）`,
    type: "city",
    dimension: player.dimension.id,
    minX: player.location.x - radius,
    maxX: player.location.x + radius,
    minZ: player.location.z - radius,
    maxZ: player.location.z + radius,
   };
  }
  if (player.dimension.id !== "minecraft:overworld" || !settings.overworldEnabled) return null;
  if (STANDALONE_CONFIG.safeRegions.some(region => inBounds(region, player.dimension.id, player.location))) return null;
  const zone=surfaceZone(player.location);
  const weather=regions[zone.level]?.weather;
  if(!weather || (!includeBusy && occupied(zone.name)))return null;
  const radius = Math.max(16, Number(STANDALONE_CONFIG.automaticRadius) || 96);
  return {
   id: "surface_"+zone.name,
   name: zone.name, type:zone.type, level:zone.level, weather,
   dimension: player.dimension.id,
   minX: player.location.x - radius,
   maxX: player.location.x + radius,
   minZ: player.location.z - radius,
   maxZ: player.location.z + radius,
  };
 } catch (_) { return null; }
}

function isSafeArea(dimensionId, location) {
 if (isPvpArea(dimensionId, location) || isInstanceArea(dimensionId, location) || isBackroomsArea(dimensionId, location)) return true;
 // The controller is an explicit administrator override and can target any area.
 if (manualCenter) return false;
 if (dimensionId==="minecraft:overworld" && activeAutoRegion?.level && (!inBounds(activeAutoRegion, dimensionId,location) || surfaceZone(location).name!==activeAutoRegion.name))return true;
 if (STANDALONE_CONFIG.safeRegions.some(region => inBounds(region, dimensionId, location))) return true;
 if (!settings.protectSafeZones) return false;
 if (dimensionId !== "minecraft:overworld") return false;
 if (spawnTick !== system.currentTick) {
  try { spawnThisTick = world.getDefaultSpawnLocation(); } catch { spawnThisTick = null; }
  spawnTick = system.currentTick;
 }
 const spawn = spawnThisTick;
 if (!spawn) return false;
 const dx = Number(location.x) - Number(spawn.x);
 const dz = Number(location.z) - Number(spawn.z);
 return Number.isFinite(dx) && Number.isFinite(dz) && dx * dx + dz * dz <= 64 * 64;
}

function touchesSafeArea(dimensionId, location, radius) {
 if (isPvpArea(dimensionId, location, radius) || isInstanceArea(dimensionId, location, radius)) return true;
 if (!activeAutoRegion?.level && !settings.protectSafeZones) return false;
 const offsets = [[0, 0], [radius, 0], [-radius, 0], [0, radius], [0, -radius],
  [radius, radius], [radius, -radius], [-radius, radius], [-radius, -radius]];
 return offsets.some(([x, z]) => isSafeArea(dimensionId, { x: location.x + x, y: location.y, z: location.z + z }));
}

function rescueLocked(player) {
 try {
  return player.hasTag("apoc:downed_pending") || player.hasTag("apoc:downed") ||
   player.hasTag("apoc_downed") || player.hasTag("apoc:true_death");
 } catch { return true; }
}

function inDisasterArea(player, dimensionId = activeDimensionId) {
  if (isPvpExcluded(player) || isInstanceExcluded(player) || isBackroomsExcluded(player)) return false;
  try {
   if (player.dimension.id !== dimensionId) return false;
   if (manualCenter) {
    if (manualCenter.dimension !== dimensionId) return false;
    const dx = player.location.x - manualCenter.x;
    const dz = player.location.z - manualCenter.z;
    return dx * dx + dz * dz <= STANDALONE_CONFIG.manualRadius * STANDALONE_CONFIG.manualRadius;
   }
   if (isSafeArea(dimensionId, player.location)) return false;
   if (activeAutoRegion) return inBounds(activeAutoRegion, dimensionId, player.location) &&
    (!activeAutoRegion.level || surfaceZone(player.location).name===activeAutoRegion.name);
   return automaticRegionForPlayer(player) !== null;
  }
  catch (_) { return false; }
}

function participantsFor(dimensionId = activeDimensionId, dimension) {
 const candidates = dimension && rosterTick !== system.currentTick ? dimension.getPlayers() : onlinePlayers();
 protectedPlayers.length = 0;
 return candidates.filter(player => {
  if (deathChecks.has(player.id) || deadParticipants.has(player.id) || rescueLocked(player)) {
   if (player.dimension.id === dimensionId) protectedPlayers.push(player);
   return false;
  }
  if (!inDisasterArea(player, dimensionId)) return false;
  runParticipants.set(player.id, player);
  return true;
 });
}

// Native lightning and explosions cannot exclude individual victims. Reuse
// this frame's existing dimension snapshot, including bystanders at the edge.
function nearProtectedPlayer(location, radius) {
 for (const p of protectedPlayers) {
  const pos = p.location;
  if (Math.hypot(pos.x-location.x, pos.y-location.y, pos.z-location.z) <= radius) return true;
 }
 return false;
}

function publishState() {
 try {
  world.setDynamicProperty(HEARTBEAT_KEY, Date.now());
  world.setDynamicProperty(STATE_KEY, JSON.stringify({
   running: gameStarted,
   phase: gameStarted ? phase : "idle",
   disasterId: gameStarted ? disaster.id : "",
   disasterName: gameStarted ? disaster.name.replace(/§./g, "") : "",
   dimensionId: gameStarted ? activeDimensionId : "",
   remaining: gameStarted ? remaining : 0,
   difficulty: disasterLevel,
   regionId: activeAutoRegion?.id || "",
   regionName: activeAutoRegion?.name || (manualCenter ? "管理员定点释放" : ""),
   regionType: activeAutoRegion?.type || (manualCenter ? "manual" : ""),
   scheduledRegionType: scheduledAutoRegion?.type || "",
   scheduledRegionName: scheduledAutoRegion?.name || "",
   manualCenter,
   nextAutoSeconds: Number.isFinite(nextAutoTick) ? Math.max(0, Math.floor((nextAutoTick - system.currentTick) / 20)) : -1,
   updatedAt: Date.now()
  }));
 } catch (error) { console.warn(`[NaturalDisasters] state publish failed: ${error}`); }
}

function safeCmd(target, command) {
 if (target?.typeId && !command.startsWith("fog @s remove") && isInstanceExcluded(target)) return;
 try { return target.runCommand(command); } catch (_) { return undefined; }
}

function isAdmin(player) {
 if (!player || player.typeId !== "minecraft:player") return false;
 try { return player.hasTag("admin") || player.hasTag("administrator") || player.isOp(); } catch (_) { return false; }
}

function ensureObjectives() {
 try {
  for (const [id, display] of SCORE_OBJECTIVES) {
   try {
    if (!world.scoreboard.getObjective(id)) world.scoreboard.addObjective(id, display);
   } catch (_) {}
  }

  const dim = world.getDimension("overworld");
  // `scoreboard players add <fake player> <objective> 0` creates the fake
  // participant if missing, but preserves an existing value. This avoids
  // getScore() throwing on brand-new worlds before the fake participant exists.
  safeCmd(dim, 'scoreboard players add "GLOBAL_BEST" ds_global 0');
  safeCmd(dim, 'scoreboard players add "WORLD_LEVEL" ds_global 0');
  safeCmd(dim, 'scoreboard players add "DISASTER_INDEX" ds_global 0');

  const global = world.scoreboard.getObjective("ds_global");
  if (!global) {
   initialized = false;
   return;
  }

  let worldLevel = 0;
  let savedIndex = 0;
  try { worldLevel = global.getScore("WORLD_LEVEL") ?? 0; } catch (_) {}
  try { savedIndex = global.getScore("DISASTER_INDEX") ?? 0; } catch (_) {}

  if (worldLevel < 0) {
   try { global.setScore("WORLD_LEVEL", 0); } catch (_) {}
   worldLevel = 0;
  }

  disasterLevel = Math.max(0, worldLevel);
  disasterIndex = Math.max(0, Math.min(DISASTERS.length - 1, savedIndex));
  disaster = DISASTERS[disasterIndex];
  initialized = true;
 } catch (_) {
  initialized = false;
 }
}

function objective(id) {
 try { return world.scoreboard.getObjective(id); } catch (_) { return undefined; }
}

function score(player, id) {
 try { return objective(id)?.getScore(player) ?? 0; } catch (_) { return 0; }
}

function setScore(player, id, value) {
 try { objective(id)?.setScore(player, Math.max(0, Math.floor(value))); } catch (_) {}
}

function addScore(player, id, amount) {
 try { objective(id)?.addScore(player, Math.floor(amount)); } catch (_) {}
}

function globalScore(key) {
 try { return objective("ds_global")?.getScore(key) ?? 0; } catch (_) { return 0; }
}

function setGlobalScore(key, value) {
 try { objective("ds_global")?.setScore(key, Math.max(0, Math.floor(value))); } catch (_) {}
}

function ensurePlayerScores(player) {
 try {
  for (const id of ["ds_wins", "ds_streak", "ds_best", "ds_cycle"]) {
   const obj = objective(id);
   if (obj && obj.getScore(player) === undefined) obj.setScore(player, 0);
  }
 } catch (_) {}
}

function centerForPlayer(p, radius = 20, minRadius = 7) {
 const a = Math.random() * Math.PI * 2;
 const r = minRadius + Math.random() * Math.max(1, radius - minRadius);
 return { x: p.location.x + Math.cos(a) * r, y: p.location.y + 2, z: p.location.z + Math.sin(a) * r };
}

function surfaceY(dim, x, aroundY, z) {
 const ix = Math.floor(x), iz = Math.floor(z);
 const key = `${dim.id}|${ix}|${iz}|${Math.floor(aroundY / 8)}`;
 const cached = surfaceCache.get(key);
 if (cached && (system.currentTick - cached.tick) <= 80) return cached.y;

 let result = Math.floor(aroundY - 1);
 const top=Math.min(Math.floor(aroundY)+12,318), bottom=Math.max(-60,Math.floor(aroundY)-14);
 // One bounded engine query instead of up to 27 JS block lookups per column.
 // Retain the old scan on older runtimes that lack the native query.
 let scanned=false;
 if (top >= bottom && typeof dim.getBlockFromRay==="function") {
  try {
   const hit=dim.getBlockFromRay({x:ix+.5,y:top+.99,z:iz+.5},{x:0,y:-1,z:0},
    {maxDistance:top-bottom+.99,includePassableBlocks:true,includeLiquidBlocks:false});
   if (hit?.block && hit.block.location.y >= bottom) result=hit.block.location.y;
   scanned=true;
  } catch {}
 }
 for (let y = top; !scanned && y >= bottom; y--) {
  try {
   const b = dim.getBlock({ x: ix, y, z: iz });
   if (b && !b.isAir && b.typeId !== "minecraft:water" && b.typeId !== "minecraft:lava") {
    result = y;
    break;
   }
  } catch (_) {}
 }

 if (surfaceCache.size >= CFG.maxSurfaceCache) {
  const first = surfaceCache.keys().next().value;
  if (first !== undefined) surfaceCache.delete(first);
 }
 surfaceCache.set(key, { y: result, tick: system.currentTick });
 return result;
}

function spawnParticleSafe(dim, id, loc) {
 if (isInstanceArea(dim.id, loc)) return;
 try { dim.spawnParticle(id, loc); } catch (_) {}
}

function vanillaWaterParticle(dim, loc) {
 if (isInstanceArea(dim.id, loc)) return;
 try { dim.spawnParticle("minecraft:water_splash_particle_manual", loc); } catch (_) {}
}

function vanillaCampfireSmoke(dim, loc) {
 if (isInstanceArea(dim.id, loc)) return;
 try {
  dim.spawnParticle("minecraft:campfire_smoke_particle", loc);
 } catch (_) {
  try { dim.spawnParticle("minecraft:basic_smoke_particle", loc); } catch (_) {}
 }
}

function queueFloodRestore(key, oldType, dimensionId = activeDimensionId) {
 const [x, y, z] = key.split(",").map(Number);
 floodRestoreQueue.push({ x, y, z, oldType, dimensionId });
 if (floodRestoreQueue.length === 1) system.run(processFloodRestoreQueue);
}

function processFloodRestoreQueue() {
 if (!floodRestoreQueue.length) return;
 let count = 0;
 while (floodRestoreQueue.length && count < CFG.floodRestorePerTick) {
  const q = floodRestoreQueue.shift();
  try {
   const dim = world.getDimension(q.dimensionId || "minecraft:overworld");
   const b = dim.getBlock({ x: q.x, y: q.y, z: q.z });
   if (b?.typeId === "minecraft:water") b.setPermutation(BlockPermutation.resolve(q.oldType));
  } catch (_) {}
  count++;
 }
 if (floodRestoreQueue.length) system.run(processFloodRestoreQueue);
}

function isProtectedBlock(typeId) {
 return [
  "minecraft:bedrock", "minecraft:barrier", "minecraft:command_block", "minecraft:chain_command_block",
  "minecraft:repeating_command_block", "minecraft:structure_block", "minecraft:jigsaw", "minecraft:end_portal",
  "minecraft:end_portal_frame", "minecraft:nether_portal", "minecraft:water", "minecraft:lava", "minecraft:air"
 ].includes(typeId);
}

function updateBest(player) {
 const streak = score(player, "ds_streak");
 const personalBest = score(player, "ds_best");
 if (streak > personalBest) setScore(player, "ds_best", streak);
 if (streak > globalScore("GLOBAL_BEST")) setGlobalScore("GLOBAL_BEST", streak);
}

function resetCycleProgressAtNewCycle() {
 for (const p of onlinePlayers()) {
  ensurePlayerScores(p);
  setScore(p, "ds_cycle", 0);
 }
}

function startDisaster(players = participantsFor()) {
 if (!players.length && !runParticipants.size) {
  stopGame(null, "目标维度没有位于非安全区的玩家，灾害已取消。");
  return;
 }
 const seconds=activeAutoRegion?.weather?.[3] ?? settings.disasterSeconds;
 setPhase("active", seconds);
 if(activeAutoRegion?.level)notifyRegion(activeAutoRegion.name,seconds*20+20);
 activeTick = 0;
 tornado = null;
 meteors = [];
 floodBlocks.clear();
 earthquakeQueue = [];
 earthquakeQueuedKeys.clear();

 // Boot and playerSpawn initialize scores. Do not reread every scoreboard
 // while the event is starting. Reuse the active phase timer for this queue.
 opening = players.length ? { players:players.map(p=>p.id), index:0, thunder:[] } : null;
 publishState();
}

function openingTick() {
 const batch = opening;
 if (!batch || activeTick < 2) return;
 // Separate the fog change and sound even with just one participant.
 if (batch.thunder.length) {
  for (const id of batch.thunder) {
   const p = fogOwners.get(id);
   if (!p || !runParticipants.has(id) || !inDisasterArea(p) || rescueLocked(p)) continue;
   try { p.playSound("ambient.weather.thunder",{volume:.8,pitch:.8}); }
   catch { safeCmd(p, "playsound ambient.weather.thunder @s ~ ~ ~ 0.8 0.8"); }
  }
  batch.thunder.length = 0;
 } else {
  const end = Math.min(batch.index + OPENING_BATCH,batch.players.length);
  for (;batch.index < end;batch.index++) {
   const id = batch.players[batch.index];
   const p = runParticipants.get(id);
   if (!p || deadParticipants.has(id) || deathChecks.has(id) || !inDisasterArea(p) || rescueLocked(p)) continue;
   safeCmd(p,"fog @s push sando_standalone:apocalypse_fog sando_standalone_disaster");
   fogOwners.set(id,p);
   batch.thunder.push(id);
  }
 }
 if (batch.index >= batch.players.length && !batch.thunder.length) opening=null;
}

function cleanupWorld() {
 opening = null;
 for (const p of fogOwners.values()) try { clearFog(p); } catch {}
 fogOwners.clear();
 try { tornado?.remove(); } catch (_) {}
 tornado = null;
 for (const m of meteors) try { m.entity?.remove(); } catch (_) {}
 meteors = [];

 // Flood cleanup is queued and restored over several ticks to avoid a freeze.
 for (const [key, oldType] of floodBlocks) queueFloodRestore(key, oldType, activeDimensionId);
 floodBlocks.clear();
 floodByPlayer.clear();
 earthquakeQueue = [];
 earthquakeQueuedKeys.clear();
}

function finishDisaster() {
 if(activeAutoRegion?.level)notifyRegion(activeAutoRegion.name,0);
 cleanupWorld();

 for (const [id,p] of runParticipants) {
  if (deadParticipants.has(id) || deathChecks.has(id) || rescueLocked(p) || !inDisasterArea(p)) continue;
  ensurePlayerScores(p);
  addScore(p, "ds_streak", 1);
  updateBest(p);
  safeCmd(p, "playsound random.levelup @s ~ ~ ~ 0.8 1.2");
 }
 clearParticipants();
 setPhase("cooldown", settings.cooldownSeconds);
 publishState();
}

function clearParticipants() {
 runParticipants.clear();
 deadParticipants.clear();
 deathChecks.clear();
 protectedPlayers.length = 0;
}

function advanceSequence() {
 gameStarted = false;
 setPhase("idle", 0);
 clearParticipants();
 activeAutoRegion = null;
 manualCenter = null;
 scheduleNextAuto();
 publishState();
}

function tornadoProfile(level) {
 return {
  radius: Math.min(18, 7 + level * 1.25),
  heightLayers: Math.min(16, 8 + Math.floor(level * 1.1)),
  particleStep: level >= 4 ? 1 : level >= 2 ? 2 : 3,
  moveSpeed: Math.min(1.9, 0.75 + level * 0.14),
  pull: Math.min(0.25, 0.08 + level * 0.022),
  swirl: Math.min(0.26, 0.07 + level * 0.027),
  lift: Math.min(0.04, 0.012 + level * 0.003),
  destruct: level >= 3,
  blocksPerPulse: Math.min(9, 2 + Math.floor(level / 2)),
 };
}

function tornadoTick(dim, players) {
 if (!players.length) return;
 const profile = tornadoProfile(disasterLevel);
 const strength=power();
 profile.pull*=strength;
 profile.lift*=strength;
 profile.swirl*=strength;
 profile.heightLayers=Math.max(3,Math.round(profile.heightLayers*strength));

 if (!tornado || !tornado.isValid) {
  const p = players[Math.floor(Math.random() * players.length)];
  const c = centerForPlayer(p, 24, 10);
  c.y = surfaceY(dim, c.x, p.location.y, c.z) + 1;
  if (isInstanceArea(dim.id, c, profile.radius)) return;
  try { tornado = dim.spawnEntity("sando_standalone:tornado_core", c); } catch (_) { tornado = null; }
 }
 if (!tornado?.isValid) return;

 if (activeTick % 10 === 0) {
  const target = players[Math.floor(Math.random() * players.length)];
  const l = tornado.location;
  const dx = target.location.x - l.x, dz = target.location.z - l.z;
  const len = Math.max(1, Math.hypot(dx, dz));
  const ny = surfaceY(dim, l.x + dx / len, target.location.y, l.z + dz / len) + 1;
  try {
   tornado.teleport({
    x: l.x + dx / len * profile.moveSpeed,
    y: Math.max(l.y - 1, Math.min(l.y + 1, ny)),
    z: l.z + dz / len * profile.moveSpeed
   });
  } catch (_) {}
 }

 const l = tornado.location;
 if (isInstanceArea(dim.id, l, profile.radius)) {
  try { tornado.remove(); } catch (_) {}
  tornado = null;
  return;
 }
 if (activeTick % profile.particleStep === 0) {
  for (let i = 0; i < profile.heightLayers; i++) {
   const y = i * 1.8;
   const ang = (activeTick * 0.24) + (i * 0.9);
   const rad = 0.9 + i * (0.40 + disasterLevel * 0.025);
   spawnParticleSafe(dim, "sando_standalone:tornado_debris", {
    x: l.x + Math.cos(ang) * rad,
    y: l.y + y,
    z: l.z + Math.sin(ang) * rad
   });
  }
  if (activeTick % 4 === 0) spawnParticleSafe(dim, "sando_standalone:dust_cloud", { x: l.x, y: l.y + 1, z: l.z });
 }

 // Spatial vanilla weather ambience works as a wind roar around the funnel.
 if (activeTick % 40 === 0) {
  for (const listener of players) safeCmd(listener, `playsound ambient.weather.rain @s ${l.x} ${l.y + 6} ${l.z} 1.35 0.55 0.06`);
 }

 // Pull + giro tangencial + elevacion. A corta distancia expulsa en pulsos para simular el embudo.
 const ents = dim.getEntities({ location: l, maxDistance: profile.radius, closest: CFG.maxEntitiesAffectedByTornado });
 for (const e of ents) {
  if (e.id === tornado.id || e.typeId === "minecraft:lightning_bolt") continue;
  if (e.typeId === "minecraft:player" && (deathChecks.has(e.id) || deadParticipants.has(e.id) || rescueLocked(e))) continue;
  try { if (isInstanceExcluded(e) || isSafeArea(dim.id, e.location)) continue; } catch (_) { continue; }
  const ex = e.location.x - l.x, ez = e.location.z - l.z;
  const d = Math.max(0.8, Math.hypot(ex, ez));
  const nx = ex / d, nz = ez / d;
  const tx = -nz, tz = nx;
  const inward = d > 3.0 ? profile.pull : profile.pull * 0.35;
  const outwardBurst = d < 3.2 && activeTick % Math.max(22, 46 - disasterLevel * 3) === 0;

  // 大幅削弱龙卷风让人起飞的程度：严格限制垂直升力，高度超过 2 格立即下压抑制起飞
  const heightAboveGround = e.location.y - l.y;
  let liftY = 0;
  if (heightAboveGround < 1.2) {
   liftY = outwardBurst ? 0.03 : Math.min(0.025, profile.lift);
  } else if (heightAboveGround > 2.0) {
   liftY = -0.04;
  }

  try {
   e.applyImpulse({
    x: outwardBurst ? nx * strength * (0.35 + disasterLevel * 0.03) : (-nx * inward + tx * profile.swirl),
    y: liftY,
    z: outwardBurst ? nz * strength * (0.35 + disasterLevel * 0.03) : (-nz * inward + tz * profile.swirl)
   });
  } catch (_) {}
 }

 // From level 3 onward the funnel tears blocks directly along the path it travels.
 if (profile.destruct && activeTick % Math.max(26, 46 - disasterLevel * 3) === 0) {
  for (let i = 0; i < profile.blocksPerPulse; i++) {
   const a = Math.random() * Math.PI * 2;
   const r = Math.random() * Math.min(5.5, profile.radius * 0.48);
   const x = Math.floor(l.x + Math.cos(a) * r);
   const z = Math.floor(l.z + Math.sin(a) * r);
   const y = surfaceY(dim, x, l.y, z);
   try {
    const b = dim.getBlock({ x, y, z });
    if (!b || b.isAir || isProtectedBlock(b.typeId)) continue;
    vanillaCampfireSmoke(dim, { x: x + 0.5, y: y + 0.6, z: z + 0.5 });
    if (settings.blockDamage && !nearProtectedPlayer({ x, y, z }, 3) && !isSafeArea(dim.id, { x, y, z })) b.setPermutation(BlockPermutation.resolve("minecraft:air"));
   } catch (_) {}
  }
 }
}

function spawnMeteor(dim, player) {
 if (isInstanceExcluded(player)) return;
 const level = disasterLevel;
 const targetRadius = Math.min(30, 18 + level * 2);
 const target = centerForPlayer(player, targetRadius, 6);
 target.y = surfaceY(dim, target.x, player.location.y, target.z) + 1;
 if (isSafeArea(dim.id, target)) {
  target.x = player.location.x;
  target.y = surfaceY(dim, player.location.x, player.location.y, player.location.z) + 1;
  target.z = player.location.z;
 }

 const giantChance = level >= 4 ? Math.min(0.34, 0.08 + (level - 4) * 0.045) : 0;
 const giant = Math.random() < giantChance;
 const start = {
  x: target.x + (Math.random() - 0.5) * 20,
  y: target.y + 34 + Math.random() * 15,
  z: target.z + (Math.random() - 0.5) * 20
 };

 if (isInstanceArea(dim.id, start, 2) || touchesInstanceProtection(dim, target, 30)) return;
 try {
  const e = dim.spawnEntity("sando_standalone:meteor", start);
  if (giant) {
   try { e.triggerEvent("sando_standalone:giant"); } catch (_) {}
  }
  meteors.push({ entity: e, target, life: 0, giant });
 } catch (_) {}
}

function meteorTick(dim, players) {
 const interval = pulse(Math.max(10, 24 - disasterLevel * 2));
 const perPulse = Math.min(4, 1 + Math.floor(disasterLevel / 2));

 if (activeTick % interval === 0 && meteors.length < CFG.maxTrackedMeteors) {
  for (let n = 0; n < perPulse && meteors.length < CFG.maxTrackedMeteors; n++) {
   const p = players[Math.floor(Math.random() * players.length)];
   if (p) spawnMeteor(dim, p);
  }
 }

 const alive = [];
 for (const m of meteors) {
  if (!m.entity?.isValid) continue;
  m.life++;
  const l = m.entity.location;
  if (isInstanceArea(dim.id, l, 2) || touchesInstanceProtection(dim, m.target, 30)) {
   try { m.entity.remove(); } catch (_) {}
   continue;
  }
  const dx = m.target.x - l.x, dy = m.target.y - l.y, dz = m.target.z - l.z;
  const len = Math.max(0.001, Math.hypot(dx, dy, dz));

  spawnParticleSafe(dim, "sando_standalone:meteor_trail", l);
  if (m.giant && activeTick % 2 === 0) {
   spawnParticleSafe(dim, "sando_standalone:meteor_trail", { x: l.x + 0.8, y: l.y + 0.3, z: l.z - 0.6 });
   spawnParticleSafe(dim, "sando_standalone:meteor_trail", { x: l.x - 0.7, y: l.y - 0.2, z: l.z + 0.7 });
  }

  if (len < (m.giant ? 3.5 : 2.2) || m.life > 60) {
   const radius = m.giant
    ? Math.min(7.5, 5.2 + disasterLevel * 0.22)
    : Math.min(4.8, 3.0 + disasterLevel * 0.16);
   const safeBoundary = nearProtectedPlayer(m.target, radius * 4) || touchesSafeArea(dim.id, m.target, radius * 1.5) || touchesInstanceProtection(dim, m.target, radius * 4);
   const allowDamage = settings.blockDamage && !safeBoundary;
   if (!safeBoundary) try { dim.createExplosion(m.target, radius, { breaksBlocks: allowDamage, causesFire: allowDamage }); } catch (_) {}
   spawnParticleSafe(dim, "minecraft:campfire_smoke_particle", m.target);
   if (m.giant) {
    spawnParticleSafe(dim, "minecraft:campfire_smoke_particle", { x: m.target.x + 1.2, y: m.target.y + 0.5, z: m.target.z });
    spawnParticleSafe(dim, "minecraft:campfire_smoke_particle", { x: m.target.x - 1.2, y: m.target.y + 0.5, z: m.target.z });
   }
   safeCmd(dim, `playsound random.explode @a ${m.target.x} ${m.target.y} ${m.target.z} ${m.giant ? 2.4 : 1.6} ${m.giant ? 0.55 : 0.75}`);
   for (const p of players) {
    const pd = Math.hypot(p.location.x - m.target.x, p.location.y - m.target.y, p.location.z - m.target.z);
    if (pd < radius * 3.5) safeCmd(p, `camerashake add @s ${m.giant ? 0.7 : 0.35} ${m.giant ? 0.7 : 0.35} positional`);
   }
   try { m.entity.remove(); } catch (_) {}
  } else {
   const speed = m.giant ? 1.12 : 1.48;
   try {
    m.entity.teleport({ x: l.x + dx / len * speed, y: l.y + dy / len * speed, z: l.z + dz / len * speed });
   } catch (_) {}
   alive.push(m);
  }
 }
 meteors = alive;
}

function floodTick(dim, players) {
 const level = disasterLevel;
 const push = Math.min(0.15, 0.045 + level * 0.006);
 const downward = Math.min(0.19, 0.085 + level * 0.007);

 // Water pressure is applied frequently, but only to players. It keeps the
 // player submerged while still allowing determined upward swimming.
 if (activeTick % 5 === 0) {
  for (const p of players) {
   const a = (activeTick * 0.045) + (p.location.x + p.location.z) * 0.015;
   try {
    p.applyImpulse({
     x: Math.cos(a) * push,
     y: -downward,
     z: Math.sin(a) * push
    });
   } catch (_) {}
  }
 }

 // A light vanilla splash ring sells the wave without custom particle spam.
 if (activeTick % 15 === 0) {
  for (const p of players) {
   for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i / 8) + activeTick * 0.05;
    vanillaWaterParticle(dim, {
     x: p.location.x + Math.cos(a) * 4.5,
     y: p.location.y + 0.6,
     z: p.location.z + Math.sin(a) * 4.5
    });
   }
  }
 }

 // Move a tiny 3-block-high flood pocket with every player instead of filling
 // hundreds of world blocks. This keeps feet, body and head underwater.
 if (activeTick % 10 !== 0) return;

 const offsets = players.length <= 4
  ? [[-1,-1],[0,-1],[1,-1],[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1]]
  : players.length <= 10
   ? [[0,0],[1,0],[-1,0],[0,1],[0,-1]]
   : [[0,0]];

 const desired = new Set();
 for (const p of players) {
  const baseX = Math.floor(p.location.x);
  const baseY = Math.floor(p.location.y);
  const baseZ = Math.floor(p.location.z);

  for (const [ox, oz] of offsets) {
   for (let h = 0; h < 3; h++) {
    const pos = { x: baseX + ox, y: baseY + h, z: baseZ + oz };
    // Water can spread up to seven blocks beyond its source.
    if (isSafeArea(dim.id, pos) || touchesInstanceProtection(dim, pos, 8)) continue;
    const key = `${pos.x},${pos.y},${pos.z}`;
    desired.add(key);
    if (floodBlocks.has(key) || floodBlocks.size >= CFG.maxFloodBlocks) continue;
    try {
     const b = dim.getBlock(pos);
     if (!b || !b.isAir) continue;
     floodBlocks.set(key, b.typeId);
     b.setPermutation(BlockPermutation.resolve("minecraft:water"));
    } catch (_) {}
   }
  }
 }

 // Restore only water pockets the players have already moved away from.
 for (const [key, oldType] of Array.from(floodBlocks)) {
  if (desired.has(key)) continue;
  queueFloodRestore(key, oldType, dim.id);
  floodBlocks.delete(key);
 }
 floodByPlayer.clear();
}

function lightningTick(dim, players) {
 const level = disasterLevel;
 const interval = pulse(Math.max(8, 28 - level * 2));
 const boltsPerPulse = Math.min(6, 1 + Math.floor(level / 2));
 if (activeTick % interval !== 0) return;

 for (let i = 0; i < boltsPerPulse; i++) {
  const p = players[Math.floor(Math.random() * players.length)];
  if (!p) continue;
  const c = centerForPlayer(p, Math.min(28, 17 + level * 2), 5);
  c.y = surfaceY(dim, c.x, p.location.y, c.z) + 1;
  if (!nearProtectedPlayer(c, 8) && !touchesSafeArea(dim.id, c, 3) && !touchesInstanceProtection(dim, c, 8)) try { dim.spawnEntity("minecraft:lightning_bolt", c); } catch (_) {}

  // No custom particles. Nearby strikes create a lightweight camera shake.
  for (const viewer of players) {
   const d = Math.hypot(viewer.location.x - c.x, viewer.location.y - c.y, viewer.location.z - c.z);
   if (d <= 20) {
    const closeness = Math.max(0, 1 - d / 20);
    const intensity = Math.min(0.9, 0.16 + level * 0.05 + closeness * 0.35);
    safeCmd(viewer, `camerashake add @s ${intensity.toFixed(2)} 0.35 positional`);
   }
  }
 }
}

function queueEarthquakeCrack(dim, player) {
 if (isInstanceExcluded(player)) return;
 if (earthquakeQueue.length >= CFG.maxEarthquakeQueue) return;
 const level = disasterLevel;
 const length = Math.min(24, 6 + Math.floor(level * 1.7));
 const branches = Math.min(4, 1 + Math.floor(level / 4));
 const halfWidth = Math.floor(Math.sqrt(Math.max(0, level)) / 1.5);
 const start = centerForPlayer(player, 13 + Math.min(10, level), 4);
 const baseY = surfaceY(dim, start.x, player.location.y, start.z);
 const mainAngle = Math.random() * Math.PI * 2;

 for (let branch = 0; branch < branches; branch++) {
  const ang = mainAngle + (branch - (branches - 1) / 2) * (0.28 + Math.random() * 0.25);
  const branchLength = Math.max(4, length - branch * 2);

  for (let i = 0; i < branchLength && earthquakeQueue.length < CFG.maxEarthquakeQueue; i++) {
   const wobble = Math.sin(i * 1.35 + branch) * (0.35 + level * 0.035);
   const centerX = start.x + Math.cos(ang) * i + Math.cos(ang + Math.PI / 2) * wobble;
   const centerZ = start.z + Math.sin(ang) * i + Math.sin(ang + Math.PI / 2) * wobble;

   for (let w = -halfWidth; w <= halfWidth && earthquakeQueue.length < CFG.maxEarthquakeQueue; w++) {
    const x = Math.floor(centerX + Math.cos(ang + Math.PI / 2) * w);
    const z = Math.floor(centerZ + Math.sin(ang + Math.PI / 2) * w);
    const y = surfaceY(dim, x, baseY, z);
    const key = `${x},${y},${z}`;
    if (earthquakeQueuedKeys.has(key)) continue;

    try {
     const b = dim.getBlock({ x, y, z });
     if (!b || b.isAir || isProtectedBlock(b.typeId) || isSafeArea(dim.id, { x, y, z })) continue;
     earthquakeQueuedKeys.add(key);
     earthquakeQueue.push({ x, y, z, key, delay: i * 3 + branch * 5 + Math.abs(w), stage: 0 });
    } catch (_) {}
   }
  }
 }
}

function processEarthquakeQueue(dim) {
 let processed = 0;
 for (let i = 0; i < earthquakeQueue.length && processed < 2; i++) {
  const q = earthquakeQueue[i];
  if (isInstanceArea(dim.id, q)) {
   earthquakeQueuedKeys.delete(q.key);
   earthquakeQueue.splice(i--, 1);
   continue;
  }
  if (q.delay > 0) {
   q.delay--;
   continue;
  }

  const loc = { x: q.x + 0.5, y: q.y + 1.0, z: q.z + 0.5 };
  if (q.stage < 2) {
   vanillaCampfireSmoke(dim, loc);
   if (q.stage === 0) safeCmd(dim, `playsound step.stone @a ${q.x} ${q.y} ${q.z} 0.35 0.55`);
   if (q.stage === 1) safeCmd(dim, `playsound dig.stone @a ${q.x} ${q.y} ${q.z} 0.48 0.48`);
   q.stage++;
   q.delay = Math.max(2, 6 - Math.min(4, disasterLevel));
   processed++;
   continue;
  }

  for (let depth = 0; depth < 4; depth++) {
   const by = q.y - depth;
   try {
    const b = dim.getBlock({ x: q.x, y: by, z: q.z });
    if (settings.blockDamage && !isSafeArea(dim.id, { x: q.x, y: by, z: q.z }) && b && !b.isAir && !isProtectedBlock(b.typeId)) {
     b.setPermutation(BlockPermutation.resolve("minecraft:air"));
    }
   } catch (_) {}
  }
  vanillaCampfireSmoke(dim, { x: q.x + 0.5, y: q.y + 0.7, z: q.z + 0.5 });

  earthquakeQueuedKeys.delete(q.key);
  earthquakeQueue.splice(i, 1);
  i--;
  processed++;
 }
}

function earthquakeTick(dim, players) {
 const level = disasterLevel;
 const shakeInterval = Math.max(7, 17 - level);
 if (activeTick % shakeInterval === 0) {
  const intensity = Math.min(1.25, 0.20 + level * 0.10);
  const duration = Math.min(0.70, 0.28 + level * 0.035);
  for (const p of players) {
   safeCmd(p, `camerashake add @s ${intensity.toFixed(2)} ${duration.toFixed(2)} positional`);
   if (activeTick % (shakeInterval * 2) === 0) {
    const c = centerForPlayer(p, Math.min(18, 9 + level), 3);
    const y = surfaceY(dim, c.x, p.location.y, c.z);
    vanillaCampfireSmoke(dim, { x: c.x, y: y + 1, z: c.z });
    safeCmd(dim, `playsound dig.stone @a ${c.x} ${y} ${c.z} 0.40 0.42`);
   }
  }
 }

 const crackInterval = Math.max(34, 72 - level * 5);
 if (activeTick % crackInterval === 0 && earthquakeQueue.length < CFG.maxEarthquakeQueue) {
  for (const p of players.slice(0, Math.min(3, players.length))) queueEarthquakeCrack(dim, p);
 }
 processEarthquakeQueue(dim);
}

function disasterTick() {
 // The only effects on an empty meteor frame or between lightning pulses were
 // full participant queries. Retain native collision and protection checks on impact.
 if (disaster.id === "lightning" && activeTick % pulse(Math.max(8, 28 - disasterLevel * 2))) return;
 if (disaster.id === "meteors" && !meteors.length && activeTick % pulse(Math.max(10, 24 - disasterLevel * 2))) return;
 let dim;
 try { dim = world.getDimension(activeDimensionId); } catch (_) { return stopGame(null, "目标维度不可用，灾害已停止。"); }
 const players = participantsFor(activeDimensionId, dim);
 if (!players.length) {
  if (tornado || meteors.length || floodBlocks.size || earthquakeQueue.length) cleanupWorld();
  return;
 }

 if (disaster.id === "tornado") tornadoTick(dim, players);
 else if (disaster.id === "meteors") meteorTick(dim, players);
 else if (disaster.id === "flood") floodTick(dim, players);
 else if (disaster.id === "lightning") lightningTick(dim, players);
 else if (disaster.id === "earthquake") earthquakeTick(dim, players);
}

function checkParticipants(afterDeath = false) {
 if (!gameStarted || phase === "cooldown") return;
 let present = 0;
 for (const [id,p] of runParticipants) {
  if (deathChecks.has(id)) { present++; continue; }
  if (deadParticipants.has(id)) continue;
  if (inDisasterArea(p)) { present++; continue; }
  runParticipants.delete(id);
  if (fogOwners.has(id)) clearFog(p);
 }
 if (!present) {
  stopGame(null, afterDeath ? "当前参与者全部死亡，本次灾害事件已经结束。" : "参与者已全部离场，本次灾害事件已经结束。");
 }
}

function deathReceipt(player) {
 try { return player.getTags().find(tag => tag.startsWith("apoc:death_id:")); } catch { return undefined; }
}

// The first native death can precede Life's pending tag. A true death can
// instead lose its tag on auto-respawn, leaving only the new receipt.
function resolveDeath(id, check) {
 if (deathChecks.get(id) !== check) return;
 const p = runParticipants.get(id);
 if (!p) return;
 const receipt = deathReceipt(p);
 if (!check.final && !p.hasTag("apoc:true_death") && !(receipt && receipt !== check.receipt)) {
  if (check.spawning && !check.spawned) return;
  if (check.claimed || rescueLocked(p)) {
   // Leave the cross-dimension handoff alone until Life pulls the player back.
   if (p.hasTag("apoc:downed_pending") && !inDisasterArea(p) && system.currentTick < check.until) return;
   deathChecks.delete(id);
   return;
  }
  if (!check.spawned && system.currentTick < check.until) {
   try { if (p.getComponent?.("minecraft:health")?.currentValue <= 0) return; }
   catch { return; } // The old entity handle can be unavailable until spawn.
  }
 }
 deathChecks.delete(id);
 deadParticipants.add(id);
 if (fogOwners.has(id)) clearFog(p);
 setScore(p, "ds_streak", 0);
 setScore(p, "ds_cycle", 0);
 checkParticipants(true);
}

world.afterEvents.playerLeave?.subscribe(({ playerId }) => {
 exploration.delete(playerId);
 rosterTick = -1;
 autoRoster=undefined;
 fogOwners.delete(playerId);
 deathChecks.delete(playerId);
 if (runParticipants.delete(playerId)) checkParticipants();
});
world.afterEvents.playerSpawn.subscribe(ev => {
 rosterTick = -1;
 autoRoster=undefined;
 const p = ev.player;
 if (runParticipants.has(p.id)) runParticipants.set(p.id, p);
 const check = deathChecks.get(p.id);
 if (check) {
  const id = p.id;
  check.spawning = true;
  check.claimed ||= rescueLocked(p) && !p.hasTag("apoc:true_death");
  system.runTimeout(() => {
   check.spawned = true;
   resolveDeath(id, check);
  }, 2);
 }
 system.run(() => {
  if (ev.initialSpawn && !fogOwners.has(p.id)) clearFog(p);
  if (isPvpPlayer(p) || isInstanceExcluded(p)) return;
  if (!initialized) ensureObjectives();
  ensurePlayerScores(p);
  if (gameStarted && phase !== "cooldown" && !deadParticipants.has(p.id) && !rescueLocked(p) && inDisasterArea(p)) {
   runParticipants.set(p.id, p);
  }
  if (ev.initialSpawn && isAdmin(p)) {
   try { p.sendMessage("§a[独立自然灾害] v1.3.15 已加载。主世界首次探索 2～4 分钟，后续按区域等级累计，摸金都市 20～40 分钟；资源包已声明灵动视效兼容。"); } catch (_) {}
  }
 });
});

world.afterEvents.entityDie.subscribe(ev => {
 const e = ev.deadEntity;
 if (!gameStarted || phase === "cooldown" || e.typeId !== "minecraft:player" ||
     !runParticipants.has(e.id) || deadParticipants.has(e.id) || !inDisasterArea(e)) return;
 const id = e.id, final = e.hasTag("apoc:true_death");
 if (deathChecks.has(id) && !final) return;
 const check = { final, claimed: !final && rescueLocked(e), receipt: deathReceipt(e), until: system.currentTick + 42 };
 deathChecks.set(id, check);
 if (final) resolveDeath(id, check);
 else system.runTimeout(() => resolveDeath(id, check), 2);
});

function bootSystem(showMessage = false) {
 try {
  ensureObjectives();
  if (!initialized) return false;
  for (const p of onlinePlayers()) ensurePlayerScores(p);
  if (showMessage) {
   try { world.sendMessage("§a[Natural Disasters] §fSystem ready. Use the §cDisaster Controller §fto begin."); } catch (_) {}
  }
  return true;
 } catch (_) {
  initialized = false;
  return false;
 }
}

function chooseTargetDimension(requestedDimensionId) {
 const allowed = allowedDimensionIds();
 if (!allowed.length) return null;
 const playersIn = id => onlinePlayers().some(player => {
  try { return !isInstanceExcluded(player) && player.dimension.id === id; } catch (_) { return false; }
 });
 if (requestedDimensionId && allowed.includes(requestedDimensionId) && playersIn(requestedDimensionId)) return requestedDimensionId;
 const occupied = allowed.filter(id => {
  try { world.getDimension(id); return playersIn(id); } catch (_) { return false; }
 });
 return occupied.length ? occupied[Math.floor(Math.random() * occupied.length)] : null;
}

function stopGame(source, reason = "管理员停止了当前灾害。") {
 if(activeAutoRegion?.level)notifyRegion(activeAutoRegion.name,0);
 const wasRunning = gameStarted;
 cleanupWorld();
 gameStarted = false;
 setPhase("idle", 0);
 activeTick = 0;
 clearParticipants();
 activeAutoRegion = null;
 manualCenter = null;
 scheduleNextAuto();
 publishState();
 if (wasRunning) {
  try { world.sendMessage(`§a[自然灾害] §f${reason}`); } catch (_) {}
 } else {
  try { source?.sendMessage("§8当前没有正在运行的自然灾害。"); } catch (_) {}
 }
}

function startGame(source, requestedDisasterId = "", requestedDimensionId = "", requestedDifficulty = undefined) {
 try {
  loadSettings();
  if (source?.typeId === "minecraft:player" && isInstanceExcluded(source)) {
   source.sendMessage("§e副本区域内不会启动自然灾害。");
   return;
  }
  if (source?.typeId === "minecraft:player" && !isAdmin(source)) {
   source.sendMessage("§c只有管理员可以启动自然灾害。");
   return;
  }
  if (!settings.enabled) {
   try { source?.sendMessage("§c自然灾害总开关已关闭，请用独立灾害控制器重新启用。"); } catch (_) {}
   return;
  }
  if (!initialized && !bootSystem(false)) {
   try { source?.sendMessage("§e[Natural Disasters] Preparing scoreboards... starting in a moment."); } catch (_) {}
   system.runTimeout(() => {
    if (bootSystem(false)) startGame(source, requestedDisasterId, requestedDimensionId, requestedDifficulty);
    else {
     try { source?.sendMessage("§c[Natural Disasters] Scoreboard initialization failed. Check Content Log for the exact error."); } catch (_) {}
    }
   }, 20);
   return;
  }

  // If already running, do not duplicate loops or reset progress accidentally.
  if (gameStarted) {
   try { source?.sendMessage(`§e[Natural Disasters] §fEvents are already running: ${disaster.name} §8| §fLevel ${disasterLevel}.`); } catch (_) {}
   return;
  }

  const manual = source?.typeId === "minecraft:player";
  if (manual) {
   activeAutoRegion = null;
   scheduledAutoRegion = null;
   manualCenter = {
    dimension: source.dimension.id,
    x: Number(source.location.x),
    y: Number(source.location.y),
    z: Number(source.location.z),
   };
  } else {
   manualCenter = null;
   const next=chooseOccupiedAutoRegion();
   if(!next || next.delay>0){scheduleNextAuto();publishState();return;}
   // Use current coordinates and level even if the old timer belonged to a different region.
   activeAutoRegion=next.region;
   scheduledAutoRegion=null;
  }

  const selected = DISASTERS.find(entry => entry.id === requestedDisasterId) || weightedDisaster();
  const targetDimensionId = chooseTargetDimension(requestedDimensionId || manualCenter?.dimension || activeAutoRegion?.dimension);
  if (!targetDimensionId) {
   activeAutoRegion = null;
   manualCenter = null;
   try { source?.sendMessage("§c没有可用目标：已启用的主世界或摸金都市中至少需要一名在线玩家。"); } catch (_) {}
   scheduleNextAuto();
   return;
  }

  cleanupWorld();
  gameStarted = true;
  bootMessageShown = true;
  disaster = selected;
  disasterIndex = Math.max(0, DISASTERS.findIndex(entry => entry.id === selected.id));
  disasterLevel = Math.floor(clamp(requestedDifficulty, 0, 10, settings.difficulty));
  activeDimensionId = targetDimensionId;
  clearParticipants();
  const participants = participantsFor(targetDimensionId);
  if(activeAutoRegion&&!participants.length){
   gameStarted=false;activeAutoRegion=null;scheduleNextAuto();publishState();return;
  }
  if(activeAutoRegion)recordAutomaticStart(participants,activeAutoRegion);
  setGlobalScore("DISASTER_INDEX", disasterIndex);
  setGlobalScore("WORLD_LEVEL", disasterLevel);
  armAuto();

  if (settings.warningSeconds > 0) {
   setPhase("warning", settings.warningSeconds);
   publishState();
  } else {
   startDisaster(participants);
  }
 } catch (error) {
  console.error(`[NaturalDisasters] start failed: ${error?.stack || error}`);
  try { source?.sendMessage(`§c自然灾害启动失败：${error}`); } catch (_) {}
 }
}

function saveSettings() {
 try { world.setDynamicProperty(SETTINGS_KEY, JSON.stringify(settings)); } catch (_) {}
}

function openControllerMenu(player) {
 if (!isAdmin(player)) return player?.sendMessage("§c只有管理员可以使用独立灾害控制器。");
 const activeText = gameStarted ? `${disaster.name} §8· §f${phase} §8· §f${remaining}s` : "§a当前无灾害";
 const form = new ActionFormData()
  .title("§l§c独立自然灾害控制器")
  .body(`§e主世界按区域等级调度，自动灾害避开动态事件。\n§e状态：${activeText}\n§e自动灾害：${settings.autoEnabled ? "§a开启" : "§c关闭"}\n§e安全区和一级区无自动灾害，首次野外探索 2～4 分钟\n§e二至六级依次为 10～15、8～12、6～10、5～8、4～6 分钟\n§e摸金都市间隔：§e20～40 分钟\n§e已排除：§a${STANDALONE_CONFIG.safeRegions.map(region => region.name).join("、")}\n§e下次目标：§e${scheduledAutoRegion?.name || "等待区域玩家"}\n§e下次检查：§e${Number.isFinite(nextAutoTick) ? Math.max(0, Math.ceil((nextAutoTick - system.currentTick) / 20)) : "--"} 秒\n§e手动释放：以管理员当前位置为中心 ${STANDALONE_CONFIG.manualRadius} 格`)
  .button("§6随机灾害")
  .button("§f龙卷风")
  .button("§c陨石雨")
  .button("§d雷暴")
  .button(settings.autoEnabled ? "§c关闭自动灾害" : "§a开启自动灾害")
  .button("§4停止当前灾害")
  .button("§8关闭");
 form.show(player).then(result => {
  if (result.canceled || result.selection === 6) return;
  const ids = ["", "tornado", "meteors", "lightning"];
  if (result.selection <= 3) return startGame(player, ids[result.selection], player.dimension.id, settings.difficulty);
  if (result.selection === 4) {
   settings.autoEnabled = !settings.autoEnabled;
   saveSettings();
   if (settings.autoEnabled) scheduleNextAuto();
   else {
    armAuto();
    scheduledAutoRegion = null;
   }
   player.sendMessage(`§a自动灾害已${settings.autoEnabled ? "开启" : "关闭"}。`);
   return;
  }
  if (result.selection === 5) stopGame(player);
 }).catch(error => player.sendMessage(`§c控制器菜单打开失败：${error}`));
}

function decodeSapiEnvelope(rawMessage) {
 const raw = String(rawMessage || "");
 if (!raw.startsWith("__sapi_player__=")) return { playerName: "", data: raw };
 const values = {};
 for (const part of raw.split("&")) {
  const separator = part.indexOf("=");
  if (separator < 0) continue;
  const key = part.slice(0, separator);
  const encoded = part.slice(separator + 1);
  try { values[key] = decodeURIComponent(encoded); }
  catch (_) { values[key] = encoded; }
 }
 return { playerName: String(values.__sapi_player__ || ""), data: String(values.data || "") };
}

function resolveScriptEventPlayer(event, envelope) {
 const direct = event.sourceEntity?.typeId === "minecraft:player"
  ? event.sourceEntity
  : event.initiator?.typeId === "minecraft:player"
   ? event.initiator
   : null;
 if (direct) return direct;
 if (!envelope.playerName) return null;
 return onlinePlayers().find(player => player.name === envelope.playerName) || null;
}

// Register the controller as a real custom item component during startup.
// This is the primary activation path.
try {
 system.beforeEvents.startup.subscribe((initEvent) => {
  try {
   initEvent.itemComponentRegistry.registerCustomComponent("sando_standalone:start_disasters", {
    onUse(event) {
     system.run(() => openControllerMenu(event.source));
    }
   });
  } catch (_) {}
 });
} catch (_) {}

// Backup activation path in case a platform handles generic item use differently.
try {
 world.afterEvents.itemUse.subscribe((ev) => {
  try {
   if (ev.itemStack?.typeId === "sando_standalone:disaster_controller") {
    system.run(() => openControllerMenu(ev.source));
   }
  } catch (_) {}
 });
} catch (_) {}

// Optional native commands; these are handled entirely inside this pack.
try {
 system.afterEvents.scriptEventReceive.subscribe(ev => {
  if (!ev.id?.startsWith("sando_standalone:")) return;
  const envelope = decodeSapiEnvelope(ev.message);
  const source = resolveScriptEventPlayer(ev, envelope);
  if (!source || !isAdmin(source)) return;
  if (ev.id === "sando_standalone:menu") system.run(() => openControllerMenu(source));
  else if (ev.id === "sando_standalone:start") system.run(() => startGame(source, envelope.data.trim(), source.dimension.id, settings.difficulty));
  else if (ev.id === "sando_standalone:stop") system.run(() => stopGame(source));
 });
} catch (_) {}

function setPhase(next, seconds) {
 if (phaseTimer !== undefined) system.clearRun(phaseTimer);
 phaseTimer = undefined;
 phase = next;
 remaining = seconds;
 if (next === "idle") return;
 // No per-tick callback during warning, cooldown or time between events.
 phaseTimer = system.runInterval(tickPhase, next === "active" ? 1 : 20);
}

function tickPhase() {
 if (!gameStarted) return;
 if (phase === "active") {
  activeTick++;
  if (opening) openingTick();
  disasterTick();
  if (!gameStarted || activeTick % 20 !== 0) return;
  refreshFog();
 }
 if (phase !== "cooldown") {
  for (const [id,check] of deathChecks) if (system.currentTick >= check.until) resolveDeath(id, check);
  checkParticipants();
  if (!gameStarted) return;
 }
 remaining--;
 if (remaining > 0) return;
 if (phase === "warning") startDisaster();
 else if (phase === "active") finishDisaster();
 else advanceSequence();
}

function initialize() {
 loadSettings();
 if (!bootSystem(false)) { system.runTimeout(initialize, 20); return; }
 if (!gameStarted && settings.autoEnabled) scheduleNextAuto();
 publishState();
}
system.runTimeout(initialize, 20);

// Preserve the existing settings and inter-pack heartbeat cadence. The actual
// event deadline is a one-shot timeout, independent of this notification.
system.runInterval(() => {
 if (!initialized) return;
 loadSettings();
 if (!settings.enabled && gameStarted) stopGame(null, "自然灾害总开关已关闭，当前事件终止。");
 if (gameStarted && phase==="cooldown" && settings.enabled && settings.autoEnabled) scheduleNextAuto(true);
 if (!gameStarted) {
  if (settings.enabled && settings.autoEnabled) scheduleNextAuto(true);
  else if ((!settings.enabled || !settings.autoEnabled) && autoTimer !== undefined) armAuto();
 }
 publishState();
}, 100);
