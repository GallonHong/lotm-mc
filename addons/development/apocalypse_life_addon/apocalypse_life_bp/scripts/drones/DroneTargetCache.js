import { canDamage, hasLineOfSight, participant } from "../pvp/PvpLifePolicy.js";

// One bounded shortlist per active drone. Decisions stay in DroneClass, including
// permission to operate, firing intervals, skill thresholds and cooldowns.
const EMPTY = Object.freeze([]);
const LIMIT = 6;
const RANGE = 20;
let phase = 0;

function distanceSq(a, b) {
 const x = a.x - b.x, y = a.y - b.y, z = a.z - b.z;
 return x*x + y*y + z*z;
}

function skip(drone, entry, tick) {
 if (drone.flightTarget === entry.target) drone.flightTarget = undefined;
 entry.blockedUntil = tick + 6;
}

function scan(cache, player, entity, origin, tick, arena) {
 const list = cache.list;
 list.length = 0;
 cache.arena = arena;
 cache.next = tick + 10 + cache.phase;
 const query = { location: origin, maxDistance: RANGE };
 if (!arena) query.families = ["monster"];
 // Keep only the nearest few. Do not sort an entire horde or raycast during enumeration.
 for (const target of entity.dimension.getEntities(query)) {
  try {
   if (target.id === player.id || target.id === entity.id || (arena && !participant(target))) continue;
   const d = distanceSq(origin, target.location);
   if (list.length === LIMIT && d >= list[LIMIT-1].d) continue;
   if (!canDamage(player, target)) continue;
   let i = list.length;
   if (i === LIMIT) i--;
   while (i > 0 && list[i-1].d > d) {
    list[i] = list[i-1];
    i--;
   }
   list[i] = { target, d, clearTick: -1, blockedUntil: -1 };
  } catch {} // Despawn during enumeration.
 }
}

// The two-target variant is only used for ordinary PvE combat buffs.
// Results never outlive this request. Only visibility is reused within a tick.
export function droneTargets(drone, player, entity, tick, radius, required = 1) {
 const cache = drone.targetCache ??= {
  list: [], phase: phase++ % 6, next: tick, rayTick: -1, rays: 0
 };
 if (tick < cache.next && cache.list.length === 0) return EMPTY;
 try {
  const arena = participant(player);
  const dimension = entity.dimension.id;
  const origin = entity.location;
  if (player.dimension.id !== dimension) {
   drone.targetCache = drone.flightTarget = undefined;
   return EMPTY;
  }
  if (tick >= cache.next || cache.arena !== arena || cache.dimension !== dimension) {
   cache.dimension = dimension;
   scan(cache, player, entity, origin, tick, arena);
   if (drone.flightTarget && !cache.list.some(entry => entry.target === drone.flightTarget)) drone.flightTarget = undefined;
  }
  if (cache.list.length < required) return EMPTY;
  if (cache.rayTick !== tick) {
   cache.rayTick = tick;
   cache.rays = 0;
  }
  let first;
  for (const entry of cache.list) {
   if (entry.blockedUntil > tick) continue;
   const target = entry.target;
   try {
    if (target.isValid === false || target.dimension.id !== dimension) {
     skip(drone, entry, tick);
     continue;
    }
    const d = distanceSq(origin, target.location);
    if (d > RANGE * RANGE) {
     skip(drone, entry, tick);
     continue;
    }
    if (d > radius * radius) continue;
    if (!(target.getComponent("minecraft:health")?.currentValue > 0) || !canDamage(player, target)) {
     skip(drone, entry, tick);
     continue;
    }
    if (entry.clearTick !== tick) {
     if (cache.rays >= 3) continue;
     cache.rays++;
     if (!hasLineOfSight(entity, target)) {
      skip(drone, entry, tick);
      continue;
     }
     entry.clearTick = tick;
    }
    if (first) return [first, target];
    first = target;
    drone.flightTarget = first;
    if (required === 1) return [first];
   } catch {
    skip(drone, entry, tick);
   }
  }
 } catch {
  drone.flightTarget = undefined;
 }
 return EMPTY;
}
