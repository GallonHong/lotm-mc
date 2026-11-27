import { system, world } from "@minecraft/server";
import { decodeDungeonMapSeed } from "../PlotReservations/DungeonMapSeed";
import { MATERIALIZATION_ENABLED } from "../PlotReservations/FeatureGates";
import { PlayerClaimCoordinator } from "../PlotReservations/PlayerClaimCoordinator";
import { deletePlayerMetadata, PlayerDeletionGuard, } from "../PlotReservations/PlayerDeletionGuard";
import { PlotReservationRepository } from "../PlotReservations/PlotReservationRepository";
import { TerrainChunk, } from "../TerrainGenerate/TerrainChunk";
import { OCEAN_TOP_Y } from "../TerrainGenerate/TerrainsTypes";
import { Database } from "../utils/DataBase";
const db = Database.getInstance();
const ISLAND_DIM_ID = "finearts:island_dimension";
const CHUNK_SIZE = 16;
const PLOT_SIZE_CHUNKS = 9;
const PLOT_CENTER_OFFSET = Math.floor(PLOT_SIZE_CHUNKS / 2);
const UNLOCK_BORDER_CHUNKS = 1;
const UNLOCK_MIN_LOCAL = UNLOCK_BORDER_CHUNKS;
const UNLOCK_MAX_LOCAL = PLOT_SIZE_CHUNKS - 1 - UNLOCK_BORDER_CHUNKS;
export const MAX_UNLOCKABLE_CHUNKS = (UNLOCK_MAX_LOCAL - UNLOCK_MIN_LOCAL + 1) ** 2;
// ─── Helpers de coordenadas ───────────────────────────────────────────────────
function plotCenterChunk(p) {
    return {
        chunkX: p.plotX * PLOT_SIZE_CHUNKS + PLOT_CENTER_OFFSET,
        chunkZ: p.plotZ * PLOT_SIZE_CHUNKS + PLOT_CENTER_OFFSET,
    };
}
function chunkFromBlock(x, z) {
    return {
        chunkX: Math.floor(x / CHUNK_SIZE),
        chunkZ: Math.floor(z / CHUNK_SIZE),
    };
}
function plotFromChunk(c) {
    return {
        plotX: Math.floor(c.chunkX / PLOT_SIZE_CHUNKS),
        plotZ: Math.floor(c.chunkZ / PLOT_SIZE_CHUNKS),
    };
}
function toLocal(p, c) {
    return {
        dx: c.chunkX - p.plotX * PLOT_SIZE_CHUNKS,
        dz: c.chunkZ - p.plotZ * PLOT_SIZE_CHUNKS,
    };
}
function isInPlot(p, c) {
    const { dx, dz } = toLocal(p, c);
    return dx >= 0 && dx < PLOT_SIZE_CHUNKS && dz >= 0 && dz < PLOT_SIZE_CHUNKS;
}
function isInUnlockArea(local) {
    return (local.dx >= UNLOCK_MIN_LOCAL &&
        local.dx <= UNLOCK_MAX_LOCAL &&
        local.dz >= UNLOCK_MIN_LOCAL &&
        local.dz <= UNLOCK_MAX_LOCAL);
}
export const DEFAULT_VISITOR_PERMISSIONS = {
    pvp: false,
    hitEntities: false,
    interactEntities: false,
    openContainers: false,
    interactBlocks: false,
    useItems: false,
};
// ─── Keys de base de datos ────────────────────────────────────────────────────
function ownerKey(p) {
    return `plotOwner_${p.plotX}_${p.plotZ}`;
}
function memberKey(p) {
    return `plotMembers_${p.plotX}_${p.plotZ}`;
}
function unlockedKey(p) {
    return `plotUnlocked_${p.plotX}_${p.plotZ}`;
}
function islandNameKey(p) {
    return `islandName_${p.plotX}_${p.plotZ}`;
}
function islandTerrainKey(p) {
    return `islandTerrain_${p.plotX}_${p.plotZ}`;
}
function islandTeleportPointKey(p) {
    return `islandTeleportPoint_${p.plotX}_${p.plotZ}`;
}
function visitorPermissionsKey(p) {
    return `islandVisitorPermissions_${p.plotX}_${p.plotZ}`;
}
function playerPlotsKey(id) {
    return `plots_${id}`;
}
function memberOfKey(id) {
    return `memberOf_${id}`;
}
function getPlayerPlots(playerId) {
    let plots = [];
    db.getData(playerPlotsKey(playerId), (data) => {
        if (Array.isArray(data))
            plots = data;
    });
    return plots;
}
function addPlayerPlot(playerId, plot) {
    const plots = getPlayerPlots(playerId).filter((p, i, a) => a.findIndex((q) => q.plotX === p.plotX && q.plotZ === p.plotZ) === i);
    if (!plots.some((p) => p.plotX === plot.plotX && p.plotZ === plot.plotZ))
        plots.push(plot);
    db.saveData(playerPlotsKey(playerId), plots);
}
function getMemberOfPlots(playerId) {
    let plots = [];
    db.getData(memberOfKey(playerId), (data) => {
        if (Array.isArray(data))
            plots = data;
    });
    return plots;
}
// ─── Clase Island ─────────────────────────────────────────────────────────────
export class IslandAllocationError extends Error {
    constructor(code, cause) {
        super(`[Island] ${code}`);
        this.name = "IslandAllocationError";
        this.code = code;
        this.cause = cause;
    }
}
export class Island {
    constructor(plot) {
        this.plot = plot;
    }
    // ─── Factory methods ──────────────────────────────────────────────────────
    /** Primera isla del jugador (principal), undefined si no tiene ninguna. */
    static forPlayer(playerId) {
        const plots = getPlayerPlots(playerId);
        return plots.length > 0 ? new Island(plots[0]) : undefined;
    }
    /** Todas las islas del jugador. */
    static allForPlayer(playerId) {
        return getPlayerPlots(playerId).map((plot) => new Island(plot));
    }
    /** Isla en una posición del mundo, undefined si el plot no está asignado. */
    static atLocation(x, z) {
        const plot = plotFromChunk(chunkFromBlock(x, z));
        return db.hasData(ownerKey(plot)) ? new Island(plot) : undefined;
    }
    /** Crea una Island desde coordenadas de plot, solo si el plot está asignado. */
    static fromPlot(plot) {
        return db.hasData(ownerKey(plot)) ? new Island(plot) : undefined;
    }
    /**
     * Devuelve la isla principal del jugador, o crea una nueva si no tiene ninguna.
     * Para jugadores normales (límite 1 isla).
     */
    static assign(player) {
        return Island.assignEntry({ id: player.id, name: player.name });
    }
    static assignEntry(player, terrainPresetId = "empty") {
        const existing = Island.forPlayer(player.id);
        if (existing) {
            existing.ensureReturnPortal();
            return existing;
        }
        return Island.createNewForEntry(player, terrainPresetId, true);
    }
    /**
     * Crea siempre una isla nueva para el jugador, sin importar cuántas tenga.
     * Uso exclusivo de admin (islas de evento, etc.).
     */
    static createNew(player, terrainPresetId = "empty") {
        return Island.createNewForEntry({ id: player.id, name: player.name }, terrainPresetId, false);
    }
    static createNewForEntry(player, terrainPresetId = "empty", reuseExisting = false) {
        // Rollout is deliberately inert: normal production creation remains the
        // legacy path until the later enablement task flips this versioned gate.
        if (!MATERIALIZATION_ENABLED) {
            const plot = Island.findFreePlot();
            db.saveData(ownerKey(plot), player.id);
            db.saveData(islandTerrainKey(plot), terrainPresetId);
            addPlayerPlot(player.id, plot);
            return new Island(plot);
        }
        const seedRecord = decodeDungeonMapSeed(db.readData("dungeonMapSeed_v1"));
        if (!seedRecord.ok)
            throw new IslandAllocationError("MAP_SEED_NOT_READY");
        const repository = new PlotReservationRepository(db, {
            seed: seedRecord.value.seed,
            seedDigest: seedRecord.value.seedDigest,
            materializationEnabled: MATERIALIZATION_ENABLED,
        });
        const result = new PlayerClaimCoordinator(db, repository).claim({
            ownerId: player.id,
            terrainPresetId,
            reuseExisting,
        });
        if (!result.ok)
            throw new IslandAllocationError(result.code, result.cause);
        return new Island(result.plot);
    }
    get centerChunk() {
        return plotCenterChunk(this.plot);
    }
    /** Schedules the protected return portal after the initial terrain is ready. */
    ensureReturnPortal() {
        system.waitTicks(50).then(() => {
            const center = this.centerChunk;
            if (!this.isChunkUnlocked(center))
                this.unlockChunk(center);
            system.waitTicks(1).then(() => {
                try {
                    const dimension = world.getDimension(ISLAND_DIM_ID);
                    const portalLocation = {
                        x: center.chunkX * CHUNK_SIZE + 8,
                        y: OCEAN_TOP_Y + 1,
                        z: center.chunkZ * CHUNK_SIZE + 8,
                    };
                    dimension
                        .getBlock(portalLocation)
                        ?.setType("finearts_island_dimension:island_portal");
                    const legacyPortal = dimension.getBlock({
                        x: portalLocation.x,
                        y: OCEAN_TOP_Y + 5,
                        z: portalLocation.z,
                    });
                    if (legacyPortal?.typeId === "finearts_island_dimension:island_portal")
                        legacyPortal.setType("minecraft:air");
                }
                catch {
                    // The chunk may not be loaded yet; the next island visit can retry.
                }
            });
        });
    }
    // ─── Nombre ───────────────────────────────────────────────────────────────
    get name() {
        let name;
        db.getData(islandNameKey(this.plot), (data) => {
            if (typeof data === "string")
                name = data;
        });
        return name ?? `My Island (${this.plot.plotX}, ${this.plot.plotZ})`;
    }
    setName(name) {
        db.saveData(islandNameKey(this.plot), name);
    }
    get terrainPresetId() {
        let presetId;
        db.getData(islandTerrainKey(this.plot), (data) => {
            if (typeof data === "string")
                presetId = data;
        });
        return presetId ?? "empty";
    }
    setTerrainPresetId(presetId) {
        db.saveData(islandTerrainKey(this.plot), presetId);
    }
    get teleportPoint() {
        let point;
        db.getData(islandTeleportPointKey(this.plot), (data) => {
            if (!data || typeof data !== "object")
                return;
            const saved = data;
            if (typeof saved.x === "number" &&
                typeof saved.y === "number" &&
                typeof saved.z === "number")
                point = { x: saved.x, y: saved.y, z: saved.z };
        });
        return point;
    }
    setTeleportPoint(point) {
        db.saveData(islandTeleportPointKey(this.plot), point);
    }
    clearTeleportPoint() {
        db.deleteData(islandTeleportPointKey(this.plot));
    }
    // ─── Owner ────────────────────────────────────────────────────────────────
    get ownerId() {
        let id;
        db.getData(ownerKey(this.plot), (data) => {
            id = data ?? undefined;
        });
        return id;
    }
    isOwner(playerId) {
        return this.ownerId === playerId;
    }
    // ─── Members / permisos de construcción ──────────────────────────────────
    get members() {
        let list = [];
        db.getData(memberKey(this.plot), (data) => {
            if (Array.isArray(data))
                list = data;
        });
        return list;
    }
    addMember(player) {
        const list = this.members;
        if (list.some((m) => m.id === player.id))
            return;
        db.saveData(memberKey(this.plot), [...list, player]);
        db.saveData(memberOfKey(player.id), [
            ...getMemberOfPlots(player.id),
            this.plot,
        ]);
    }
    removeMember(playerId) {
        db.saveData(memberKey(this.plot), this.members.filter((m) => m.id !== playerId));
        db.saveData(memberOfKey(playerId), getMemberOfPlots(playerId).filter((p) => p.plotX !== this.plot.plotX || p.plotZ !== this.plot.plotZ));
    }
    /** Todas las islas en las que el jugador es miembro (no dueño). */
    static memberIslands(playerId) {
        return getMemberOfPlots(playerId).map((plot) => new Island(plot));
    }
    /** True si el jugador es owner o miembro invitado. */
    canBuild(playerId) {
        return (this.isOwner(playerId) || this.members.some((m) => m.id === playerId));
    }
    get visitorPermissions() {
        let saved;
        db.getData(visitorPermissionsKey(this.plot), (data) => {
            if (data && typeof data === "object")
                saved = data;
        });
        return { ...DEFAULT_VISITOR_PERMISSIONS, ...saved };
    }
    setVisitorPermission(permission, enabled) {
        db.saveData(visitorPermissionsKey(this.plot), {
            ...this.visitorPermissions,
            [permission]: enabled,
        });
    }
    canVisitor(permission) {
        return this.visitorPermissions[permission];
    }
    // ─── Sistema de chunks desbloqueados ─────────────────────────────────────
    /** Lista de offsets locales de chunks desbloqueados dentro del plot. */
    get unlockedOffsets() {
        let list = [];
        db.getData(unlockedKey(this.plot), (data) => {
            if (Array.isArray(data))
                list = data;
        });
        return list;
    }
    isChunkUnlocked(coord) {
        if (!isInPlot(this.plot, coord))
            return false;
        const local = toLocal(this.plot, coord);
        return this.unlockedOffsets.some((o) => o.dx === local.dx && o.dz === local.dz);
    }
    canUnlockChunk(coord) {
        if (!isInPlot(this.plot, coord))
            return false;
        const local = toLocal(this.plot, coord);
        return isInUnlockArea(local);
    }
    /**
     * Desbloquea un chunk del plot y genera el terreno de isla en él.
     * Si el chunk ya estaba generado como océano, lo sobreescribe.
     */
    unlockChunk(coord) {
        if (!isInPlot(this.plot, coord)) {
            console.warn(`[Island] Chunk (${coord.chunkX},${coord.chunkZ}) fuera del plot`);
            return;
        }
        if (this.isChunkUnlocked(coord))
            return;
        if (!this.canUnlockChunk(coord)) {
            console.warn(`[Island] Chunk (${coord.chunkX},${coord.chunkZ}) fuera del área desbloqueable 7x7`);
            return;
        }
        const local = toLocal(this.plot, coord);
        const offsets = this.unlockedOffsets;
        const isFirstUnlockedChunk = offsets.length === 0;
        db.saveData(unlockedKey(this.plot), [...offsets, local]);
        // Solo el primer chunk usa el preset elegido. Las expansiones usan isla vacía.
        const dim = world.getDimension(ISLAND_DIM_ID);
        const presetToUse = isFirstUnlockedChunk ? this.terrainPresetId : "empty";
        new TerrainChunk(coord, dim).forceGenerate(presetToUse);
    }
    /** Removes one unlocked chunk from this island and regenerates it as ocean. */
    removeUnlockedChunk(coord) {
        if (!isInPlot(this.plot, coord)) {
            console.warn(`[Island] Chunk (${coord.chunkX},${coord.chunkZ}) fuera del plot`);
            return false;
        }
        if (!this.isChunkUnlocked(coord))
            return false;
        const local = toLocal(this.plot, coord);
        db.saveData(unlockedKey(this.plot), this.unlockedOffsets.filter((offset) => offset.dx !== local.dx || offset.dz !== local.dz));
        const dim = world.getDimension(ISLAND_DIM_ID);
        TerrainChunk.markDeleted(coord.chunkX, coord.chunkZ);
        new TerrainChunk(coord, dim).forceOcean();
        return true;
    }
    /** Número de chunks desbloqueados en este plot. */
    get unlockedCount() {
        return this.unlockedOffsets.length;
    }
    /** True si todos los chunks desbloqueables internos están abiertos (7×7 = 49). */
    get isFullyUnlocked() {
        return this.unlockedCount >= MAX_UNLOCKABLE_CHUNKS;
    }
    /**
     * Elimina la isla: limpia todos los datos de DB, quita al miembro del índice
     * de cada miembro y regenera los chunks desbloqueados como océano.
     */
    delete() {
        const ownerId = this.ownerId;
        if (!ownerId)
            return;
        // Backward-compatible rollout branch: when materialization is disabled,
        // preserve the exact legacy deletion (no reservation/seed requirement).
        if (!MATERIALIZATION_ENABLED) {
            db.saveData(playerPlotsKey(ownerId), getPlayerPlots(ownerId).filter((p) => p.plotX !== this.plot.plotX || p.plotZ !== this.plot.plotZ));
            for (const member of this.members)
                db.saveData(memberOfKey(member.id), getMemberOfPlots(member.id).filter((p) => p.plotX !== this.plot.plotX || p.plotZ !== this.plot.plotZ));
            const dim = world.getDimension(ISLAND_DIM_ID);
            this.unlockedOffsets.forEach((offset, idx) => {
                const chunkX = this.plot.plotX * PLOT_SIZE_CHUNKS + offset.dx;
                const chunkZ = this.plot.plotZ * PLOT_SIZE_CHUNKS + offset.dz;
                TerrainChunk.markDeleted(chunkX, chunkZ);
                new TerrainChunk({ chunkX, chunkZ }, dim).forceOcean(idx * 4);
            });
            db.deleteData(ownerKey(this.plot));
            db.deleteData(memberKey(this.plot));
            db.deleteData(unlockedKey(this.plot));
            db.deleteData(islandNameKey(this.plot));
            db.deleteData(islandTerrainKey(this.plot));
            return;
        }
        const seedRecord = decodeDungeonMapSeed(db.readData("dungeonMapSeed_v1"));
        if (!seedRecord.ok)
            return;
        const repository = new PlotReservationRepository(db, {
            seed: seedRecord.value.seed,
            seedDigest: seedRecord.value.seedDigest,
            materializationEnabled: MATERIALIZATION_ENABLED,
        });
        const token = repository.capturePlayerDeletion(this.plot, ownerId);
        if (!token?.plot)
            return;
        const cleanupToken = {
            reservationId: token.reservationId,
            revision: token.revision,
            ownerId: token.ownerId,
        };
        const guard = new PlayerDeletionGuard(db, repository);
        const offsets = this.unlockedOffsets;
        const members = this.members;
        const chunks = offsets.map((offset) => ({
            chunkX: this.plot.plotX * PLOT_SIZE_CHUNKS + offset.dx,
            chunkZ: this.plot.plotZ * PLOT_SIZE_CHUNKS + offset.dz,
        }));
        let completed = 0;
        let failed = false;
        const finalizeIfComplete = () => {
            if (!failed && completed === chunks.length)
                guard.finalize(token, chunks);
        };
        const guarded = guard.run(token, [
            () => deletePlayerMetadata(db, this.plot, ownerId),
            () => {
                for (const member of members)
                    db.saveData(memberOfKey(member.id), getMemberOfPlots(member.id).filter((p) => p.plotX !== this.plot.plotX || p.plotZ !== this.plot.plotZ));
            },
            () => {
                const dim = world.getDimension(ISLAND_DIM_ID);
                chunks.forEach((chunk, idx) => {
                    if (!TerrainChunk.markDeleted(chunk.chunkX, chunk.chunkZ, cleanupToken)) {
                        failed = true;
                        return;
                    }
                    new TerrainChunk(chunk, dim).forceOcean(idx * 4, cleanupToken, (ok) => {
                        if (!ok)
                            failed = true;
                        else
                            completed++;
                        finalizeIfComplete();
                    });
                });
            },
        ]);
        if (!guarded)
            return;
        finalizeIfComplete();
        // No callback means no release: reservation remains occupied for retry/reconciliation.
    }
    // ─── Búsqueda de plot libre (espiral Chebyshev) ───────────────────────────
    static findFreePlot() {
        for (let r = 0; r <= 200; r++) {
            for (let x = -r; x <= r; x++) {
                for (let z = -r; z <= r; z++) {
                    if (Math.abs(x) !== r && Math.abs(z) !== r)
                        continue;
                    if (!db.hasData(ownerKey({ plotX: x, plotZ: z })))
                        return { plotX: x, plotZ: z };
                }
            }
        }
        throw new Error("[Island] No hay plots libres en radio 200");
    }
}
