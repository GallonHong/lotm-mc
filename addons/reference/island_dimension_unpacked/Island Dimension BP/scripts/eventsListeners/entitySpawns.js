import { EntityComponentTypes, EntityInitializationCause, world, } from "@minecraft/server";
export function cancelSpawnInIslandDimension() {
    world.afterEvents.entitySpawn.subscribe((ev) => {
        const { entity, cause } = ev;
        if (cause !== EntityInitializationCause.Spawned)
            return;
        if (!entity.isValid)
            return;
        if (entity.dimension.id !== "finearts:island_dimension")
            return;
        const family = entity.getComponent(EntityComponentTypes.TypeFamily);
        if (!family || family.hasTypeFamily("minecraft:monster"))
            return;
        if (!entity.isValid)
            return;
        const { dimension, location } = entity;
        if (dimension.isChunkLoaded(location) && entity.isValid) {
            entity.remove();
        }
    });
}
