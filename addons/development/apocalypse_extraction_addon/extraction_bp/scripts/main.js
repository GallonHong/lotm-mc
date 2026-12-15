import { startCityCoinRun, clearCityCoinRun, settleCityDeathCoins } from "./cityCoins.js";
import { world, system, EquipmentSlot, BlockVolume, BlockTypes } from "@minecraft/server";
import { ActionFormData, MessageFormData } from "@minecraft/server-ui";
import { CONFIG } from "./config.js";
import { assignMobArmor } from "./mobArmor.js";
import { tickCityDoors } from "./cityDoors.js";
import { RANDS_ALL_SMALL_HOUSES, RANDS_ALL_CARS, RANDS_ALL_SIZES, RANDS_ALL_SPAWNERS, RANDS_ALL_JIGSAWS } from "./data/randsCityData.js";

console.warn(`[ExtractionCity] v${CONFIG.version} initializing...`);

const DIMENSION_BOOTSTRAP_HEARTBEAT = "interop:apoc_extraction_dimension_bootstrap:v1";
const DIMENSION_BOOTSTRAP_ERROR = "interop:apoc_extraction_dimension_error:v1";

const extractionJobs = new Map();
const deathChecks = new Map();
const returnJobs = new Map();
const pendingReturn = new Set();
const backpackSnapshots = new Map();
const insuredReturns = new Map();
const navigationChatTicks = new Map();
let mobSpawnFailureNoticeTick = -1200;
let cityBuildPromise = null;
let cityReadyInSession = false;
let cityServicesCheckedInSession = false;
let nextServiceRetryTick = 0;
let activeHorde = null;
let nextHordeAllowedTick = 0;

const LEGACY_EXTRACTION_POINTS = Object.freeze([
 { x: -256, z: -352 }, { x: 0, z: -352 }, { x: 256, z: -352 },
 { x: -352, z: -256 }, { x: -352, z: 0 }, { x: -352, z: 256 },
 { x: 352, z: -256 }, { x: 352, z: 0 }, { x: 352, z: 256 },
 { x: -256, z: 352 }, { x: 0, z: 352 }, { x: 256, z: 352 }
]);

const APOCALYPSE_MOBS = Object.freeze({
 swarm: "apoc:infected_city_swarm",
 glutton: "apoc_boss:mutant_drowned",
 amalgam: "apoc_boss:mutant_zombie",
 basic: "apoc:infected_basic",
 runner: "apoc:infected_runner",
 spitter: "apoc:infected_spitter",
 shrieker: "apoc:infected_shrieker",
 charger: "apoc:infected_charger",
 hunter: "apoc:infected_hunter",
 mutant: "apoc:infected_mutant",
 heavy: "apoc:infected_heavy",
 tyrant: "apoc:infected_tyrant",
 broodmother: "apoc:infected_broodmother"
});

const CITY_PHANTOM = "minecraft:phantom";

const CRATE_LAYOUT = Object.freeze([
 // All four locations sit on the permanent two-cell road cross. Every slot
 // independently rolls the same city-wide quality pool; no tier has a global
 // count cap or a district allow-list.
 { dx: -4, dz: -20 },
 { dx: 12, dz: 20 },
 { dx: -20, dz: 4 },
 { dx: 20, dz: -4 }
]);

const CRATE_BLOCK_BY_TIER = Object.freeze({
 common: "daily:loot_crate_common",
 rare: "daily:loot_crate_rare",
 epic: "daily:loot_crate_epic",
 legendary: "daily:loot_crate_legendary",
 mythic: "daily:loot_crate_mythic"
});

const CRATE_PAD_BY_TIER = Object.freeze({
 common: "minecraft:stone_bricks",
 rare: "minecraft:light_blue_concrete",
 epic: "minecraft:purple_concrete",
 legendary: "minecraft:yellow_concrete",
 mythic: "minecraft:magenta_concrete"
});

const PREMIUM_CRATE_TIERS = Object.freeze(["legendary", "mythic"]);

// These are the exact X/Z footprints of the nine RandS landmark structures.
// The original add-on lets Jigsaw reserve these cells. In the runtime void
// dimension we reproduce that reservation explicitly, then fill every unused
// 16x16 cell with an actual RandS street piece.
const RANDS_BUILDING_FOOTPRINTS = Object.freeze({
 // groundOffset is the structure-local layer that represents street level.
 // RandS saved several towers with their underground foundation starting at
 // layer 0, while the smaller buildings were saved directly at street level.
 b1: { xCells: 1, zCells: 1, height: 46, groundOffset: 9 },
 b2: { xCells: 2, zCells: 2, height: 50, groundOffset: 9 },
 b3: { xCells: 1, zCells: 2, height: 55, groundOffset: 2 },
 b4: { xCells: 1, zCells: 1, height: 50, groundOffset: 10 },
 b5: { xCells: 1, zCells: 1, height: 50, groundOffset: 9 },
 b6: { xCells: 1, zCells: 1, height: 45, groundOffset: 10 },
 b7: { xCells: 2, zCells: 2, height: 55, groundOffset: 1 },
 b8: { xCells: 1, zCells: 2, height: 31, groundOffset: 2 },
 b9: { xCells: 2, zCells: 2, height: 33, groundOffset: 3 }
});

const RANDS_STREET_STRUCTURES = Object.freeze([
 "road1", "road2", "road3", "road4",
 "cross1", "cross2", "cross3", "cross4", "cross5", "cross6",
 "corner1", "corner2", "corner3", "corner4", "corner5", "corner6", "corner7", "corner8",
 "center1"
]);

// RandS also ships eleven distinct 16x16 building shells. The previous
// materialized layout ignored them and repeated only b1..b9 in every district,
// which made the city look like a single cloned building. These structures are
// now distributed through each block around a permanent two-cell road cross.
const RANDS_SMALL_HOUSES = Object.freeze([
 "house1", "house2", "house3", "house4", "house5", "house6",
 "house7", "house8", "house9", "house10", "house11"
]);

// Structure-load does not apply Jigsaw processors. These offsets are read from
// the RandS .mcstructure files used by the runtime layout, so every original
// mob-spawner marker can receive its own deterministic crate quality instead
// of every marker in one house being replaced by the same block.
const RANDS_SPAWNER_MARKERS = Object.freeze({
 b8: Object.freeze([[4, 2, 22]]),
 house1: Object.freeze([[3, 1, 5], [12, 1, 8], [12, 5, 8]]),
 house2: Object.freeze([[4, 1, 9], [9, 1, 8], [12, 5, 6]]),
 house3: Object.freeze([[4, 1, 10], [6, 9, 7], [9, 5, 11], [9, 9, 7], [11, 1, 5]]),
 house4: Object.freeze([[4, 1, 5], [7, 5, 5], [7, 9, 4], [8, 5, 7]]),
 house5: Object.freeze([[5, 2, 6], [5, 5, 12], [9, 5, 12]]),
 house6: Object.freeze([[6, 1, 8], [6, 1, 12], [12, 1, 12]]),
 house7: Object.freeze([[7, 2, 7], [8, 5, 7]]),
 house8: Object.freeze([[4, 2, 8], [8, 6, 9], [11, 2, 9]]),
 house9: Object.freeze([[4, 1, 7], [4, 5, 7]]),
 house10: Object.freeze([[4, 5, 11], [11, 1, 11]]),
 house11: Object.freeze([[11, 5, 8], [11, 9, 8], [11, 13, 8]])
});

const RANDS_LANDMARKS = Object.freeze(Object.keys(RANDS_BUILDING_FOOTPRINTS));
const LANDMARK_ANCHORS = Object.freeze([
 { column: 0, row: 0 }, { column: 5, row: 0 },
 { column: 0, row: 5 }, { column: 5, row: 5 }
]);

function deterministicIndex(districtIndex, row, column, length, salt = 0) {
 const value = Math.imul(districtIndex + 1, 73856093) ^ Math.imul(row + 11, 19349663) ^ Math.imul(column + 17, 83492791) ^ salt;
 return (value >>> 0) % length;
}

function isDistrictRoadCell(row, column) {
 return row === 3 || row === 4 || column === 3 || column === 4;
}

const INSURED_EQUIPMENT = Object.freeze([
 EquipmentSlot.Head,
 EquipmentSlot.Chest,
 EquipmentSlot.Legs,
 EquipmentSlot.Feet,
 EquipmentSlot.Offhand
]);

function subscribe(signal, label, handler) {
 if (!signal || typeof signal.subscribe !== "function") {
  console.warn(`[ExtractionCity] ${label} event unavailable.`);
  return false;
 }
 try { signal.subscribe(handler); return true; }
 catch (error) { console.warn(`[ExtractionCity] ${label} subscribe failed: ${error}`); return false; }
}

function scriptEventContext(event) {
 let player = event.sourceEntity?.typeId === "minecraft:player" ? event.sourceEntity : null;
 if (!player && event.initiator?.typeId === "minecraft:player") player = event.initiator;
 let message = String(event.message || "");
 const match = /^__sapi_player__=([^&]*)&data=([\s\S]*)$/.exec(message);
 if (match) {
  let playerName = "";
  try { playerName = decodeURIComponent(match[1]); } catch { playerName = match[1]; }
  try { message = decodeURIComponent(match[2]); } catch { message = match[2]; }
  if (!player) player = world.getAllPlayers().find(value => value.name === playerName) || null;
 }
 // 单人测试世界中，某些版本把玩家手动执行的 /scriptevent 也报告为 Server。
 if (!player) {
  const online = world.getAllPlayers();
  if (online.length === 1) player = online[0];
 }
 return { player, message };
}

function acknowledgeMenuRequest(player, rawRequestId = "") {
 let requestId = Number(rawRequestId) || 0;
 try { requestId ||= Number(player.getDynamicProperty(CONFIG.menuRequestKey) || 0); } catch {}
 if (!requestId) requestId = Date.now();
 // Properties are scoped to the owning pack. Reply explicitly so SAPI can
 // cancel the request even when it cannot see this pack's local receipt.
 if(Number.isSafeInteger(requestId)&&requestId>0){
  // A bare array starts with '[' and is rejected by the native command parser.
  const receipt = encodeURIComponent(JSON.stringify([player.id, requestId]));
  try { player.runCommand("scriptevent sapi:extraction_ack v1:" + receipt); } catch {}
 }

 try {
  if (Number(player.getDynamicProperty(CONFIG.menuAckKey) || 0) === requestId) return false;
  player.setDynamicProperty(CONFIG.menuAckKey, requestId);
  player.setDynamicProperty(CONFIG.menuRequestKey, undefined);
 } catch {}
 system.run(() => openMenu(player));
 return true;
}

function isAdmin(player) {
 try { return player.hasTag("admin") || player.hasTag("administrator") || player.isOp(); } catch { return false; }
}

function parse(raw, fallback) {
 try { return typeof raw === "string" ? JSON.parse(raw) : fallback; } catch { return fallback; }
}

function extractionDimension() {
 try { return world.getDimension(CONFIG.dimensionId); } catch { return null; }
}

function distance2D(a, b) { return Math.hypot(Number(a.x) - Number(b.x), Number(a.z) - Number(b.z)); }

function customPoints() {
 const saved = parse(world.getDynamicProperty(CONFIG.pointsKey), null);
 return Array.isArray(saved) ? saved.filter(point => String(point?.id || "").startsWith("custom_")) : [];
}

function points() {
 return [...CONFIG.extractionPoints, ...customPoints()].slice(0, 32);
}

function weighted(entries) {
 const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
 let roll = Math.random() * total;
 for (const entry of entries) { roll -= entry.weight; if (roll <= 0) return entry; }
 return entries[entries.length - 1];
}

function isAir(block) {
 const id = String(block?.typeId || "");
 return block?.isAir === true || id === "minecraft:air" || id === "minecraft:cave_air" || id === "minecraft:void_air";
}

function isUnsafeFloor(block) {
 const id = String(block?.typeId || "");
 return !block || isAir(block) || id.includes("water") || id.includes("lava") ||
  id.includes("leaves") || id.includes("glass") || id.includes("fence") ||
  id.includes("slab") || id.includes("stairs") || id.includes("wall") ||
  id.includes("iron_bars") || id.includes("trapdoor") || id.includes("carpet") ||
  id.includes("bed") || id.includes("wool") || id.includes("loot_crate") || id.includes("spawner");
}

function cityMobStandingSpot(dimension,x,y,z) {
 const at = h => dimension.getBlock({x,y:h,z});
 const floor = at(y);
 if (isUnsafeFloor(floor) || floor.typeId === "minecraft:powder_snow") return null;
 const layer = "minecraft:snow_layer";
 if (floor.typeId === layer) {
  const support = at(y-1);
  if (isUnsafeFloor(support) || support.typeId === "minecraft:powder_snow") return null;
 }
 let feet = at(y+1);
 if (feet?.typeId === layer) {
  y++;
  feet = at(y+1);
 }
 if (!isAir(feet) || !isAir(at(y+2))) return null;
 return {x:x+0.5,y:y+1,z:z+0.5};
}

function standingGround(dimension, x, z, preferredY = CONFIG.cityBaseY) {
 x = Math.floor(x); z = Math.floor(z);
 const candidates = [];
 for (let delta = 0; delta <= 24; delta++) {
  candidates.push(preferredY + delta);
  if (delta) candidates.push(preferredY - delta);
 }
 for (const floorY of candidates) {
  try {
   const floor = dimension.getBlock({ x, y: floorY, z });
   const feet = dimension.getBlock({ x, y: floorY + 1, z });
   const head = dimension.getBlock({ x, y: floorY + 2, z });
   if (!isUnsafeFloor(floor) && isAir(feet) && isAir(head)) return { x: x + 0.5, y: floorY + 1, z: z + 0.5 };
  } catch {}
 }
 try {
  const top = dimension.getTopmostBlock({ x, z });
  if (top && top.location.y < 315 && !isUnsafeFloor(top)) {
   const feet = dimension.getBlock({ x, y: top.location.y + 1, z });
   const head = dimension.getBlock({ x, y: top.location.y + 2, z });
   if (isAir(feet) && isAir(head)) return { x: x + 0.5, y: top.location.y + 1, z: z + 0.5 };
  }
 } catch {}
 return null;
}

function safeGround(dimension, x, z, searchRadius = 16) {
 const direct = standingGround(dimension, x, z);
 if (direct) return direct;
 for (let radius = 4; radius <= searchRadius; radius += 4) {
  for (let step = 0; step < 16; step++) {
   const angle = (Math.PI * 2 * step / 16) + radius * 0.13;
   const found = standingGround(dimension, x + Math.cos(angle) * radius, z + Math.sin(angle) * radius);
   if (found) return found;
  }
 }
 return null;
}

function storeReturn(player) {
 try {
  player.setDynamicProperty(CONFIG.returnKey, JSON.stringify({ dimension: player.dimension.id, ...player.location }));
 } catch {}
}

function waitTicks(ticks) {
 if (typeof system.waitTicks === "function") return system.waitTicks(ticks);
 return new Promise(resolve => system.runTimeout(resolve, ticks));
}

const ROTATIONS = Object.freeze(["0_degrees", "90_degrees", "180_degrees", "270_degrees"]);
function rotateMarker(dx, dy, dz, sx, sz, rotation) {
 if (rotation === "90_degrees") return [sz - 1 - dz, dy, dx];
 if (rotation === "180_degrees") return [sx - 1 - dx, dy, sz - 1 - dz];
 if (rotation === "270_degrees") return [dz, dy, sx - 1 - dx];
 return [dx, dy, dz];
}

function placePackStructure(dimension, structureId, location, rotation = "0_degrees") {
 const id = String(structureId || "");
 if (!/^[a-z0-9_.-]+:[a-z0-9_./-]+$/i.test(id)) throw new Error(`invalid structure id: ${id}`);
 try {
  // Nested ids must be quoted or the Bedrock command parser treats `/` as
  // an unexpected token.
  dimension.runCommand(`structure load "${id}" ${location.x} ${location.y} ${location.z} ${rotation} none`);
 } catch (commandError) {
  throw new Error(`structure ${id}: command=${commandError}`);
 }
}

