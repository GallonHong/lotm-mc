import { toPlotLocal } from "../WorldGrid/PlotCoordinates";
/**
 * The TerrainManager plot queue is intentionally larger than the dungeon
 * generator admission queue. This preserves bounded prefetch capacity while
 * the generator itself remains capped at 32 jobs.
 */
export const TERRAIN_MANAGER_MAX_PENDING_CHUNKS = 81;
/** Dungeon world mutations stay conservative on low-memory servers. */
export function getDungeonMutationBudgetByMemoryTier(_memoryTier) {
    return 1;
}
/** Convert the scheduler's concrete chunk selection to the persisted plot index. */
export function getDungeonLocalIndex(chunk) {
    const local = toPlotLocal(chunk);
    return local.dz * 9 + local.dx;
}
