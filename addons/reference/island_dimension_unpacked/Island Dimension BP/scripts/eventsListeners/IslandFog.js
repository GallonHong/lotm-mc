import { system, world } from "@minecraft/server";
const ISLAND_DIMENSION_ID = "finearts:island_dimension";
const FOG_ID = "finearts_island_dimension:blue_short_distance";
const USER_FOG_ID = "finearts_island_dimension:island_fog";
function removeIslandFog(player) {
    try {
        player.runCommand(`fog @s remove ${USER_FOG_ID}`);
    }
    catch {
        // Commands can fail while a player is unloading; the next lifecycle event retries.
    }
}
function syncIslandFog(player) {
    removeIslandFog(player);
    if (player.dimension.id !== ISLAND_DIMENSION_ID)
        return;
    try {
        player.runCommand(`fog @s push ${FOG_ID} ${USER_FOG_ID}`);
    }
    catch {
        // A transient command failure must not interrupt event handling.
    }
}
export function setupIslandFog() {
    world.afterEvents.playerDimensionChange.subscribe(({ player }) => {
        syncIslandFog(player);
    });
    world.afterEvents.playerSpawn.subscribe(({ player }) => {
        syncIslandFog(player);
    });
    // Cover players already present when the script lifecycle starts without polling.
    system.run(() => {
        for (const player of world.getAllPlayers())
            syncIslandFog(player);
    });
}