let lastAreaRelease = -Infinity;
function releaseArea(dimension, id) {
 // All callers supply our own fixed, prefixed names. Do not remove other
 // packs' areas, even if the dimension is out of slots.
 try {
  if (dimension.runCommand(`tickingarea remove ${id}`)?.successCount > 0) lastAreaRelease = system.currentTick;
 } catch {}
}

function chunkSamples(from,to) {
 const samples=[];
 for (let x=Math.floor(from.x/16); x<=Math.floor(to.x/16); x++) {
  for (let z=Math.floor(from.z/16); z<=Math.floor(to.z/16); z++) {
   samples.push({x:x*16+8, y:CONFIG.cityBaseY, z:z*16+8});
  }
 }
 return samples;
}

async function waitForArea(dimension,from,to) {
 const missing = chunkSamples(from,to);
 // An accepted tickingarea may expose only part of its rectangle, even if
 // the central marker is readable. Retest only columns that were missing.
 for (const wait of [2,2,4,8]) {
  await waitTicks(wait);
  let left=0;
  for (const p of missing) {
   try { if (dimension.getBlock(p)?.typeId) continue; } catch {}
   missing[left++]=p;
  }
  if (!left) return null;
  missing.length=left;
 }
 return missing[0];
}

async function withTickingArea(dimension, areaId, from, to, action) {
 let detail = "";
 for (let attempt=0; attempt<3; attempt++) {
  // Re-adding a neighboring rectangle on the removal tick left a whole
  // column unreadable for 64+ ticks in Bedrock. Respect the release before
  // scheduling the next area. No idle loop runs between requests.
  const gap = 2 - (system.currentTick - lastAreaRelease);
  if (gap>0) await waitTicks(gap);
  try {
   const result = dimension.runCommand(`tickingarea add ${from.x} ${from.y} ${from.z} ${to.x} ${to.y} ${to.z} ${areaId} true`);
   if (!(result?.successCount>0)) throw new Error("未能申请临时加载区");
  } catch (error) {
   detail = String(error);
   if (attempt===0) releaseArea(dimension,areaId); // recover a stale ticket from a previous shutdown
   else if (attempt===1) await waitTicks(4);
   continue;
  }
  try {
   const unavailable = await waitForArea(dimension,from,to);
   if (!unavailable) return await action();
   detail = `区块尚未就绪（${unavailable.x}, ${unavailable.z}）`;
  } finally {
   releaseArea(dimension,areaId);
  }
 }
 throw new Error(`${areaId}：${detail}，请稍后重试。`);
}

const airBlockIds = ["minecraft:air","minecraft:cave_air","minecraft:void_air"];
let surfaceFilter;
let nativeSurfaceRepairs = 0;
let surfaceFallbacks = 0;
function repairNativeSurface(dimension,minX,minZ,maxX,maxZ,y) {
 // Use the engine's block filter when available. Keep the compatibility
 // check below for older runtimes or a region that did not verify.
 if (typeof dimension.fillBlocks !== "function" || typeof dimension.containsBlock !== "function" ||
     typeof BlockVolume !== "function") return false;
 try {
  if (!surfaceFilter) {
   const includeTypes = airBlockIds.filter(id=>{
    if (id==="minecraft:air") return true;
    try { return !!BlockTypes.get(id); } catch { return false; }
   });
   surfaceFilter = {includeTypes};
  }
  const volume = new BlockVolume({x:minX,y,z:minZ},{x:maxX,y,z:maxZ});
  if (dimension.containsBlock(volume,surfaceFilter,false)) {
   dimension.fillBlocks(volume,"minecraft:stone_bricks",{blockFilter:surfaceFilter,ignoreChunkBoundErrors:false});
   if (dimension.containsBlock(volume,surfaceFilter,false)) return false;
  }
  nativeSurfaceRepairs++;
  return true;
 } catch (error) {
  if (!surfaceFallbacks) console.warn(`[ExtractionCity] using compatible road check: ${error}`);
  return false;
 }
}

const roadCoordinates = [-256,-128,0,128,256];
function layRoadsInTile(dimension,minX,minZ,maxX,maxZ,y) {
 // All writes stay inside the checked area. A single 768-block line after
 // releasing the foundation tickets could cross dozens of unloaded chunks.
 for (const axis of roadCoordinates) {
  if (axis+5>=minX && axis-5<=maxX)
   dimension.runCommand(`fill ${Math.max(minX,axis-5)} ${y} ${minZ} ${Math.min(maxX,axis+5)} ${y} ${maxZ} minecraft:stone_bricks`);
  if (axis+5>=minZ && axis-5<=maxZ)
   dimension.runCommand(`fill ${minX} ${y} ${Math.max(minZ,axis-5)} ${maxX} ${y} ${Math.min(maxZ,axis+5)} minecraft:stone_bricks`);
 }
}

async function buildCityFoundationLayer(dimension, repairSurface = false) {
 const half = CONFIG.cityHalfSize;
 const size = CONFIG.cityTileSize;
 const surfaceY = CONFIG.cityBaseY + 1;
 let tileIndex = 0;
 for (let minX = -half; minX < half; minX += size) {
  for (let minZ = -half; minZ < half; minZ += size) {
   const maxX = Math.min(half - 1, minX + size - 1);
   const maxZ = Math.min(half - 1, minZ + size - 1);
   const areaId = (repairSurface ? "extract_surface_repair_" : "extract_foundation_") + tileIndex++;
   await withTickingArea(
    dimension,
    areaId,
    { x: minX, y: CONFIG.cityBaseY - 3, z: minZ },
    { x: maxX, y: CONFIG.cityBaseY + 4, z: maxZ },
    async () => {
     // Always write chunk-sized slices. A single successful probe in the
     // middle of a 128x128 command did not prove that its edge chunks were
     // persisted, which left long void seams in some custom dimensions.
     for (let x = minX; x <= maxX; x += 32) {
      for (let z = minZ; z <= maxZ; z += 32) {
       const x2 = Math.min(maxX, x + 31), z2 = Math.min(maxZ, z + 31);
       dimension.runCommand(`fill ${x} ${CONFIG.cityBaseY - 3} ${z} ${x2} ${CONFIG.cityBaseY} ${z2} minecraft:deepslate_tiles`);
      }
      await waitTicks(1);
     }
     if (!repairSurface) layRoadsInTile(dimension,minX,minZ,maxX,maxZ,surfaceY);
     else if (!repairNativeSurface(dimension,minX,minZ,maxX,maxZ,surfaceY)) {
      surfaceFallbacks++;
      for (const emptyBlock of airBlockIds) {
       try { dimension.runCommand(`fill ${minX} ${surfaceY} ${minZ} ${maxX} ${surfaceY} ${maxZ} minecraft:stone_bricks replace ${emptyBlock}`); } catch {}
      }
     }
    }
   );
  }
 }
}

async function repairCitySurfaceVoids(dimension) {
 // Structures may replace support below the road with saved air. Rebuild
 // supports and close surface holes during the same chunk residency.
 await buildCityFoundationLayer(dimension, true);
 world.setDynamicProperty(CONFIG.roadRepairVersionKey, CONFIG.roadRepairVersion);
}

async function buildCityFoundation(dimension) {
 await buildCityFoundationLayer(dimension);
}

const CRATE_WEIGHTS = Object.entries(CONFIG.crateTierWeights)
 .filter(([, weight]) => Number(weight) > 0).map(([tier, weight]) => [tier, Math.round(Number(weight) * 100)]);
const CRATE_WEIGHT_TOTAL = CRATE_WEIGHTS.reduce((sum, [, weight]) => sum + weight, 0);
function deterministicCrateTier(districtIndex, row, column, slotIndex, salt = 0) {
 if (CRATE_WEIGHT_TOTAL <= 0) return "common";
 let roll = deterministicIndex(
  districtIndex,
  row,
  column,
  CRATE_WEIGHT_TOTAL,
  salt ^ Math.imul(slotIndex + 1, 0x45d9f3b)
 );
 for (const [tier, weight] of CRATE_WEIGHTS) {
  roll -= weight;
  if (roll < 0) return tier;
 }
 return "common";
}

function structureMarkerCrateTier(districtIndex, row, column, markerIndex) {
 return deterministicCrateTier(districtIndex, row, column, markerIndex, 0x4c00f00d);
}

function mixedStructureCrateTiers(districtIndex, row, column, markerCount) {
 const tiers = Array.from(
  { length: markerCount },
  (_value, markerIndex) => structureMarkerCrateTier(districtIndex, row, column, markerIndex)
 );
 if (tiers.length > 1 && tiers.every(tier => tier === tiers[0])) {
  const index = deterministicIndex(districtIndex, row, column, tiers.length, 0x6d2b79f5);
  const promoted = { common: "rare", rare: "epic", epic: "legendary", legendary: "epic", mythic: "legendary" };
  tiers[index] = promoted[tiers[index]] || "rare";
 }
 return tiers;
}

function houseAt(index, row, column) {
 const pool = RANDS_ALL_SMALL_HOUSES.length ? RANDS_ALL_SMALL_HOUSES : RANDS_SMALL_HOUSES;
 const name = pool[deterministicIndex(index, row, column, pool.length, 0x19a4c3)];
 return { name, rot:ROTATIONS[deterministicIndex(index, row, column, 4, 0x77c9)],
  groundOffset:Number(RANDS_BUILDING_FOOTPRINTS[name]?.groundOffset || 0) };
}

// The indexed files contain no structure blocks. Only operate on an exact
// jigsaw ID, including the car overlay placed one block above the road.
function cleanIndexedJigsaws(dimension, x, y, z, name, rotation) {
 const offsets = RANDS_ALL_JIGSAWS[name], size = RANDS_ALL_SIZES[name];
 if (!offsets || !size) return false;
 for (const [ox,oy,oz] of offsets) {
  if (y+oy <= CONFIG.cityBaseY) continue; // covered by the permanent deck
  const [dx,dy,dz] = rotateMarker(ox,oy,oz,size[0],size[2],rotation);
  try {
   const block = dimension.getBlock({x:x+dx, y:y+dy, z:z+dz});
   if (block?.typeId !== "minecraft:jigsaw") return false;
   block.setType(y+dy === CONFIG.cityBaseY+1 ? "minecraft:deepslate_tiles" : "minecraft:air");
  } catch { return false; }
 }
 return true;
}

function replaceRandSMarkers(dimension, x, z, footprint, structureName, districtIndex, row, column, rotation = "0_degrees", car = null, stats = null) {
 const structureY = CONFIG.cityBaseY + 1 - Number(footprint.groundOffset || 0);
 const markers = RANDS_ALL_SPAWNERS[structureName] || RANDS_SPAWNER_MARKERS[structureName] || [];
 const sz = RANDS_ALL_SIZES[structureName] || [footprint.xCells * 16, footprint.height || 16, footprint.zCells * 16];
 const tiers = mixedStructureCrateTiers(districtIndex, row, column, markers.length);
 let verified = true;
 for (let markerIndex = 0; markerIndex < markers.length; markerIndex++) {
  const [rawDx, rawDy, rawDz] = markers[markerIndex];
  const [dx, dy, dz] = rotateMarker(rawDx, rawDy, rawDz, sz[0], sz[2], rotation);
  let block;
  try { block=dimension.getBlock({ x: x + dx, y: structureY + dy, z: z + dz }); } catch {}
  if (!block || block.typeId !== "minecraft:mob_spawner") { verified = false; continue; }
  const tier = tiers[markerIndex];
  const crateBlock = CRATE_BLOCK_BY_TIER[tier] || CRATE_BLOCK_BY_TIER.common;
  try { block.setType(crateBlock); }
  catch {
   try { block.setType("apoc:loot_crate"); }
   catch { try { block.setType("minecraft:chest"); } catch { verified = false; } }
  }
  if (stats?.crates) {
   if (block.typeId === crateBlock) {
    recordStructureCrate(stats.crates,tier,`structure_${districtIndex}_${row}_${column}_${markerIndex}`,{ x:x+dx, y:structureY+dy, z:z+dz });
   } else if (block.typeId === "minecraft:chest" || block.typeId === "apoc:loot_crate") stats.crates.counts.fallback++;
  }
 }
 if (verified) verified = cleanIndexedJigsaws(dimension, x, structureY, z, structureName, rotation);
 if (verified && car) verified = cleanIndexedJigsaws(dimension, x+4, CONFIG.cityBaseY+2, z+4, car, rotation);
 if (!verified) {
  // Unknown or mismatched template. Limit compatibility work to this footprint.
  if (stats) stats.fallbacks++;
  cleanUnindexedMarkers(dimension, x, z, structureY, footprint);
 }
 try {
  const ox = x + deterministicIndex(districtIndex, row, column, 12, 0x31a1) + 2;
  const oz = z + deterministicIndex(districtIndex, row, column, 12, 0x72b3) + 2;
  const topBlock = dimension.getBlock({ x: ox, y: CONFIG.cityBaseY + 1, z: oz });
  if (topBlock && topBlock.typeId === "minecraft:air") topBlock.setType("minecraft:moss_carpet");
 } catch {}
}

function cleanUnindexedMarkers(dimension, x, z, structureY, footprint) {
 const cleanMinY = Math.max(4, structureY - 8);
 for (let cellX = 0; cellX < footprint.xCells; cellX++) {
  for (let cellZ = 0; cellZ < footprint.zCells; cellZ++) {
   const minX = x + cellX * CONFIG.districtCellSize;
   const minZ = z + cellZ * CONFIG.districtCellSize;
   const maxX = minX + CONFIG.districtCellSize - 1;
   const maxZ = minZ + CONFIG.districtCellSize - 1;
   const maxY = structureY + Math.max(56, footprint.height + 2);
   try { dimension.runCommand(`fill ${minX} ${CONFIG.cityBaseY + 1} ${minZ} ${maxX} ${CONFIG.cityBaseY + 1} ${maxZ} minecraft:deepslate_tiles replace minecraft:jigsaw`); } catch {}
   for (let y0 = cleanMinY; y0 <= maxY; y0 += 64) {
    const y1 = Math.min(maxY, y0 + 63);
    const airMinY = Math.max(CONFIG.cityBaseY + 2, y0);
    if (airMinY <= y1) {
     try { dimension.runCommand(`fill ${minX} ${airMinY} ${minZ} ${maxX} ${y1} ${maxZ} minecraft:air replace minecraft:jigsaw`); } catch {}
    }
    try { dimension.runCommand(`fill ${minX} ${y0} ${minZ} ${maxX} ${y1} ${maxZ} minecraft:air replace minecraft:structure_block`); } catch {}
    try { dimension.runCommand(`fill ${minX} ${y0} ${minZ} ${maxX} ${y1} ${maxZ} daily:loot_crate_common replace minecraft:mob_spawner`); } catch {}
   }
  }
 }
}

async function repairDistrictRoadCross(dimension, gridOriginX, gridOriginZ) {
 const supportMinY = CONFIG.cityBaseY - 3;
 const supportMaxY = CONFIG.cityBaseY;
 const surfaceY = CONFIG.cityBaseY + 1;
 const crossMin = 3 * CONFIG.districtCellSize;
 const crossMax = 5 * CONFIG.districtCellSize - 1;
 const districtMax = 8 * CONFIG.districtCellSize - 1;
 const corridors = [
  {
   minX: gridOriginX + crossMin,
   maxX: gridOriginX + crossMax,
   minZ: gridOriginZ,
   maxZ: gridOriginZ + districtMax
  },
  {
   minX: gridOriginX,
   maxX: gridOriginX + crossMin - 1,
   minZ: gridOriginZ + crossMin,
   maxZ: gridOriginZ + crossMax
  },
  {
   minX: gridOriginX + crossMax + 1,
   maxX: gridOriginX + districtMax,
   minZ: gridOriginZ + crossMin,
   maxZ: gridOriginZ + crossMax
  }
 ];
 for (const corridor of corridors) {
  // RandS street structures include saved air. Loading them can erase a
  // road surface after the initial city foundation was laid, producing the
  // long void trench seen through the middle of a district. Repair only air
  // after every structure has loaded, preserving all existing road details.
  dimension.runCommand(`fill ${corridor.minX} ${supportMinY} ${corridor.minZ} ${corridor.maxX} ${supportMaxY} ${corridor.maxZ} minecraft:deepslate_tiles`);
  if (repairNativeSurface(dimension,corridor.minX,corridor.minZ,corridor.maxX,corridor.maxZ,surfaceY)) continue;
  surfaceFallbacks++;
  for (const emptyBlock of airBlockIds) {
   try {
    dimension.runCommand(`fill ${corridor.minX} ${surfaceY} ${corridor.minZ} ${corridor.maxX} ${surfaceY} ${corridor.maxZ} minecraft:stone_bricks replace ${emptyBlock}`);
   } catch {}
  }
  // A custom dimension can report a successful /fill while an edge chunk is
  // still becoming writable. Verify every road block through the stable API
  // and repair any remaining hole before releasing the ticking area.
  let checked = 0;
  for (let x = corridor.minX; x <= corridor.maxX; x++) {
   for (let z = corridor.minZ; z <= corridor.maxZ; z++) {
    try {
     const block = dimension.getBlock({ x, y: surfaceY, z });
     if (isAir(block)) block.setType("minecraft:stone_bricks");
    } catch {}
    if (++checked % 512 === 0) await waitTicks(1);
   }
  }
 }
}

