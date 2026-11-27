/** Synchronous, bounded player-only spacing allocator. It never yields between check and claim. */
export class PlayerPlotAllocator {
    constructor(repository, options = {}) {
        this.repository = repository;
        this.maxRadius = options.maxRadius ?? 200;
    }
    claim(request) {
        // Repair/reuse a reservation left by an interrupted normal assignment. Admin
        // createNew deliberately does not call this lookup with a stable operation id.
        const existing = request.reuseExisting
            ? this.repository.findPlayerReservation?.(request.ownerId)
            : undefined;
        if (existing)
            return existing;
        for (let radius = 0; radius <= this.maxRadius; radius++) {
            for (let x = -radius; x <= radius; x++) {
                for (let z = -radius; z <= radius; z++) {
                    if (radius > 0 && Math.abs(x) !== radius && Math.abs(z) !== radius)
                        continue;
                    const plot = { plotX: x, plotZ: z };
                    const materialized = this.repository.materializeDungeonCandidate(plot);
                    if (materialized.state === "blocked")
                        return { ok: false, code: materialized.code };
                    if (materialized.state !== "free" &&
                        materialized.state !== "not-candidate")
                        continue;
                    const current = this.repository.readEffective(plot);
                    if (current.state === "blocked")
                        return { ok: false, code: current.code };
                    if (current.state !== "free")
                        continue;
                    let spacing = this.hasPlayerNeighbor(plot);
                    if (spacing === "blocked")
                        return { ok: false, code: "neighbor-read-failed" };
                    if (!spacing) {
                        // This is the final synchronous validation: all nine cells are read
                        // consecutively immediately before claim, with no callback/yield.
                        for (let dx = -1; dx <= 1; dx++)
                            for (let dz = -1; dz <= 1; dz++) {
                                const final = this.repository.readEffective({
                                    plotX: plot.plotX + dx,
                                    plotZ: plot.plotZ + dz,
                                });
                                if (final.state === "blocked")
                                    return { ok: false, code: final.code };
                                if ((dx !== 0 || dz !== 0) &&
                                    (final.state === "player" || final.state === "legacy-player")) {
                                    spacing = true;
                                }
                                if (dx === 0 && dz === 0 && final.state !== "free")
                                    spacing = true;
                            }
                        if (!spacing)
                            return this.repository.claimPlayer(plot, request);
                    }
                }
            }
        }
        return { ok: false, code: "allocation-exhausted" };
    }
    hasPlayerNeighbor(plot) {
        for (let dx = -1; dx <= 1; dx++)
            for (let dz = -1; dz <= 1; dz++) {
                const state = this.repository.readEffective({
                    plotX: plot.plotX + dx,
                    plotZ: plot.plotZ + dz,
                });
                if (state.state === "blocked")
                    return "blocked";
                if (state.state === "player" || state.state === "legacy-player")
                    return true;
            }
        return false;
    }
}
