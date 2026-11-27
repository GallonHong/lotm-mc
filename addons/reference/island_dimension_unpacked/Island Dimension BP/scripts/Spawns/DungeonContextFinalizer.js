import { BlockPermutation } from "@minecraft/server";
import { TerrainMutationGuard } from "../TerrainGenerate/TerrainMutationGuard";
import { buildDungeonFinalizationPlan, executeDungeonFinalization, sameDungeonPlan, } from "./DungeonContextFinalization";
import { CONTEXT_STATE_KEY, SENTINEL_BLOCK_ID } from "./SentinelContext";
const SENTINEL_Y = -64;
function location(chunk) {
    return { x: chunk.chunkX * 16, y: SENTINEL_Y, z: chunk.chunkZ * 16 };
}
function observe(dimension, chunk) {
    try {
        const block = dimension.getBlock(location(chunk));
        if (!block)
            return "deferred";
        const state = block.permutation.getState(CONTEXT_STATE_KEY);
        return { typeId: block.typeId, state };
    }
    catch {
        return "deferred";
    }
}
function setContext(dimension, chunk, tier) {
    try {
        const block = dimension.getBlock(location(chunk));
        if (!block || block.typeId !== SENTINEL_BLOCK_ID)
            return false;
        const permutation = BlockPermutation.resolve(SENTINEL_BLOCK_ID);
        const adapted = permutation.withState(CONTEXT_STATE_KEY, tier);
        block.setPermutation(adapted);
        return true;
    }
    catch {
        return false;
    }
}
function restoreContext(dimension, chunk, prior) {
    try {
        const block = dimension.getBlock(location(chunk));
        if (!block ||
            block.typeId !== SENTINEL_BLOCK_ID ||
            typeof prior.state !== "string")
            return;
        const permutation = BlockPermutation.resolve(SENTINEL_BLOCK_ID);
        const adapted = permutation.withState(CONTEXT_STATE_KEY, prior.state);
        block.setPermutation(adapted);
    }
    catch {
        /* best effort compensation */
    }
}
export function createDungeonContextFinalizer(repository, dimension, _diagnostic) {
    return (job) => {
        const snapshot = repository.readDungeonReadiness(job.reservationId, job.revision);
        if (!snapshot)
            return false;
        const initial = buildDungeonFinalizationPlan(snapshot);
        if (!initial.ok)
            return false;
        const plan = initial.value;
        const mutationGuard = new TerrainMutationGuard(repository).canMutate({
            kind: "dungeon",
            reservationId: plan.reservationId,
            revision: plan.revision,
        }, snapshot.plot);
        const guard = () => {
            const latest = repository.readDungeonReadiness(plan.reservationId, plan.revision);
            if (!latest?.canMutate)
                return false;
            const rebuilt = buildDungeonFinalizationPlan(latest);
            return (rebuilt.ok && sameDungeonPlan(plan, rebuilt.value) && mutationGuard());
        };
        const result = executeDungeonFinalization(plan, {
            read: (chunk) => observe(dimension, chunk),
            guard,
            write: (chunk, tier) => setContext(dimension, chunk, tier),
            restore: (chunk, prior) => restoreContext(dimension, chunk, prior),
        });
        return result === "complete";
    };
}
