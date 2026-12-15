import { WEEKLY_MAPS, getMapSlot } from "./mapsConfig.js";
import { isWeeklyMapInstalled } from "./maps.js";

const dimensionKey = id => String(id || "").replace("minecraft:", "");

// Protect the arena and the sky above it, not pets/terrain below the platform.
// Installation is the authorization boundary; moving a configured slot requires
// reinstalling it before this pack starts removing creatures in that location.
const reserved=Object.keys(WEEKLY_MAPS).map(id=>{
 const slot=getMapSlot(id);
 return {...slot,protectedBounds:{...slot.bounds,maxY:319}};
});
const bottom=Math.min(...reserved.map(s=>s.bounds.minY));
export function protectedWeeklySlots() {
 return reserved.filter(slot=>isWeeklyMapInstalled(slot.id));
}

export function inWeeklySlot(slot, dimensionId, location, padding = 0) {
 if (!location || dimensionKey(dimensionId) !== dimensionKey(slot.dimension)) return false;
 const b = slot.protectedBounds;
 return location.x >= b.minX - padding && location.x < b.maxX + 1 + padding &&
  location.z >= b.minZ - padding && location.z < b.maxZ + 1 + padding &&
  location.y >= b.minY - padding && location.y < b.maxY + 1 + padding;
}

export function isWeeklyArea(dimensionId, location, padding = 0) {
 if(!location||location.y<bottom-padding||dimensionKey(dimensionId)!=="overworld")return false;
 for(const slot of reserved){
  if(inWeeklySlot(slot,dimensionId,location,padding)&&isWeeklyMapInstalled(slot.id))return true;
 }
 return false;
}

export function isWeeklyExcluded(player) {
 try {
  return !!player && (player.hasTag("weekly:participant") ||
   isWeeklyArea(player.dimension?.id, player.location));
 } catch { return true; }
}
