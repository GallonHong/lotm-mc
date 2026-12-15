import { onlinePlayers } from "../runtime/online.js";
import { world, system } from "@minecraft/server";

// Block columns of the 16x16 claim, expanded by 30 on each horizontal side.
// No ownership, PVP or hostile-spawn permissions are changed here.
export const PLOT_SAFE_TAG_PREFIX = "sapi_plot_safe:";
export class PlotSafeZone {
 static find(dimensionId, location) {
  const dim = String(dimensionId).replace("minecraft:", "");
  const x = Math.floor(location.x), z = Math.floor(location.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  // At most 25 local keys; never enumerate all world properties/claims.
  for (let cx = Math.ceil((x - 45) / 16); cx <= Math.floor((x + 30) / 16); cx++) {
   for (let cz = Math.ceil((z - 45) / 16); cz <= Math.floor((z + 30) / 16); cz++) {
    try {
     const raw = world.getDynamicProperty(`plt_${dim}_${cx}_${cz}`);
     if (typeof raw !== "string") continue;
     const plot = JSON.parse(raw);
     if (!plot?.ownerId || plot.chunkX !== cx || plot.chunkZ !== cz ||
         String(plot.dimension).replace("minecraft:", "") !== dim) continue;
     if (plot.isGuildPlot && Number.isFinite(plot.minChunkX) && Number.isFinite(plot.maxChunkX) &&
         Number.isFinite(plot.minChunkZ) && Number.isFinite(plot.maxChunkZ)) {
      return {
       dimension: dim,
       minX: plot.minChunkX * 16 - 30,
       maxX: plot.maxChunkX * 16 + 45,
       minZ: plot.minChunkZ * 16 - 30,
       maxZ: plot.maxChunkZ * 16 + 45
      };
     }
     return { dimension: dim, minX: cx * 16 - 30, maxX: cx * 16 + 45,
      minZ: cz * 16 - 30, maxZ: cz * 16 + 45 };
    } catch { /* Ignore malformed/unavailable claims. */ }
   }
  }
  return null;
 }

 static playerCache = new Map();
 static revision = 0;

 static invalidate() {
  // Called synchronously by every plot write, including guild claim boundaries.
  this.revision++;
 }

 static publish(player) {
  const dim = String(player.dimension.id);
  const location = player.location;
  const x = Math.floor(location.x), z = Math.floor(location.z);
  // A 30-block margin can start/end inside a chunk. Cache the exact window
  // of possible claim keys instead of the player's chunk.
  const left = Math.ceil((x - 45) / 16), right = Math.floor((x + 30) / 16);
  const top = Math.ceil((z - 45) / 16), bottom = Math.floor((z + 30) / 16);
  const cached = this.playerCache.get(player.id);
  let bounds;
  if (cached && cached.revision === this.revision && cached.dim === dim &&
      cached.left === left && cached.right === right && cached.top === top && cached.bottom === bottom) {
   bounds = cached.bounds;
   if (!bounds) return;
  } else {
   bounds = this.find(dim, location);
  }
  // The expiring tag is visible to other packs. Only enumerate existing tags
  // on boot/respawn; subsequent refreshes know the exact tag to retire.
  if (!cached) {
   for (const tag of player.getTags()) if (tag.startsWith(PLOT_SAFE_TAG_PREFIX)) player.removeTag(tag);
  } else if (cached.tag) player.removeTag(cached.tag);
  const tag = bounds ? PLOT_SAFE_TAG_PREFIX + JSON.stringify({ ...bounds, expires: Date.now() + 5000 }) : null;
  if (tag) player.addTag(tag);
  this.playerCache.set(player.id, { dim, left, right, top, bottom, bounds, tag, revision: this.revision });
 }

 static start() {
  try {
   world.afterEvents?.playerSpawn?.subscribe(({ player }) => this.playerCache.delete(player.id));
   world.afterEvents?.playerLeave?.subscribe(ev => {
    if (ev?.playerId) this.playerCache.delete(ev.playerId);
   });
  } catch {}
  system.runInterval(() => {
   for (const player of onlinePlayers()) {
    try { this.publish(player); } catch { /* Player may disconnect mid-tick. */ }
   }
  }, 40);
 }
}
