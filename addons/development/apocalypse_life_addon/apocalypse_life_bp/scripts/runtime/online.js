import { world, system } from "@minecraft/server";

let tick = -1, roster = [];
function invalidate() { tick = -1; }
world.afterEvents?.playerSpawn?.subscribe(invalidate);
world.afterEvents?.playerLeave?.subscribe(invalidate);
export function onlinePlayers() {
 if (tick !== system.currentTick) {
  roster = world.getAllPlayers();
  tick = system.currentTick;
 }
 return roster;
}
export function playerById(id) {
 if (!id) return undefined;
 try {
  const entity = world.getEntity(id);
  return entity?.typeId === "minecraft:player" && entity.isValid ? entity : undefined;
 } catch { return undefined; }
}

// Static initializers share one next-tick roster and a single pass. Late
// modules (such as Arcade) get a fresh batch. No timer remains after startup.
let startupBatch;
export function forPlayersOnLoad(restore) {
 if (startupBatch) { startupBatch.push(restore); return; }
 startupBatch = [restore];
 system.run(() => {
  const handlers = startupBatch;
  startupBatch = undefined;
  for (const player of onlinePlayers()) {
   for (const apply of handlers) {
    try { apply(player); }
    catch (error) { console.warn(`[ApocalypseLife] restore ${apply.name || "player"}: ${error}`); }
   }
  }
 });
}

export function menuPlayer(event) {
 const source=event.sourceEntity;
 if (source?.typeId === "minecraft:player") return source;
 const encoded=/(?:^|&)__sapi_player__=([^&]+)/.exec(String(event.message || ""))?.[1];
 if (!encoded) return;
 try {
  const name=decodeURIComponent(encoded);
  // This path is only used when the engine labels a player request as
  // server-originated. Restrict the native query to this exact name.
  return world.getPlayers({name}).find(player=>player.name===name);
 } catch { return undefined; }
}