async function placeDistrict(dimension, center, index, clearExisting = false, stats = null, pads = null) {
 const areaId = `extract_district_${index}`;
 return withTickingArea(
  dimension,
  areaId,
  { x: center.x + CONFIG.districtGridOrigin, y: 56, z: center.z + CONFIG.districtGridOrigin },
  { x: center.x + CONFIG.districtGridOrigin + 127, y: 192, z: center.z + CONFIG.districtGridOrigin + 127 },
  async () => {
   const gridOriginX = center.x + CONFIG.districtGridOrigin;
   const gridOriginZ = center.z + CONFIG.districtGridOrigin;

   if (clearExisting) {
    let clearCommands = 0;
    for (let x = gridOriginX; x < gridOriginX + 128; x += 32) {
     for (let z = gridOriginZ; z < gridOriginZ + 128; z += 32) {
      for (let y = CONFIG.cityBaseY + 1; y <= CONFIG.cityBaseY + 64; y += 32) {
       dimension.runCommand(`fill ${x} ${y} ${z} ${x + 31} ${y + 31} ${z + 31} minecraft:air`);
       if (++clearCommands % 8 === 0) await waitTicks(1);
      }
     }
    }
   }

   const occupied = Array.from({ length: 8 }, () => Array(8).fill(false));
   const placedStructures = [];
   let buildingsLoaded = 0;

   // One differently positioned tall landmark per district keeps the skyline
   // varied without allowing a 32x32 building to cut through the road cross.
   const landmark = RANDS_LANDMARKS[(index * 5) % RANDS_LANDMARKS.length];
   const footprint = RANDS_BUILDING_FOOTPRINTS[landmark];
   const anchor = LANDMARK_ANCHORS[index % LANDMARK_ANCHORS.length];
   const landmarkX = gridOriginX + anchor.column * CONFIG.districtCellSize;
   const landmarkZ = gridOriginZ + anchor.row * CONFIG.districtCellSize;
   const landmarkY = CONFIG.cityBaseY + 1 - footprint.groundOffset;
   placePackStructure(dimension, `village:custom/houses/${landmark}`, { x: landmarkX, y: landmarkY, z: landmarkZ });
   placedStructures.push({ x: landmarkX, z: landmarkZ, footprint, name: landmark, row: anchor.row, column: anchor.column, rot: "0_degrees" });
   for (let dx = 0; dx < footprint.xCells; dx++) {
    for (let dz = 0; dz < footprint.zCells; dz++) {
     occupied[anchor.row + dz][anchor.column + dx] = true;
    }
   }
   buildingsLoaded++;
   await waitTicks(1);

   let streetsLoaded = 0;
   for (let row = 0; row < 8; row++) {
    for (let column = 0; column < 8; column++) {
     if (occupied[row][column]) continue;
     const x = gridOriginX + column * CONFIG.districtCellSize;
     const z = gridOriginZ + row * CONFIG.districtCellSize;
     if (isDistrictRoadCell(row, column)) {
      const isIntersection = (row === 3 || row === 4) && (column === 3 || column === 4);
      const isNS = (column === 3 || column === 4) && !(row === 3 || row === 4);
      const roadPool = isIntersection ? ["cross1", "cross2", "cross3", "cross4", "cross5", "cross6"] : ["road1", "road2", "road3", "road4"];
      const variant = roadPool[deterministicIndex(index, row, column, roadPool.length, 0x51f15e)];
      const roadRot = isIntersection ? ROTATIONS[deterministicIndex(index, row, column, 4, 0x29e1)] : (isNS ? "90_degrees" : "0_degrees");
      placePackStructure(dimension, `village:custom/streets/${variant}`, { x, y: CONFIG.cityBaseY + 1, z }, roadRot);
      placedStructures.push({ x, z, footprint: { xCells: 1, zCells: 1, height: 25 }, name: variant, row, column, rot: roadRot });
      if (!isIntersection && deterministicIndex(index, row, column, 5, 0x99d1) === 0 && RANDS_ALL_CARS.length) {
       const car = RANDS_ALL_CARS[deterministicIndex(index, row, column, RANDS_ALL_CARS.length, 0x44b2)];
       try {
        placePackStructure(dimension, `village:custom/cars/${car}`, { x: x + 4, y: CONFIG.cityBaseY + 2, z: z + 4 }, roadRot);
        placedStructures[placedStructures.length - 1].car = car;
       } catch {}
      }
      streetsLoaded++;
     } else {
      const { name:house, rot:houseRot, groundOffset:houseOffset } = houseAt(index,row,column);
      const sz = RANDS_ALL_SIZES[house] || [16, 16, 16];
      const houseY = CONFIG.cityBaseY + 1 - houseOffset;
      placePackStructure(dimension, `village:custom/houses/${house}`, { x, y: houseY, z }, houseRot);
      placedStructures.push({ x, z, footprint: { xCells: 1, zCells: 1, height: Math.max(16, sz[1] || 16), groundOffset: houseOffset }, name: house, row, column, rot: houseRot });
      buildingsLoaded++;
     }
     if ((buildingsLoaded + streetsLoaded) % 8 === 0) await waitTicks(1);
    }
   }

   // A two-block-thick district deck eliminates the one-block void seams
   // visible in old worlds and is repaired while the district is tick-loaded.
   dimension.runCommand(`fill ${gridOriginX} ${CONFIG.cityBaseY - 1} ${gridOriginZ} ${gridOriginX + 127} ${CONFIG.cityBaseY} ${gridOriginZ + 127} minecraft:deepslate_tiles`);
   await waitTicks(1);
   for (let i = 0; i < placedStructures.length; i++) {
    const item = placedStructures[i];
    replaceRandSMarkers(dimension, item.x, item.z, item.footprint, item.name, index, item.row, item.column, item.rot, item.car, stats);
    if ((i + 1) % 16 === 0) await waitTicks(1);
   }
   await repairDistrictRoadCross(dimension, gridOriginX, gridOriginZ);
   if (pads) await pads.check(index, 2);
   dimension.runCommand(`setblock ${center.x} ${CONFIG.cityBaseY - 1} ${center.z} minecraft:bedrock`);
   return { buildingsLoaded, streetsLoaded };
  }
 );
}

function districtStructureCrateMarkers(districtIndex) {
 const center = CONFIG.districtCenters[districtIndex];
 const gridOriginX = center.x + CONFIG.districtGridOrigin;
 const gridOriginZ = center.z + CONFIG.districtGridOrigin;
 const markers = [];
 const occupied = Array.from({ length: 8 }, () => Array(8).fill(false));

 function append(structureName, x, z, footprint, row, column, rotation = "0_degrees") {
  const savedMarkers = RANDS_ALL_SPAWNERS[structureName] || RANDS_SPAWNER_MARKERS[structureName] || [];
  const size = RANDS_ALL_SIZES[structureName] || [16,16,16];
  const tiers = mixedStructureCrateTiers(districtIndex, row, column, savedMarkers.length);
  const structureY = CONFIG.cityBaseY + 1 - Number(footprint.groundOffset || 0);
  for (let markerIndex = 0; markerIndex < savedMarkers.length; markerIndex++) {
   const [dx, dy, dz] = rotateMarker(...savedMarkers[markerIndex], size[0], size[2], rotation);
   markers.push({
    id: `structure_${districtIndex}_${row}_${column}_${markerIndex}`,
    tier: tiers[markerIndex],
    location: { x: x + dx, y: structureY + dy, z: z + dz }
   });
  }
 }

 const landmark = RANDS_LANDMARKS[(districtIndex * 5) % RANDS_LANDMARKS.length];
 const footprint = RANDS_BUILDING_FOOTPRINTS[landmark];
 const anchor = LANDMARK_ANCHORS[districtIndex % LANDMARK_ANCHORS.length];
 const landmarkX = gridOriginX + anchor.column * CONFIG.districtCellSize;
 const landmarkZ = gridOriginZ + anchor.row * CONFIG.districtCellSize;
 append(landmark, landmarkX, landmarkZ, footprint, anchor.row, anchor.column);
 for (let dx = 0; dx < footprint.xCells; dx++) {
  for (let dz = 0; dz < footprint.zCells; dz++) occupied[anchor.row + dz][anchor.column + dx] = true;
 }

 for (let row = 0; row < 8; row++) {
  for (let column = 0; column < 8; column++) {
   if (occupied[row][column] || isDistrictRoadCell(row, column)) continue;
   const {name:structureName,rot,groundOffset} = houseAt(districtIndex,row,column);
   append(
    structureName,
    gridOriginX + column * CONFIG.districtCellSize,
    gridOriginZ + row * CONFIG.districtCellSize,
    {groundOffset},
    row,
    column,rot
   );
  }
 }
 return markers;
}

const structureCountsKey = "apoc_extract:structure_crate_counts:v1";

function structureCrateSummary() {
 return {
  placed: 0,
  counts: { common: 0, rare: 0, epic: 0, legendary: 0, mythic: 0, fallback: 0 },
  premiumPoints: []
 };
}

function recordStructureCrate(summary, tier, id, location) {
 summary.placed++;
 summary.counts[tier]++;
 if (PREMIUM_CRATE_TIERS.includes(tier)) summary.premiumPoints.push({
  id, name:tier === "mythic" ? "神话物资箱" : "传说物资箱",
  tier, dimension:CONFIG.dimensionId, ...location
 });
}

async function refreshStructureCrateDistribution(dimension) {
 const summary = structureCrateSummary();
 for (let districtIndex = 0; districtIndex < CONFIG.districtCenters.length; districtIndex++) {
  const center = CONFIG.districtCenters[districtIndex];
  await withTickingArea(
   dimension,
   `extract_structure_crates_${districtIndex}`,
   { x: center.x - 64, y: 56, z: center.z - 64 },
   { x: center.x + 64, y: 192, z: center.z + 64 },
   async () => {
    for (const marker of districtStructureCrateMarkers(districtIndex)) {
     let block;
     try { block = dimension.getBlock(marker.location); } catch { continue; }
     const typeId = String(block?.typeId || "");
     const recognized = typeId === "minecraft:mob_spawner" || typeId === "minecraft:chest" ||
      typeId === "apoc:loot_crate" || typeId.startsWith("daily:loot_crate_");
     if (!block || !recognized) continue;
     try {
      const wanted = CRATE_BLOCK_BY_TIER[marker.tier] || CRATE_BLOCK_BY_TIER.common;
      if (typeId !== wanted) block.setType(wanted);
      if (block.typeId === wanted) recordStructureCrate(summary, marker.tier, marker.id, marker.location);
      else summary.counts.fallback++;
     } catch { summary.counts.fallback++; }
    }
    await waitTicks(1);
   }
  );
 }
 return summary;
}

function addFallbackLootNode(nodes, location, tier) {
 const x = Math.floor(location.x), y = Math.floor(location.y), z = Math.floor(location.z);
 if (nodes.some(node => node.dimension === CONFIG.dimensionId && node.x === x && node.y === y && node.z === z)) return;
 nodes.push({
  id: `extract_loot_${x}_${y}_${z}`,
  type: tier === "epic" || PREMIUM_CRATE_TIERS.includes(tier) ? "military" : tier === "rare" ? "medical" : "tools",
  dimension: CONFIG.dimensionId,
  x, y, z,
  respawnMinutes: tier === "mythic" ? 180 : tier === "legendary" ? 120 : tier === "epic" ? 60 : tier === "rare" ? 30 : 15,
  lastLooted: 0,
  createdBy: "Apocalypse Extraction City"
 });
}

function districtCrateLayout(districtIndex) {
 return CRATE_LAYOUT.map((crate, slotIndex) => ({
  ...crate,
  slot: districtIndex * CRATE_LAYOUT.length + slotIndex,
  tier: deterministicCrateTier(districtIndex, 9, slotIndex, slotIndex, 0x72ad)
 }));
}

async function prepareCratePad(dimension, center, crate, attempts) {
 const x = Math.floor(center.x + crate.dx);
 const z = Math.floor(center.z + crate.dz);
 const floorY = CONFIG.cityBaseY + 1;
 const crateY = floorY + 1;
 const pad = CRATE_PAD_BY_TIER[crate.tier] || CRATE_PAD_BY_TIER.common;
 // A small coloured road-side pad makes quality obvious and guarantees two
 // clear blocks above every crate even if a RandS car/canopy occupied the cell.
 const location = { x, y: crateY, z };
 const block = await readLoadedBlock(dimension, location, attempts);
 // Every pad stays inside its own chunk. Fill can report "no blocks filled"
 // when the floor or clearance is already correct. Test the blocks instead.
 for (let dx=-1; dx<=1; dx++) for (let dz=-1; dz<=1; dz++) {
  const floor = dimension.getBlock({ x:x+dx, y:floorY, z:z+dz });
  if (floor.typeId !== pad) floor.setType(pad);
 }
 for (let dy=1; dy<=2; dy++) {
  const overhead = dimension.getBlock({x,y:crateY+dy,z});
  if (!isAir(overhead)) overhead.setType("minecraft:air");
 }
 return { location, block };
}

const partialCratesKey = "apoc_extract:partial_crates:v1";
function readPadProgress(count) {
 const saved = parse(world.getDynamicProperty(partialCratesKey), null);
 if (saved?.layout !== CONFIG.cityLayoutVersion || saved?.tiers !== CONFIG.crateDistributionVersion ||
     typeof saved.slots !== "string" || saved.slots.length !== count || !/^[012]+$/.test(saved.slots) ||
     saved.slots.replace(/0/g,"").length !== Number(world.getDynamicProperty("apoc_extract:crate_count:v1"))) return null;
 return saved.slots;
}

