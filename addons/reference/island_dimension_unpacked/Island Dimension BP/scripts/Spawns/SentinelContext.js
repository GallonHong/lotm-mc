export const SENTINEL_BLOCK_ID = "finearts_island_dimension:chunk_sentinel";
export const CONTEXT_STATE_KEY = "finearts_island_dimension:spawn_context";
export const SUPPORTED_SENTINEL_STATES = [
    "unknown",
    "ocean",
    "dungeon_ocean",
    "wilderness_islet",
    "dungeon_1",
    "dungeon_2",
    "dungeon_3",
];
/** Ownership changes only the sentinel meaning; terrain selection stays normal. */
export function mapDungeonSurroundingOutcome(context) {
    return context === "wilderness_islet" ? "wilderness_islet" : "dungeon_ocean";
}
const isSentinelState = (value) => typeof value === "string" &&
    SUPPORTED_SENTINEL_STATES.includes(value);
export function normalizeSentinelState(value) {
    return isSentinelState(value) ? value : "unknown";
}
export function readSentinelState(reader) {
    try {
        return normalizeSentinelState(reader());
    }
    catch {
        return "unknown";
    }
}
/** Returns undefined so callers can reject before touching a Bedrock permutation. */
export function validateSentinelWrite(value) {
    return isSentinelState(value) ? value : undefined;
}
export function contextForTerrainId(id) {
    if (/^ocean_island_[0-5]$/.test(id))
        return "wilderness_islet";
    return id === "ocean" || /^ocean[0-5]$/.test(id) ? "ocean" : "unknown";
}
export function advertiseContextAfterPlacement(placementSucceeded, context) {
    return placementSucceeded ? context : undefined;
}
/**
 * Tracks every terrain layer and calls back exactly once after the last settles.
 * `settle` returns false for duplicate settlements.
 */
export function createCompletionBarrier(expected, onComplete) {
    if (!Number.isInteger(expected) || expected < 0)
        throw new RangeError("completion barrier expected count must be non-negative");
    let settled = 0;
    let finished = false;
    let finalSuccess = true;
    const complete = () => {
        if (finished)
            return;
        finished = true;
        onComplete(finalSuccess);
    };
    if (expected === 0)
        complete();
    return {
        get completed() {
            return finished;
        },
        get success() {
            return finished && finalSuccess;
        },
        settle(success) {
            if (finished)
                return false;
            settled++;
            if (!success)
                finalSuccess = false;
            if (settled === expected)
                complete();
            return true;
        },
    };
}
