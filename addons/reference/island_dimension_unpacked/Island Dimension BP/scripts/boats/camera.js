import { world } from "@minecraft/server";
// Detect players in vehicles
export const playersInBigBoat = new Set();
export function setCameraForPlayersInBigBoat() {
    const players = world.getAllPlayers();
    for (const player of players) {
        const ridingComponent = player.getComponent("minecraft:riding");
        // Check if the ID starts with "finearts:kart", so it covers 1 to infinity
        const isInBigBoat = ridingComponent &&
            ridingComponent.entityRidingOn.typeId.startsWith("finearts_island_dimension:big_pirate_ship");
        // === THE PLAYER JUST GOT ON THE BOAT ===
        if (isInBigBoat && !playersInBigBoat.has(player.id)) {
            playersInBigBoat.add(player.id);
            // Force the orbit camera and lock it
            player.camera.setCamera("minecraft:third_person", {
                viewOffset: { x: 0, y: 0 }, // Focus height
                entityOffset: { x: 0, y: 0, z: 0 },
            });
            // === THE PLAYER JUST GOT OFF THE BOAT ===
        }
        else if (!isInBigBoat && playersInBigBoat.has(player.id)) {
            playersInBigBoat.delete(player.id);
            // Release the camera so the player can freely use F5 again
            player.camera.clear();
        }
    }
}