function roadsideCrates(dimension, structureSummary = null) {
 let fallbackNodes = null;
 let placed = 0;
 const placedByTier = { common: 0, rare: 0, epic: 0, legendary: 0, mythic: 0, fallback: 0 };
 const premiumCratePoints = [];
 // Roadside-only repairs must not lose building markers after a cold restart.
 const buildingPoints = structureSummary?.premiumPoints ??
  legendaryCratePoints().filter(p=>String(p.id).startsWith("structure_"));
 const buildingCounts = structureSummary?.counts ?? parse(world.getDynamicProperty(structureCountsKey), {});
 // Keep each unresolved slot once. A cold custom dimension may take several
 // ticks to expose neighboring chunks even after accepting a ticking area.
 const pending = new Map();
 const progress = Array(CONFIG.districtCenters.length * CRATE_LAYOUT.length).fill(0);
 // A completed slot is 1 for a tiered crate or 2 for a fallback crate. Store
 // only an incomplete build. The layout and distribution versions own the IDs.
 function remember(index, crate, state) {
  progress[crate.slot] = state;
  placed++;
  if (state === 2) { placedByTier.fallback++; return; }
  placedByTier[crate.tier]++;
  if (!PREMIUM_CRATE_TIERS.includes(crate.tier)) return;
  const center = CONFIG.districtCenters[index];
  const x = Math.floor(center.x + crate.dx), z = Math.floor(center.z + crate.dz);
  premiumCratePoints.push({
   id:`${crate.tier}_${index}_${x}_${z}`, name:crate.tier === "mythic" ? "神话物资箱" : "传说物资箱",
   tier:crate.tier, dimension:CONFIG.dimensionId, x, y:CONFIG.cityBaseY+2, z
  });
 }
 const saved = structureSummary ? null : readPadProgress(progress.length);
 for (let index=0; index<CONFIG.districtCenters.length; index++) {
  const slots = new Set();
  for (const crate of districtCrateLayout(index)) {
   const state = Number(saved?.[crate.slot]);
   if (state) remember(index,crate,state);
   else slots.add(crate);
  }
  if (slots.size) pending.set(index,slots);
 }
 const errors = new Map();
 async function check(districtIndex, attempts) {
  const slots = pending.get(districtIndex);
  if (!slots?.size) return;
  const center = CONFIG.districtCenters[districtIndex];
  // At most four independent chunks. Share their wait time and keep the
  // dimension area until every block has been written and verified.
  await Promise.all(Array.from(slots, async crate => {
   try {
    const {location,block} = await prepareCratePad(dimension,center,crate,attempts);
    const wanted = CRATE_BLOCK_BY_TIER[crate.tier] || CRATE_BLOCK_BY_TIER.common;
    try {
     if (block.typeId !== wanted) block.setType(wanted);
     if (block.typeId !== wanted) throw new Error("crate verification failed");
    } catch {
     if (block.typeId !== "apoc:loot_crate") block.setType("apoc:loot_crate");
     if (block.typeId !== "apoc:loot_crate") throw new Error("fallback crate verification failed");
     if (!fallbackNodes) {
      const existing = parse(world.getDynamicProperty(CONFIG.lootNodesKey), []);
      fallbackNodes = Array.isArray(existing) ? existing : [];
     }
     addFallbackLootNode(fallbackNodes,location,crate.tier);
    }
    remember(districtIndex,crate,block.typeId === wanted ? 1 : 2);
    slots.delete(crate);
   } catch (error) { errors.set(districtIndex,String(error)); }
  }));
  if (!slots.size) { pending.delete(districtIndex); errors.delete(districtIndex); }
 }
 async function finish() {
  // Never reopen the 25 districts after a successful build. In partial
  // saves pin just one aligned chunk for a lone missing pad. A fresh ticket
  // centered on the missing chunk also covers the north edge of a district.
  for (let pass=0; pass<2 && pending.size; pass++) {
   const radius = pass ? 48 : 32;
   for (const [index,slots] of pending) {
    const center=CONFIG.districtCenters[index];
    const single = slots.size === 1 ? slots.values().next().value : null;
    const x = single ? Math.floor((center.x + single.dx)/16)*16 : center.x-radius;
    const z = single ? Math.floor((center.z + single.dz)/16)*16 : center.z-radius;
    const size = single ? 16 : radius * 2;
    try {
     await withTickingArea(dimension, `extract_crates_${pass}_${index}`,
      {x,y:56,z}, {x:x+size-1,y:96,z:z+size-1}, () => check(index,pass ? 5 : 2));
    } catch (error) { errors.set(index,String(error)); }
   }
  }
  if (pending.size) console.warn(`[ExtractionCity] roadside crates incomplete (${placed}) in districts ${[...pending.keys()].join(",")}: ${errors.values().next().value}`);
  if (fallbackNodes?.length) world.setDynamicProperty(CONFIG.lootNodesKey, JSON.stringify(fallbackNodes));
  const totals = {...placedByTier};
  for (const tier of Object.keys(totals)) totals[tier] += Number(buildingCounts?.[tier]) || 0;
  if (structureSummary) world.setDynamicProperty(structureCountsKey, JSON.stringify(buildingCounts));
  world.setDynamicProperty("apoc_extract:crate_tiers:v1", JSON.stringify(totals));
  world.setDynamicProperty(CONFIG.premiumCratePointsKey, encodeCratePoints([...buildingPoints,...premiumCratePoints]));
  world.setDynamicProperty(CONFIG.crateDistributionVersionKey, CONFIG.crateDistributionVersion);
  world.setDynamicProperty(partialCratesKey, pending.size ? JSON.stringify({
   layout:CONFIG.cityLayoutVersion, tiers:CONFIG.crateDistributionVersion, slots:progress.join("")
  }) : undefined);
  world.setDynamicProperty("apoc_extract:crate_count:v1", placed);
  return placed;
 }
 return {check,finish};
}

async function placeLootCrates(dimension, structureSummary = null) {
 return roadsideCrates(dimension, structureSummary).finish();
}

async function placeExtractionMarkers(dimension) {
 let placed = 0;
 const exitPoints = points();
 for (let index = 0; index < exitPoints.length; index++) {
  const point = exitPoints[index];
  await withTickingArea(
   dimension,
   `extract_exit_${index}`,
   { x: point.x - 8, y: 56, z: point.z - 8 },
   { x: point.x + 8, y: 96, z: point.z + 8 },
   async () => {
    try {
     await buildExtractionMarker(dimension, point);
     placed++;
    } catch (error) {
     console.warn(`[ExtractionCity] exit marker ${point.id} failed: ${error}`);
    }
    await waitTicks(1);
   }
  );
 }
 return placed;
}

async function buildExtractionMarker(dimension, point) {
 const x = Math.floor(point.x), z = Math.floor(point.z);
 const floorY = CONFIG.cityBaseY + 1;
 const markerY = floorY + 1;
 await readLoadedBlock(dimension, { x, y: markerY, z });
 dimension.runCommand(`fill ${x - 3} ${markerY} ${z - 3} ${x + 3} ${markerY + 8} ${z + 3} minecraft:air`);
 dimension.runCommand(`fill ${x - 3} ${floorY} ${z - 3} ${x + 3} ${floorY} ${z + 3} minecraft:black_concrete`);
 dimension.runCommand(`fill ${x - 2} ${floorY} ${z - 2} ${x + 2} ${floorY} ${z + 2} minecraft:lime_concrete`);
 dimension.runCommand(`fill ${x - 1} ${floorY} ${z - 1} ${x + 1} ${floorY} ${z + 1} minecraft:iron_block`);
 dimension.runCommand(`setblock ${x} ${markerY} ${z} minecraft:beacon`);
 for (const [lightX, lightZ] of [[x - 3, z - 3], [x + 3, z - 3], [x - 3, z + 3], [x + 3, z + 3]]) {
  dimension.runCommand(`setblock ${lightX} ${markerY} ${lightZ} minecraft:sea_lantern`);
 }
 await waitTicks(1);
 let marker = dimension.getBlock({ x, y: markerY, z });
 if (marker && marker.typeId !== "minecraft:beacon") {
  try { marker.setType("minecraft:beacon"); } catch {}
  marker = dimension.getBlock({ x, y: markerY, z });
 }
 if (marker?.typeId !== "minecraft:beacon") throw new Error(`verification expected beacon, got ${marker?.typeId || "missing block"}`);
}

async function cleanupLegacyExtractionOutposts(dimension) {
 const surfaceY = CONFIG.cityBaseY + 1;
 for (let index = 0; index < LEGACY_EXTRACTION_POINTS.length; index++) {
  const point = LEGACY_EXTRACTION_POINTS[index];
  await withTickingArea(
   dimension,
   `extract_legacy_exit_${index}`,
   { x: point.x - 12, y: 56, z: point.z - 12 },
   { x: point.x + 12, y: 104, z: point.z + 12 },
   async () => {
    // 只撤除旧岗亭和信号柱，不挖掉承托层，避免迁移制造新的虚空洞。
    await dimension.runCommand(`fill ${point.x - 11} ${surfaceY + 1} ${point.z - 11} ${point.x + 11} ${surfaceY + 33} ${point.z + 11} minecraft:air`);
    await dimension.runCommand(`fill ${point.x - 11} ${surfaceY} ${point.z - 11} ${point.x + 11} ${surfaceY} ${point.z + 11} minecraft:stone_bricks`);
   }
  );
  await waitTicks(1);
 }
}

function notifyArrivals(text) {
 // Milestones only. No extra timer or server-wide broadcasts during a build.
 for (const [id, token] of admissionRequests) {
  try {
   const player = world.getEntity(id);
   if (player && admissionValid(player, token)) player.sendMessage("§6[摸金都市] §e" + text);
  } catch {}
 }
}

async function buildCity(dimension, hasExistingCity) {
 nativeSurfaceRepairs = surfaceFallbacks = 0;
 console.warn("[ExtractionCity] building persistent 5x5 mixed RandS districts, continuous roads and reinforced foundation...");
 notifyArrivals("正在铺设城市地基。首次生成可能超过一分钟，无需重复进入。");
 await buildCityFoundation(dimension);

 let generated = 0;
 let streets = 0;
 const markerStats = {fallbacks:0, crates:structureCrateSummary()};
 const pads = roadsideCrates(dimension, markerStats.crates);
 notifyArrivals("地基就绪，正在部署建筑和道路。");
 for (let index = 0; index < CONFIG.districtCenters.length; index++) {
  const center = CONFIG.districtCenters[index];
  try {
   const result = await placeDistrict(dimension, center, index, hasExistingCity, markerStats, pads);
   generated += result.buildingsLoaded;
   streets += result.streetsLoaded;
   if ((index + 1) % 5 === 0) notifyArrivals(`城区已部署 ${index+1}/${CONFIG.districtCenters.length}，建筑 ${generated} 栋。`);
  } catch (error) {
   console.warn(`[ExtractionCity] district ${index + 1} placement failed: ${error}`);
  }
 }

 const roadCellsPerDistrict = 28;
 const expectedBuildings = CONFIG.districtCenters.reduce((sum, _center, index) => {
  const landmark = RANDS_LANDMARKS[(index * 5) % RANDS_LANDMARKS.length];
  const footprint = RANDS_BUILDING_FOOTPRINTS[landmark];
  return sum + 1 + (64 - roadCellsPerDistrict - footprint.xCells * footprint.zCells);
 }, 0);
 const expectedStreets = CONFIG.districtCenters.length * roadCellsPerDistrict;
 if (generated !== expectedBuildings || streets !== expectedStreets) {
  throw new Error(`Dense city placement incomplete: buildings ${generated}/${expectedBuildings}, streets ${streets}/${expectedStreets}. The city was not marked ready and will retry next entry.`);
 }
 // Close every street-level air hole after all structures have finished
 // writing saved air. Existing non-air building floors remain untouched.
 notifyArrivals("正在检查路面、撤离点和物资箱。");
 await repairCitySurfaceVoids(dimension);
 const exits = await placeExtractionMarkers(dimension);
 const crates = await pads.finish();
 await writeCitySentinels(dimension);
 world.setDynamicProperty("apoc_extract:exit_count:v1", exits);
 world.setDynamicProperty(CONFIG.extractionOutpostVersionKey, CONFIG.extractionOutpostVersion);
 world.setDynamicProperty(CONFIG.cityReadyKey, true);
 world.setDynamicProperty(CONFIG.cityReadyBackupKey, Date.now());
 // The layout version is the commit point. A failed write or an unavailable
 // chunk must not certify the city or leave it ready only in memory.
 world.setDynamicProperty(CONFIG.cityLayoutVersionKey, CONFIG.cityLayoutVersion);
 cityReadyInSession = true;
 recordServiceStatus(exits, crates);
 console.warn(`[ExtractionCity] persistent city ready: ${generated}/${expectedBuildings} direct buildings, ${streets} RandS street cells, ${exits} exit markers, ${crates} roadside crates, ${markerStats.crates.placed} building crates. Marker fallbacks: ${markerStats.fallbacks}. Surfaces native/fallback: ${nativeSurfaceRepairs}/${surfaceFallbacks}.`);
}

function readyFlagStored() {
 return Number(world.getDynamicProperty(CONFIG.cityLayoutVersionKey) || 0) >= CONFIG.cityLayoutVersion;
}

async function readLoadedBlock(dimension, location, attempts = 20) {
 let detail = "";
 for (let i = 0; i < attempts; i++) {
  try {
   const block = dimension.getBlock(location);
   if (block?.typeId) return block;
  } catch (error) { detail = String(error); }
  if (i + 1 < attempts) await waitTicks(1);
 }
 throw new Error(`区块尚未就绪（${location.x}, ${location.z}），请稍后重试。${detail}`);
}

async function withCitySentinels(dimension, action) {
 return withTickingArea(dimension, "extract_city_probe", { x:-4, y:56, z:-4 }, { x:4, y:72, z:4 }, async () => {
  const marker = await readLoadedBlock(dimension, CONFIG.cityLayoutSentinel);
  const base = await readLoadedBlock(dimension, CONFIG.citySentinel);
  return action(marker, base);
 });
}

async function writeCitySentinels(dimension) {
 await withCitySentinels(dimension, async (marker, base) => {
  if (base.typeId !== "minecraft:bedrock") base.setType("minecraft:bedrock");
  if (marker.typeId !== CONFIG.cityLayoutSentinelBlock) marker.setType(CONFIG.cityLayoutSentinelBlock);
  await waitTicks(1);
  if (dimension.getBlock(CONFIG.cityLayoutSentinel)?.typeId !== CONFIG.cityLayoutSentinelBlock ||
      dimension.getBlock(CONFIG.citySentinel)?.typeId !== "minecraft:bedrock") {
   throw new Error("城市存档标记校验失败。");
  }
 });
}

async function cityPhysicallyPresent(dimension, storedLayoutIsCurrent, force) {
 return withCitySentinels(dimension, async (marker, base) => {
  if (marker.typeId === CONFIG.cityLayoutSentinelBlock) return true;
  if (!storedLayoutIsCurrent || force) return false;
  // Earlier foundation repair could overwrite both sentinels. Recover only
  // on a verified, current layout with a continuous solid foundation.
  const support = "minecraft:deepslate_tiles";
  if (marker.typeId === support && (base.typeId === support || base.typeId === "minecraft:bedrock")) {
   for (const x of [-3,3]) for (const z of [-3,3]) {
    const block = await readLoadedBlock(dimension, {x, y:CONFIG.cityBaseY - 2, z});
    if (block.typeId !== support) throw new Error("城市地基标记不完整，已保留旧城区。");
   }
   marker.setType(CONFIG.cityLayoutSentinelBlock);
   if (base.typeId !== "minecraft:bedrock") base.setType("minecraft:bedrock");
   return dimension.getBlock(CONFIG.cityLayoutSentinel)?.typeId === CONFIG.cityLayoutSentinelBlock;
  }
  // A missing marker in a previously completed city is not authorization to
  // regenerate over player changes. The admin rebuild entry remains available.
  throw new Error("现有城市标记暂不可用，已保留旧城区。请稍后重试或请管理员检查。");
 });
}

function recordServiceStatus(exits, crates) {
 cityServicesCheckedInSession = exits >= CONFIG.extractionPoints.length && crates >= CONFIG.districtCenters.length * CRATE_LAYOUT.length;
 // Only another admission can retry. A busy server with a slow district
 // must not start a fresh set of chunk tickets for every player.
 nextServiceRetryTick = cityServicesCheckedInSession ? 0 : system.currentTick + 1200;
}

