import { EntityInitializationCause, world } from "@minecraft/server";
export function setupSlingshotRockDespawn() {
    world.afterEvents.entitySpawn.subscribe((ev) => {
        const { entity, cause } = ev;
        if (!entity || !entity.isValid)
            return;
        if (entity.typeId === "finearts_island_dimension:slingshot_rock") {
            // Despawn the slingshot rock if it was loaded from a saved chunk
            if (cause === EntityInitializationCause.Loaded) {
                entity.remove();
            }
        }
    });
}
