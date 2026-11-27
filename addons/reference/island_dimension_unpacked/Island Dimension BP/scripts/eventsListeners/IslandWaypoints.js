import { LocationWaypoint, system, WaypointTexture, world, } from "@minecraft/server";
import { IslandManager } from "../IslandManager/IslandManager";
import { getKnownPlayers } from "../IslandManager/PlayerRegistry";
import { OCEAN_TOP_Y } from "../TerrainGenerate/TerrainsTypes";
const ISLAND_DIMENSION_ID = "finearts:island_dimension";
const RECONCILE_INTERVAL_TICKS = 20;
const BLUE_TINT = { red: 0, green: 0, blue: 1 };
// Handles are shared between viewers, but ownership is still tracked per viewer:
// locator-bar membership is a player-local concern.
const markers = new Map();
const viewerMarkers = new Map();
let reconcileQueued = false;
function queueReconcile() {
    if (reconcileQueued)
        return;
    reconcileQueued = true;
    system.run(() => {
        reconcileQueued = false;
        reconcileWaypoints();
    });
}
function markerKey(ownerId, island) {
    return `${ownerId}:${island.plot.plotX},${island.plot.plotZ}`;
}
function removeMarkerFromViewer(player, waypoint) {
    try {
        player.locatorBar.removeWaypoint(waypoint);
    }
    catch {
        // Players can unload between getAllPlayers and this call; retry next pass.
        return false;
    }
    viewerMarkers.get(player.id)?.delete(waypoint);
    return true;
}
function reconcileWaypoints() {
    const players = world.getAllPlayers();
    const connectedIds = new Set(players.map((player) => player.id));
    for (const playerId of viewerMarkers.keys()) {
        if (!connectedIds.has(playerId))
            viewerMarkers.delete(playerId);
    }
    const desired = new Map();
    try {
        const owners = new Map(getKnownPlayers().map((entry) => [entry.id, entry]));
        for (const player of players)
            owners.set(player.id, { id: player.id, name: player.name });
        const manager = IslandManager.getInstance();
        for (const [ownerId, owner] of owners) {
            for (const island of manager.getPlayerIslands(ownerId)) {
                desired.set(markerKey(ownerId, island), {
                    ownerName: owner.name,
                    island,
                });
            }
        }
    }
    catch {
        // Persistence may not be ready during early startup. A later pass retries.
        return;
    }
    for (const [key, marker] of markers) {
        if (desired.has(key))
            continue;
        let cleanupComplete = true;
        for (const player of players) {
            if (!viewerMarkers.get(player.id)?.has(marker.waypoint))
                continue;
            if (!removeMarkerFromViewer(player, marker.waypoint))
                cleanupComplete = false;
        }
        if (cleanupComplete)
            markers.delete(key);
    }
    for (const [key, entry] of desired) {
        let marker = markers.get(key);
        if (!marker) {
            const center = entry.island.centerChunk;
            try {
                marker = {
                    key,
                    waypoint: (() => {
                        const waypoint = new LocationWaypoint({
                            dimension: world.getDimension(ISLAND_DIMENSION_ID),
                            x: center.chunkX * 16 + 8,
                            y: OCEAN_TOP_Y,
                            z: center.chunkZ * 16 + 8,
                        }, {
                            textureBoundsList: [
                                { lowerBound: 0, texture: WaypointTexture.Circle },
                            ],
                        }, BLUE_TINT);
                        return waypoint;
                    })(),
                };
                markers.set(key, marker);
            }
            catch {
                continue;
            }
        }
        for (const player of players) {
            const owned = viewerMarkers.get(player.id) ?? new Set();
            viewerMarkers.set(player.id, owned);
            if (player.dimension.id !== ISLAND_DIMENSION_ID) {
                if (owned.has(marker.waypoint))
                    removeMarkerFromViewer(player, marker.waypoint);
                continue;
            }
            if (owned.has(marker.waypoint))
                continue;
            try {
                if (player.locatorBar.hasWaypoint(marker.waypoint)) {
                    owned.add(marker.waypoint);
                    continue;
                }
                player.locatorBar.addWaypoint(marker.waypoint);
                owned.add(marker.waypoint);
            }
            catch {
                // Capacity/runtime failures retry once on the next 20-tick pass.
            }
        }
    }
    for (const player of players) {
        if (player.dimension.id === ISLAND_DIMENSION_ID)
            continue;
        for (const waypoint of viewerMarkers.get(player.id) ?? [])
            removeMarkerFromViewer(player, waypoint);
    }
}
export function setupIslandWaypoints() {
    world.afterEvents.playerDimensionChange.subscribe(queueReconcile);
    world.afterEvents.playerSpawn.subscribe(queueReconcile);
    system.runInterval(reconcileWaypoints, RECONCILE_INTERVAL_TICKS);
    system.run(queueReconcile);
}