async function ensureCityServices(dimension) {
 if (cityServicesCheckedInSession || system.currentTick < nextServiceRetryTick) return;
 // A temporary storage failure provides no evidence a migration is due.
 const recordedExits = Number(world.getDynamicProperty("apoc_extract:exit_count:v1")) || 0;
 const recordedCrates = Number(world.getDynamicProperty("apoc_extract:crate_count:v1")) || 0;
 const outpostVersion = Number(world.getDynamicProperty(CONFIG.extractionOutpostVersionKey)) || 0;
 const roadRepairVersion = Number(world.getDynamicProperty(CONFIG.roadRepairVersionKey)) || 0;
 const crateDistributionVersion = Number(world.getDynamicProperty(CONFIG.crateDistributionVersionKey)) || 0;
 const expectedCrates = CONFIG.districtCenters.length * CRATE_LAYOUT.length;
 if (recordedExits >= CONFIG.extractionPoints.length && recordedCrates >= expectedCrates &&
   outpostVersion >= CONFIG.extractionOutpostVersion && roadRepairVersion >= CONFIG.roadRepairVersion &&
   crateDistributionVersion >= CONFIG.crateDistributionVersion) {
  cityServicesCheckedInSession = true;
  return;
 }
 console.warn("[ExtractionCity] city exists; checking incomplete services without rebuilding districts...");
 notifyArrivals("正在补齐原有城区设施，已有建筑保持不变。");
 if (roadRepairVersion < CONFIG.roadRepairVersion) {
  await repairCitySurfaceVoids(dimension);
  await writeCitySentinels(dimension);
 }
 if (outpostVersion > 0 && outpostVersion < CONFIG.extractionOutpostVersion) {
  console.warn("[ExtractionCity] removing twelve detached legacy extraction platforms...");
  await cleanupLegacyExtractionOutposts(dimension);
 }
 let exits = recordedExits;
 if (recordedExits < CONFIG.extractionPoints.length || outpostVersion < CONFIG.extractionOutpostVersion) {
  exits = await placeExtractionMarkers(dimension);
  world.setDynamicProperty("apoc_extract:exit_count:v1", exits);
  if (outpostVersion < CONFIG.extractionOutpostVersion) world.setDynamicProperty(CONFIG.extractionOutpostVersionKey, CONFIG.extractionOutpostVersion);
 }
 const updateTiers = crateDistributionVersion < CONFIG.crateDistributionVersion;
 const structureCrates = updateTiers ? await refreshStructureCrateDistribution(dimension) : null;
 const crates = updateTiers || recordedCrates < expectedCrates
  ? await placeLootCrates(dimension, structureCrates) : recordedCrates;
 recordServiceStatus(exits, crates);
 const status = cityServicesCheckedInSession ? "city service repair complete" : "city service repair pending";
 console.warn(`[ExtractionCity] ${status}: ${exits} exits, ${crates} crates.`);
}

async function prepareCity(dimension, force) {
 if (!force && cityReadyInSession) return ensureCityServices(dimension);
 const interrupted = world.getDynamicProperty(CONFIG.cityReadyKey) === false;
 if (!force && interrupted) throw new Error("上次管理员重建未完成，已保留城区。请管理员确认后重新执行重建。");
 const storedLayoutIsCurrent = readyFlagStored();
 const sentinelIsPresent = await cityPhysicallyPresent(dimension, storedLayoutIsCurrent, force);
 if (!force && storedLayoutIsCurrent && sentinelIsPresent) {
  await ensureCityServices(dimension);
  cityReadyInSession = true;
  return;
 }
 if (!force && storedLayoutIsCurrent) throw new Error("城市标记修复失败，已停止自动重建。");
 cityReadyInSession = cityServicesCheckedInSession = false;
 nextServiceRetryTick = 0;
 if (force) {
  const previous = Number(world.getDynamicProperty(CONFIG.extractionOutpostVersionKey));
  world.setDynamicProperty(CONFIG.cityReadyKey, false);
  if (previous > 0 && previous < CONFIG.extractionOutpostVersion) await cleanupLegacyExtractionOutposts(dimension);
 }
 await buildCity(dimension, sentinelIsPresent || interrupted || (force && storedLayoutIsCurrent));
}

async function ensureCityReady(dimension, force = false) {
 if (cityBuildPromise) {
  if (force) throw new Error("城市正在准备，请勿重复重建。");
  return cityBuildPromise;
 }
 if (!force && cityReadyInSession && (cityServicesCheckedInSession || system.currentTick < nextServiceRetryTick)) return;
 // Probing, migrations, validation and assembly share one in-flight operation.
 const pending = cityBuildPromise = prepareCity(dimension, force);
 try { await pending; }
 finally { if (cityBuildPromise === pending) cityBuildPromise = null; }
}

function returnPlayer(player, reason = "已离开摸金都市。") {
 if (pvpParticipant(player)) return;
 let saved = parse(player.getDynamicProperty(CONFIG.returnKey), null);
 let dimension;
 try { dimension = world.getDimension(saved?.dimension || "minecraft:overworld"); }
 catch { dimension = world.getDimension("minecraft:overworld"); saved = null; }
 let location = saved && [saved.x, saved.y, saved.z].every(Number.isFinite) ? saved : world.getDefaultSpawnLocation();
 try {
  player.teleport(location, { dimension });
  clearCityCoinRun(player);
  player.removeTag(CONFIG.activeTag);
  player.setDynamicProperty(CONFIG.activeStateKey, undefined);
  player.setDynamicProperty(CONFIG.returnKey, undefined);
  backpackSnapshots.delete(player.id);
  leaveCity(player.id);
  try { player.runCommand(`fog @s remove ${CONFIG.fogStackId}`); } catch {}
  player.sendMessage(`§a[撤离] ${reason}`);
  return true;
 } catch (error) { player.sendMessage(`§c撤离失败：${error}`); }
}

function applyExtractionEnvironment(player) {
 try { player.runCommand(`fog @s push ${CONFIG.fogId} ${CONFIG.fogStackId}`); } catch {}
}

function prepareArrivalPad(dimension, point) {
 // District centres are aligned to the permanent road grid. A deterministic
 // pad avoids custom-dimension surface-query failures and building interiors.
 const x = Math.floor(point.x + 3);
 const z = Math.floor(point.z + 10);
 const floorY = CONFIG.cityBaseY + 1;
 try {
  dimension.runCommand(`fill ${x - 2} ${floorY} ${z - 2} ${x + 2} ${floorY} ${z + 2} minecraft:stone_bricks`);
  dimension.runCommand(`fill ${x - 2} ${floorY + 1} ${z - 2} ${x + 2} ${floorY + 5} ${z + 2} minecraft:air`);
  dimension.runCommand(`setblock ${x} ${floorY} ${z} minecraft:yellow_concrete`);
  return { x: x + 0.5, y: floorY + 1, z: z + 0.5 };
 } catch { return null; }
}

function enforceKeepInventory() {
 try { world.gameRules.keepInventory = true; } catch {}
 try { world.getDimension("minecraft:overworld").runCommand("gamerule keepinventory true"); } catch {}
}

const admissionRequests = new Map();
function pvpParticipant(player) {
 try { return player.hasTag("pvp:participant"); } catch { return true; }
}
function endAdmission(player, token) {
 if (admissionRequests.get(player.id) !== token) return;
 admissionRequests.delete(player.id);
 try { player.removeTag("extract:admission"); player.removeTag("pvp:admission"); } catch {}
}
function admissionValid(player, token) {
 try {
  return admissionRequests.get(player.id) === token && !pvpParticipant(player) &&
   player.hasTag("extract:admission") && player.hasTag("pvp:admission");
 } catch { return false; }
}

async function enter(player) {
 try {
  if (pvpParticipant(player) || player.hasTag("pvp:admission") || player.hasTag(CONFIG.activeTag) || player.dimension.id === CONFIG.dimensionId) {
   player.sendMessage("§c你已经在比赛、摸金或入场准备中，请勿重复进入。");
   return;
  }
 } catch { return; }
 const token = `${system.currentTick}:${Math.random()}`;
 admissionRequests.set(player.id, token);
 player.addTag("pvp:admission");
 player.addTag("extract:admission");
 const dimension = extractionDimension();
 if (!dimension) {
  let bootstrapAlive = false;
  let bootstrapError = "";
  try {
   const heartbeat = Number(world.getDynamicProperty(DIMENSION_BOOTSTRAP_HEARTBEAT) || 0);
   bootstrapAlive = heartbeat > 0 && Date.now() - heartbeat < 15000;
   bootstrapError = String(world.getDynamicProperty(DIMENSION_BOOTSTRAP_ERROR) || "");
  } catch {}
  endAdmission(player, token);
  const detail = bootstrapError ? `\n§6注册错误：${bootstrapError}` : "";
  player.sendMessage(bootstrapAlive
   ? `§cBeta 引导脚本在线，但摸金维度没有成功注册。${detail}`
   : `§c摸金维度引导包没有启动。请启用 Apocalypse Extraction Dimension Bootstrap v0.1.0 与 Beta APIs。${detail}`);
  return;
 }
 player.sendMessage(cityBuildPromise ? "§e[摸金都市] 正在等待城区准备完成。" : "§e[摸金都市] 正在确认城市状态……");
 try { await ensureCityReady(dimension); }
 catch (error) {
  endAdmission(player, token);
  try { player.sendMessage(`§c城市结构初始化失败：${error}`); } catch {}
  console.error(`[ExtractionCity] city initialization failed: ${error}`);
  return;
 }
 if (!admissionValid(player, token)) { endAdmission(player, token); return; }
 try { storeReturn(player); } catch { endAdmission(player, token); return; }
 const point = CONFIG.entryPoints[Math.floor(Math.random() * CONFIG.entryPoints.length)];
 const x = point.x + 3;
 const z = point.z + 10;
 const arrivalAreaId = `apoc_extract_arrival_${String(player.id).replace(/[^a-zA-Z0-9_]/g, "").slice(-12)}`;
 try { dimension.runCommand(`tickingarea remove ${arrivalAreaId}`); } catch {}
 try {
  dimension.runCommand(`tickingarea add ${Math.floor(x) - 8} 54 ${Math.floor(z) - 8} ${Math.floor(x) + 8} 180 ${Math.floor(z) + 8} ${arrivalAreaId} true`);
 } catch (error) { console.warn(`[ExtractionCity] arrival ticking area unavailable: ${error}`); }
 system.runTimeout(() => {
  try {
   if (!admissionValid(player, token)) return;
   const location = { x: x + 0.5, y: CONFIG.airDropY, z: z + 0.5 };
   startCityCoinRun(player);
   player.teleport(location, { dimension });
   wakeCity();
   player.addTag(CONFIG.activeTag);
   player.setDynamicProperty(CONFIG.activeStateKey, true);
   player.addEffect("resistance", 100, { amplifier: 4, showParticles: false });
   player.addEffect("slow_falling", CONFIG.airDropSlowFallingTicks, { amplifier: 0, showParticles: true });
   applyExtractionEnvironment(player);
   snapshotBackpack(player);
   const exit = nearestExit(player);
   player.sendMessage(`§6[摸金都市] 已在 ${point.name} 上空投放，并获得 60 秒缓降。City 不占用枪械 HUD；左上角聊天每 60 秒更新一次导航。进入撤离点 ${CONFIG.extractionRadius} 格范围后会自动开始倒计时。`);
   publishNavigationChat(player, exit, nearestLegendaryCrate(player));
   navigationChatTicks.set(player.id, system.currentTick);
  } catch (error) { try { player.sendMessage(`§c进入失败：${error}`); } catch {} }
  finally {
   endAdmission(player, token);
   system.runTimeout(() => { try { dimension.runCommand(`tickingarea remove ${arrivalAreaId}`); } catch {} }, 100);
  }
 }, 30);
}

function nearestExit(player, exits = points(), nearby = null) {
 const pos = player.location;
 let best, distanceSquared = Infinity;
 for (const point of exits) {
  const d = (pos.x - point.x) ** 2 + (pos.z - point.z) ** 2;
  if (d < distanceSquared) { best = point; distanceSquared = d; }
  if (!nearby || d > 96 ** 2 || !Number.isFinite(d)) continue;
  // Preserve configured order on ties, keeping only the three closest markers.
  let i = nearby.length;
  while (i && d < nearby[i - 1].d) i--;
  if (i < 3) {
   nearby.splice(i, 0, { point, d });
   if (nearby.length > 3) nearby.pop();
  }
 }
 return best ? { ...best, distance: Math.sqrt(distanceSquared) } : null;
}

function encodeCratePoints(points) {
 // Existing worlds store a JSON array. A structure migration can include
 // hundreds of extra markers. Avoid repeating the dimension and tier labels.
 if (points.length <= 100) return JSON.stringify(points);
 return JSON.stringify({v:2, slots:points.map(p=>[p.x,p.y,p.z,p.tier === "mythic" ? 1 : 0,p.id])});
}

