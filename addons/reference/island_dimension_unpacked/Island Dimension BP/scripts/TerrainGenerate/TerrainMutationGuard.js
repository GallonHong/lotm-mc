/** Materializes at most once, then reads the effective state used by routing. */
export function readTerrainStateForRouting(reader, plot, materializationEnabled) {
    if (materializationEnabled)
        reader.materializeDungeonCandidate?.(plot);
    return reader.readEffective(plot);
}
/** Pure routing decision shared by the manager and the delayed mutation adapter. */
export function routeTerrainMutation(reader, operation, plot) {
    const current = reader.readEffective(plot);
    if (current.state === "blocked")
        return { allowed: false, code: current.code };
    // Legacy owners are valid player occupancy. Ordinary terrain remains on the
    // historical path; the caller's existing isUnlockedIslandChunk check decides
    // whether ocean may run. Dungeon work is still rejected below.
    if (operation.kind === "dungeon") {
        if (current.state !== "dungeon")
            return { allowed: false, code: "not-dungeon" };
        return current.reservation.reservationId === operation.reservationId &&
            current.reservation.revision === operation.revision
            ? { allowed: true }
            : { allowed: false, code: "stale-reservation" };
    }
    if (current.state === "dungeon")
        return { allowed: false, code: "dungeon-owned" };
    return { allowed: true };
}
export class TerrainMutationGuard {
    constructor(reader) {
        this.reader = reader;
    }
    validate(token) {
        const current = this.reader.readEffective(token.plot);
        return (current.state === "dungeon" &&
            current.reservation.reservationId === token.reservationId &&
            current.reservation.revision === token.revision);
    }
    /** Build a closure for the exact operation; every invocation re-reads the plot. */
    canMutate(operation, plot) {
        return () => routeTerrainMutation(this.reader, operation, plot).allowed;
    }
    beforeMutation(token, mutation) {
        if (!this.validate(token))
            return false;
        mutation();
        return true;
    }
    beforeOperation(operation, plot, mutation) {
        if (!this.canMutate(operation, plot)())
            return false;
        mutation();
        return true;
    }
}
