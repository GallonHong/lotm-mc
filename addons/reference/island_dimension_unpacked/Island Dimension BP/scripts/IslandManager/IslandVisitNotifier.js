import { system, world } from "@minecraft/server";
import { Island } from "./Island";
import { getKnownPlayers } from "./PlayerRegistry";
import { MSG_Creator } from "../utils/MSGcreator";
const ISLAND_DIM_ID = "finearts:island_dimension";
const CHECK_INTERVAL_TICKS = 10;
function plotKey(island) {
    return `${island.plot.plotX},${island.plot.plotZ}`;
}
function getOwnerNameParts(ownerId) {
    if (!ownerId)
        return new MSG_Creator().addText("finearts_island_dimension.ui.common.unknown").composite();
    const ownerName = world.getAllPlayers().find((player) => player.id === ownerId)?.name
        ?? getKnownPlayers().find((player) => player.id === ownerId)?.name;
    if (ownerName)
        return [{ text: ownerName }];
    return [
        ...new MSG_Creator().addText("finearts_island_dimension.ui.common.player").composite(),
        { text: ownerId.slice(0, 8) },
    ];
}
function notifyIslandVisit(player, island) {
    player.sendMessage({
        rawtext: [
            { text: "§6" },
            ...new MSG_Creator().addText("finearts_island_dimension.ui.island.visit.entered").composite(),
            { text: `§f${island.name}§6 ` },
            ...new MSG_Creator().addText("finearts_island_dimension.ui.common.by").composite(),
            { text: "§f" },
            ...getOwnerNameParts(island.ownerId),
            { text: "§6." },
        ],
    });
}
export class IslandVisitNotifier {
    constructor() {
        this.lastVisitStateByPlayer = new Map();
    }
    start() {
        if (this.intervalId !== undefined)
            return;
        this.intervalId = system.runInterval(() => this.tickPlayers(), CHECK_INTERVAL_TICKS);
    }
    stop() {
        if (this.intervalId === undefined)
            return;
        system.clearRun(this.intervalId);
        this.intervalId = undefined;
        this.lastVisitStateByPlayer.clear();
    }
    tickPlayers() {
        for (const player of world.getAllPlayers()) {
            if (player.dimension.id !== ISLAND_DIM_ID) {
                this.lastVisitStateByPlayer.delete(player.id);
                continue;
            }
            this.processPlayer(player);
        }
    }
    processPlayer(player) {
        const island = Island.atLocation(player.location.x, player.location.z);
        if (!island) {
            this.lastVisitStateByPlayer.delete(player.id);
            return;
        }
        const currentPlotKey = plotKey(island);
        const previous = this.lastVisitStateByPlayer.get(player.id);
        if (previous?.plotKey === currentPlotKey)
            return;
        this.lastVisitStateByPlayer.set(player.id, { plotKey: currentPlotKey });
        if (island.isOwner(player.id))
            return;
        notifyIslandVisit(player, island);
    }
}
const islandVisitNotifier = new IslandVisitNotifier();
export function setupIslandVisitNotifier() {
    islandVisitNotifier.start();
}
