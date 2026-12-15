import { world, system } from "@minecraft/server";

// Membership is local to this behavior pack. Invalidate on death/respawn and
// leave, including events arriving after another subscriber read the roster.
// Callers may filter/copy it but never sort or splice the shared array.
let players, byName, tick = -1;
function invalidate() {
 players = byName = undefined;
}
world.afterEvents?.playerSpawn?.subscribe(invalidate);
world.afterEvents?.playerLeave?.subscribe(invalidate);
world.afterEvents?.entityDie?.subscribe(({ deadEntity }) => {
 if (deadEntity?.typeId === "minecraft:player") invalidate();
});

export function onlinePlayers() {
 if (!players || tick !== system.currentTick) {
  players = world.getAllPlayers();
  tick = system.currentTick;
  byName = undefined;
 }
 return players;
}
export function playerNamed(name) {
 if (!name) return null;
 const roster = onlinePlayers();
 byName ??= new Map(roster.map(p => [p.name.trim().toLowerCase(), p]));
 return byName.get(String(name).trim().toLowerCase()) ?? null;
}
export function playerById(id) {
 if (!id) return null;
 try {
  if (world.getEntity) {
   const player = world.getEntity(id);
   return player?.typeId === "minecraft:player" ? player : null;
  }
 } catch {}
 return onlinePlayers().find(player => player.id === id) ?? null;
}
