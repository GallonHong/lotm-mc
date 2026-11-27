import { BlockPermutation, BlockVolume, } from "@minecraft/server";
import { FruitMarkerProcessor } from "./FruitMarkerProcessor";
import { DungeonFruitQuotaCoordinator } from "./DungeonFruitQuotaCoordinator";
const DUNGEON_PIECE_SIZE = 16;
const DUNGEON_PIECE_MAX_HEIGHT = 43;
const SPAWNER_MARKER_BLOCK = "minecraft:diamond_block";
/** Add 1x1 dungeon spawner structure identifiers here. */
export const DUNGEON_SPAWNER_STRUCTURE_IDS = [
    "finearts_island_dimension:spawners/crab",
    "finearts_island_dimension:spawners/pirate_skeleton",
    "finearts_island_dimension:spawners/pirate_slingshot",
    "finearts_island_dimension:spawners/wither_skeleton",
];
function markerVolume(location) {
    return new BlockVolume(location, {
        x: location.x + DUNGEON_PIECE_SIZE - 1,
        y: location.y + DUNGEON_PIECE_MAX_HEIGHT - 1,
        z: location.z + DUNGEON_PIECE_SIZE - 1,
    });
}
function hash(value) {
    let result = 0x811c9dc5;
    for (let index = 0; index < value.length; index++) {
        result ^= value.charCodeAt(index);
        result = Math.imul(result, 0x01000193);
    }
    return result >>> 0;
}
export function selectDungeonSpawnerStructure(ids, selectionKey, location) {
    const validIds = ids.filter((id) => id.trim().length > 0);
    if (validIds.length === 0)
        return undefined;
    const sample = hash([
        selectionKey.seedDigest,
        selectionKey.reservationId,
        selectionKey.revision,
        selectionKey.localIndex,
        location.x,
        location.y,
        location.z,
    ].join("|"));
    return validIds[sample % validIds.length];
}
function processSpawnerMarkers(dimension, manager, postprocess) {
    if (!postprocess.canMutate())
        return "failed";
    if (DUNGEON_SPAWNER_STRUCTURE_IDS.length === 0) {
        console.warn("[DungeonPieceMarkerProcessor] no spawner structure ids configured; diamond markers were preserved and piece completion was deferred");
        return "deferred";
    }
    let markers;
    try {
        markers = dimension.getBlocks(markerVolume(postprocess.location), { includeTypes: [SPAWNER_MARKER_BLOCK] }, false);
    }
    catch (error) {
        console.warn(`[DungeonPieceMarkerProcessor] deferred-unloaded piece=${postprocess.pieceId} detail=${error}`);
        return "deferred";
    }
    try {
        for (const location of markers.getBlockLocationIterator()) {
            if (!postprocess.canMutate())
                return "failed";
            const structureId = selectDungeonSpawnerStructure(DUNGEON_SPAWNER_STRUCTURE_IDS, postprocess.selectionKey, location);
            if (!structureId)
                return "failed";
            manager.place(structureId, dimension, location);
            const marker = dimension.getBlock(location);
            if (marker?.typeId === SPAWNER_MARKER_BLOCK)
                marker.setPermutation(BlockPermutation.resolve("minecraft:air"));
        }
    }
    catch (error) {
        console.warn(`[DungeonPieceMarkerProcessor] spawner-placement-failed piece=${postprocess.pieceId} detail=${error}`);
        return "failed";
    }
    return postprocess.canMutate() ? "ok" : "failed";
}
const coordinators = new Map();
export function scheduleDungeonPieceMarkers(dimension, manager, postprocess, onComplete) {
    const metadata = postprocess.metadata;
    const coordinator = metadata
        ? (() => {
            const key = `${postprocess.selectionKey.reservationId}|${postprocess.selectionKey.revision}`;
            let existing = coordinators.get(key);
            if (!existing) {
                existing = new DungeonFruitQuotaCoordinator({
                    reservation: postprocess.selectionKey.reservationId,
                    revision: postprocess.selectionKey.revision,
                    variantId: metadata.variantId,
                    finalTier: metadata.finalTier,
                    seedDigest: postprocess.selectionKey.seedDigest,
                    reservationLocation: metadata.reservationLocation,
                    quotaMin: metadata.quotaMin,
                    quotaMax: metadata.quotaMax,
                });
                coordinators.set(key, existing);
            }
            return existing;
        })()
        : undefined;
    FruitMarkerProcessor.schedule(dimension, {
        structureId: `${postprocess.pieceId}|reservation:${postprocess.selectionKey.reservationId}|revision:${postprocess.selectionKey.revision}|local:${postprocess.selectionKey.localIndex}`,
        bounds: {
            x: postprocess.location.x,
            y: postprocess.location.y,
            z: postprocess.location.z,
            sizeX: DUNGEON_PIECE_SIZE,
            sizeY: DUNGEON_PIECE_MAX_HEIGHT,
            sizeZ: DUNGEON_PIECE_SIZE,
        },
        acquisitionContext: "dungeon",
        canMutate: postprocess.canMutate,
        dungeonCoordinator: coordinator,
        finalTier: metadata?.finalTier,
    }, (result) => {
        if (!result.success) {
            onComplete(result.disposition);
            return;
        }
        onComplete(processSpawnerMarkers(dimension, manager, postprocess));
    });
}