let premiumCache = null;
function legendaryCratePoints() {
 let raw;
 try { raw = world.getDynamicProperty(CONFIG.premiumCratePointsKey); } catch { return []; }
 if (premiumCache && premiumCache.raw === raw) return premiumCache.points;
 const stored = parse(raw, []);
 const points = [];
 if (stored?.v === 2 && Array.isArray(stored.slots)) {
  for (const entry of stored.slots) {
   if (!Array.isArray(entry)) continue;
   const [x,y,z,kind,id] = entry;
   if (!id || (kind !== 0 && kind !== 1) || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue;
   points.push({x,y,z,id,dimension:CONFIG.dimensionId, tier:kind ? "mythic" : "legendary", name:kind ? "神话物资箱" : "传说物资箱"});
  }
 } else if (Array.isArray(stored)) {
  for (const p of stored) if (p?.id && PREMIUM_CRATE_TIERS.includes(p.tier) &&
    p.dimension === CONFIG.dimensionId && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) points.push(p);
 }
 premiumCache = {raw, points};
 return points;
}

function nearestLegendaryCrate(player) {
 const at = player.location;
 let best = null, distanceSquared = Infinity;
 for (const point of legendaryCratePoints()) {
  const dx = at.x-point.x, dz = at.z-point.z;
  const d = dx*dx + dz*dz;
  if (!(d < distanceSquared)) continue;
  if (d <= 96 ** 2) {
   try {
    if (player.dimension.getBlock({x:point.x,y:point.y,z:point.z})?.typeId !== CRATE_BLOCK_BY_TIER[point.tier]) continue;
   } catch {} // A chunk outside simulation distance cannot disprove a stored marker.
  }
  best = point;
  distanceSquared = d;
 }
 return best ? {...best, distance:Math.sqrt(distanceSquared)} : null;
}

function navigationDirection(player, point) {
 const dx = Number(point.x) - Number(player.location.x);
 const dz = Number(point.z) - Number(player.location.z);
 const length = Math.max(0.001, Math.hypot(dx, dz));
 const nx = dx / length, nz = dz / length;
 let view = { x: 0, z: -1 };
 try { view = player.getViewDirection(); } catch {}
 const viewLength = Math.max(0.001, Math.hypot(view.x, view.z));
 const vx = view.x / viewLength, vz = view.z / viewLength;
 const forward = vx * nx + vz * nz;
 const right = vx * nz - vz * nx;
 let relative;
 if (forward >= 0.7) relative = "前方";
 else if (forward <= -0.7) relative = "后方";
 else if (right >= 0.7) relative = "右侧";
 else if (right <= -0.7) relative = "左侧";
 else if (forward >= 0 && right >= 0) relative = "右前";
 else if (forward >= 0) relative = "左前";
 else if (right >= 0) relative = "右后";
 else relative = "左后";
 const eastWest = Math.abs(dx) < length * 0.25 ? "" : dx > 0 ? "东" : "西";
 const northSouth = Math.abs(dz) < length * 0.25 ? "" : dz > 0 ? "南" : "北";
 return `${relative}·${northSouth}${eastWest || (northSouth ? "" : "原地")}`;
}

function publishNavigationChat(player, exit, premium) {
 const lines = [
  `§6[摸金导航] §a撤离：§f${exit?.name || "未知"} §e${Math.floor(exit?.distance || 0)}m §b${exit ? navigationDirection(player, exit) : ""} §e(${exit?.x || 0}, ${exit?.z || 0})`
 ];
 if (premium) lines.push(`§6高价值目标：§f${premium.name} §e${Math.floor(premium.distance)}m §b${navigationDirection(player, premium)} §e(${premium.x}, ${premium.y}, ${premium.z})`);
 else lines.push("§e附近没有已确认存在的传说或神话物资箱。");
 try { player.sendMessage(lines.join("\n")); } catch {}
}

function emitNearbyExtractionMarkers(dimension, markers) {
 for (const point of markers) {
  for (let height = 1.5; height <= 9.5; height += 2) {
   const location = { x: point.x + 0.5, y: CONFIG.cityBaseY + height, z: point.z + 0.5 };
   try { dimension.spawnParticle("apoc_extract:extraction_marker", location); } catch {}
   try { dimension.spawnParticle("minecraft:totem_particle", location); } catch {}
  }
 }
}

function downed(player) {
 return player.hasTag("apoc:downed_pending") || player.hasTag("apoc:downed") || player.hasTag("apoc_downed");
}

function extractionBlocked(player) {
 if (deathChecks.has(player.id) || pendingReturn.has(player.id) || downed(player) || player.hasTag("apoc:true_death")) return true;
 try { return !(player.getComponent("minecraft:health")?.currentValue > 0); }
 catch { return true; }
}

function startExtraction(player, point) {
 if (pvpParticipant(player) || player.dimension.id !== CONFIG.dimensionId || extractionBlocked(player)) {
  extractionJobs.delete(player.id);
  return;
 }
 point ??= nearestExit(player);
 if (!point || point.distance > CONFIG.extractionRadius) {
  player.sendMessage(`§c需要进入撤离点 ${CONFIG.extractionRadius} 格范围。最近：${point?.name || "无"}（${Math.floor(point?.distance || 0)}格）`);
  return;
 }
 extractionJobs.set(player.id, { pointId: point.id, startedTick: system.currentTick, origin: { ...player.location } });
 player.sendMessage(`§e[撤离] ${CONFIG.extractionSeconds} 秒倒计时开始，请留在 ${point.name} 的 ${CONFIG.extractionRadius} 格范围内。`);
}

function openMenu(player) {
 if (pvpParticipant(player)) { player.sendMessage("§c比赛期间不能进入城市摸金。"); return; }
 const inside = player.dimension.id === CONFIG.dimensionId;
 const point = inside ? nearestExit(player) : null;
 const form = new ActionFormData().title(inside ? "§l§6摸金战备终端" : "§l§6末日摸金都市")
  .body(inside
   ? `§e快捷栏 1-9 与穿戴装备受保险保护。\n§4背包槽位 10-36 死亡时全部掉落。\n\n§e最近撤离点：§e${point?.name || "无"} §e(${Math.floor(point?.distance || 0)}格)\n§e进入 ${CONFIG.extractionRadius} 格范围会自动开始撤离；下方按钮与命令仅作为备用。\n§e/scriptevent extract:exit`
   : "§e这是持续开放的最高风险区域，不需要创建战局。\n§e25 个密集城区组成约 768×768 的废弃都市；首次升级只生成一次。\n§e都市传说 Boss 会低概率出现。");
 if (inside) {
  form
   .button("§b战术无人机\n§r§7召唤或管理伴飞无人机", "textures/drones/items/laser_drone")
   .button("§6末日载具\n§r§7召唤或管理个人载具", "textures/items/minecart_normal")
   .button("§a开始撤离", "textures/ui/confirm")
   .button("§c关闭", "textures/ui/cancel");
 } else {
  form
   .button("§6随机进入都市", "textures/ui/World")
   .button("§c关闭", "textures/ui/cancel");
 }
 form.show(player).then(result => {
  if (result.canceled || pvpParticipant(player)) return;
  if (inside) {
   if (result.selection === 0) { try { player.runCommand("scriptevent drone:open_hangar"); } catch {} }
   else if (result.selection === 1) { try { player.runCommand("scriptevent vehicle:open_garage"); } catch {} }
   else if (result.selection === 2) startExtraction(player);
  } else if (result.selection === 0) {
   enter(player);
  }
 }).catch(error => {
  console.warn(`[ExtractionCity] menu failed for ${player.name}: ${error}`);
  try { player.sendMessage(`§c摸金都市菜单打开失败，请直接执行 /scriptevent extract:enter；若仍无响应，请确认行为包 v${CONFIG.version} 已启用。`); } catch {}
 });
}

function captureBackpack(player) {
 try {
  const container = player.getComponent("minecraft:inventory")?.container;
  if (!container) return null;
  const hotbarItems = [];
  const backpackItems = [];
  for (let slot = 0; slot < Math.min(CONFIG.protectedHotbarSlots, container.size); slot++) {
   const item = container.getItem(slot);
   if (item) hotbarItems.push({ slot, item });
  }
  for (let slot = CONFIG.protectedHotbarSlots; slot < container.size; slot++) {
   const item = container.getItem(slot);
   if (item) backpackItems.push({ slot, item });
  }
  const equipmentItems = [];
  try {
   const equippable = player.getComponent("minecraft:equippable");
   for (const slot of INSURED_EQUIPMENT) {
    const item = equippable?.getEquipment(slot);
    if (item) equipmentItems.push({ slot, item });
   }
  } catch {}
  return { hotbarItems, backpackItems, equipmentItems, size: container.size };
 } catch { return null; }
}

function snapshotBackpack(player) {
 try {
  if (player.dimension.id !== CONFIG.dimensionId) return;
  const captured = captureBackpack(player);
  if (!captured) return;
  backpackSnapshots.set(player.id, {
   ...captured,
   dimensionId: CONFIG.dimensionId,
   location: { ...player.location },
   updatedTick: system.currentTick
  });
 } catch {}
}

function clearBackpackSlots(player) {
 try {
  const container = player.getComponent("minecraft:inventory")?.container;
  if (!container) return false;
  for (let slot = CONFIG.protectedHotbarSlots; slot < container.size; slot++) container.setItem(slot, undefined);
  return true;
 } catch { return false; }
}

function restoreInsuredLoadout(player, snapshot) {
 if (!snapshot) return false;
 let restored = false;
 try {
  const container = player.getComponent("minecraft:inventory")?.container;
  if (container) {
   for (let slot = 0; slot < Math.min(CONFIG.protectedHotbarSlots, container.size); slot++) container.setItem(slot, undefined);
   for (const entry of snapshot.hotbarItems || []) container.setItem(entry.slot, entry.item);
   restored = true;
  }
 } catch {}
 try {
  const equippable = player.getComponent("minecraft:equippable");
  if (equippable) {
   for (const slot of INSURED_EQUIPMENT) equippable.setEquipment(slot, undefined);
   for (const entry of snapshot.equipmentItems || []) equippable.setEquipment(entry.slot, entry.item);
   restored = true;
  }
 } catch {}
 return restored;
}

function extractionSessionActive(player, snapshot) {
 if (snapshot?.dimensionId === CONFIG.dimensionId) return true;
 try { if (player.getDynamicProperty(CONFIG.activeStateKey) === true) return true; } catch {}
 try { return player.hasTag(CONFIG.activeTag); } catch { return false; }
}

function dropBackpack(player, location = null, dimension = null, preferCurrent = false) {
 const cached = backpackSnapshots.get(player.id);
 if (pendingReturn.has(player.id) || !extractionSessionActive(player, cached)) return;
 const spawned = deathChecks.get(player.id)?.spawned;
 deathChecks.delete(player.id);
 pendingReturn.add(player.id);
 extractionJobs.delete(player.id);
 const current = captureBackpack(player);
 const dropped = (preferCurrent && current) ? current : (cached || current || { backpackItems: [] });
 const dropLocation = location || cached?.location;
 let dropDimension = dimension;
 if (!dropDimension) {
  try { dropDimension = world.getDimension(cached?.dimensionId || CONFIG.dimensionId); } catch {}
 }
 clearBackpackSlots(player);
 if (dropDimension && dropLocation) for (const entry of dropped.backpackItems || []) {
  try { dropDimension.spawnItem(entry.item, dropLocation); } catch {}
 }
 insuredReturns.set(player.id, {
  hotbarItems: [...(dropped.hotbarItems || [])],
  equipmentItems: [...(dropped.equipmentItems || [])]
 });
 backpackSnapshots.delete(player.id);
 try { player.setDynamicProperty(CONFIG.deathReturnKey, true); } catch {}
 try { player.setDynamicProperty(CONFIG.activeStateKey, undefined); } catch {}
 try { player.removeTag(CONFIG.activeTag); } catch {}
 if (spawned) queueDeathReturn(player);
}

const HORDE_WAVES = [
 ["swarm", "swarm", "swarm", "swarm", "hunter", "swarm", "swarm", "swarm", "swarm", "swarm"],
 ["swarm", "swarm", "swarm", "spitter", "swarm", "swarm", "swarm", "swarm", "swarm", "swarm"],
 ["swarm", "swarm", "swarm", "shrieker", "swarm", "swarm", "swarm", "heavy", "swarm", "swarm", "swarm", "swarm"]
];
const SPECIAL_TYPES = new Set(["spitter", "shrieker", "charger", "hunter", "mutant", "heavy", "glutton", "amalgam"].map(key => APOCALYPSE_MOBS[key]));

function cityHostiles(dimension) {
 return dimension.getEntities({ tags: ["apoc_extraction_hostile"], excludeTags: ["apoc_extraction_boss"] });
}

// Stable representatives keep a chain of overlapping players from changing the cap every rotation.
function streetGroups(players) {
 const groups = [];
 for (const player of [...players].sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) {
  const pos = player.location;
  if (pos.y > CONFIG.cityBaseY + 32 || pvpParticipant(player)) continue;
  if (!groups.some(g => (g.location.x-pos.x)**2 + (g.location.z-pos.z)**2 <= 48**2)) groups.push(player);
 }
 return groups;
}

function cityBudget(groups) {
 return Math.min(CONFIG.hostileCapCityMax, CONFIG.hostileCapCityBase +
  Math.max(0,groups.length-1)*CONFIG.hostileCapPerExtraGroup);
}

// Leave a full opening pack for each empty street, even while an alert is active.
function cityRoom(player, hostiles, players, groups = streetGroups(players)) {
 const remaining = cityBudget(groups) - hostiles.length;
 if (remaining <= 0 || groups.length < 2) return remaining;
 const pos = player.location;
 const empty = groups.filter(g => (g.location.x-pos.x)**2 + (g.location.z-pos.z)**2 > 48**2 &&
  !nearbyCityHostiles(g,hostiles).length).length;
 const reserve = empty * CONFIG.streetPackMin;
 const floor = nearbyCityHostiles(player,hostiles).length < CONFIG.streetPackMin ? CONFIG.streetPackMin : 0;
 return Math.min(remaining,Math.max(floor,remaining-reserve));
}

function nearbyCityHostiles(player, hostiles) {
 const center = player.location;
 return hostiles.filter(entity => {
  const pos = entity.location;
  return (pos.x-center.x)**2 + (pos.y-center.y)**2 + (pos.z-center.z)**2 <= 48**2;
 });
}

function spawnCityHostile(player, key, hostiles, location, eventWave = false) {
 if (!location) return false;
 let entity;
 try {
  entity = player.dimension.spawnEntity(APOCALYPSE_MOBS[key], location);
  for (const tag of ["apoc_hostile", "apoc_director", "apoc_extraction_hostile", "apoc_zone_extraction"]) entity.addTag(tag);
  entity.addTag("apoc_city_high_knockback");
  if (eventWave) entity.addTag("apoc_extraction_horde");
  if (key === "glutton" || key === "amalgam") entity.triggerEvent("apoc:city_minor_boss");
  else if (key !== "swarm") entity.triggerEvent("apoc:city_high_knockback");
  if (key === "swarm") entity.addTag("apoc_city_door_attacker");
  assignMobArmor(entity, "city", key === "swarm" ? 16 : 32);
  hostiles.push(entity);
  return entity;
 } catch (error) {
  try { entity?.remove(); } catch {}
  if (system.currentTick - mobSpawnFailureNoticeTick >= 1200) {
   mobSpawnFailureNoticeTick = system.currentTick;
   console.warn(`[ExtractionCity] Apocalypse mob spawn failed: ${error}`);
  }
  return false;
 }
}

// Prefer the least populated arc. Never start a search inside the forward cone.
function streetAngles(player, occupied) {
 const view=player.getViewDirection(), center=player.location;
 const yaw=Math.atan2(view.z,view.x), angles=[];
 const nearby=occupied.filter(p=>(p.x-center.x)**2+(p.z-center.z)**2<42**2);
 for (let i=0;i<12;i++) {
  const offset= (68+i*224/11+(Math.random()-.5)*6)*Math.PI/180;
  const angle=yaw+offset, x=Math.cos(angle),z=Math.sin(angle);
  let pressure=Math.random();
  for (const p of nearby) {
   const dx=p.x-center.x,dz=p.z-center.z;
   if (dx*x+dz*z>Math.hypot(dx,dz)*.59) pressure++;
  }
  angles.push({angle,pressure});
 }
 return angles.sort((a,b)=>a.pressure-b.pressure);
}

// Only leaders choose longer paths. Followers use native AI, including while idle.
function setGuide(e,eventWave) {
 e.addTag("apoc_city_pack_guide");
 if(eventWave)e.addTag("apoc_city_horde_leader");
 e.triggerEvent(eventWave?"apoc:city_horde_lead":"apoc:street_lead");
}
function repairPacks(hostiles) {
 const swarm=hostiles.filter(e=>e.typeId===APOCALYPSE_MOBS.swarm);
 const guides=swarm.filter(e=>e.hasTag("apoc_city_pack_guide")).map(e=>e.location);
 for(const e of swarm){
  if(e.hasTag("apoc_city_pack_guide"))continue;
  const a=e.location;
  const orphan=!guides.some(b=>(a.x-b.x)**2+(a.z-b.z)**2<=16**2 && Math.abs(a.y-b.y)<5);
  if(orphan){setGuide(e,e.hasTag("apoc_extraction_horde"));guides.push(a);}
  else if(!e.hasTag("apoc_city_pack_follow")){
   e.addTag("apoc_city_pack_follow");
   e.triggerEvent(e.hasTag("apoc_extraction_horde")?"apoc:city_horde_follow":"apoc:street_follow");
  }
 }
}

function streetPackSpots(player, players, hostiles, count, alert=false) {
 const dim=player.dimension, center=player.location;
 const occupied=hostiles.map(e=>e.location), positions=players.map(p=>p.location);
 const base=CONFIG.cityBaseY+1;
 const minimum=alert?Math.min(count,3):CONFIG.streetPackMin;
 let probes=0;
 for (const {angle} of streetAngles(player,occupied)) {
  const radius = alert ? 21+Math.random()*6 : 24+Math.random()*8;
  const x = Math.floor(center.x + Math.cos(angle) * radius);
  const z = Math.floor(center.z + Math.sin(angle) * radius);
  try {
   const top = dim.getTopmostBlock({x,z});
   if (!top || top.location.y > base + 2) continue;
   const floor = Math.floor(top.location.y);
   if (floor < base - 2) continue;
   const queue = [[0,0]], seen = new Set(["0,0"]), spots = [];
   for (let n = 0; n < queue.length && n < 32 && spots.length < count; n++) {
    if (++probes>72) return [];
    const [dx,dz] = queue[n];
    const spot = cityMobStandingSpot(dim,x+dx,floor,z+dz);
    if (!spot || positions.some(p => (p.x-spot.x)**2 + (p.z-spot.z)**2 < 14**2) ||
        occupied.some(p => (p.x-spot.x)**2 + (p.z-spot.z)**2 < 1 && Math.abs(p.y-spot.y)<2)) continue;
    spots.push(spot);
    for (const [u,v] of [[dx+1,dz],[dx-1,dz],[dx,dz+1],[dx,dz-1]]) {
     const key = u+","+v;
     if (Math.abs(u)>3 || Math.abs(v)>3 || seen.has(key)) continue;
     seen.add(key);
     queue.push([u,v]);
    }
   }
   if (spots.length >= minimum) return spots;
  } catch { /* Try another loaded street. */ }
 }
 return [];
}

function spawnExtractionMob(player, hostiles, residents = player.dimension.getPlayers(), groups = streetGroups(residents)) {
 const nearby = nearbyCityHostiles(player, hostiles);
 const free = Math.min(CONFIG.hostileCapPerPlayer - nearby.length, cityRoom(player,hostiles,residents,groups));
 if (free < CONFIG.streetPackMin || player.location.y > CONFIG.cityBaseY + 32) return false;
 const count = CONFIG.streetPackMin + Math.floor(Math.random() * (CONFIG.streetPackMax - CONFIG.streetPackMin + 1));
 const dim = player.dimension, id = player.id;
 const spots = streetPackSpots(player, residents, hostiles, Math.min(count,free));
 if (!spots.length) return false;
 const special = nearby.some(e => SPECIAL_TYPES.has(e.typeId)) ? "swarm" : weighted(CONFIG.mobPool).key;
 let guide;
 function release(target, current, players, liveGroups) {
  const room = Math.min(CONFIG.streetBatchSize, cityRoom(target,current,players,liveGroups),
   CONFIG.hostileCapPerPlayer-nearbyCityHostiles(target,current).length);
  if (room <= 0) return;
  for (let i=0; i<room && spots.length; i++) {
   const spot = spots.shift();
   if (players.some(p => Math.hypot(p.location.x-spot.x,p.location.z-spot.z)<14) ||
       Math.hypot(target.location.x-spot.x,target.location.z-spot.z)>38) return;
   const member=spawnCityHostile(target, spots.length === 0 ? special : "swarm", current, spot);
   if(!member)return;
   if(member.typeId===APOCALYPSE_MOBS.swarm){
    if(!guide || !(typeof guide.isValid==="function" ? guide.isValid() : guide.isValid)){setGuide(member,false);guide=member;}
    else {member.addTag("apoc_city_pack_follow");member.triggerEvent("apoc:street_follow");}
   }
  }
  if (spots.length) system.runTimeout(() => {
   const live = dim.getPlayers();
   const next = live.find(p => p.id === id && !pvpParticipant(p));
   if (next) release(next,cityHostiles(dim),live);
  }, 2);
 }
 release(player,hostiles,residents,groups);
 return true;
}

// Alert waves arrive in small groups from separate streets. Reserve eight extra
// local slots for the alert, but never exceed the shared city budget.
function spawnHordeWave(player, hostiles, batchSize=CONFIG.hordeBatchSize, players=player.dimension.getPlayers()) {
 const nearby=nearbyCityHostiles(player,hostiles);
 const pending=activeHorde.pending.length;
 const batch=pending>batchSize && pending-batchSize<3 ? Math.max(2,pending-3) : batchSize;
 const limit=Math.min(CONFIG.hostileCapPerPlayer+8-nearby.length,
  cityRoom(player,hostiles,players),batch,pending);
 if(limit<Math.min(3,activeHorde.pending.length,batchSize))return;
 const spots=streetPackSpots(player,players,hostiles,limit,true);
 let specialPresent=nearby.some(e=>SPECIAL_TYPES.has(e.typeId)),guide;
 for(const spot of spots){
  const key=activeHorde.pending[0];
  const role=!guide||specialPresent?"swarm":key;
  const e=spawnCityHostile(player,role,hostiles,spot,true);
  if(!e)break;
  if(!guide){setGuide(e,true);guide=e;}
  else if(role==="swarm"){e.addTag("apoc_city_pack_follow");e.triggerEvent("apoc:city_horde_follow");}
  specialPresent ||= role!=="swarm";
  activeHorde.pending.shift();
  activeHorde.lastProgressTick=system.currentTick;
 }
}

function handleShriekerReinforcement(players, hostiles, residents) {
 for (const entity of hostiles.filter(e => e.hasTag("apoc_city_reinforcement_requested"))) {
  entity.removeTag("apoc_city_reinforcement_requested");
  // Expedite two already-queued horde slots so the shriek cannot inflate the wave.
  if (activeHorde && entity.hasTag("apoc_extraction_horde")) {
   const player = players.find(p => p.id === activeHorde.playerId);
   if (player) spawnHordeWave(player, hostiles, 2, residents);
   continue;
  }
  const player = players.find(p => Math.hypot(p.location.x-entity.location.x,
   p.location.y-entity.location.y, p.location.z-entity.location.z) <= 24);
  if (!player) continue;
  // A shriek calls nearby pack members instead of creating isolated stragglers.
  for (const mob of nearbyCityHostiles(player, hostiles)) {
   if (mob.typeId === APOCALYPSE_MOBS.swarm && !mob.hasTag("apoc_extraction_horde"))
    mob.addEffect("speed", 60, { amplifier: 0, showParticles: false });
  }
 }
}

function tickHorde(allowStart, dimension, players, residents) {
 if (!players.length) { activeHorde = null; return; }
 const now = system.currentTick;
 if (!activeHorde && allowStart && now >= nextHordeAllowedTick && Math.random() < CONFIG.hordeChancePerCheck) {
  const player = players[Math.floor(Math.random() * players.length)];
  activeHorde = { wave: 1, playerId: player.id, lastProgressTick: now, pending: [...HORDE_WAVES[0]] };
  world.sendMessage("§c[都市警报] 尸潮正在向城区聚集！共三波，寻找掩体并准备交战。");
  world.sendMessage("§4[摸金尸潮] 第 1/3 波来袭！");
 }
 if (allowStart) return;
 const hostiles = cityHostiles(dimension);
 handleShriekerReinforcement(players, hostiles, residents);
 if (!activeHorde) return;
 const player = players.find(p => p.id === activeHorde.playerId);
 const horde = hostiles.filter(entity => entity.hasTag("apoc_extraction_horde"));
 const alive = horde.length > 0;
 if (!player || (now - activeHorde.lastProgressTick >= CONFIG.hordeWaveTimeoutTicks && (alive || activeHorde.pending.length))) {
  for (const entity of horde) {
   entity.removeTag("apoc_extraction_horde");
   entity.removeTag("apoc_city_horde_leader");
   if (entity.typeId === APOCALYPSE_MOBS.swarm) entity.triggerEvent(entity.hasTag("apoc_city_pack_guide")?"apoc:street_lead":"apoc:street_follow");
  }
  activeHorde = null;
  nextHordeAllowedTick = now + CONFIG.hordeCooldownTicks;
  return;
 }
 if (alive && !horde.some(entity => entity.hasTag("apoc_city_horde_leader"))) {
  const replacement = horde.find(entity => entity.typeId === APOCALYPSE_MOBS.swarm);
  if (replacement) setGuide(replacement,true);
 }
 if (activeHorde.pending.length) {
  spawnHordeWave(player, hostiles, CONFIG.hordeBatchSize, residents);
 } else if (!alive) {
  const wave = activeHorde.wave + 1;
  if (wave <= HORDE_WAVES.length) {
   activeHorde.wave = wave;
   activeHorde.pending = [...HORDE_WAVES[wave - 1]];
   activeHorde.lastProgressTick = now;
   world.sendMessage(`§4[摸金尸潮] 第 ${wave}/3 波来袭！`);
  } else {
   world.sendMessage("§a[摸金尸潮] 尸潮已被击退，城区暂时恢复平静。");
   activeHorde = null;
   nextHordeAllowedTick = now + CONFIG.hordeCooldownTicks;
  }
 }
}

function spawnBoss(player, force = false, existing = null) {
 if (pvpParticipant(player)) return;
 existing ??= player.dimension.getEntities({ tags: ["apoc_extraction_boss"] });
 if (existing.length) return { spawned: false, reason: "existing", entity: existing[0] };
 if (!force && Math.random() >= CONFIG.bossChancePerCheck) return { spawned: false, reason: "chance" };
 const profile = weighted(CONFIG.bossPool);
 const angle = Math.random() * Math.PI * 2;
 const location = safeGround(player.dimension, player.location.x + Math.cos(angle) * 45, player.location.z + Math.sin(angle) * 45);
 if (!location) return { spawned: false, reason: "ground" };
 try {
  const boss = player.dimension.spawnEntity(profile.id, location);
  boss.addTag("apoc_extraction_boss"); boss.addTag("apoc_hostile"); boss.addTag("apoc_zone_extraction");
  try { boss.triggerEvent("apoc:enable_extraction_breach"); } catch {}
  assignMobArmor(boss, "city", 40);
  world.sendMessage(`§4[都市警报] ${profile.urbanLegend ? "都市传说" : "变异首领"}已在摸金都市出现：${profile.id}`);
  return { spawned: true, id: profile.id, entity: boss };
 } catch (error) {
  console.warn(`[ExtractionCity] boss ${profile.id} unavailable: ${error}`);
  return { spawned: false, reason: "unavailable", error };
 }
}

function command(player, message) {
 const args = String(message).trim().split(/\s+/);
 if (args[0].toLowerCase() !== "!extract") return false;
 if (args[1] === "enter") enter(player);
 else if (args[1] === "exit") startExtraction(player);
 else if (args[1] === "point" && args[2] === "add" && isAdmin(player) && player.dimension.id === CONFIG.dimensionId) {
  const list = customPoints();
  if (CONFIG.extractionPoints.length + list.length >= 32) {
   player.sendMessage("§c撤离点已达到32个上限。");
   return true;
  }
  const id = `custom_${Date.now().toString(36)}`;
  list.push({ id, name: args.slice(3).join(" ") || `自定义撤离点 ${list.length + 1}`, x: Math.floor(player.location.x), z: Math.floor(player.location.z) });
  world.setDynamicProperty(CONFIG.pointsKey, JSON.stringify(list));
  player.sendMessage("§a已将当前位置加入撤离点列表。");
 } else if (args[1] === "point" && args[2] === "reset" && isAdmin(player)) {
  world.setDynamicProperty(CONFIG.pointsKey, undefined); player.sendMessage("§a撤离点已恢复默认配置。");
 } else openMenu(player);
 return true;
}

enforceKeepInventory();
try { world.setDynamicProperty(CONFIG.heartbeatKey, Date.now()); } catch {}

function removeCityPhantom({ entity }) {
 try { if (entity.typeId === CITY_PHANTOM && entity.dimension.id === CONFIG.dimensionId) entity.remove(); } catch {}
}
const phantomSpawns = subscribe(world.afterEvents?.entitySpawn, "cityPhantom", removeCityPhantom);
const phantomLoads = subscribe(world.afterEvents?.entityLoad, "cityPhantomLoad", removeCityPhantom);

function cityDeathLocation(player) {
 try { if (player.dimension.id === CONFIG.dimensionId) return { ...player.location }; } catch {}
 return backpackSnapshots.get(player.id)?.location;
}

// Keep the pending flag through the entire spawn delay. A duplicate spawn,
// an overlapping Life event or a city tick must not settle a second time.
function queueDeathReturn(player) {
 const id = player.id;
 if (returnJobs.has(id) || !pendingReturn.has(id)) return;
 const job = system.runTimeout(() => {
  if (returnJobs.get(id) !== job) return;
  returnJobs.delete(id);
  if (!pendingReturn.has(id) || pvpParticipant(player) || downed(player)) return;
  settleCityDeathCoins(player);
  clearBackpackSlots(player);
  restoreInsuredLoadout(player, insuredReturns.get(id));
  if (!returnPlayer(player, "行动失败，已返回安全区域；背包物资留在死亡地点。")) return;
  insuredReturns.delete(id);
  pendingReturn.delete(id);
  try { player.setDynamicProperty(CONFIG.deathReturnKey, undefined); } catch {}
 }, 20);
 returnJobs.set(id, job);
}

// Life may run after our entityDie subscriber. Its first native death is
// followed by automatic respawn, a pull back to the city and a downed lock.
// Only fall back to vanilla death after spawn has given Life time to tag it.
function lifeDeathReceipt(player) {
 try { return player.getTags().find(tag => tag.startsWith("apoc:death_id:")); }
 catch { return undefined; }
}

function resolveCityDeath(player, check, afterSpawn = false) {
 if (deathChecks.get(player.id) !== check || pvpParticipant(player)) return;
 // Life clears true_death on spawn but retains its unique receipt briefly.
 // A receipt from an earlier run must not turn a new knockdown into a death.
 const receipt = lifeDeathReceipt(player);
 if (!player.hasTag("apoc:true_death") && !(receipt && receipt !== check.receipt)) {
  if (check.claimed || downed(player)) { deathChecks.delete(player.id); return; }
  if (!afterSpawn) return;
 }
 dropBackpack(player, check.location, extractionDimension());
}

subscribe(world.afterEvents?.entityHurt, "entityHurt", event => {
 const player = event.hurtEntity;
 if (player?.typeId !== "minecraft:player" || !extractionSessionActive(player, backpackSnapshots.get(player.id))) return;
 try {
  const health = player.getComponent("minecraft:health");
  if (downed(player) || health?.currentValue <= 0 || player.hasTag("apoc:true_death")) {
   extractionJobs.delete(player.id);
   if (health?.currentValue <= 0 && player.hasTag("apoc:true_death")) {
    dropBackpack(player, cityDeathLocation(player), extractionDimension(), true);
   }
  }
 } catch {}
});

subscribe(world.afterEvents?.entityDie, "entityDie", event => {
 const player = event.deadEntity;
 if (player?.typeId !== "minecraft:player") return;
 extractionJobs.delete(player.id);
 if (pvpParticipant(player) || pendingReturn.has(player.id) || !extractionSessionActive(player, backpackSnapshots.get(player.id))) return;
 const check = { location: cityDeathLocation(player), spawned: false, claimed: downed(player), receipt: lifeDeathReceipt(player) };
 if (player.hasTag("apoc:true_death")) {
  dropBackpack(player, check.location, extractionDimension());
  return;
 }
 deathChecks.set(player.id, check);
 system.runTimeout(() => resolveCityDeath(player, check), 2);
});

const trackSpawns = subscribe(world.afterEvents?.playerSpawn, "playerSpawn", event => {
 if (event.player.dimension.id === CONFIG.dimensionId) wakeCity();
 if (event.initialSpawn) recoverMenu(event.player);
 // Clear only abandoned extraction-owned admission, never a live PvP admission.
 if (!admissionRequests.has(event.player.id)) try {
  if (event.player.hasTag("extract:admission")) {
   event.player.removeTag("extract:admission");
   if (!pvpParticipant(event.player)) event.player.removeTag("pvp:admission");
  }
 } catch {}
 if (pvpParticipant(event.player)) return;
 if (event.initialSpawn && isAdmin(event.player)) {
  system.runTimeout(() => {
   try { event.player.sendMessage(`§a[摸金都市] 行为脚本 v${CONFIG.version} 已加载，菜单与原版 /scriptevent 入口可用。`); } catch {}
  }, 40);
 }
 const player = event.player;
 const check = deathChecks.get(player.id);
 if (check) {
  check.spawned = true;
  check.claimed ||= downed(player);
  system.runTimeout(() => resolveCityDeath(player, check, true), 2);
 }
 try { if (player.getDynamicProperty(CONFIG.deathReturnKey) === true) pendingReturn.add(player.id); } catch {}
 queueDeathReturn(player);
});

subscribe(world.beforeEvents?.chatSend, "chatSend", event => {
 if (!String(event.message).toLowerCase().startsWith("!extract")) return;
 event.cancel = true;
 system.run(() => command(event.sender, event.message));
});

// Resolve presence on demand. Concurrent status requests share one
// exchange and only the requesting admins receive the result.
let checkingMobs=null;
function mobsAvailable() {
 const heartbeat=Number(world.getDynamicProperty(CONFIG.apocalypseHeartbeatKey) || 0);
 if (heartbeat && Date.now()-heartbeat<30000) return Promise.resolve(true);
 if (checkingMobs) return checkingMobs.promise;
 const nonce=Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,10);
 let resolve;
 const promise=new Promise(done=>{resolve=done;});
 function finish(available) {
  if (checkingMobs?.nonce!==nonce) return;
  checkingMobs=null;
  system.clearRun(timeout);
  resolve(available);
 }
 const timeout=system.runTimeout(()=>finish(false),20);
 checkingMobs={nonce,promise,finish};
 try { world.getDimension("overworld").runCommand("scriptevent apoc:city_probe "+nonce); }
 catch { finish(false); }
 return promise;
}

