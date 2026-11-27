import { world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { Database } from "./DataBase";
import { Island, MAX_UNLOCKABLE_CHUNKS } from "../IslandManager/Island";
import { getKnownPlayers } from "../IslandManager/PlayerRegistry";
const CHUNK_SIZE = 16;
function getAllRegisteredPlots() {
    const db = Database.getInstance();
    const plotIds = db.getIds("plots_");
    const allPlots = [];
    for (const id of plotIds) {
        // id format: "plots_{playerId}"
        const playerId = id.replace("plots_", "");
        let plots = [];
        db.getData(id, (data) => {
            if (Array.isArray(data))
                plots = data;
        });
        for (const plot of plots) {
            allPlots.push({ playerId, plotX: plot.plotX, plotZ: plot.plotZ });
        }
    }
    return allPlots;
}
function getTotalIslandsCount() {
    return getAllRegisteredPlots().length;
}
function formatChunkCoord(chunkX, chunkZ) {
    return `(${chunkX}, ${chunkZ})`;
}
export class DebugMenu {
    /** Show main debug menu when player uses stick */
    showMainMenu(player, onManageIsland) {
        const knownPlayers = getKnownPlayers();
        const totalIslands = getTotalIslandsCount();
        const form = new ActionFormData()
            .title("§6[Debug] Menu de Stats")
            .body(`§7Total de islas registradas: §f${totalIslands}\n§7Jugadores conocidos: §f${knownPlayers.length}`);
        // Button: Ver jugadores y sus islas (usar color oscuro que contraste)
        form.button("§3Ver Players & Islands");
        // Button: Total de islas
        form.button(`§3Total de Islas §7(${totalIslands})`);
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            if (res.selection === 0) {
                this.showPlayersList(player, onManageIsland);
            }
            else if (res.selection === 1) {
                this.showTotalIslandsDetail(player, onManageIsland);
            }
        });
    }
    /** Show list of all known players */
    showPlayersList(player, onManageIsland) {
        const knownPlayers = getKnownPlayers();
        if (knownPlayers.length === 0) {
            new ActionFormData()
                .title("§6Players & Islands")
                .body("§cNo hay jugadores registrados aun.")
                .button("§6Volver")
                .show(player).then(() => this.showMainMenu(player, onManageIsland));
            return;
        }
        const form = new ActionFormData()
            .title("§6Players & Islands")
            .body(`§7Jugadores registrados: §f${knownPlayers.length}\n§7Selecciona un player para ver sus islas:`);
        for (const p of knownPlayers) {
            const islands = Island.allForPlayer(p.id);
            const islandCount = islands.length;
            const isOnline = world.getAllPlayers().some(op => op.id === p.id);
            const onlineTag = isOnline ? " §a(online)" : " §8(offline)";
            form.button(`${p.name}${onlineTag} - ${islandCount} isla${islandCount !== 1 ? "s" : ""}`);
        }
        form.button("§6<- Volver");
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            if (res.selection < knownPlayers.length) {
                this.showPlayerDetail(player, knownPlayers[res.selection], onManageIsland);
            }
            else {
                this.showMainMenu(player, onManageIsland);
            }
        });
    }
    /** Show detailed info about a specific player and their islands */
    showPlayerDetail(player, targetPlayer, onManageIsland) {
        const islands = Island.allForPlayer(targetPlayer.id);
        if (islands.length === 0) {
            new ActionFormData()
                .title("§6Islas de " + targetPlayer.name)
                .body("§7No tiene islas registradas.")
                .button("§6Volver")
                .show(player).then(() => this.showPlayersList(player, onManageIsland));
            return;
        }
        const form = new ActionFormData()
            .title("§6Islas de " + targetPlayer.name)
            .body(`§7Islas: §f${islands.length}\n§7Selecciona una isla para ver sus detalles:`);
        for (const island of islands) {
            const center = island.centerChunk;
            form.button(`§l${island.name}`);
            form.label(`Plot: §b(${island.plot.plotX}, ${island.plot.plotZ}) §r| Chunks: §b${island.unlockedCount}/${MAX_UNLOCKABLE_CHUNKS} §r| Centro: §b${formatChunkCoord(center.chunkX, center.chunkZ)}`);
        }
        form.button("§6<- Volver", "textures/blocks/acacia_trapdoor.png");
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            if (res.selection < islands.length) {
                this.showIslandDetail(player, islands[res.selection], () => this.showPlayerDetail(player, targetPlayer, onManageIsland), onManageIsland);
            }
            else {
                this.showPlayersList(player, onManageIsland);
            }
        });
    }
    /** Show detailed chunk info for a specific island */
    showIslandDetail(player, island, onBack, onManageIsland) {
        const center = island.centerChunk;
        const centerBlockX = center.chunkX * CHUNK_SIZE;
        const centerBlockZ = center.chunkZ * CHUNK_SIZE;
        const form = new ActionFormData()
            .title("§6" + island.name)
            .body(`§7--- Info de Isla ---\n\n` +
            `§7Plot: §f(${island.plot.plotX}, ${island.plot.plotZ})\n\n` +
            `§6Chunk central: §f${formatChunkCoord(center.chunkX, center.chunkZ)}\n` +
            `§6Bloque central: §f(${centerBlockX}, ${centerBlockZ})\n\n` +
            `§7Chunks: §f${island.unlockedCount}/${MAX_UNLOCKABLE_CHUNKS}\n` +
            `§7Miembros: §f${island.members.length}`);
        const actions = [];
        if (onManageIsland) {
            form.button("§aGestionar isla");
            actions.push(() => onManageIsland(player, island));
        }
        form.button("§3Ir a la isla");
        actions.push(() => player.teleport({ x: centerBlockX + 8, y: -50, z: centerBlockZ + 8 }, { dimension: world.getDimension("finearts:island_dimension") }));
        form.button("§6<- Volver");
        actions.push(onBack);
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            actions[res.selection]?.();
        });
    }
    /** Show detailed breakdown of all islands */
    showTotalIslandsDetail(player, onManageIsland) {
        const allPlots = getAllRegisteredPlots();
        if (allPlots.length === 0) {
            new ActionFormData()
                .title("§6Total de Islas")
                .body("§cNo hay islas registradas en el mundo.")
                .button("§6Volver")
                .show(player).then(() => this.showMainMenu(player, onManageIsland));
            return;
        }
        const islands = allPlots
            .map(plotInfo => ({
            plotInfo,
            island: Island.fromPlot({ plotX: plotInfo.plotX, plotZ: plotInfo.plotZ }),
        }))
            .filter((entry) => !!entry.island);
        const form = new ActionFormData()
            .title("§6Total de Islas")
            .body(`§7Total: §f${islands.length} §7islas registradas\n§7Selecciona una para ver detalles:`);
        for (const { plotInfo, island } of islands) {
            const playerEntry = getKnownPlayers().find(p => p.id === plotInfo.playerId);
            const playerName = playerEntry?.name ?? `§8${plotInfo.playerId.slice(0, 8)}`;
            const center = island.centerChunk;
            form.button(`${island.name}\n`);
            form.label(`◯ Player: §b${playerName}§r | ◯ Chunks: §b${island.unlockedCount}§r | ◯ Centro: §b${formatChunkCoord(center.chunkX, center.chunkZ)}§r`);
        }
        form.button("§6<- Volver");
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            if (res.selection < islands.length) {
                this.showIslandDetail(player, islands[res.selection].island, () => this.showTotalIslandsDetail(player, onManageIsland), onManageIsland);
                return;
            }
            this.showMainMenu(player, onManageIsland);
        });
    }
}
