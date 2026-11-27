import { system, world } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { Island, MAX_UNLOCKABLE_CHUNKS, } from "../IslandManager/Island";
import { formatExpansionCost, getExpansionCost, startAdminFreeIslandExpandSelection, startIslandExpandSelection, } from "../IslandManager/IslandExpansion";
import { IslandManager } from "../IslandManager/IslandManager";
import { canDimensionTeleport, ISLAND_DIM_ID, returnToSavedLocation, teleportToIslandDimension, } from "../IslandManager/IslandTravel";
import { getKnownPlayers } from "../IslandManager/PlayerRegistry";
import { requestTerrainRescanAfterArrival } from "../TerrainGenerate/TerrainManager";
import { ISLAND_TERRAIN_PRESETS } from "../TerrainGenerate/TerrainsTypes";
import { DebugMenu } from "./DebugMenu";
import { GuideMenu } from "./GuideMenu";
import { uiColor, uiMsg, uiRaw, uiText, uiTr } from "./UITexts";
const CHUNK_SIZE = 16;
const PLOT_SIZE_CHUNKS = 9;
const PLOT_CENTER_OFFSET = Math.floor(PLOT_SIZE_CHUNKS / 2);
const ISLAND_SURFACE_Y = -53; // OCEAN_TOP_Y + 2
const VISITOR_PERMISSION_LABELS = [
    {
        key: "pvp",
        labelKey: "finearts_island_dimension.ui.island.permissions.pvp",
        descKey: "finearts_island_dimension.ui.island.permissions.desc.pvp",
    },
    {
        key: "hitEntities",
        labelKey: "finearts_island_dimension.ui.island.permissions.hit_entities",
        descKey: "finearts_island_dimension.ui.island.permissions.desc.hit_entities",
    },
    {
        key: "interactEntities",
        labelKey: "finearts_island_dimension.ui.island.permissions.interact_entities",
        descKey: "finearts_island_dimension.ui.island.permissions.desc.interact_entities",
    },
    {
        key: "openContainers",
        labelKey: "finearts_island_dimension.ui.island.permissions.open_containers",
        descKey: "finearts_island_dimension.ui.island.permissions.desc.open_containers",
    },
    {
        key: "interactBlocks",
        labelKey: "finearts_island_dimension.ui.island.permissions.interact_blocks",
        descKey: "finearts_island_dimension.ui.island.permissions.desc.interact_blocks",
    },
    {
        key: "useItems",
        labelKey: "finearts_island_dimension.ui.island.permissions.use_items",
        descKey: "finearts_island_dimension.ui.island.permissions.desc.use_items",
    },
];
function islandPos(island, yOffset = 0) {
    const cx = island.plot.plotX * PLOT_SIZE_CHUNKS + PLOT_CENTER_OFFSET;
    const cz = island.plot.plotZ * PLOT_SIZE_CHUNKS + PLOT_CENTER_OFFSET;
    return {
        x: cx * CHUNK_SIZE + 8,
        y: ISLAND_SURFACE_Y + yOffset,
        z: cz * CHUNK_SIZE + 8,
    };
}
function islandTeleportPos(island) {
    return island.teleportPoint ?? islandPos(island);
}
function isPointInChunk(point, chunk) {
    return (Math.floor(point.x / CHUNK_SIZE) === chunk.chunkX &&
        Math.floor(point.z / CHUNK_SIZE) === chunk.chunkZ);
}
function teleportToIsland(player, island) {
    teleportToIslandDimension(player, islandTeleportPos(island));
}
function withOnlineStatusLabel(entry) {
    const isOnline = world
        .getAllPlayers()
        .some((player) => player.id === entry.id);
    return uiRaw(uiText(entry.name), uiText(" ("), uiTr(isOnline
        ? "finearts_island_dimension.ui.common.online"
        : "finearts_island_dimension.ui.common.offline"), uiText(")"));
}
function uniquePlayersById(players) {
    const unique = new Map();
    for (const player of players)
        unique.set(player.id, player);
    return [...unique.values()];
}
function findPlayerByName(candidates, search) {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch)
        return undefined;
    const exactMatch = candidates.find((player) => player.name.toLowerCase() === normalizedSearch);
    if (exactMatch)
        return exactMatch;
    const partialMatches = candidates.filter((player) => player.name.toLowerCase().includes(normalizedSearch));
    return partialMatches.length === 1 ? partialMatches[0] : undefined;
}
function getAddMemberCandidates(player, island) {
    const memberIds = new Set(island.members.map((member) => member.id));
    const onlinePlayers = world
        .getAllPlayers()
        .map((online) => ({ id: online.id, name: online.name }));
    return uniquePlayersById([...onlinePlayers, ...getKnownPlayers()])
        .filter((candidate) => candidate.id !== player.id &&
        !memberIds.has(candidate.id) &&
        !island.isOwner(candidate.id))
        .sort((a, b) => a.name.localeCompare(b.name));
}
function resolveAddMemberTarget(candidates, formValues) {
    const search = String(formValues[0] ?? "").trim();
    if (search.length > 0)
        return findPlayerByName(candidates, search);
    const selectedIndex = Number(formValues[1] ?? 0);
    return candidates[selectedIndex];
}
function unlockRect(island, w, h) {
    const cx = island.plot.plotX * PLOT_SIZE_CHUNKS + PLOT_CENTER_OFFSET;
    const cz = island.plot.plotZ * PLOT_SIZE_CHUNKS + PLOT_CENTER_OFFSET;
    const startX = cx - Math.floor(w / 2);
    const startZ = cz - Math.floor(h / 2);
    for (let dx = 0; dx < w; dx++)
        for (let dz = 0; dz < h; dz++)
            island.unlockChunk({ chunkX: startX + dx, chunkZ: startZ + dz });
}
/** Teleports the player above a new island with slow falling. */
export function spawnOnNewIsland(player, island, yOffset = 30) {
    island.ensureReturnPortal();
    const spawnLocation = islandPos(island, yOffset);
    spawnLocation.x += 1;
    if (!teleportToIslandDimension(player, spawnLocation))
        return false;
    requestTerrainRescanAfterArrival(player);
    player.addEffect("slow_falling", 150, { amplifier: 0, showParticles: false });
    return true;
}
function allocationFailure(player, error) {
    const code = error instanceof Error && "code" in error
        ? String(error.code)
        : "unknown";
    player.sendMessage(uiRaw(uiText("§c"), uiTr("finearts_island_dimension.ui.island.create.failed"), uiText(` (${code})`)));
}
export class UIIslandManager {
    // ─── Menú principal ───────────────────────────────────────────────────────
    mainMenu(player) {
        const myIslands = Island.allForPlayer(player.id);
        const friendIslands = Island.memberIslands(player.id);
        const isAdmin = IslandManager.getInstance().isPlayerAdmin(player);
        if (myIslands.length === 0 &&
            friendIslands.length === 0 &&
            !isAdmin &&
            player.dimension.id !== ISLAND_DIM_ID) {
            this.createIslandMenu(player);
            return;
        }
        // Si solo tiene 1 isla y ninguna de amigo, va directo a gestionarla
        if (myIslands.length === 1 && friendIslands.length === 0 && !isAdmin) {
            this.islandManageMenu(player, myIslands[0]);
            return;
        }
        //TITULO
        const form = new ActionFormData().title(uiTr("finearts_island_dimension.ui.island.main.title"));
        const actions = [];
        if (isAdmin && player.dimension.id === ISLAND_DIM_ID) {
            form.button(uiTr("finearts_island_dimension.ui.island.action.return_overworld"), "textures/ui/world_glyph_color.png");
            // form.label(uiColor("§7", "finearts_island_dimension.ui.island.main.desc.return_overworld"));
            actions.push(() => {
                const hadSavedLocation = returnToSavedLocation(player);
                if (hadSavedLocation === undefined)
                    return;
                player.sendMessage(uiColor(hadSavedLocation ? "§a" : "§e", hadSavedLocation
                    ? "finearts_island_dimension.ui.island.returned_to_overworld"
                    : "finearts_island_dimension.ui.island.returned_to_spawn"));
            });
        }
        // Botón de acceso rápido si el jugador está parado en una isla gestionable
        const { x, z } = player.location;
        const currentIsland = Island.atLocation(x, z);
        const allManageable = [...myIslands, ...friendIslands];
        const currentManageable = currentIsland
            ? allManageable.find((i) => i.plot.plotX === currentIsland.plot.plotX &&
                i.plot.plotZ === currentIsland.plot.plotZ)
            : undefined;
        if (currentManageable) {
            //form.label(uiColor("§7", "finearts_island_dimension.ui.island.main.desc.manage_current"));
            form.button(uiRaw(uiColor("§l§o", `[${currentManageable.name} ] \n§r`), uiTr("finearts_island_dimension.ui.island.main.manage_current")), "textures/finearts/island_dimension/ui/presets_icons/empty.png");
            actions.push(() => this.islandManageMenu(player, currentManageable));
        }
        else if (isAdmin && currentIsland && !currentIsland.isOwner(player.id)) {
            //form.label(uiColor("§7", "finearts_island_dimension.ui.island.main.desc.admin_manage_current"));
            form.button(uiRaw(uiColor("§l§o", `[${currentIsland.name} ] \n§r`), uiTr("finearts_island_dimension.ui.island.main.admin_manage_current")), "textures/ui/advanced_glyph_color.png");
            actions.push(() => this.islandManageMenu(player, currentIsland));
        }
        if (myIslands.length === 0) {
            form.button(uiTr("finearts_island_dimension.ui.island.main.create"), "textures/finearts/island_dimension/ui/islands_create.png");
            form.label(uiColor("§7", "finearts_island_dimension.ui.island.main.desc.create"));
            actions.push(() => this.createIslandMenu(player));
            form.button(uiTr("finearts_island_dimension.ui.island.main.friend_islands"), "textures/ui/friendsbutton/navbar-friends-icon.png");
            // form.label(uiColor("§7", "finearts_island_dimension.ui.island.main.desc.friend_islands"));
            actions.push(() => this.friendIslandsMenu(player, friendIslands));
        }
        else if (myIslands.length === 1) {
            form.button(myIslands[0].name, "textures/finearts/island_dimension/ui/presets_icons/empty.png");
            //form.label(uiColor("§7", "finearts_island_dimension.ui.island.main.desc.single_island"));
            actions.push(() => this.islandManageMenu(player, myIslands[0]));
        }
        else {
            form.button(uiRaw(uiTr("finearts_island_dimension.ui.island.main.my_islands"), uiText(` (${myIslands.length})`)), "textures/finearts/island_dimension/ui/islands_list.png");
            //form.label(uiColor("§7", "finearts_island_dimension.ui.island.main.desc.my_islands"));
            actions.push(() => this.islandsListMenu(player, myIslands));
        }
        if (friendIslands.length > 0) {
            form.button(uiRaw(uiTr("finearts_island_dimension.ui.island.main.friend_islands"), uiText(` (${friendIslands.length})`)), "textures/ui/friendsbutton/navbar-friends-icon.png");
            // form.label(uiColor("§7", "finearts_island_dimension.ui.island.main.desc.friend_islands"));
            actions.push(() => this.friendIslandsMenu(player, friendIslands));
        }
        if (isAdmin) {
            form.label(uiRaw(uiText("§7"), uiTr("finearts_island_dimension.ui.island.main.admin_tools")));
            form.button(uiTr("finearts_island_dimension.ui.island.main.admin_menu"), "textures/ui/advanced_glyph_color.png");
            form.label(uiColor("§7", "finearts_island_dimension.ui.island.main.desc.admin_menu"));
            actions.push(() => this.debugIslandMenu(player));
        }
        form.button(uiTr("finearts_island_dimension.ui.island.action.guide"), "textures/items/book_written.png");
        form.label(uiColor("§7", "finearts_island_dimension.ui.island.main.desc.guide"));
        actions.push(() => new GuideMenu().show(player, () => this.mainMenu(player)));
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            actions[res.selection]?.();
        });
    }
    // ─── Crear isla ───────────────────────────────────────────────────────────
    createIslandMenu(player) {
        const form = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.create.title"))
            .body(uiRaw(uiText("§7"), uiTr("finearts_island_dimension.ui.island.create.no_island"), uiText("\n"), uiTr("finearts_island_dimension.ui.island.create.choose_type")));
        for (const preset of ISLAND_TERRAIN_PRESETS) {
            form.button(preset.label, preset.image ?? undefined);
        }
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            const selectedPreset = ISLAND_TERRAIN_PRESETS[res.selection];
            if (!selectedPreset)
                return;
            if (!canDimensionTeleport(player))
                return;
            let island;
            try {
                island = Island.assignEntry({ id: player.id, name: player.name }, selectedPreset.id);
            }
            catch (error) {
                allocationFailure(player, error);
                return;
            }
            if (!spawnOnNewIsland(player, island))
                return;
            player.sendMessage(uiRaw(uiText("§a"), uiTr("finearts_island_dimension.ui.island.create.created_prefix"), uiText(" ("), selectedPreset.label, uiText("). "), uiTr("finearts_island_dimension.ui.island.create.generating_terrain")));
            system.waitTicks(40).then(() => {
                island.unlockChunk(island.centerChunk);
                player.sendMessage(uiColor("§a", "finearts_island_dimension.ui.island.create.ready_name_prompt"));
                this.renameIslandMenu(player, island);
            });
        });
    }
    // ─── Gestión de una isla ──────────────────────────────────────────────────
    islandManageMenu(player, island) {
        const isOwner = island.isOwner(player.id);
        const isAdmin = IslandManager.getInstance().isPlayerAdmin(player);
        const canManageIsland = isOwner || isAdmin;
        const totalChunks = MAX_UNLOCKABLE_CHUNKS;
        const form = new ActionFormData()
            .title(uiColor("§l", island.name))
            .body(uiRaw(uiText("§7"), uiTr("finearts_island_dimension.ui.island.manage.plot"), uiText(`:§e (${island.plot.plotX}, ${island.plot.plotZ}) `), uiText("§7"), uiTr("finearts_island_dimension.ui.island.manage.chunks"), uiText(`:§e ${island.unlockedCount}§f/${totalChunks}\n`), uiText("§7"), uiTr("finearts_island_dimension.ui.island.manage.role"), uiText(":§e "), uiTr(isOwner
            ? "finearts_island_dimension.ui.island.role.owner"
            : isAdmin
                ? "finearts_island_dimension.ui.island.role.admin"
                : "finearts_island_dimension.ui.island.role.member")));
        const actions = [];
        if (isAdmin && player.dimension.id === ISLAND_DIM_ID) {
            form.button(uiTr("finearts_island_dimension.ui.island.action.return_overworld"), "textures/ui/world_glyph_color.png");
            //form.label(uiColor("§7", "finearts_island_dimension.ui.island.action.desc.return_overworld"));
            actions.push(() => {
                const hadSavedLocation = returnToSavedLocation(player);
                if (hadSavedLocation === undefined)
                    return;
                player.sendMessage(uiColor(hadSavedLocation ? "§a" : "§e", hadSavedLocation
                    ? "finearts_island_dimension.ui.island.returned_to_overworld"
                    : "finearts_island_dimension.ui.island.returned_to_spawn"));
            });
        }
        if (isAdmin) {
            form.button(uiTr("finearts_island_dimension.ui.island.action.go_to_island"), "textures/finearts/island_dimension/ui/islands_teleport.png");
            //form.label(uiColor("§7", "finearts_island_dimension.ui.island.action.desc.go_to_island"));
            actions.push(() => teleportToIsland(player, island));
        }
        if (canManageIsland) {
            form.button(uiTr("finearts_island_dimension.ui.island.action.manage_members"), "textures/finearts/island_dimension/ui/islands_manage_members.png");
            form.label(uiColor("§7§o", "finearts_island_dimension.ui.island.action.desc.manage_members"));
            actions.push(() => this.membersMenu(player, island));
            form.button(uiTr("finearts_island_dimension.ui.island.action.visitor_permissions"), "textures/ui/lock_color.png");
            form.label(uiColor("§7§o", "finearts_island_dimension.ui.island.action.desc.visitor_permissions"));
            actions.push(() => this.visitorPermissionsMenu(player, island));
            const nextExpansionCost = getExpansionCost(island.unlockedCount + 1);
            form.button(uiMsg("finearts_island_dimension.ui.island.action.expand_island"), "textures/finearts/island_dimension/ui/islands_expand.png");
            form.label(uiRaw(uiText("§7§o"), uiColor("§e", "finearts_island_dimension.ui.island.manage.expansion_price"), formatExpansionCost(nextExpansionCost), uiText("\n§7"), uiTr("finearts_island_dimension.ui.island.action.desc.expand_island")));
            actions.push(() => startIslandExpandSelection(player, island));
            form.button(uiTr("finearts_island_dimension.ui.island.action.select_tp_point"), "textures/finearts/island_dimension/ui/islands_tp_point.png");
            form.label(uiColor("§7§o", "finearts_island_dimension.ui.island.action.desc.select_tp_point"));
            actions.push(() => this.setIslandTeleportPoint(player, island));
            form.button(uiTr("finearts_island_dimension.ui.island.action.rename_island"), "textures/finearts/island_dimension/ui/islands_rename.png");
            form.label(uiColor("§7§o", "finearts_island_dimension.ui.island.action.desc.rename_island"));
            actions.push(() => this.renameIslandMenu(player, island));
            // Solo disponible cuando el jugador está en la isla (chunks cargados)
            const { x, z } = player.location;
            const here = Island.atLocation(x, z);
            const onThisIsland = here?.plot.plotX === island.plot.plotX &&
                here?.plot.plotZ === island.plot.plotZ;
            if (isAdmin && onThisIsland) {
                form.button(uiTr("finearts_island_dimension.ui.island.action.delete_island"), "textures/finearts/island_dimension/ui/islands_delete.png");
                form.label(uiColor("§7", "finearts_island_dimension.ui.island.action.desc.delete_island"));
                actions.push(() => this.deleteIslandConfirmMenu(player, island));
            }
        }
        form.button(uiTr("finearts_island_dimension.ui.island.action.guide"), "textures/items/book_written.png");
        form.label(uiColor("§7", "finearts_island_dimension.ui.island.action.desc.guide"));
        actions.push(() => new GuideMenu().show(player, () => this.islandManageMenu(player, island)));
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            actions[res.selection]?.();
        });
    }
    setIslandTeleportPoint(player, island) {
        if (player.dimension.id !== ISLAND_DIM_ID) {
            player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.tp_point.must_be_in_island_dimension"));
            this.islandManageMenu(player, island);
            return;
        }
        const here = Island.atLocation(player.location.x, player.location.z);
        const onThisIsland = here?.plot.plotX === island.plot.plotX &&
            here?.plot.plotZ === island.plot.plotZ;
        if (!onThisIsland) {
            player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.tp_point.must_stand_on_island"));
            this.islandManageMenu(player, island);
            return;
        }
        const chunk = {
            chunkX: Math.floor(player.location.x / CHUNK_SIZE),
            chunkZ: Math.floor(player.location.z / CHUNK_SIZE),
        };
        if (!island.isChunkUnlocked(chunk)) {
            player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.tp_point.must_be_unlocked_chunk"));
            this.islandManageMenu(player, island);
            return;
        }
        island.setTeleportPoint({
            x: player.location.x,
            y: player.location.y,
            z: player.location.z,
        });
        player.sendMessage(uiColor("§a", "finearts_island_dimension.ui.island.tp_point.updated"));
        this.islandManageMenu(player, island);
    }
    visitorPermissionsMenu(player, island) {
        const permissions = island.visitorPermissions;
        const form = new ModalFormData().title(uiTr("finearts_island_dimension.ui.island.visitor_permissions.title"));
        for (const permission of VISITOR_PERMISSION_LABELS) {
            form.toggle(uiRaw(uiText("§l"), uiTr(permission.labelKey), uiText("\n§r§o§6"), uiTr(permission.descKey), uiText("§r")), { defaultValue: permissions[permission.key] });
        }
        form.show(player).then((res) => {
            if (res.canceled || !res.formValues) {
                this.islandManageMenu(player, island);
                return;
            }
            for (let i = 0; i < VISITOR_PERMISSION_LABELS.length; i++) {
                const permission = VISITOR_PERMISSION_LABELS[i];
                const enabled = res.formValues[i] === true;
                if (permissions[permission.key] !== enabled) {
                    island.setVisitorPermission(permission.key, enabled);
                }
            }
            player.sendMessage(uiColor("§a", "finearts_island_dimension.ui.island.visitor_permissions.updated"));
            this.islandManageMenu(player, island);
        });
    }
    // ─── Lista de islas propias ───────────────────────────────────────────────
    islandsListMenu(player, islands) {
        const form = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.main.my_islands"))
            .body(uiRaw(uiText("§7"), uiTr("finearts_island_dimension.ui.island.list.islands"), uiText(`: §f${islands.length}\n§7`), uiTr("finearts_island_dimension.ui.island.list.select_manage")));
        for (const island of islands) {
            form.button(`${island.name} (${island.plot.plotX}, ${island.plot.plotZ})`);
        }
        form.button(uiTr("finearts_island_dimension.ui.common.back"));
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            if (res.selection < islands.length)
                this.islandsListIslandActionsMenu(player, islands, res.selection);
            else
                this.mainMenu(player);
        });
    }
    islandsListIslandActionsMenu(player, islands, selectedIndex) {
        const island = islands[selectedIndex];
        const form = new ActionFormData()
            .title(uiText(island.name))
            .body(uiColor("§7", "finearts_island_dimension.ui.island.actions.body"))
            .button(uiMsg("finearts_island_dimension.ui.island.action.manage_island"), "textures/ui/advanced_glyph_color.png");
        if (IslandManager.getInstance().isPlayerAdmin(player)) {
            form.button(uiMsg("finearts_island_dimension.ui.island.action.go_to_island"), "textures/finearts/island_dimension/ui/islands_teleport.png");
        }
        form.button(uiTr("finearts_island_dimension.ui.common.back"));
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            if (res.selection === 0) {
                this.islandManageMenu(player, island);
                return;
            }
            if (IslandManager.getInstance().isPlayerAdmin(player) &&
                res.selection === 1) {
                teleportToIsland(player, island);
                return;
            }
            this.islandsListMenu(player, islands);
        });
    }
    // ─── Islas de amigos ──────────────────────────────────────────────────────
    friendIslandsMenu(player, islands) {
        const isAdmin = IslandManager.getInstance().isPlayerAdmin(player);
        const form = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.friends.title"))
            .body(uiRaw(uiText("§7"), uiTr("finearts_island_dimension.ui.island.list.islands"), uiText(`: §f${islands.length}\n§7`), uiTr(isAdmin
            ? "finearts_island_dimension.ui.island.friends.select_visit"
            : "finearts_island_dimension.ui.island.friends.details")));
        for (const island of islands) {
            const ownerName = world.getAllPlayers().find((p) => p.id === island.ownerId)?.name ??
                `[${(island.ownerId ?? "?").slice(0, 8)}]`;
            const location = island.teleportPoint ?? islandTeleportPos(island);
            form.button(uiRaw(uiText(`${island.name}\n`), uiTr("finearts_island_dimension.ui.common.by"), uiText(` ${ownerName}\n§7Location: ${location.x}, ${location.y}, ${location.z}`)));
        }
        form.button(uiTr("finearts_island_dimension.ui.common.back"));
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            if (res.selection < islands.length) {
                if (isAdmin)
                    teleportToIsland(player, islands[res.selection]);
                return;
            }
            this.mainMenu(player);
        });
    }
    // ─── Renombrar isla ───────────────────────────────────────────────────────
    renameIslandMenu(player, island) {
        new ModalFormData()
            .title(uiTr("finearts_island_dimension.ui.island.rename.title"))
            .textField(uiColor("§7", "finearts_island_dimension.ui.island.rename.new_name"), uiMsg("finearts_island_dimension.ui.island.rename.placeholder"), { defaultValue: island.name })
            .show(player)
            .then((res) => {
            if (res.canceled || !res.formValues)
                return;
            const newName = res.formValues[0].trim();
            if (newName.length > 0) {
                island.setName(newName);
                player.sendMessage(uiRaw(uiText("§a"), uiTr("finearts_island_dimension.ui.island.rename.renamed"), uiText(` §f${newName}`)));
            }
            this.islandManageMenu(player, island);
        });
    }
    // ─── Eliminar isla ────────────────────────────────────────────────────────
    deleteIslandConfirmMenu(player, island) {
        new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.delete.title"))
            .body(uiRaw(uiText("§7"), uiTr("finearts_island_dimension.ui.island.delete.confirm_prefix"), uiText(` §f${island.name}§7?\n\n§c`), uiTr("finearts_island_dimension.ui.island.delete.irreversible")))
            .button(uiTr("finearts_island_dimension.ui.island.delete.confirm_button"))
            .button(uiTr("finearts_island_dimension.ui.common.cancel"))
            .show(player)
            .then((res) => {
            if (res.canceled || res.selection !== 0) {
                this.islandManageMenu(player, island);
                return;
            }
            island.delete();
            player.sendMessage(uiRaw(uiText("§c"), uiTr("finearts_island_dimension.ui.island.delete.deleted_prefix"), uiText(` §f${island.name}§c `), uiTr("finearts_island_dimension.ui.island.delete.deleted_suffix")));
            this.mainMenu(player);
        });
    }
    // ─── Gestión de miembros ──────────────────────────────────────────────────
    membersMenu(player, island) {
        const members = island.members;
        const isOwner = island.isOwner(player.id);
        const membersText = members.length > 0
            ? uiText(members.map((m) => m.name).join("§7, "))
            : uiRaw(uiText("§8"), uiTr("finearts_island_dimension.ui.common.none"));
        const form = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.members.title"))
            .body(uiRaw(uiText("§7"), uiTr("finearts_island_dimension.ui.island.members.current"), uiText(":\n"), membersText))
            .button(uiTr("finearts_island_dimension.ui.island.members.add"));
        if (isOwner && members.length > 0)
            form.button(uiTr("finearts_island_dimension.ui.island.members.remove"));
        form.button(uiTr("finearts_island_dimension.ui.common.back"));
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            if (res.selection === 0) {
                this.addMemberMenu(player, island);
            }
            else if (isOwner && members.length > 0 && res.selection === 1) {
                this.removeMemberMenu(player, island);
            }
            else {
                this.islandManageMenu(player, island);
            }
        });
    }
    addMemberMenu(player, island) {
        const candidates = getAddMemberCandidates(player, island);
        if (candidates.length === 0) {
            new ModalFormData()
                .title(uiTr("finearts_island_dimension.ui.island.members.add_title"))
                .textField(uiColor("§7", "finearts_island_dimension.ui.island.members.player_name"), uiMsg("finearts_island_dimension.ui.island.members.online_or_known_placeholder"))
                .submitButton(uiTr("finearts_island_dimension.ui.common.back"))
                .show(player)
                .then(() => this.membersMenu(player, island));
            return;
        }
        new ModalFormData()
            .title(uiTr("finearts_island_dimension.ui.island.members.add_title"))
            .textField(uiColor("§7", "finearts_island_dimension.ui.island.members.search_label"), uiMsg("finearts_island_dimension.ui.island.members.search_placeholder"))
            .dropdown(uiColor("§7", "finearts_island_dimension.ui.island.members.select_player"), candidates.map(withOnlineStatusLabel), { defaultValueIndex: 0 })
            .submitButton(uiTr("finearts_island_dimension.ui.island.members.add"))
            .show(player)
            .then((res) => {
            if (res.canceled || !res.formValues) {
                this.membersMenu(player, island);
                return;
            }
            const target = resolveAddMemberTarget(candidates, res.formValues);
            if (!target) {
                player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.members.no_unique_player"));
                this.addMemberMenu(player, island);
                return;
            }
            island.addMember(target);
            player.sendMessage(uiRaw(uiText(`§a${target.name} §7`), uiTr("finearts_island_dimension.ui.island.members.added_to"), uiText(` §f${island.name}§7.`)));
            const online = world.getAllPlayers().find((p) => p.id === target.id);
            online?.sendMessage(uiRaw(uiText("§a"), uiTr("finearts_island_dimension.ui.island.members.you_were_added"), uiText(` §f${island.name}§a (`), uiTr("finearts_island_dimension.ui.common.by"), uiText(` §f${player.name}§a).`)));
            this.membersMenu(player, island);
        });
    }
    removeMemberMenu(player, island) {
        const members = [...island.members].sort((a, b) => a.name.localeCompare(b.name));
        if (members.length === 0) {
            player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.members.none_to_remove"));
            this.membersMenu(player, island);
            return;
        }
        new ModalFormData()
            .title(uiTr("finearts_island_dimension.ui.island.members.remove_title"))
            .dropdown(uiColor("§7", "finearts_island_dimension.ui.island.members.select_remove"), members.map(withOnlineStatusLabel), { defaultValueIndex: 0 })
            .submitButton(uiTr("finearts_island_dimension.ui.island.members.remove"))
            .show(player)
            .then((res) => {
            if (res.canceled || !res.formValues) {
                this.membersMenu(player, island);
                return;
            }
            const selectedIndex = Number(res.formValues[0] ?? 0);
            const removed = members[selectedIndex];
            if (!removed) {
                this.membersMenu(player, island);
                return;
            }
            island.removeMember(removed.id);
            player.sendMessage(uiRaw(uiText(`§c${removed.name} §7`), uiTr("finearts_island_dimension.ui.island.members.removed"), uiText(".")));
            this.membersMenu(player, island);
        });
    }
    // ─── Menú de debug ────────────────────────────────────────────────────────
    debugIslandMenu(player) {
        if (!IslandManager.getInstance().isPlayerAdmin(player)) {
            player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.debug.no_permission"));
            return;
        }
        new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.debug.title"))
            .button(uiTr("finearts_island_dimension.ui.island.main.admin_stats"), "textures/ui/achievements_pause_menu_icon.png")
            .label(uiColor("§7", "finearts_island_dimension.ui.island.debug.desc.admin_stats"))
            .button(uiTr("finearts_island_dimension.ui.island.debug.create_new"))
            .label(uiColor("§7", "finearts_island_dimension.ui.island.debug.desc.create_new"))
            .button(uiTr("finearts_island_dimension.ui.island.debug.generate_for_other"))
            .label(uiColor("§7", "finearts_island_dimension.ui.island.debug.desc.generate_for_other"))
            .button(uiTr("finearts_island_dimension.ui.island.debug.admin_add_chunk"))
            .label(uiColor("§7", "finearts_island_dimension.ui.island.debug.desc.admin_add_chunk"))
            .button(uiTr("finearts_island_dimension.ui.island.debug.admin_delete_chunk"))
            .label(uiColor("§7", "finearts_island_dimension.ui.island.debug.desc.admin_delete_chunk"))
            .button(uiTr("finearts_island_dimension.ui.island.debug.delete_player_island"))
            .label(uiColor("§7", "finearts_island_dimension.ui.island.debug.desc.delete_player_island"))
            .show(player)
            .then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            switch (res.selection) {
                case 0:
                    new DebugMenu().showMainMenu(player, (admin, island) => this.islandManageMenu(admin, island));
                    break;
                case 1:
                    this.debugCreateNewIslandSizeMenu(player);
                    break;
                case 2:
                    this.debugSelectIslandTemplate(player, (presetId) => {
                        this.debugAssignToOtherMenu(player, presetId);
                    });
                    break;
                case 3:
                    this.debugStartFreeChunkAdd(player);
                    break;
                case 4:
                    this.debugDeleteCurrentChunk(player);
                    break;
                case 5:
                    this.debugDeleteIslandMenu(player);
                    break;
            }
        });
    }
    debugCreateNewIslandSizeMenu(player) {
        const sizes = [
            {
                label: uiTr("finearts_island_dimension.ui.island.debug.size_1x1"),
                width: 1,
                height: 1,
            },
            {
                label: uiTr("finearts_island_dimension.ui.island.debug.size_1x2"),
                width: 1,
                height: 2,
            },
            {
                label: uiTr("finearts_island_dimension.ui.island.debug.size_2x2"),
                width: 2,
                height: 2,
            },
            {
                label: uiTr("finearts_island_dimension.ui.island.debug.size_4x4"),
                width: 4,
                height: 4,
            },
        ];
        const form = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.debug.create_new_title"))
            .body(uiColor("§7", "finearts_island_dimension.ui.island.debug.choose_size"));
        for (const size of sizes)
            form.button(size.label);
        form.button(uiTr("finearts_island_dimension.ui.common.back"));
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            const size = sizes[res.selection];
            if (!size) {
                this.debugIslandMenu(player);
                return;
            }
            this.debugSelectIslandTemplate(player, (presetId, presetLabel) => {
                if (!canDimensionTeleport(player))
                    return;
                let island;
                try {
                    island = Island.createNew(player, presetId);
                }
                catch (error) {
                    allocationFailure(player, error);
                    return;
                }
                if (!spawnOnNewIsland(player, island))
                    return;
                player.sendMessage(uiRaw(uiText("§a"), uiTr("finearts_island_dimension.ui.island.debug.new_island"), uiText(` ${size.width}×${size.height} `), uiTr("finearts_island_dimension.ui.island.debug.chunks"), uiText(` §f${island.name}§a (`), presetLabel, uiText("). "), uiTr("finearts_island_dimension.ui.island.create.generating")));
                system
                    .waitTicks(40)
                    .then(() => unlockRect(island, size.width, size.height));
            });
        });
    }
    debugStartFreeChunkAdd(player) {
        if (player.dimension.id !== ISLAND_DIM_ID) {
            player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.debug.add_chunk.must_be_in_dimension"));
            return;
        }
        const island = Island.atLocation(player.location.x, player.location.z);
        if (!island) {
            player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.debug.no_assigned_island"));
            return;
        }
        startAdminFreeIslandExpandSelection(player, island);
    }
    debugDeleteCurrentChunk(player) {
        if (player.dimension.id !== ISLAND_DIM_ID) {
            player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.debug.delete_chunk.must_be_in_dimension"));
            return;
        }
        const island = Island.atLocation(player.location.x, player.location.z);
        if (!island) {
            player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.debug.no_assigned_island"));
            return;
        }
        const chunk = {
            chunkX: Math.floor(player.location.x / CHUNK_SIZE),
            chunkZ: Math.floor(player.location.z / CHUNK_SIZE),
        };
        if (!island.isChunkUnlocked(chunk)) {
            player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.debug.chunk_not_unlocked"));
            return;
        }
        if (island.unlockedCount <= 1) {
            const islandName = island.name;
            island.delete();
            player.sendMessage(uiRaw(uiText("§c"), uiTr("finearts_island_dimension.ui.island.debug.only_chunk_deleted_prefix"), uiText(` §f${islandName}§c `), uiTr("finearts_island_dimension.ui.island.delete.deleted_suffix")));
            this.mainMenu(player);
            return;
        }
        const teleportPoint = island.teleportPoint;
        const shouldResetTeleportPoint = teleportPoint
            ? isPointInChunk(teleportPoint, chunk)
            : false;
        if (island.removeUnlockedChunk(chunk)) {
            if (shouldResetTeleportPoint) {
                island.clearTeleportPoint();
                player.sendMessage(uiColor("§e", "finearts_island_dimension.ui.island.debug.tp_point_reset_after_chunk_delete"));
            }
            player.sendMessage(uiRaw(uiText("§c"), uiTr("finearts_island_dimension.ui.island.debug.chunk_deleted_as_ocean"), uiText(`: §f(${chunk.chunkX}, ${chunk.chunkZ})`)));
            return;
        }
        player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.debug.chunk_delete_failed"));
    }
    debugDeleteIslandMenu(player) {
        const others = world.getAllPlayers().filter((p) => p.id !== player.id);
        if (others.length === 0) {
            player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.debug.no_other_players_online"));
            return;
        }
        const form = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.debug.delete_player_island_title"))
            .body(uiColor("§7", "finearts_island_dimension.ui.island.debug.select_player"));
        for (const p of others)
            form.button(p.name);
        form.button(uiTr("finearts_island_dimension.ui.common.back"));
        form.show(player).then((res) => {
            if (res.canceled ||
                res.selection === undefined ||
                res.selection >= others.length)
                return;
            const target = others[res.selection];
            this.debugDeleteSelectIslandMenu(player, target);
        });
    }
    debugDeleteSelectIslandMenu(player, target) {
        const islands = Island.allForPlayer(target.id);
        if (islands.length === 0) {
            player.sendMessage(uiRaw(uiText(`§c${target.name} `), uiTr("finearts_island_dimension.ui.island.debug.player_has_no_islands"), uiText(".")));
            return;
        }
        const form = new ActionFormData()
            .title(uiRaw(uiTr("finearts_island_dimension.ui.island.debug.islands_of"), uiText(` ${target.name}`)))
            .body(uiColor("§7", "finearts_island_dimension.ui.island.debug.select_island_to_delete"));
        for (const island of islands) {
            form.button(`${island.name} (${island.plot.plotX}, ${island.plot.plotZ})`);
        }
        form.button(uiTr("finearts_island_dimension.ui.common.back"));
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            if (res.selection >= islands.length) {
                this.debugDeleteIslandMenu(player);
                return;
            }
            const island = islands[res.selection];
            new ActionFormData()
                .title(uiTr("finearts_island_dimension.ui.island.debug.confirm_delete_title"))
                .body(uiRaw(uiText("§7"), uiTr("finearts_island_dimension.ui.island.debug.delete_island_confirm_prefix"), uiText(` §f${island.name}§7 `), uiTr("finearts_island_dimension.ui.common.from"), uiText(` §f${target.name}§7?\n§c`), uiTr("finearts_island_dimension.ui.island.delete.irreversible")))
                .button(uiTr("finearts_island_dimension.ui.common.yes_delete"))
                .button(uiTr("finearts_island_dimension.ui.common.cancel"))
                .show(player)
                .then((confirm) => {
                if (confirm.canceled || confirm.selection !== 0)
                    return;
                island.delete();
                player.sendMessage(uiRaw(uiText("§c"), uiTr("finearts_island_dimension.ui.island.delete.deleted_prefix"), uiText(` §f${island.name}§c `), uiTr("finearts_island_dimension.ui.common.from"), uiText(` §f${target.name}§c `), uiTr("finearts_island_dimension.ui.island.delete.deleted_suffix")));
                target.sendMessage(uiRaw(uiText("§c"), uiTr("finearts_island_dimension.ui.island.debug.your_island"), uiText(` §f${island.name}§c `), uiTr("finearts_island_dimension.ui.island.debug.was_deleted_by_admin")));
            });
        });
    }
    debugSelectIslandTemplate(player, onSelect) {
        const form = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.debug.template_title"))
            .body(uiColor("§7", "finearts_island_dimension.ui.island.debug.choose_template"));
        for (const preset of ISLAND_TERRAIN_PRESETS) {
            form.button(preset.label, preset.image ?? undefined);
        }
        form.button(uiTr("finearts_island_dimension.ui.common.cancel"));
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            if (res.selection >= ISLAND_TERRAIN_PRESETS.length)
                return;
            const preset = ISLAND_TERRAIN_PRESETS[res.selection];
            onSelect(preset.id, preset.label);
        });
    }
    debugAssignToOtherMenu(player, terrainPresetId = "empty") {
        const onlinePlayers = world.getAllPlayers();
        const candidates = uniquePlayersById([
            ...onlinePlayers.map((online) => ({
                id: online.id,
                name: online.name,
            })),
            ...getKnownPlayers(),
        ])
            .filter((candidate) => candidate.id !== player.id)
            .sort((a, b) => a.name.localeCompare(b.name));
        if (candidates.length === 0) {
            player.sendMessage(uiColor("§c", "finearts_island_dimension.ui.island.debug.no_other_players_online"));
            return;
        }
        const form = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.debug.island_for_other_title"))
            .body(uiColor("§7", "finearts_island_dimension.ui.island.debug.select_player"));
        for (const candidate of candidates)
            form.button(withOnlineStatusLabel(candidate));
        form.button(uiTr("finearts_island_dimension.ui.common.back"));
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            if (res.selection >= candidates.length) {
                this.debugIslandMenu(player);
                return;
            }
            if (!canDimensionTeleport(player))
                return;
            const target = candidates[res.selection];
            let island;
            try {
                island = Island.createNewForEntry(target, terrainPresetId, false);
            }
            catch (error) {
                allocationFailure(player, error);
                return;
            }
            if (!spawnOnNewIsland(player, island))
                return;
            player.sendMessage(uiRaw(uiText("§a"), uiTr("finearts_island_dimension.ui.island.debug.island_of"), uiText(` §f${target.name}§a: §f${island.name} §7(${island.plot.plotX}, ${island.plot.plotZ})§a.`)));
            system.waitTicks(40).then(() => {
                island.unlockChunk(island.centerChunk);
                player.sendMessage(uiColor("§a", "finearts_island_dimension.ui.island.create.ready_name_prompt"));
            });
        });
    }
}