subscribe(system.afterEvents?.scriptEventReceive, "scriptEventReceive", event => {
 if(!event.id?.startsWith("extract:"))return;
 if (event.id === "extract:mobs_ack") {
  if (checkingMobs && event.message === checkingMobs.nonce) checkingMobs.finish(true);
  return;
 }
 if (event.id === "extract:force_drop_backpack") {
  // Life signals final death before kill(). Never resolve this through a
  // menu's player-name fallback or accept an unconfirmed manual request.
  const source = event.sourceEntity;
  if (source?.typeId === "minecraft:player" && !pvpParticipant(source) && source.hasTag("apoc:true_death")) {
   dropBackpack(source, cityDeathLocation(source), extractionDimension(), true);
  }
  return;
 }
 const { player, message } = scriptEventContext(event);
 if (!player) {
  if (String(event.id || "").startsWith("extract:")) {
   console.warn(`[ExtractionCity] ignored ${event.id}: player source could not be resolved.`);
   try { world.sendMessage("§c[摸金都市] 已收到指令，但无法识别发起玩家。请从 SAPI 菜单进入，或由玩家本人执行指令。"); } catch {}
  }
  return;
 }
 if (event.id === "extract:menu") {
  acknowledgeMenuRequest(player, message);
 }
 else if (event.id === "extract:enter") system.run(() => enter(player));
 else if (event.id === "extract:exit") system.run(() => startExtraction(player));
 else if (event.id === "extract:exits") system.run(() => {
  if (player.dimension.id !== CONFIG.dimensionId) return player.sendMessage("§c请先进入摸金都市。");
  const nearest = points().map(point => ({ ...point, distance: distance2D(player.location, point) })).sort((a, b) => a.distance - b.distance).slice(0, 5);
  player.sendMessage(`§6[撤离点]\n${nearest.map(point => `§e${point.name} §6- ${Math.floor(point.distance)}m §e(${point.x}, ${point.z})`).join("\n")}\n§e寻找绿色信标，进入 ${CONFIG.extractionRadius} 格范围会自动开始撤离。`);
 });
 else if (event.id === "extract:status" && isAdmin(player)) system.run(async () => {
  const connected = await mobsAvailable();
  if (!isAdmin(player)) return;
  const ready = world.getDynamicProperty(CONFIG.cityReadyKey);
  const state = cityBuildPromise ? "§e准备中" : ready===true ? "§a已生成" : ready===false ? "§c上次重建中断" : "§e未生成";
  const exits = Number(world.getDynamicProperty("apoc_extract:exit_count:v1") || 0);
  const crates = Number(world.getDynamicProperty("apoc_extract:crate_count:v1") || 0);
  const crateTiers = parse(world.getDynamicProperty("apoc_extract:crate_tiers:v1"), {}) || {};
  const total = Object.values(crateTiers).reduce((sum,count)=>sum+(Number(count)||0),0) || crates;
  const dimension = extractionDimension();
  const bosses = dimension ? dimension.getEntities({ tags: ["apoc_extraction_boss"] }).length : 0;
  player.sendMessage(`§6[摸金都市状态] §ev${CONFIG.version}\n§e扩展城区：${state}\n§e撤离点：§e${exits}/${points().length}\n§eApocalypse Mobs：${connected ? "§a已连接" : "§c未收到响应"}\n§e已登记物资箱：${total}，其中路边 ${crates}/${CONFIG.districtCenters.length*CRATE_LAYOUT.length}\n§e普通 ${crateTiers.common || 0} / 稀有 ${crateTiers.rare || 0} / 史诗 ${crateTiers.epic || 0} / 传奇 ${crateTiers.legendary || 0} / 神话 ${crateTiers.mythic || 0}\n§e当前 Boss：§e${bosses}`);
 });
 else if (event.id === "extract:boss" && isAdmin(player)) system.run(() => {
  if (player.dimension.id !== CONFIG.dimensionId) return player.sendMessage("§c请先进入摸金都市再测试 Boss。");
  const result = spawnBoss(player, true);
  if (result?.spawned) return player.sendMessage(`§a已在附近生成 Boss：${result.id}`);
  if (result?.reason === "existing") return player.sendMessage("§e摸金维度中已有一个存活的 Boss；击败后才能生成下一个。");
  if (result?.reason === "ground") return player.sendMessage("§c附近没有可用生成地面，请移动到城区道路后重试。");
  player.sendMessage("§cBoss 生成失败，请检查 Apocalypse Mobs 是否启用并查看内容日志。");
 });
 else if (event.id === "extract:rebuild" && isAdmin(player)) system.run(async () => {
  const dimension = extractionDimension();
  if (!dimension) return player.sendMessage("§c摸金维度不可用。");
  player.sendMessage("§e正在重建 25 个城区、铺设道路并加固地基。可能超过一分钟，请勿重复执行。");
  try {
   await ensureCityReady(dimension, true);
   player.sendMessage(cityServicesCheckedInSession ? "§a摸金都市扩建与修复完成。" : "§e城区已就绪，部分设施将在稍后进城时补齐。");
  } catch (error) {
   player.sendMessage(`§c摸金都市重建失败：${error}`);
   console.error(`[ExtractionCity] manual rebuild failed: ${error}`);
  }
 });
});

