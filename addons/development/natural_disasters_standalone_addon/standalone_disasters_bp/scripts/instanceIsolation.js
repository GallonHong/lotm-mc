import { isWeeklyArea, isWeeklyExcluded } from "./weeklyIsolation.js";

// Daily dungeon slots share a 131-block build platform at Y=250.
// Keep the gaps between slots and terrain underneath available to the overworld.
const slotOriginsX = [5920,6176,6432,6688];
const slotOriginsZ = Array.from({length:10},(_,i)=>992+256*i);

export function isInstanceArea(dimensionId, location, padding = 0) {
 if (isWeeklyArea(dimensionId, location, padding)) return true;
 if (!location || String(dimensionId).replace("minecraft:", "") !== "overworld") return false;
 const { x, y, z } = location;
 if(y<246-padding||y>292+padding)return false;
 return slotOriginsZ.some(origin => z >= origin - 2 - padding && z <= origin + 130 + padding) &&
  slotOriginsX.some(origin => x >= origin - 2 - padding && x <= origin + 130 + padding);
}

export function isInstanceExcluded(entity) {
 try {
  return isWeeklyExcluded(entity) || entity.hasTag("daily_in_dungeon") ||
   entity.hasTag("daily_dungeon_entity") || isInstanceArea(entity.dimension.id, entity.location);
 } catch { return true; }
}

export function touchesInstanceProtection(dimension, location, radius) {
 if (isInstanceArea(dimension.id, location, radius)) return true;
 try { return dimension.getEntities({ location, maxDistance: radius }).some(isInstanceExcluded); }
 catch { return true; }
}
