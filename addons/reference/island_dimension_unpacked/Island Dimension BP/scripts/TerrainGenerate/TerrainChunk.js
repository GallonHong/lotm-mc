import { BlockPermutation, BlockVolume, system, } from "@minecraft/server";
import { CONTEXT_STATE_KEY, readSentinelState, validateSentinelWrite, } from "../Spawns/SentinelContext";
import { Database } from "../utils/DataBase";
import { CHUNK_SIZE } from "../WorldGrid/PlotCoordinates";
import { cleanupReservationMatches, cleanupTokenMatches, } from "./CleanupGuards";
import { applyDungeonSurroundingTerrain, BEDROCK_Y, getIslandTerrainByPreset, getRandomOceanTerrain, OCEAN_FLOOR_Y, OCEAN_TOP_Y, OceanTerrainStructReload, } from "./TerrainsTypes";
export { cleanupTokenMatches } from "./CleanupGuards";
const SENTINEL_Y = -64;
const SENTINEL_BLOCK = "finearts_island_dimension:chunk_sentinel";
const db = Database.getInstance();
function deletedChunkKey(chunkX, chunkZ) {
    return `deletedIslandChunk_${chunkX}_${chunkZ}`;
}
function cleanupMatches(chunkX, chunkZ, token) {
    const value = db.readData(deletedChunkKey(chunkX, chunkZ));
    if (!token)
        return value === true;
    if (!cleanupTokenMatches(value, token))
        return false;
    const reservation = db.readData(`plotReservation_v1_${Math.floor(chunkX / 9)}_${Math.floor(chunkZ / 9)}`);
    return cleanupReservationMatches(reservation, token);
}
export class TerrainChunk {
    constructor(coord, dim) {
        this.chunkX = coord.chunkX;
        this.chunkZ = coord.chunkZ;
        this.dim = dim;
    }
    get coord() {
        return { chunkX: this.chunkX, chunkZ: this.chunkZ };
    }
    /** Posición del bloque sentinel (esquina del chunk, en SENTINEL_Y) */
    get sentinelPos() {
        return {
            x: this.chunkX * CHUNK_SIZE,
            y: SENTINEL_Y,
            z: this.chunkZ * CHUNK_SIZE,
        };
    }
    get sentinelBlock() {
        try {
            return this.dim.getBlock(this.sentinelPos);
        }
        catch {
            return undefined;
        }
    }
    get isGenerated() {
        const block = this.sentinelBlock;
        if (!block)
            return false;
        return block.typeId === SENTINEL_BLOCK;
    }
    isSentinelAccessible() {
        return this.sentinelBlock !== undefined;
    }
    getSpawnContext() {
        const block = this.sentinelBlock;
        return block
            ? readSentinelState(() => block.permutation.getState(CONTEXT_STATE_KEY))
            : "unknown";
    }
    // ─── Deleted island chunk registry ─────────────────────────────────────────
    /** Marca este chunk como perteneciente a una isla borrada pendiente de ocean-regen. */
    static markDeleted(chunkX, chunkZ, token) {
        db.saveData(deletedChunkKey(chunkX, chunkZ), token ?? true);
        const readback = db.readData(deletedChunkKey(chunkX, chunkZ));
        return token ? cleanupTokenMatches(readback, token) : readback === true;
    }
    /** Limpia la marca una vez que el chunk fue regenerado como océano. */
    static clearDeleted(chunkX, chunkZ, token) {
        if (!cleanupMatches(chunkX, chunkZ, token))
            return false;
        db.deleteData(deletedChunkKey(chunkX, chunkZ));
        return !db.hasData(deletedChunkKey(chunkX, chunkZ));
    }
    /** True si el chunk tiene una regeneración de océano pendiente por borrado de isla. */
    static isDeleted(chunkX, chunkZ, token) {
        return token
            ? cleanupMatches(chunkX, chunkZ, token)
            : db.hasData(deletedChunkKey(chunkX, chunkZ));
    }
    // ─── Generation ────────────────────────────────────────────────────────────
    /** Genera el chunk si no fue generado todavía, o si era una isla borrada. */
    generate(canMutate) {
        return this.generateResult(canMutate) === "ok";
    }
    generateResult(canMutate) {
        if (canMutate && !canMutate())
            return "failed";
        const block = this.sentinelBlock;
        if (!block)
            return "deferred";
        const alreadyGenerated = block.typeId === SENTINEL_BLOCK;
        if (alreadyGenerated && !TerrainChunk.isDeleted(this.chunkX, this.chunkZ))
            return "ok";
        try {
            let completion;
            const placement = this.placeOcean(undefined, canMutate, (success, context) => {
                completion = success && this.markGenerated(context, canMutate);
                if (completion)
                    TerrainChunk.clearDeleted(this.chunkX, this.chunkZ);
            });
            if (!placement.ok || completion === false)
                return "failed";
            return "ok";
        }
        catch {
            return "failed";
        }
    }
    /**
     * Reuses normal ocean/islet selection and guarded delayed terrain layers.
     * The runtime caller persists the mapped outcome and progress after completion.
     */
    generateDungeonSurrounding(selectionKey, onComplete, canMutate) {
        if (canMutate && !canMutate())
            return "failed";
        if (!this.sentinelBlock)
            return "deferred";
        try {
            const accepted = applyDungeonSurroundingTerrain(this.dim, this.chunkX, this.chunkZ, selectionKey, (result, outcome) => onComplete(result === "ok"
                ? this.markGeneratedResult(outcome, canMutate)
                : result, outcome), canMutate);
            return accepted ? "ok" : "failed";
        }
        catch {
            return "failed";
        }
    }
    writeDungeonOutcome(outcome, canMutate) {
        return this.writeDungeonOutcomeResult(outcome, canMutate) === "ok";
    }
    writeDungeonOutcomeResult(outcome, canMutate) {
        if (canMutate && !canMutate())
            return "failed";
        const block = this.sentinelBlock;
        if (!block)
            return "deferred";
        if (block.typeId !== SENTINEL_BLOCK)
            return "failed";
        const current = readSentinelState(() => block.permutation.getState(CONTEXT_STATE_KEY));
        if (current === outcome)
            return "ok";
        // Never replace one finalized dungeon outcome with another.
        if (current === "dungeon_ocean" || current === "wilderness_islet")
            return "failed";
        return this.markGeneratedResult(outcome, canMutate);
    }
    generateDungeonOcean(canMutate) {
        const guard = () => (canMutate ? canMutate() : true);
        if (!guard())
            return "failed";
        if (!this.sentinelBlock)
            return "deferred";
        const x0 = this.chunkX * CHUNK_SIZE;
        const z0 = this.chunkZ * CHUNK_SIZE;
        const x1 = x0 + CHUNK_SIZE - 1;
        const z1 = z0 + CHUNK_SIZE - 1;
        const layers = [
            ["minecraft:bedrock", BEDROCK_Y, BEDROCK_Y],
            ["minecraft:sand", OCEAN_FLOOR_Y - 2, OCEAN_FLOOR_Y - 1],
            ["minecraft:water", OCEAN_FLOOR_Y, OCEAN_TOP_Y - 1],
        ];
        for (const [block, fromY, toY] of layers) {
            if (!guard())
                return "failed";
            try {
                this.dim.fillBlocks(new BlockVolume({ x: x0, y: fromY, z: z0 }, { x: x1, y: toY, z: z1 }), block);
            }
            catch {
                return "failed";
            }
        }
        if (!guard())
            return "failed";
        return this.markGenerated("unknown", canMutate) ? "ok" : "failed";
    }
    /** Fuerza la generación como isla; sentinel completion is deferred by terrain layers. */
    forceGenerate(presetId = "empty", canMutate) {
        return this.placeIsland(presetId, canMutate, (success) => {
            if (success)
                this.markGenerated("unknown", canMutate);
        });
    }
    /**
     * Limpia el chunk con aire en 3 slices de Y (≤32 768 bloques cada uno)
     * distribuidos en ticks separados, luego regenera como océano.
     * tickOffset permite escalonar varios chunks sin solaparse.
     */
    forceOcean(tickOffset = 0, cleanupToken, onComplete, canMutate) {
        const x0 = this.chunkX * CHUNK_SIZE;
        const z0 = this.chunkZ * CHUNK_SIZE;
        const x1 = x0 + CHUNK_SIZE - 1;
        const z1 = this.chunkZ * CHUNK_SIZE + CHUNK_SIZE - 1;
        const dim = this.dim;
        let finished = false;
        let failedDuringCleanup = false;
        const completeOnce = (ok) => {
            if (finished)
                return;
            finished = true;
            onComplete?.(ok);
        };
        const slices = [
            [-64, 63],
            [64, 191],
            [192, 255],
        ];
        slices.forEach(([y0, y1], i) => {
            system.runTimeout(() => {
                try {
                    if ((canMutate && !canMutate()) ||
                        (cleanupToken &&
                            !cleanupMatches(this.chunkX, this.chunkZ, cleanupToken))) {
                        failedDuringCleanup = true;
                        completeOnce(false);
                        return;
                    }
                    dim.fillBlocks(new BlockVolume({ x: x0, y: y0, z: z0 }, { x: x1, y: y1, z: z1 }), "minecraft:air");
                }
                catch (error) {
                    failedDuringCleanup = true;
                    console.warn(`[TerrainChunk] forceOcean slice fill failed at (${this.chunkX},${this.chunkZ}) y=${y0}..${y1}: ${error}`);
                    completeOnce(false);
                }
            }, tickOffset + i);
        });
        system.runTimeout(() => {
            try {
                if (failedDuringCleanup ||
                    (cleanupToken &&
                        !cleanupMatches(this.chunkX, this.chunkZ, cleanupToken))) {
                    completeOnce(false);
                    return;
                }
                const placement = this.placeOcean(cleanupToken, canMutate, (success, context) => {
                    if (!success || !this.markGenerated(context, canMutate)) {
                        completeOnce(false);
                        return;
                    }
                    if (cleanupToken &&
                        !TerrainChunk.clearDeleted(this.chunkX, this.chunkZ, cleanupToken)) {
                        completeOnce(false);
                        return;
                    }
                    if (!cleanupToken)
                        TerrainChunk.clearDeleted(this.chunkX, this.chunkZ);
                    completeOnce(true);
                });
                if (!placement.ok)
                    completeOnce(false);
            }
            catch {
                completeOnce(false);
            }
        }, tickOffset + slices.length);
    }
    /**
     * Resetea el chunk como océano usando OceanTerrainStructReload, sin air-fill.
     * Para chunks de islas borradas que ya están cargados en memoria.
     */
    resetAsOcean(canMutate) {
        if (canMutate && !canMutate())
            return false;
        return OceanTerrainStructReload.apply(this.dim, this.chunkX, this.chunkZ, (success) => {
            if (!success || !this.markGenerated("ocean", canMutate))
                return;
            TerrainChunk.clearDeleted(this.chunkX, this.chunkZ);
        }, canMutate);
    }
    markGenerated(context, canMutate) {
        return this.markGeneratedResult(context, canMutate) === "ok";
    }
    markGeneratedResult(context, canMutate) {
        if (canMutate && !canMutate())
            return "failed";
        const block = this.sentinelBlock;
        if (!block) {
            console.warn(`[TerrainChunk] deferred-unloaded sentinel unavailable at (${this.chunkX},${this.chunkZ}) pos=(${this.sentinelPos.x},${this.sentinelPos.y},${this.sentinelPos.z})`);
            return "deferred";
        }
        const state = validateSentinelWrite(context);
        if (!state)
            return "failed";
        try {
            const permutation = BlockPermutation.resolve(SENTINEL_BLOCK);
            // The custom state is absent from @minecraft/server 2.8.0's generated
            // vanilla state union; this narrow cast preserves the documented API call.
            const withState = permutation.withState;
            block.setPermutation(withState.call(permutation, CONTEXT_STATE_KEY, state));
            return block.typeId === SENTINEL_BLOCK &&
                readSentinelState(() => block.permutation.getState(CONTEXT_STATE_KEY)) === state
                ? "ok"
                : "failed";
        }
        catch (error) {
            console.warn(`[TerrainChunk] Failed to place sentinel at (${this.chunkX},${this.chunkZ}) pos=(${this.sentinelPos.x},${this.sentinelPos.y},${this.sentinelPos.z}): ${error}`);
            return String(error).includes("UnloadedChunksError")
                ? "deferred"
                : "failed";
        }
    }
    placeOcean(token, canMutate, onComplete) {
        if (canMutate && !canMutate())
            return { ok: false, context: "unknown" };
        // Tokenized cleanup must prove both the marker and its live reservation. The
        // marker is cleared by forceOcean only after the sentinel is written.
        if (token && !cleanupMatches(this.chunkX, this.chunkZ, token))
            return { ok: false, context: "unknown" };
        const block = this.sentinelBlock;
        if (!block)
            return { ok: false, context: "unknown" };
        const alreadyGenerated = block.typeId === SENTINEL_BLOCK;
        if (alreadyGenerated) {
            // Solo recarga si el chunk pertenecía a una isla borrada; de lo contrario ya es océano válido.
            if (TerrainChunk.isDeleted(this.chunkX, this.chunkZ, token)) {
                const accepted = OceanTerrainStructReload.apply(this.dim, this.chunkX, this.chunkZ, (success) => onComplete(success, "ocean"), canMutate);
                return { ok: accepted, context: "ocean" };
            }
            onComplete(true, "unknown");
            return { ok: true, context: "unknown" };
        }
        const selection = getRandomOceanTerrain();
        return {
            ok: selection.terrain.apply(this.dim, this.chunkX, this.chunkZ, (success) => onComplete(success, selection.context), canMutate),
            context: selection.context,
        };
    }
    placeIsland(presetId, canMutate, onComplete) {
        const selection = getIslandTerrainByPreset(presetId);
        return selection.terrain.apply(this.dim, this.chunkX, this.chunkZ, onComplete, canMutate);
    }
}