function recoverMenu(player) {
 try {
  const requestId = Number(player.getDynamicProperty(CONFIG.menuRequestKey) || 0);
  if (requestId && !pvpParticipant(player) && Date.now() - requestId < 30000 &&
      requestId !== Number(player.getDynamicProperty(CONFIG.menuAckKey) || 0)) {
   acknowledgeMenuRequest(player, requestId);
  }
 } catch {}
}

function tickExtractionPlayer(player, exits, markers, refreshFog) {
 if (extractionBlocked(player)) {
  extractionJobs.delete(player.id);
  // Do not clear the action bar: Life owns it during rescue. Retain a
  // city snapshot for true death without caching the respawn inventory.
  if (downed(player) && !pendingReturn.has(player.id) && !deathChecks.has(player.id) &&
      !player.hasTag("apoc:true_death") && player.getComponent("minecraft:health")?.currentValue > 0) snapshotBackpack(player);
  return;
 }
 snapshotBackpack(player);
 if (refreshFog) applyExtractionEnvironment(player);
 const nearby = markers ? [] : null;
 const point = nearestExit(player, exits, nearby);
 if (nearby) for (const entry of nearby) markers.add(entry.point);
 if (!navigationChatTicks.has(player.id)) navigationChatTicks.set(player.id, system.currentTick);
 const lastNavigationChat = Number(navigationChatTicks.get(player.id));
 if (system.currentTick - lastNavigationChat >= CONFIG.navigationChatIntervalTicks) {
  const premium = nearestLegendaryCrate(player);
  publishNavigationChat(player, point, premium);
  navigationChatTicks.set(player.id, system.currentTick);
 }
 if (point && point.distance <= CONFIG.extractionRadius && !extractionJobs.has(player.id)) {
  startExtraction(player, point);
  return;
 }
 const job = extractionJobs.get(player.id);
 if (!job) return;
 const activePoint = exits.find(value => value.id === job.pointId);
 if (!activePoint || distance2D(player.location, activePoint) > CONFIG.extractionRadius) {
  extractionJobs.delete(player.id);
  try { player.onScreenDisplay.setActionBar(""); } catch {}
  player.sendMessage("§c[撤离] 已离开撤离点，倒计时取消。");
  return;
 }
 const elapsed = system.currentTick - job.startedTick;
 const totalTicks = CONFIG.extractionSeconds * 20;
 if (elapsed >= totalTicks) {
  extractionJobs.delete(player.id);
  try { player.onScreenDisplay.setActionBar(""); } catch {}
  if (returnPlayer(player, "撤离成功，已保全全部携带物资。")) {
   try { player.runCommand("scriptevent sapi:bp_event extraction_success"); } catch {}
  }
 } else {
  const progress = Math.min(1, elapsed / totalTicks);
  const filled = Math.floor(progress * 10);
  const remainSec = Math.max(1, Math.ceil((totalTicks - elapsed) / 20));
  const pct = Math.floor(progress * 100);
  try {
   player.onScreenDisplay.setActionBar(`§e[撤离中: ${activePoint.name}] §a${"■".repeat(filled)}§7${"□".repeat(10 - filled)} §f${remainSec}s (${pct}%)`);
  } catch {}
 }
}

const spawnerInteractCooldown = new Map();

function pickProbabilisticCrate() {
 const r = Math.random();
 if (r < 0.60) return { blockId: CRATE_BLOCK_BY_TIER.common, label: "§f普通物资箱" };
 if (r < 0.84) return { blockId: CRATE_BLOCK_BY_TIER.rare, label: "§b稀有物资箱" };
 if (r < 0.96) return { blockId: CRATE_BLOCK_BY_TIER.epic, label: "§5史诗物资箱" };
 return { blockId: CRATE_BLOCK_BY_TIER.legendary, label: "§6传奇物资箱" };
}

subscribe(world.beforeEvents?.playerInteractWithBlock, "extractionSpawnerInteract", event => {
 const player = event.player;
 const block = event.block;
 if (!player?.isValid || !block?.isValid) return;
 if (player.dimension?.id !== CONFIG.dimensionId || pvpParticipant(player)) return;
 if (block.typeId !== "minecraft:mob_spawner" && block.typeId !== "minecraft:monster_spawner") return;
 event.cancel = true;
 const key = `${block.location.x},${block.location.y},${block.location.z}`;
 const now = system.currentTick;
 if ((spawnerInteractCooldown.get(key) || 0) >= now) return;
 if (spawnerInteractCooldown.size >= 64) {
  for (const [location, until] of spawnerInteractCooldown) if (until < now) spawnerInteractCooldown.delete(location);
 }
 spawnerInteractCooldown.set(key, now + 5);
 const loc = { x: block.location.x, y: block.location.y, z: block.location.z };
 const dim = player.dimension;
 system.run(() => {
  try {
   const target = dim.getBlock(loc);
   if (!target || (target.typeId !== "minecraft:mob_spawner" && target.typeId !== "minecraft:monster_spawner")) return;
   const rolled = pickProbabilisticCrate();
   target.setType(rolled.blockId);
   try { dim.playSound("block.barrel.open", loc); } catch {}
   try { player.onScreenDisplay?.setActionBar(`§a[摸金都市] 已转换为 ${rolled.label}§a，再次右键开启！`); } catch {}
  } catch {}
 });
});

let spawnLeaderOffset = 0;
function tickStreets(dimension, players, residents) {
 if (!players.length) return;
 if (!phantomSpawns || !phantomLoads) clearCityPhantoms(dimension);
 // Reclaim only distant street swarm slots when a moving party leaves them behind.
 const hostiles = cityHostiles(dimension).filter(e => {
  if (e.typeId !== APOCALYPSE_MOBS.swarm || e.hasTag("apoc_extraction_horde")) return true;
  const pos = e.location;
  if (players.some(p => Math.hypot(pos.x-p.location.x,pos.z-p.location.z) <= 60)) return true;
  try { e.remove(); return false; } catch { return true; }
 });
 repairPacks(hostiles);
 const groups = streetGroups(players);
 if (!groups.length || hostiles.length >= cityBudget(groups)) return;
 const start = spawnLeaderOffset % groups.length;
 const slots = Math.floor(CONFIG.hostileSpawnIntervalTicks / CONFIG.streetGroupDelayTicks);
 spawnLeaderOffset = (start + (groups.length > slots ? slots : 1)) % groups.length;
 const order = groups.slice(start).concat(groups.slice(0,start))
  .map(p => ({id:p.id, count:nearbyCityHostiles(p,hostiles).length}))
  .sort((a,b) => a.count-b.count);
 // Stagger streets so the previous pack finishes before the next one starts.
 function dispatch(index) {
  const live = index ? dimension.getPlayers() : residents;
  const liveGroups = index ? streetGroups(live) : groups;
  const player = liveGroups.find(p => p.id === order[index].id);
  if (!player) return;
  if (activeHorde && live.some(p => p.id === activeHorde.playerId &&
      Math.hypot(p.location.x-player.location.x,p.location.z-player.location.z) <= 48)) return;
  try { spawnExtractionMob(player, index ? cityHostiles(dimension) : hostiles, live, liveGroups); }
  catch (error) { console.warn(`[ExtractionCity] street pack: ${error}`); }
 }
 for (let i=1; i<Math.min(slots,order.length); i++)
  system.runTimeout(() => dispatch(i), i*CONFIG.streetGroupDelayTicks);
 dispatch(0);
}

function tickCityBosses(dimension, players) {
 const existing = dimension.getEntities({ tags: ["apoc_extraction_boss"] });
 if (existing.length) return;
 for (const player of players) {
  try { if (spawnBoss(player, false, existing)?.spawned) break; } catch {}
 }
}

let cityTimer;
let phantomsSeeded = false;
function clearCityPhantoms(dimension) {
 for (const entity of dimension.getEntities({ type: CITY_PHANTOM })) removeCityPhantom({ entity });
 phantomsSeeded = true;
}
function leaveCity(id) {
 navigationChatTicks.delete(id);
 extractionJobs.delete(id);
}
function wakeCity() {
 if (cityTimer === undefined) cityTimer = system.runInterval(tickCity, 10);
}

function tickCity() {
 const dimension = extractionDimension();
 if (!dimension) return;
 const residents = dimension.getPlayers();
 const now = system.currentTick;
 if (!residents.length) {
  // Let the last attack expire. Unloaded door repairs stay durable until next entry.
  try { tickCityDoors(dimension, [], [], now); } catch {}
  activeHorde = null;
  navigationChatTicks.clear();
  extractionJobs.clear();
  system.clearRun(cityTimer);
  cityTimer = undefined;
  return;
 }
 if (!phantomsSeeded) try { clearCityPhantoms(dimension); } catch {}
 // The timer can start on any tick. Align all cadences to the current 10-tick bucket.
 const frame = Math.floor(now / 10) * 10;
 const markers = frame % 20 === 0 ? new Set() : null;
 const exits = points();
 const players = [];
 const stillHere = [];
 const doorTargets = [];
 for (const player of residents) {
  try {
   if (pvpParticipant(player)) { stillHere.push(player); continue; }
   tickExtractionPlayer(player, exits, markers, frame % 100 === 0);
   // A completed countdown teleports the player during this same frame.
   if (player.dimension.id !== CONFIG.dimensionId) continue;
   stillHere.push(player);
   players.push(player);
   if (!player.hasTag("apoc:downed") && !player.hasTag("apoc:downed_pending")) doorTargets.push(player);
  } catch (error) { console.warn(`[ExtractionCity] player tick failed: ${error}`); }
 }
 if (markers?.size) emitNearbyExtractionMarkers(dimension, markers);
 if (players.length && frame % CONFIG.hostileSpawnIntervalTicks === 0) {
  try { tickStreets(dimension, players, stillHere); }
  catch (error) { console.warn(`[ExtractionCity] streets: ${error}`); }
 }
 if (players.length && frame % CONFIG.bossCheckIntervalTicks === 0) {
  try { tickCityBosses(dimension, players); }
  catch (error) { console.warn(`[ExtractionCity] bosses: ${error}`); }
 }
 if (players.length && frame % CONFIG.hordeCheckIntervalTicks === 0) {
  try { tickHorde(true, dimension, players, stillHere); }
  catch (error) { console.warn(`[ExtractionCity] horde start check failed: ${error}`); }
 }
 if (frame % 40 === 0) {
  try { tickHorde(false, dimension, players, stillHere); }
  catch (error) { console.warn(`[ExtractionCity] active horde tick failed: ${error}`); }
 }
 try { tickCityDoors(dimension, stillHere, doorTargets, now); }
 catch (error) { console.warn(`[ExtractionCity] door processing failed: ${error}`); }
}

const trackDimensions = subscribe(world.afterEvents?.playerDimensionChange, "cityDimensionChange", event => {
 if (event.toDimension.id === CONFIG.dimensionId) wakeCity();
 else if (event.fromDimension.id === CONFIG.dimensionId) leaveCity(event.player.id);
});

function seedCity() {
 for (const player of world.getAllPlayers()) {
  if (player.dimension.id === CONFIG.dimensionId) wakeCity();
  recoverMenu(player);
 }
}
system.run(seedCity);
// Compatibility heartbeat does not require a roster. Only builds missing the
// dimension or spawn event need a recovery probe while the city is asleep.
system.runInterval(() => {
 try { world.setDynamicProperty(CONFIG.heartbeatKey, Date.now()); } catch {}
 if ((!trackDimensions || !trackSpawns) && cityTimer === undefined) seedCity();
}, 100);

console.warn(`[ExtractionCity] v${CONFIG.version} dense city, regional Apocalypse special infected, random hordes, loot crates, exits and dusk fog initialized.`);

subscribe(world.afterEvents?.playerLeave, "admissionPlayerLeave", event => {
 admissionRequests.delete(event.playerId);
 deathChecks.delete(event.playerId);
 returnJobs.delete(event.playerId);
 leaveCity(event.playerId);
 backpackSnapshots.delete(event.playerId);
});
