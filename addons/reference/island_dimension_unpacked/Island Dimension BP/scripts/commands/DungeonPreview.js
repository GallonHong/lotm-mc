import { system, world } from "@minecraft/server";
import { ISLAND_DIMENSION } from "../CONFIG";
import { IslandManager } from "../IslandManager/IslandManager";
import { DUNGEON_TEST_MODE } from "../PlotReservations/FeatureGates";
import { scheduleDungeonPieceMarkers } from "../TerrainGenerate/DungeonPieceMarkerProcessor";
import { DUNGEON_VARIANT_REGISTRY } from "../TerrainGenerate/Foorprint";
import { buildPreviewPieces, calculatePreviewOrigin, createPreviewCompletion, createPreviewLock, } from "./DungeonPreviewPlacement";
const lock = createPreviewLock();
let invocation = 0;
function safeMessage(player, message) {
    try {
        player.sendMessage(message);
    }
    catch {
        // The player may have disconnected while the deferred operation settled.
    }
}
function nextToken() {
    invocation += 1;
    return `dungeon-preview-${invocation}`;
}
export function startDungeonPreview(player, variantId) {
    const variant = DUNGEON_VARIANT_REGISTRY.find((entry) => entry.id === variantId);
    if (!variant) {
        safeMessage(player, `Unknown dungeon variant: ${variantId}.`);
        return false;
    }
    if (!DUNGEON_TEST_MODE) {
        safeMessage(player, "Dungeon preview test mode is disabled.");
        return false;
    }
    if (!IslandManager.getInstance().isPlayerAdmin(player)) {
        safeMessage(player, "Only island admins can preview dungeons.");
        return false;
    }
    if (player.dimension.id !== ISLAND_DIMENSION) {
        safeMessage(player, "Dungeon preview is only available in the island dimension.");
        return false;
    }
    const token = nextToken();
    if (!lock.tryAcquire(token)) {
        safeMessage(player, "Another dungeon preview is already active.");
        return false;
    }
    try {
        system.run(() => placePreview(player, variant, token));
    }
    catch {
        lock.release(token);
        safeMessage(player, "Dungeon preview failed before placement could start.");
        return false;
    }
    return true;
}
function placePreview(player, variant, token) {
    let origin;
    try {
        origin = calculatePreviewOrigin(player, variant.size);
    }
    catch {
        lock.release(token);
        safeMessage(player, "Dungeon preview failed before placement could start.");
        return;
    }
    if (!origin) {
        lock.release(token);
        safeMessage(player, "Dungeon preview failed: invalid footprint.");
        return;
    }
    const terminalMessage = (result) => {
        lock.release(token);
        if (result === "ok") {
            safeMessage(player, `Dungeon preview completed at (${origin.x}, ${origin.y}, ${origin.z}).`);
            return;
        }
        safeMessage(player, `Dungeon preview failed at (${origin.x}, ${origin.y}, ${origin.z}). Partial placement may remain; no rollback was performed.`);
    };
    let pieces;
    try {
        pieces = buildPreviewPieces(origin, variant.size, variant.pieces, token);
    }
    catch {
        lock.release(token);
        safeMessage(player, "Dungeon preview failed before placement could start.");
        return;
    }
    const completion = createPreviewCompletion(pieces.length, terminalMessage);
    const canMutate = () => {
        try {
            return lock.isActive(token) && player.dimension.id === ISLAND_DIMENSION;
        }
        catch {
            return false;
        }
    };
    try {
        for (const piece of pieces) {
            world.structureManager.place(piece.structureId, player.dimension, piece.location);
            scheduleDungeonPieceMarkers(player.dimension, world.structureManager, {
                pieceId: piece.structureId,
                location: piece.location,
                selectionKey: piece.selectionKey,
                canMutate,
            }, (result) => completion.settle(piece.selectionKey.localIndex, result));
        }
        completion.registrationComplete();
    }
    catch {
        completion.fail();
    }
}
