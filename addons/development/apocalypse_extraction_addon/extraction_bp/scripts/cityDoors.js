import { BlockPermutation, world } from "@minecraft/server";

const KEY = "apoc_extract:breached_doors:v1";
const BREACH_TICKS = 80;
const RESTORE_MS = 60000;
const MAX_BREACHED_DOORS = 48;
const WOODEN_DOOR = /^minecraft:(?:wooden|oak|spruce|birch|jungle|acacia|dark_oak|mangrove|cherry|pale_oak|bamboo)_door$/;
const AIR = /^(?:minecraft:)?(?:air|cave_air|void_air)$/;
let attacks = new Map();
let repairs;
let repairCursor = 0;

function loadRepairs() {
 if (repairs) return;
 const entries = JSON.parse(world.getDynamicProperty(KEY) || "[]");
 repairs = new Map(entries);
}

function saveRepairs() {
 world.setDynamicProperty(KEY, JSON.stringify([...repairs]));
}

function doorAhead(dimension, from, to) {
 const dx = to.x - from.x, dz = to.z - from.z;
 const distance = Math.hypot(dx, dz);
 if (distance <= 1 || distance > 12 || Math.abs(from.y - to.y) > 1) return;
 let lastCell;
 for (let step = 0.5; step <= Math.min(2.1, distance - 0.5); step += 0.25) {
  const pos = { x: Math.floor(from.x + dx / distance * step), y: Math.floor(from.y + 0.65), z: Math.floor(from.z + dz / distance * step) };
  const cell = `${pos.x}:${pos.z}`;
  if (cell === lastCell) continue;
  lastCell = cell;
  const hit = dimension.getBlock(pos);
  if (!hit || AIR.test(hit.typeId)) continue;
  if (!WOODEN_DOOR.test(hit.typeId)) return;
  if (hit.permutation.getState("upper_block_bit")) pos.y--;
  const upperPos = { ...pos, y: pos.y + 1 };
  const lower = dimension.getBlock(pos);
  const upper = dimension.getBlock(upperPos);
  if (!lower || !upper || lower.typeId !== hit.typeId || upper.typeId !== hit.typeId ||
      lower.permutation.getState("open_bit") !== false ||
      lower.permutation.getState("upper_block_bit") !== false ||
      upper.permutation.getState("upper_block_bit") !== true) return;
  return { key: `${pos.x}:${pos.y}:${pos.z}`, pos, upperPos, lower, upper };
 }
}

function breach(dimension, door) {
 if (repairs.size >= MAX_BREACHED_DOORS || repairs.has(door.key)) return;
 const repair = {
  pos: door.pos, upperPos: door.upperPos, type: door.lower.typeId,
  lower: door.lower.permutation.getAllStates(), upper: door.upper.permutation.getAllStates(),
  readyAt: Date.now() + RESTORE_MS
 };
 repairs.set(door.key, repair);
 try { saveRepairs(); }
 catch { repairs.delete(door.key); return; }
 door.upper.setType("minecraft:air");
 const lower = dimension.getBlock(door.pos);
 if (lower?.typeId === repair.type) lower.setType("minecraft:air");
 dimension.playSound("random.break", door.pos);
}

function restoreDoors(dimension, players) {
 if (!repairs.size) return;
 const entries = [...repairs];
 const count = Math.min(entries.length, 4);
 let changed = false;
 for (let i = 0; i < count; i++) {
  const [key, repair] = entries[(repairCursor + i) % entries.length];
  if (Date.now() < repair.readyAt || players.some(({ location }) =>
   Math.hypot(location.x - repair.pos.x, location.y - repair.pos.y, location.z - repair.pos.z) < 24)) continue;
  try {
   const lower = dimension.getBlock(repair.pos);
   const upper = dimension.getBlock(repair.upperPos);
   if (!lower || !upper) continue;
   if ((AIR.test(lower.typeId) || lower.permutation.matches(repair.type, repair.lower)) &&
       (AIR.test(upper.typeId) || upper.permutation.matches(repair.type, repair.upper))) {
    lower.setPermutation(BlockPermutation.resolve(repair.type, repair.lower));
    upper.setPermutation(BlockPermutation.resolve(repair.type, repair.upper));
   }
   repairs.delete(key);
   changed = true;
  } catch {}
 }
 repairCursor = (repairCursor + count) % entries.length;
 if (changed) saveRepairs();
}

export function tickCityDoors(dimension, players, targets, now) {
 loadRepairs();
 restoreDoors(dimension, players);
 const next = new Map();
 if (!targets.length || repairs.size >= MAX_BREACHED_DOORS) {
  attacks = next;
  return;
 }
 const locations = targets.map(player => player.location);
 for (const entity of dimension.getEntities({ tags: ["apoc_city_door_attacker"] })) {
  try {
   const from = entity.location;
   let target, best = 12;
   for (const pos of locations) {
    if (Math.abs(pos.y - from.y) > 1) continue;
    const distance = Math.hypot(from.x - pos.x, from.z - pos.z);
    if (distance > 1 && distance < best) { target = pos; best = distance; }
   }
   if (!target) continue;
   const door = doorAhead(dimension, from, target);
   if (!door || next.has(door.key)) continue;
   const progress = attacks.get(door.key) || { started: now, nextSound: now };
   if (now - progress.started >= BREACH_TICKS) {
    breach(dimension, door);
    continue;
   }
   next.set(door.key, progress);
   if (now >= progress.nextSound) {
    progress.nextSound = now + 25;
    dimension.playSound("random.wood_click", door.pos, { volume: 1.2, pitch: 0.65 });
   }
  } catch {}
 }
 attacks = next;
}
