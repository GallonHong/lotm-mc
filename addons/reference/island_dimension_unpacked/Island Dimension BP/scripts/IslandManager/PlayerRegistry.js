import { ItemStack, system, world } from "@minecraft/server";
import { Database } from "../utils/DataBase";
import { ISLAND_ITEM } from "../CONFIG";
import { uiRaw, uiText, uiTr } from "../ui/UITexts";
const db = Database.getInstance();
const KNOWN_PLAYERS_KEY = "knownPlayers";
export function getKnownPlayers() {
    let players = [];
    db.getData(KNOWN_PLAYERS_KEY, (data) => {
        if (Array.isArray(data))
            players = data;
    });
    return players;
}
function upsertPlayer(entry) {
    const known = getKnownPlayers();
    const idx = known.findIndex((p) => p.id === entry.id);
    if (idx === -1) {
        db.saveData(KNOWN_PLAYERS_KEY, [...known, entry]);
        return true;
    }
    if (known[idx].name !== entry.name) {
        const updated = [...known];
        updated[idx] = entry;
        db.saveData(KNOWN_PLAYERS_KEY, updated);
    }
    return false;
}
function getInventoryContainer(player) {
    const inventory = player.getComponent("minecraft:inventory");
    return inventory?.container;
}
function giveIslandManagerItem(player) {
    const container = getInventoryContainer(player);
    const item = new ItemStack(ISLAND_ITEM, 1);
    if (!container) {
        player.dimension.spawnItem(item, player.location);
        return;
    }
    const leftover = container.addItem(item);
    if (leftover)
        player.dimension.spawnItem(leftover, player.location);
}
export function sendWelcomeMessage(player) {
    player.playSound("hud.bubble.pop");
    player.sendMessage(uiRaw(uiText("§6§l"), uiTr("finearts_island_dimension.ui.island.welcome.title"), uiText("§r\n"), uiText("§7"), uiTr("finearts_island_dimension.ui.island.welcome.body"), uiText("\n\n"), uiText("§a"), uiTr("finearts_island_dimension.ui.island.welcome.item_given"), uiText("\n"), uiText("§e"), uiTr("finearts_island_dimension.ui.island.welcome.use_item"), uiText("\n\n"), uiText("§6"), uiTr("finearts_island_dimension.ui.island.welcome.commands_title"), uiText("§r\n"), uiText("§e/fineislands:menu§r§7 - "), uiTr("finearts_island_dimension.ui.island.welcome.command.menu"), uiText("\n"), uiText("§e/fineislands:guide§r§7 - "), uiTr("finearts_island_dimension.ui.island.welcome.command.guide")));
}
function onboardNewPlayer(player) {
    giveIslandManagerItem(player);
    sendWelcomeMessage(player);
}
function registerOnlinePlayers() {
    for (const player of world.getAllPlayers()) {
        const isNewPlayer = upsertPlayer({ id: player.id, name: player.name });
        if (isNewPlayer)
            onboardNewPlayer(player);
    }
}
export function setupPlayerRegistry() {
    system.waitTicks(20).then(registerOnlinePlayers);
    world.afterEvents.playerJoin.subscribe(({ playerId, playerName }) => {
        system.waitTicks(200).then(() => {
            const player = world
                .getAllPlayers()
                .find((onlinePlayer) => onlinePlayer.id === playerId);
            if (!player)
                return;
            const isNewPlayer = upsertPlayer({ id: playerId, name: playerName });
            if (isNewPlayer)
                onboardNewPlayer(player);
        });
    });
}
