import { PlayerPlotAllocator, } from "./PlayerPlotAllocator";
import { legacyOwnerKey, playerPlotsKey } from "./PlotReservationKeys";
/** Minecraft-free owner/terrain/index coordinator. All multi-key writes live here. */
export class PlayerClaimCoordinator {
    constructor(db, repository, allocator = new PlayerPlotAllocator(repository)) {
        this.db = db;
        this.repository = repository;
        this.allocator = allocator;
    }
    claim(request) {
        const claim = this.allocator.claim(request);
        if (!claim.ok)
            return claim;
        const token = claim;
        try {
            this.writeExact(legacyOwnerKey(token.plot), request.ownerId, "owner");
            if (!this.repository.advancePlayerJournal({
                ...token,
                state: "owner-written",
            }))
                throw new Error("journal-owner");
            this.writeExact(`islandTerrain_${token.plot.plotX}_${token.plot.plotZ}`, request.terrainPresetId, "terrain");
            this.writeIndex(request.ownerId, token.plot);
            if (!this.repository.advancePlayerJournal({
                ...token,
                state: "index-written",
            }))
                throw new Error("journal-index");
            if (!this.repository.advancePlayerJournal({ ...token, state: "complete" }))
                throw new Error("journal-complete");
            return { ok: true, plot: token.plot };
        }
        catch (cause) {
            const cleaned = this.compensate(request.ownerId, request.terrainPresetId, token);
            const repositoryCleaned = this.repository.compensatePlayerClaim(token);
            return {
                ok: false,
                code: cleaned && repositoryCleaned
                    ? "persistence-failed"
                    : "persistence-uncertain",
                cause,
            };
        }
    }
    writeExact(key, value, label) {
        if (this.db.hasData(key) && !same(this.db.readData(key), value))
            throw new Error(`${label}-identity-conflict`);
        this.db.saveData(key, value);
        if (!this.db.hasData(key) || !same(this.db.readData(key), value))
            throw new Error(`${label}-readback`);
    }
    writeIndex(ownerId, plot) {
        const key = playerPlotsKey(ownerId);
        const current = this.db.readData(key);
        if (current !== null &&
            (!Array.isArray(current) || current.some((p) => !isPlot(p))))
            throw new Error("index-invalid");
        const entries = (Array.isArray(current) ? current : []);
        const dedup = [
            ...new Map([...entries, plot].map((p) => [`${p.plotX},${p.plotZ}`, p])).values(),
        ];
        this.db.saveData(key, dedup);
        if (!same(this.db.readData(key), dedup))
            throw new Error("index-readback");
    }
    compensate(ownerId, preset, token) {
        let safe = true;
        const owner = legacyOwnerKey(token.plot), terrain = `islandTerrain_${token.plot.plotX}_${token.plot.plotZ}`;
        try {
            if (this.db.readData(owner) === ownerId) {
                this.db.deleteData(owner);
                safe = !this.db.hasData(owner) && safe;
            }
        }
        catch {
            safe = false;
        }
        try {
            if (this.db.readData(terrain) === preset) {
                this.db.deleteData(terrain);
                safe = !this.db.hasData(terrain) && safe;
            }
        }
        catch {
            safe = false;
        }
        try {
            const key = playerPlotsKey(ownerId), value = this.db.readData(key);
            if (Array.isArray(value)) {
                const next = value.filter((p) => !isPlot(p) ||
                    p.plotX !== token.plot.plotX ||
                    p.plotZ !== token.plot.plotZ);
                if (!same(value, next)) {
                    this.db.saveData(key, next);
                    safe = same(this.db.readData(key), next) && safe;
                }
            }
        }
        catch {
            safe = false;
        }
        return safe;
    }
}
function isPlot(v) {
    return (!!v &&
        typeof v === "object" &&
        Number.isInteger(v.plotX) &&
        Number.isInteger(v.plotZ));
}
function same(a, b) {
    return JSON.stringify(a) === JSON.stringify(b);
}
