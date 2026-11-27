import { blockBreakContextForTarget, chunkFromCoord, classifyTargetTerritory, decideBlockBreak, } from "../eventsListeners/PermissionPolicy";
import { Island } from "./Island";
const CHUNK_SIZE = 16;
const PLOT_SIZE_CHUNKS = 9;
const RESTRICTED_HEIGHT_MIN_Y = 256;
const RESTRICTED_HEIGHT_MAX_Y = 319;
export const TAG_ADMIN = "fine_admin";
function isRestrictedHeight(y) {
    return y >= RESTRICTED_HEIGHT_MIN_Y && y <= RESTRICTED_HEIGHT_MAX_Y;
}
export class IslandManager {
    constructor() { }
    static getInstance() {
        if (!IslandManager.instance)
            IslandManager.instance = new IslandManager();
        return IslandManager.instance;
    }
    // ─── Player island queries ─────────────────────────────────────────────────
    /** Retorna todas las islas del jugador (puede tener más de una si es admin). */
    getPlayerIslands(playerId) {
        return Island.allForPlayer(playerId);
    }
    /** Retorna la isla principal del jugador, o undefined si no tiene ninguna. */
    getPlayerMainIsland(playerId) {
        return Island.forPlayer(playerId);
    }
    // ─── Chunk / coordinate queries ────────────────────────────────────────────
    /** Retorna todas las ChunkCoord que forman el plot de la isla (9×9 = 81 chunks). */
    getChunksInIsland(island) {
        const chunks = [];
        const baseX = island.plot.plotX * PLOT_SIZE_CHUNKS;
        const baseZ = island.plot.plotZ * PLOT_SIZE_CHUNKS;
        for (let dx = 0; dx < PLOT_SIZE_CHUNKS; dx++) {
            for (let dz = 0; dz < PLOT_SIZE_CHUNKS; dz++) {
                chunks.push({ chunkX: baseX + dx, chunkZ: baseZ + dz });
            }
        }
        return chunks;
    }
    /** Retorna la coordenada de bloque (esquina SW) de cada chunk en el plot. */
    getCoordsInIsland(island) {
        return this.getChunksInIsland(island).map(({ chunkX, chunkZ }) => ({
            x: chunkX * CHUNK_SIZE,
            z: chunkZ * CHUNK_SIZE,
        }));
    }
    // ─── Island deletion ───────────────────────────────────────────────────────
    /**
     * Solo administradores (TAG_ADMIN) pueden borrar islas.
     * El markDeleted y forceOcean escalonado ocurren dentro de island.delete().
     * Retorna false si el jugador no tiene permisos.
     */
    deleteIsland(admin, island) {
        if (!this.isPlayerAdmin(admin))
            return false;
        island.delete();
        return true;
    }
    // ─── Permissions ──────────────────────────────────────────────────────────
    /** True si el jugador tiene el tag TAG_ADMIN ("island_admin"). */
    isPlayerAdmin(player) {
        return player.hasTag(TAG_ADMIN);
    }
    /** True si el jugador es dueño del plot en la coordenada (x, z). */
    isPlayerOwner(playerId, x, z) {
        return Island.atLocation(x, z)?.isOwner(playerId) ?? false;
    }
    /** True si el jugador es miembro (amigo) del plot en (x, z), pero no el dueño. */
    isPlayerFriendPerms(playerId, x, z) {
        const island = Island.atLocation(x, z);
        if (!island)
            return false;
        return (!island.isOwner(playerId) && island.members.some((m) => m.id === playerId));
    }
    /** True when y falls within the globally restricted height band. */
    isGloballyRestrictedHeight(y) {
        return isRestrictedHeight(y);
    }
    /** Classifies the supplied target, never the player's current location. */
    classifyTerritoryAt(player, x, y, z) {
        const target = { x, y, z };
        const island = Island.atLocation(x, z);
        if (!island)
            return classifyTargetTerritory(target, {});
        const chunk = chunkFromCoord(x, z);
        return classifyTargetTerritory(target, {
            island: {
                unlocked: island.isChunkUnlocked(chunk),
                ownerOrMember: island.canBuild(player.id),
            },
        });
    }
    /** Target-aware direct-break decision; restricted height remains first. */
    canPlayerBreakAt(player, x, y, z, harvestable) {
        const island = Island.atLocation(x, z);
        const decision = decideBlockBreak(this.classifyTerritoryAt(player, x, y, z), blockBreakContextForTarget(harvestable, isRestrictedHeight(y), this.isPlayerAdmin(player), island?.canVisitor("interactBlocks") ?? false));
        return decision.allow;
    }
    /**
     * True si el jugador puede realizar una acción en (x, y, z).
     * La franja superior restringida queda bloqueada para todos porque no se puede limpiar como aire de forma confiable por script.
     * Admins, owners y miembros tienen allow-all en chunks desbloqueados fuera de esa franja.
     * Visitantes dependen de los permisos globales de la isla.
     */
    canPlayerDoInThisCoord(player, x, y, z, permission) {
        if (isRestrictedHeight(y))
            return false;
        if (this.isPlayerAdmin(player))
            return true;
        const island = Island.atLocation(x, z);
        if (!island)
            return false;
        const chunk = {
            chunkX: Math.floor(x / CHUNK_SIZE),
            chunkZ: Math.floor(z / CHUNK_SIZE),
        };
        if (!island.isChunkUnlocked(chunk))
            return false;
        if (island.canBuild(player.id))
            return true;
        return island.canVisitor(permission);
    }
    /** Compatibilidad: construir/romper usa el permiso interactBlocks. */
    havePlayerPermsInThisCoord(player, x, y, z) {
        return this.canPlayerDoInThisCoord(player, x, y, z, "interactBlocks");
    }
}
