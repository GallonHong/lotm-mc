import { legacyOwnerKey, playerPlotsKey, reservationKey, } from "./PlotReservationKeys";
/** Pure identity seam used by stale, dungeon, and replacement checks. */
export function deletionIdentityMatches(current, token) {
    if (!current ||
        typeof current !== "object" ||
        current.kind !== "player")
        return false;
    const value = current;
    return (value.reservationId === token.reservationId &&
        value.ownerId === token.ownerId &&
        value.revision === token.revision);
}
/** Pure order seam used by checks and by the runtime coordinator. */
export function deletionPlan(_token, steps) {
    const cleanup = steps.includes("cleanup");
    const prior = steps.filter((step) => step !== "release");
    return [...prior, cleanup ? "release" : "blocked-release"];
}
export class PlayerDeletionGuard {
    constructor(db, repository) {
        this.db = db;
        this.repository = repository;
    }
    /** Preparation only. Reservation ownership remains occupied during cleanup. */
    run(token, actions) {
        if (!this.matches(token))
            return false;
        try {
            for (const action of actions) {
                if (!this.matches(token))
                    return false;
                action();
            }
            return this.matches(token);
        }
        catch {
            return false;
        }
    }
    /** Final guarded release: marker/readback, reservation, then journal. */
    finalize(token, chunks) {
        if (!this.matches(token) || !token.plot || !token.operationId)
            return false;
        if (chunks.some(({ chunkX, chunkZ }) => this.db.hasData(`deletedIslandChunk_${chunkX}_${chunkZ}`)))
            return false;
        const journal = this.db.readData(`plotReservationOp_v1_${token.reservationId}`);
        if (!journal ||
            journal.reservationId !== token.reservationId ||
            journal.operationId !== token.operationId ||
            journal.state !== "complete")
            return false;
        try {
            this.db.deleteData(reservationKey(token.plot));
            if (this.db.hasData(reservationKey(token.plot)))
                return false;
            this.db.deleteData(`plotReservationOp_v1_${token.reservationId}`);
            return !this.db.hasData(`plotReservationOp_v1_${token.reservationId}`);
        }
        catch {
            return false;
        }
    }
    matches(token) {
        if (!token.plot)
            return false;
        const state = this.repository.readEffective(token.plot);
        return (state.state === "player" &&
            deletionIdentityMatches(state.reservation, token) &&
            (!token.operationId ||
                state.reservation.operationId === token.operationId));
    }
}
export function deletePlayerMetadata(db, plot, ownerId) {
    const ownerKey = legacyOwnerKey(plot);
    if (db.readData(ownerKey) === ownerId)
        db.deleteData(ownerKey);
    const indexKey = playerPlotsKey(ownerId);
    const plots = db.readData(indexKey);
    if (Array.isArray(plots)) {
        db.saveData(indexKey, plots.filter((p) => !p || p.plotX !== plot.plotX || p.plotZ !== plot.plotZ));
    }
    for (const key of [
        `plotMembers_${plot.plotX}_${plot.plotZ}`,
        `plotUnlocked_${plot.plotX}_${plot.plotZ}`,
        `islandName_${plot.plotX}_${plot.plotZ}`,
        `islandTerrain_${plot.plotX}_${plot.plotZ}`,
        `islandTeleportPoint_${plot.plotX}_${plot.plotZ}`,
        `islandVisitorPermissions_${plot.plotX}_${plot.plotZ}`,
    ])
        db.deleteData(key);
}
