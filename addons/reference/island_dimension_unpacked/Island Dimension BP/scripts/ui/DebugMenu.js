import { world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { Island, MAX_UNLOCKABLE_CHUNKS } from "../IslandManager/Island";
import { getKnownPlayers } from "../IslandManager/PlayerRegistry";
import { teleportToIslandDimension } from "../IslandManager/IslandTravel";
import { Database } from "../utils/DataBase";
import { uiColor, uiRaw, uiText, uiTr } from "./UITexts";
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
function islandCountLabel(count) {
    return uiTr(count === 1 ? "finearts_island_dimension.ui.island.debug_stats.island_singular" : "finearts_island_dimension.ui.island.debug_stats.island_plural");
}
function backButton() {
    return uiTr("finearts_island_dimension.ui.common.back");
}
export class DebugMenu {
    /** Show main debug menu when player uses stick */
    showMainMenu(player, onManageIsland) {
        const knownPlayers = getKnownPlayers();
        const totalIslands = getTotalIslandsCount();
        const form = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.debug_stats.title"))
            .body(uiRaw(uiText("§7"), uiTr("finearts_island_dimension.ui.island.debug_stats.total_registered_islands"), uiText(`: §f${totalIslands}\n§7`), uiTr("finearts_island_dimension.ui.island.debug_stats.known_players"), uiText(`: §f${knownPlayers.length}`)));
        form.button(uiTr("finearts_island_dimension.ui.island.debug_stats.view_players_and_islands"), "textures/ui/FriendsIcon.png");
        form.button(uiRaw(uiTr("finearts_island_dimension.ui.island.debug_stats.total_islands"), uiText(` (${totalIslands})`)), "textures/finearts/island_dimension/ui/islands_list.png");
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
                .title(uiTr("finearts_island_dimension.ui.island.debug_stats.players_and_islands"))
                .body(uiColor("§c", "finearts_island_dimension.ui.island.debug_stats.no_registered_players"))
                .button(backButton())
                .show(player).then(() => this.showMainMenu(player, onManageIsland));
            return;
        }
        const form = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.debug_stats.players_and_islands"))
            .body(uiRaw(uiText("§7"), uiTr("finearts_island_dimension.ui.island.debug_stats.registered_players"), uiText(`: §f${knownPlayers.length}\n§7`), uiTr("finearts_island_dimension.ui.island.debug_stats.select_player_to_view_islands")));
        for (const p of knownPlayers) {
            const islands = Island.allForPlayer(p.id);
            const islandCount = islands.length;
            const isOnline = world.getAllPlayers().some(op => op.id === p.id);
            form.button(uiRaw(uiText(p.name), uiText(" ("), uiTr(isOnline ? "finearts_island_dimension.ui.common.online" : "finearts_island_dimension.ui.common.offline"), uiText(") - "), uiText(`${islandCount} `), islandCountLabel(islandCount)));
        }
        form.button(backButton());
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
                .title(uiRaw(uiTr("finearts_island_dimension.ui.island.debug_stats.islands_of"), uiText(` ${targetPlayer.name}`)))
                .body(uiColor("§7", "finearts_island_dimension.ui.island.debug_stats.player_has_no_islands"))
                .button(backButton())
                .show(player).then(() => this.showPlayersList(player, onManageIsland));
            return;
        }
        const form = new ActionFormData()
            .title(uiRaw(uiTr("finearts_island_dimension.ui.island.debug_stats.islands_of"), uiText(` ${targetPlayer.name}`)))
            .body(uiRaw(uiText("§7"), uiTr("finearts_island_dimension.ui.island.debug_stats.islands"), uiText(`: §f${islands.length}\n§7`), uiTr("finearts_island_dimension.ui.island.debug_stats.select_island_to_view_details")));
        for (const island of islands) {
            const center = island.centerChunk;
            form.button(uiText(island.name), "textures/finearts/island_dimension/ui/islands_list.png");
            form.label(uiRaw(uiTr("finearts_island_dimension.ui.island.manage.plot"), uiText(`: §b(${island.plot.plotX}, ${island.plot.plotZ}) §r| `), uiTr("finearts_island_dimension.ui.island.manage.chunks"), uiText(`: §b${island.unlockedCount}/${MAX_UNLOCKABLE_CHUNKS} §r| `), uiTr("finearts_island_dimension.ui.island.debug_stats.center"), uiText(`: §b${formatChunkCoord(center.chunkX, center.chunkZ)}`)));
        }
        form.button(backButton());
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
            .title(uiText(island.name))
            .body(uiRaw(uiText("§7--- "), uiTr("finearts_island_dimension.ui.island.debug_stats.island_info"), uiText(" ---\n\n"), uiText("§7"), uiTr("finearts_island_dimension.ui.island.manage.plot"), uiText(`: §f(${island.plot.plotX}, ${island.plot.plotZ})\n\n`), uiText("§6"), uiTr("finearts_island_dimension.ui.island.debug_stats.central_chunk"), uiText(`: §f${formatChunkCoord(center.chunkX, center.chunkZ)}\n`), uiText("§6"), uiTr("finearts_island_dimension.ui.island.debug_stats.central_block"), uiText(`: §f(${centerBlockX}, ${centerBlockZ})\n\n`), uiText("§7"), uiTr("finearts_island_dimension.ui.island.manage.chunks"), uiText(`: §f${island.unlockedCount}/${MAX_UNLOCKABLE_CHUNKS}\n`), uiText("§7"), uiTr("finearts_island_dimension.ui.island.debug_stats.members"), uiText(`: §f${island.members.length}`)));
        const actions = [];
        if (onManageIsland) {
            form.button(uiTr("finearts_island_dimension.ui.island.debug_stats.manage_island"), "textures/ui/advanced_glyph_color.png");
            actions.push(() => onManageIsland(player, island));
        }
        form.button(uiTr("finearts_island_dimension.ui.island.debug_stats.go_to_island"), "textures/finearts/island_dimension/ui/islands_teleport.png");
        actions.push(() => teleportToIslandDimension(player, { x: centerBlockX + 8, y: -50, z: centerBlockZ + 8 }));
        form.button(backButton());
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
                .title(uiTr("finearts_island_dimension.ui.island.debug_stats.total_islands"))
                .body(uiColor("§c", "finearts_island_dimension.ui.island.debug_stats.no_world_islands"))
                .button(backButton())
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
            .title(uiTr("finearts_island_dimension.ui.island.debug_stats.total_islands"))
            .body(uiRaw(uiText("§7"), uiTr("finearts_island_dimension.ui.island.debug_stats.total"), uiText(`: §f${islands.length} §7`), islandCountLabel(islands.length), uiText("\n§7"), uiTr("finearts_island_dimension.ui.island.debug_stats.select_one_to_view_details")));
        for (const { plotInfo, island } of islands) {
            const playerEntry = getKnownPlayers().find(p => p.id === plotInfo.playerId);
            const playerName = playerEntry?.name ?? `§8${plotInfo.playerId.slice(0, 8)}`;
            const center = island.centerChunk;
            form.button(uiText(`${island.name}\n`), "textures/finearts/island_dimension/ui/islands_list.png");
            form.label(uiRaw(uiText("◯ "), uiTr("finearts_island_dimension.ui.common.player"), uiText(`: §b${playerName}§r | ◯ `), uiTr("finearts_island_dimension.ui.island.manage.chunks"), uiText(`: §b${island.unlockedCount}§r | ◯ `), uiTr("finearts_island_dimension.ui.island.debug_stats.center"), uiText(`: §b${formatChunkCoord(center.chunkX, center.chunkZ)}§r`)));
        }
        form.button(backButton());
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
