import { world, system } from '@minecraft/server';

// Keep only native Player handles; always read live inventories, inputs and
// permissions. Reconcile at most one second later if a platform misses an event.
let nextRefresh = -1;
let roster = [];
let lifetime = 1;
function invalidate() { nextRefresh = -1; }
try {
 world.afterEvents.playerSpawn.subscribe(invalidate);
 world.afterEvents.playerLeave.subscribe(invalidate);
 world.afterEvents.playerDimensionChange?.subscribe(invalidate);
 world.afterEvents.entityDie?.subscribe(invalidate, { entityTypes: ['minecraft:player'] });
 lifetime = 20;
} catch {}

export function framePlayers() {
 if (system.currentTick >= nextRefresh) {
  roster = world.getAllPlayers();
  nextRefresh = system.currentTick + lifetime;
 }
 return roster;
}

export function playerById(id) {
 if (!id) return undefined;
 try {
  const player = world.getEntity(id);
  return player?.typeId === 'minecraft:player' && player.isValid ? player : undefined;
 } catch { return undefined; }
}
