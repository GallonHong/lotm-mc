import { EntityComponentTypes, world, } from "@minecraft/server";
export const ISLAND_DIM_ID = "finearts:island_dimension";
export const OVERWORLD_DIM_ID = "minecraft:overworld";
export const RETURN_LOCATION_PROP = "finearts_island_dimension:return_location";
export const OVERWORLD_RETURN_LOCATION_PROP = "finearts_island_dimension:overworld_return_location";
const MOUNTED_TELEPORT_BLOCKED_MESSAGE = "finearts_island_dimension.ui.island.teleport.blocked_mounted";
function isVector3(value) {
    if (!value || typeof value !== "object")
        return false;
    const candidate = value;
    return (typeof candidate.x === "number" &&
        Number.isFinite(candidate.x) &&
        typeof candidate.y === "number" &&
        Number.isFinite(candidate.y) &&
        typeof candidate.z === "number" &&
        Number.isFinite(candidate.z));
}
function isSavedReturnLocation(value) {
    if (!value || typeof value !== "object")
        return false;
    const candidate = value;
    return (typeof candidate.dimensionId === "string" && isVector3(candidate.location));
}
function readSavedReturnLocation(player) {
    const saved = player.getDynamicProperty(RETURN_LOCATION_PROP);
    if (typeof saved === "string") {
        try {
            const parsed = JSON.parse(saved);
            if (isSavedReturnLocation(parsed))
                return parsed;
        }
        catch {
            // The caller clears both return properties before falling back.
        }
    }
    const legacyOverworldLocation = player.getDynamicProperty(OVERWORLD_RETURN_LOCATION_PROP);
    if (isVector3(legacyOverworldLocation)) {
        return { dimensionId: OVERWORLD_DIM_ID, location: legacyOverworldLocation };
    }
    return undefined;
}
function clearSavedReturnLocations(player) {
    player.setDynamicProperty(RETURN_LOCATION_PROP, undefined);
    player.setDynamicProperty(OVERWORLD_RETURN_LOCATION_PROP, undefined);
}
export function saveReturnLocation(player) {
    if (player.dimension.id === ISLAND_DIM_ID)
        return;
    const payload = {
        dimensionId: player.dimension.id,
        location: player.location,
    };
    player.setDynamicProperty(RETURN_LOCATION_PROP, JSON.stringify(payload));
    player.setDynamicProperty(OVERWORLD_RETURN_LOCATION_PROP, undefined);
}
export function saveOverworldReturnLocation(player) {
    saveReturnLocation(player);
}
function hasMountedTeleportRisk(player) {
    if (player.getComponent(EntityComponentTypes.Riding))
        return true;
    try {
        const rideable = player.getComponent(EntityComponentTypes.Rideable);
        return (rideable?.getRiders().length ?? 0) > 0;
    }
    catch {
        return true;
    }
}
export function canDimensionTeleport(player) {
    if (!hasMountedTeleportRisk(player))
        return true;
    player.sendMessage({ translate: MOUNTED_TELEPORT_BLOCKED_MESSAGE });
    return false;
}
export function teleportToIslandDimension(player, location) {
    if (!canDimensionTeleport(player))
        return false;
    saveReturnLocation(player);
    player.teleport(location, { dimension: world.getDimension(ISLAND_DIM_ID) });
    return true;
}
export function returnToSavedLocation(player) {
    if (!canDimensionTeleport(player))
        return undefined;
    const saved = readSavedReturnLocation(player);
    if (saved) {
        let savedTeleportSucceeded = false;
        try {
            player.teleport(saved.location, {
                dimension: world.getDimension(saved.dimensionId),
            });
            savedTeleportSucceeded = true;
        }
        catch {
            // Fall through to the personal spawn, then the world spawn.
        }
        if (savedTeleportSucceeded) {
            // The context is consumed only after the saved teleport succeeds.
            clearSavedReturnLocations(player);
            return true;
        }
    }
    clearSavedReturnLocations(player);
    try {
        const personalSpawn = player.getSpawnPoint();
        if (personalSpawn) {
            player.teleport(personalSpawn, { dimension: personalSpawn.dimension });
            return false;
        }
    }
    catch {
        // Fall through to the world spawn when the personal spawn is unavailable.
    }
    player.teleport(world.getDefaultSpawnLocation(), {
        dimension: world.getDimension(OVERWORLD_DIM_ID),
    });
    return false;
}
export function returnToSavedOverworldLocation(player) {
    return returnToSavedLocation(player);
}
