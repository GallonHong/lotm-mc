import { ItemTypes, system, world } from "@minecraft/server";
import { Island } from "./Island";
import { MSG_Creator } from "../utils/MSGcreator";
const CHUNK_SIZE = 16;
const PLOT_SIZE_CHUNKS = 9;
const TRY_EXPAND_PROP = "finearts_island_dimension:this_player_try_expand";
const EXPAND_SESSION_PROP = "finearts_island_dimension:expand_session";
const EXPAND_MARKER_OWNER_PROP = "finearts_island_dimension:expand_owner_id";
const EXPAND_MARKER_HEIGHT_PROP = "finearts_island_dimension:altura";
const EXPAND_MARKER_TAG = "finearts_expand_selector";
const EXPAND_SELECTOR_ENTITY = "finearts_island_dimension:expand_selector";
function translatedChat(color, key) {
    return { rawtext: [{ text: color }, ...new MSG_Creator().addText(key, true).composite()] };
}
function translatedChatParts(...parts) {
    return { rawtext: parts };
}
const EXPANSION_COSTS = {
    2: [{ typeId: "finearts_island_dimension:volcano_melon_slice", amount: 17 }],
    3: [{ typeId: "finearts_island_dimension:salted_coconut_slice", amount: 23 }],
    4: [{ typeId: "finearts_island_dimension:glowing_banana", amount: 28 }],
    5: [
        { typeId: "finearts_island_dimension:volcano_melon_slice", amount: 26 },
        { typeId: "finearts_island_dimension:salted_coconut_slice", amount: 14 },
    ],
    6: [{ typeId: "finearts_island_dimension:glowing_banana", amount: 34 }],
    7: [
        { typeId: "finearts_island_dimension:volcano_melon_slice", amount: 34 },
        { typeId: "finearts_island_dimension:glowing_banana", amount: 17 },
    ],
    8: [
        { typeId: "finearts_island_dimension:salted_coconut_slice", amount: 42 },
        { typeId: "finearts_island_dimension:glowing_banana", amount: 23 },
    ],
    9: [
        { typeId: "finearts_island_dimension:volcano_melon_slice", amount: 51 },
        { typeId: "finearts_island_dimension:salted_coconut_slice", amount: 34 },
    ],
    10: [
        { typeId: "finearts_island_dimension:spicy_mango", amount: 12 },
        { typeId: "finearts_island_dimension:glowing_banana", amount: 51 },
    ],
    11: [
        { typeId: "finearts_island_dimension:frozen_pineapple", amount: 14 },
        { typeId: "finearts_island_dimension:salted_coconut_slice", amount: 59 },
    ],
    12: [
        { typeId: "finearts_island_dimension:electric_grape", amount: 17 },
        { typeId: "finearts_island_dimension:volcano_melon_slice", amount: 68 },
    ],
    13: [
        { typeId: "finearts_island_dimension:bitter_pineapple", amount: 17 },
        { typeId: "finearts_island_dimension:glowing_banana", amount: 62 },
        { typeId: "finearts_island_dimension:salted_coconut_slice", amount: 28 },
    ],
    14: [
        { typeId: "finearts_island_dimension:spicy_mango", amount: 23 },
        { typeId: "finearts_island_dimension:frozen_pineapple", amount: 17 },
    ],
    15: [
        { typeId: "finearts_island_dimension:volcano_melon_slice", amount: 76 },
        { typeId: "finearts_island_dimension:electric_grape", amount: 26 },
        { typeId: "finearts_island_dimension:shrimp", amount: 2 },
    ],
    16: [
        { typeId: "finearts_island_dimension:glowing_banana", amount: 84 },
        { typeId: "finearts_island_dimension:frozen_pineapple", amount: 28 },
    ],
    17: [
        { typeId: "finearts_island_dimension:electric_grape", amount: 31 },
        { typeId: "finearts_island_dimension:salted_coconut_slice", amount: 90 },
        { typeId: "finearts_island_dimension:sardine", amount: 2 },
    ],
    18: [
        { typeId: "finearts_island_dimension:bitter_pineapple", amount: 34 },
        { typeId: "finearts_island_dimension:volcano_melon_slice", amount: 90 },
        { typeId: "finearts_island_dimension:shrimp", amount: 3 },
    ],
    19: [
        { typeId: "finearts_island_dimension:spicy_mango", amount: 37 },
        { typeId: "finearts_island_dimension:frozen_pineapple", amount: 28 },
    ],
    20: [
        { typeId: "finearts_island_dimension:glowing_banana", amount: 101 },
        { typeId: "finearts_island_dimension:electric_grape", amount: 40 },
        { typeId: "finearts_island_dimension:silver_mylossoma", amount: 2 },
    ],
    21: [
        { typeId: "finearts_island_dimension:bitter_pineapple", amount: 42 },
        { typeId: "finearts_island_dimension:spicy_mango", amount: 34 },
        { typeId: "finearts_island_dimension:sardine", amount: 3 },
    ],
    22: [
        { typeId: "finearts_island_dimension:crimson_dragon_fruit", amount: 12 },
        { typeId: "finearts_island_dimension:salted_coconut_slice", amount: 112 },
        { typeId: "finearts_island_dimension:shrimp", amount: 3 },
    ],
    23: [
        { typeId: "finearts_island_dimension:crystal_citrus", amount: 14 },
        { typeId: "finearts_island_dimension:frozen_pineapple", amount: 48 },
        { typeId: "finearts_island_dimension:glowing_banana", amount: 101 },
    ],
    24: [
        { typeId: "finearts_island_dimension:storm_coconut_slice", amount: 14 },
        { typeId: "finearts_island_dimension:electric_grape", amount: 51 },
        { typeId: "finearts_island_dimension:blue_tang", amount: 2 },
    ],
    25: [
        { typeId: "finearts_island_dimension:portobello_moshroom_item", amount: 2 },
        { typeId: "finearts_island_dimension:volcano_melon_slice", amount: 126 },
        { typeId: "finearts_island_dimension:bitter_pineapple", amount: 54 },
    ],
    26: [
        { typeId: "finearts_island_dimension:_wild_jade_nut", amount: 17 },
        { typeId: "finearts_island_dimension:spicy_mango", amount: 56 },
        { typeId: "finearts_island_dimension:shrimp", amount: 5 },
    ],
    27: [
        { typeId: "finearts_island_dimension:crimson_dragon_fruit", amount: 20 },
        { typeId: "finearts_island_dimension:salted_coconut_slice", amount: 135 },
        { typeId: "finearts_island_dimension:silver_mylossoma", amount: 3 },
    ],
    28: [
        { typeId: "finearts_island_dimension:crystal_citrus", amount: 17 },
        { typeId: "finearts_island_dimension:storm_coconut_slice", amount: 17 },
        { typeId: "finearts_island_dimension:frozen_pineapple", amount: 59 },
    ],
    29: [
        { typeId: "finearts_island_dimension:_wild_jade_nut", amount: 23 },
        { typeId: "finearts_island_dimension:electric_grape", amount: 65 },
        { typeId: "finearts_island_dimension:sardine", amount: 5 },
    ],
    30: [
        { typeId: "finearts_island_dimension:crimson_dragon_fruit", amount: 26 },
        { typeId: "finearts_island_dimension:glowing_banana", amount: 152 },
        { typeId: "finearts_island_dimension:blue_tang", amount: 3 },
    ],
    31: [
        { typeId: "finearts_island_dimension:ocean_sunfish", amount: 2 },
        { typeId: "finearts_island_dimension:crystal_citrus", amount: 26 },
        { typeId: "finearts_island_dimension:volcano_melon_slice", amount: 157 },
    ],
    32: [
        { typeId: "finearts_island_dimension:storm_coconut_slice", amount: 28 },
        { typeId: "finearts_island_dimension:_wild_jade_nut", amount: 20 },
        { typeId: "finearts_island_dimension:bitter_pineapple", amount: 70 },
    ],
    33: [
        { typeId: "finearts_island_dimension:crimson_dragon_fruit", amount: 31 },
        { typeId: "finearts_island_dimension:salted_coconut_slice", amount: 168 },
        { typeId: "finearts_island_dimension:shrimp", amount: 6 },
    ],
    34: [
        { typeId: "finearts_island_dimension:crystal_citrus", amount: 31 },
        { typeId: "finearts_island_dimension:storm_coconut_slice", amount: 23 },
        { typeId: "finearts_island_dimension:silver_mylossoma", amount: 5 },
    ],
    35: [
        { typeId: "finearts_island_dimension:_wild_jade_nut", amount: 34 },
        { typeId: "finearts_island_dimension:spicy_mango", amount: 79 },
        { typeId: "finearts_island_dimension:gold_fish", amount: 2 },
    ],
    36: [
        { typeId: "finearts_island_dimension:crimson_dragon_fruit", amount: 37 },
        { typeId: "finearts_island_dimension:glowing_banana", amount: 185 },
        { typeId: "finearts_island_dimension:butterfly_fish", amount: 2 },
    ],
    37: [
        { typeId: "finearts_island_dimension:portobello_moshroom_item", amount: 3 },
        { typeId: "finearts_island_dimension:crystal_citrus", amount: 40 },
        { typeId: "finearts_island_dimension:frozen_pineapple", amount: 84 },
    ],
    38: [
        { typeId: "finearts_island_dimension:storm_coconut_slice", amount: 40 },
        { typeId: "finearts_island_dimension:_wild_jade_nut", amount: 28 },
        { typeId: "finearts_island_dimension:blue_tang", amount: 5 },
    ],
    39: [
        { typeId: "finearts_island_dimension:crimson_dragon_fruit", amount: 42 },
        { typeId: "finearts_island_dimension:volcano_melon_slice", amount: 202 },
        { typeId: "finearts_island_dimension:gold_fish", amount: 3 },
    ],
    40: [
        { typeId: "finearts_island_dimension:crystal_citrus", amount: 42 },
        { typeId: "finearts_island_dimension:storm_coconut_slice", amount: 31 },
        { typeId: "finearts_island_dimension:electric_grape", amount: 93 },
        { typeId: "finearts_island_dimension:shrimp", amount: 7 },
    ],
    41: [
        { typeId: "finearts_island_dimension:_wild_jade_nut", amount: 48 },
        { typeId: "finearts_island_dimension:salted_coconut_slice", amount: 213 },
        { typeId: "finearts_island_dimension:butterfly_fish", amount: 3 },
    ],
    42: [
        { typeId: "finearts_island_dimension:crimson_dragon_fruit", amount: 48 },
        { typeId: "finearts_island_dimension:crystal_citrus", amount: 34 },
        { typeId: "finearts_island_dimension:silver_mylossoma", amount: 6 },
    ],
    43: [
        { typeId: "finearts_island_dimension:ocean_sunfish", amount: 2 },
        { typeId: "finearts_island_dimension:storm_coconut_slice", amount: 51 },
        { typeId: "finearts_island_dimension:bitter_pineapple", amount: 101 },
    ],
    44: [
        { typeId: "finearts_island_dimension:_wild_jade_nut", amount: 54 },
        { typeId: "finearts_island_dimension:crimson_dragon_fruit", amount: 37 },
        { typeId: "finearts_island_dimension:gold_fish", amount: 5 },
    ],
    45: [
        { typeId: "finearts_island_dimension:crystal_citrus", amount: 56 },
        { typeId: "finearts_island_dimension:glowing_banana", amount: 236 },
        { typeId: "finearts_island_dimension:butterfly_fish", amount: 5 },
    ],
    46: [
        { typeId: "finearts_island_dimension:storm_coconut_slice", amount: 59 },
        { typeId: "finearts_island_dimension:_wild_jade_nut", amount: 40 },
        { typeId: "finearts_island_dimension:spicy_mango", amount: 112 },
        { typeId: "finearts_island_dimension:blue_tang", amount: 6 },
    ],
    47: [
        { typeId: "finearts_island_dimension:crimson_dragon_fruit", amount: 62 },
        { typeId: "finearts_island_dimension:volcano_melon_slice", amount: 247 },
        { typeId: "finearts_island_dimension:gold_fish", amount: 6 },
    ],
    48: [
        { typeId: "finearts_island_dimension:crystal_citrus", amount: 65 },
        { typeId: "finearts_island_dimension:storm_coconut_slice", amount: 45 },
        { typeId: "finearts_island_dimension:butterfly_fish", amount: 6 },
    ],
    49: [
        { typeId: "finearts_island_dimension:portobello_moshroom_item", amount: 5 },
        { typeId: "finearts_island_dimension:ocean_sunfish", amount: 2 },
        { typeId: "finearts_island_dimension:crimson_dragon_fruit", amount: 70 },
        { typeId: "finearts_island_dimension:_wild_jade_nut", amount: 51 },
    ],
};
export class IslandExpansionService {
    constructor() {
        this.sessions = new Map();
        this.runtimeStarted = false;
    }
    getExpansionCost(nextUnlockCount) {
        return EXPANSION_COSTS[nextUnlockCount];
    }
    formatExpansionCost(cost) {
        if (!cost || cost.length === 0)
            return {};
        const msg = new MSG_Creator();
        for (const c of cost) {
            const label = ItemTypes.get(c.typeId)?.localizationKey ?? c.typeId;
            msg.addText(`\n§r- §b${c.amount}`).addText(label).addText(". ");
        }
        return msg.compositeRaw();
    }
    startIslandExpandSelection(player, island) {
        if (!island.isOwner(player.id)) {
            player.sendMessage(translatedChat("§c", "finearts_island_dimension.ui.island.expand.owner_only"));
            return;
        }
        if (island.isFullyUnlocked) {
            player.sendMessage(translatedChat("§e", "finearts_island_dimension.ui.island.expand.limit_reached"));
            return;
        }
        const nextUnlockCount = island.unlockedCount + 1;
        const cost = this.getExpansionCost(nextUnlockCount);
        if (!cost) {
            player.sendMessage(translatedChat("§c", "finearts_island_dimension.ui.island.expand.cost_config_missing"));
            return;
        }
        if (!this.hasAllItems(player, cost)) {
            player.sendMessage(translatedChatParts({ text: "§c" }, ...new MSG_Creator().addText("finearts_island_dimension.ui.island.expand.insufficient_cost_prefix").composite(), ...this.formatCostListParts(cost)));
            return;
        }
        const session = {
            playerId: player.id,
            plotX: island.plot.plotX,
            plotZ: island.plot.plotZ,
            targetUnlockCount: nextUnlockCount,
            prevSneak: player.isSneaking,
            prevJump: player.isJumping,
            freeAdmin: false,
        };
        this.sessions.set(player.id, session);
        this.persistSession(player, session);
        player.sendMessage(translatedChat("§a", "finearts_island_dimension.ui.island.expand.mode_enabled"));
    }
    startAdminFreeIslandExpandSelection(player, island) {
        if (island.isFullyUnlocked) {
            player.sendMessage(translatedChat("§e", "finearts_island_dimension.ui.island.expand.limit_reached"));
            return;
        }
        const session = {
            playerId: player.id,
            plotX: island.plot.plotX,
            plotZ: island.plot.plotZ,
            targetUnlockCount: island.unlockedCount + 1,
            prevSneak: player.isSneaking,
            prevJump: player.isJumping,
            freeAdmin: true,
        };
        this.sessions.set(player.id, session);
        this.persistSession(player, session);
        player.sendMessage(translatedChat("§a", "finearts_island_dimension.ui.island.expand.admin_mode_enabled"));
    }
    setupRuntime() {
        if (this.runtimeStarted)
            return;
        this.runtimeStarted = true;
        system.runTimeout(() => {
            this.restorePersistedSessions();
            this.cleanupStaleMarkers();
        }, 1);
        system.runInterval(() => {
            this.tickExpansionSelection();
        }, 2);
    }
    cleanupStaleMarkers() {
        try {
            const markersByOwner = new Map();
            for (const marker of world.getDimension("finearts:island_dimension").getEntities({ type: EXPAND_SELECTOR_ENTITY })) {
                const ownerId = marker.getDynamicProperty(EXPAND_MARKER_OWNER_PROP);
                if (!marker.hasTag(EXPAND_MARKER_TAG) || typeof ownerId !== "string") {
                    marker.remove();
                    continue;
                }
                const session = this.sessions.get(ownerId);
                if (!session) {
                    marker.remove();
                    continue;
                }
                const keptMarker = markersByOwner.get(ownerId);
                if (keptMarker?.isValid && keptMarker.id !== marker.id) {
                    marker.remove();
                    continue;
                }
                markersByOwner.set(ownerId, marker);
                session.marker = marker;
            }
        }
        catch (e) {
            console.warn(`[IslandExpansion] Failed to cleanup stale expansion markers: ${e}`);
        }
    }
    persistSession(player, session) {
        const persisted = {
            playerId: session.playerId,
            plotX: session.plotX,
            plotZ: session.plotZ,
            targetUnlockCount: session.targetUnlockCount,
            freeAdmin: session.freeAdmin,
        };
        player.setDynamicProperty(TRY_EXPAND_PROP, true);
        player.setDynamicProperty(EXPAND_SESSION_PROP, JSON.stringify(persisted));
    }
    clearPersistedSession(player) {
        player.setDynamicProperty(TRY_EXPAND_PROP, false);
        player.setDynamicProperty(EXPAND_SESSION_PROP, undefined);
    }
    restorePersistedSessions() {
        for (const player of world.getAllPlayers()) {
            if (this.sessions.has(player.id))
                continue;
            if (player.getDynamicProperty(TRY_EXPAND_PROP) !== true)
                continue;
            const raw = player.getDynamicProperty(EXPAND_SESSION_PROP);
            if (typeof raw !== "string") {
                this.clearPersistedSession(player);
                continue;
            }
            try {
                const persisted = JSON.parse(raw);
                if (persisted.playerId !== player.id) {
                    this.clearPersistedSession(player);
                    continue;
                }
                this.sessions.set(player.id, {
                    ...persisted,
                    prevSneak: player.isSneaking,
                    prevJump: player.isJumping,
                });
            }
            catch (e) {
                console.warn(`[IslandExpansion] Failed to restore expansion session: ${e}`);
                this.clearPersistedSession(player);
            }
        }
    }
    formatCostLineParts(cost) {
        const parts = [];
        cost.forEach((c, index) => {
            if (index > 0)
                parts.push({ text: ", " });
            parts.push({ text: `${c.amount} ` });
            parts.push(...new MSG_Creator().addText(ItemTypes.get(c.typeId)?.localizationKey ?? c.typeId).composite());
        });
        return parts;
    }
    formatCostListParts(cost) {
        const parts = [];
        for (const c of cost) {
            parts.push({ text: `\n§r- §b${c.amount} ` });
            parts.push(...new MSG_Creator().addText(ItemTypes.get(c.typeId)?.localizationKey ?? c.typeId).composite());
            parts.push({ text: ". " });
        }
        return parts;
    }
    getIslandBySession(session) {
        return Island.fromPlot({ plotX: session.plotX, plotZ: session.plotZ });
    }
    getInventoryContainer(player) {
        const inventory = player.getComponent("minecraft:inventory");
        return inventory?.container;
    }
    countItemInInventory(player, itemTypeId) {
        const container = this.getInventoryContainer(player);
        if (!container)
            return 0;
        let total = 0;
        for (let i = 0; i < container.size; i++) {
            const item = container.getItem(i);
            if (item?.typeId === itemTypeId) {
                total += item.amount;
            }
        }
        return total;
    }
    removeItemFromInventory(player, itemTypeId, amount) {
        const container = this.getInventoryContainer(player);
        if (!container)
            return false;
        let toRemove = amount;
        for (let i = 0; i < container.size; i++) {
            const item = container.getItem(i);
            if (!item || item.typeId !== itemTypeId)
                continue;
            if (item.amount <= toRemove) {
                toRemove -= item.amount;
                container.setItem(i, undefined);
            }
            else {
                item.amount -= toRemove;
                container.setItem(i, item);
                toRemove = 0;
            }
            if (toRemove <= 0)
                return true;
        }
        return toRemove <= 0;
    }
    areAdjacent(a, b) {
        const dx = Math.abs(a.chunkX - b.chunkX);
        const dz = Math.abs(a.chunkZ - b.chunkZ);
        return dx + dz === 1;
    }
    getExpandableCandidates(island) {
        const candidates = [];
        const baseChunkX = island.plot.plotX * PLOT_SIZE_CHUNKS;
        const baseChunkZ = island.plot.plotZ * PLOT_SIZE_CHUNKS;
        for (let dx = 0; dx < PLOT_SIZE_CHUNKS; dx++) {
            for (let dz = 0; dz < PLOT_SIZE_CHUNKS; dz++) {
                const candidate = { chunkX: baseChunkX + dx, chunkZ: baseChunkZ + dz };
                if (island.isChunkUnlocked(candidate))
                    continue;
                if (!island.canUnlockChunk(candidate))
                    continue;
                const hasUnlockedNeighbor = island.unlockedOffsets.some((offset) => {
                    const unlocked = {
                        chunkX: baseChunkX + offset.dx,
                        chunkZ: baseChunkZ + offset.dz,
                    };
                    return this.areAdjacent(candidate, unlocked);
                });
                if (hasUnlockedNeighbor) {
                    candidates.push(candidate);
                }
            }
        }
        return candidates;
    }
    findNearestCandidate(player, island) {
        const candidates = this.getExpandableCandidates(island);
        if (candidates.length === 0)
            return undefined;
        let best = candidates[0];
        let bestDist = Number.POSITIVE_INFINITY;
        for (const candidate of candidates) {
            const cx = candidate.chunkX * CHUNK_SIZE + CHUNK_SIZE / 2;
            const cz = candidate.chunkZ * CHUNK_SIZE + CHUNK_SIZE / 2;
            const dx = player.location.x - cx;
            const dz = player.location.z - cz;
            const dist = dx * dx + dz * dz;
            if (dist < bestDist) {
                bestDist = dist;
                best = candidate;
            }
        }
        return best;
    }
    removeMarker(session) {
        try {
            if (session.marker?.isValid)
                session.marker.remove();
        }
        catch (e) {
            console.warn(`[IslandExpansion] Failed to remove expansion marker: ${e}`);
        }
        session.marker = undefined;
        session.markerChunkX = undefined;
        session.markerChunkZ = undefined;
    }
    updateChunkMarker(player, session, chunkX, chunkZ) {
        const markerLocation = {
            x: chunkX * CHUNK_SIZE + CHUNK_SIZE / 2,
            y: player.location.y,
            z: chunkZ * CHUNK_SIZE + CHUNK_SIZE / 2,
        };
        const markerHeight = 0;
        if (session.marker?.isValid && session.markerChunkX === chunkX && session.markerChunkZ === chunkZ) {
            session.marker.teleport(markerLocation, { dimension: player.dimension });
            session.marker.setProperty(EXPAND_MARKER_HEIGHT_PROP, markerHeight);
            return;
        }
        this.removeMarker(session);
        session.marker = player.dimension.spawnEntity(EXPAND_SELECTOR_ENTITY, markerLocation);
        session.marker.addTag(EXPAND_MARKER_TAG);
        session.marker.setDynamicProperty(EXPAND_MARKER_OWNER_PROP, player.id);
        session.marker.setProperty(EXPAND_MARKER_HEIGHT_PROP, markerHeight);
        session.markerChunkX = chunkX;
        session.markerChunkZ = chunkZ;
    }
    clearSession(player) {
        const session = this.sessions.get(player.id);
        if (session)
            this.removeMarker(session);
        this.sessions.delete(player.id);
        this.clearPersistedSession(player);
    }
    showExpandActionbar(player, cost) {
        player.onScreenDisplay.setActionBar({
            rawtext: [
                { text: "§e" },
                ...new MSG_Creator().addText("finearts_island_dimension.ui.island.expand.actionbar.title", true).composite(),
                { text: "\n§7" },
                ...new MSG_Creator().addText("finearts_island_dimension.ui.island.expand.actionbar.confirm", true).composite(),
                { text: "\n§7" },
                ...new MSG_Creator().addText("finearts_island_dimension.ui.island.expand.actionbar.price", true).composite(),
                { text: " §f" },
                ...this.formatCostLineParts(cost),
                { text: "\n§8" },
                ...new MSG_Creator().addText("finearts_island_dimension.ui.island.expand.actionbar.cancel", true).composite(),
            ],
        });
    }
    showAdminFreeExpandActionbar(player) {
        player.onScreenDisplay.setActionBar({
            rawtext: [
                { text: "§e" },
                ...new MSG_Creator().addText("finearts_island_dimension.ui.island.expand.actionbar.admin_title", true).composite(),
                { text: "\n§7" },
                ...new MSG_Creator().addText("finearts_island_dimension.ui.island.expand.actionbar.confirm", true).composite(),
                { text: "\n§7" },
                ...new MSG_Creator().addText("finearts_island_dimension.ui.island.expand.actionbar.price", true).composite(),
                { text: " §a" },
                ...new MSG_Creator().addText("finearts_island_dimension.ui.island.expand.actionbar.free", true).composite(),
                { text: "\n§8" },
                ...new MSG_Creator().addText("finearts_island_dimension.ui.island.expand.actionbar.cancel", true).composite(),
            ],
        });
    }
    hasAllItems(player, cost) {
        return cost.every((item) => this.countItemInInventory(player, item.typeId) >= item.amount);
    }
    tryChargeCost(player, cost) {
        if (!this.hasAllItems(player, cost))
            return false;
        for (const item of cost) {
            this.removeItemFromInventory(player, item.typeId, item.amount);
        }
        return true;
    }
    tickExpansionSelection() {
        this.restorePersistedSessions();
        this.cleanupStaleMarkers();
        if (this.sessions.size === 0)
            return;
        for (const [playerId, session] of this.sessions) {
            const player = world.getAllPlayers().find((p) => p.id === playerId);
            if (!player) {
                this.removeMarker(session);
                continue;
            }
            if (player.dimension.id !== "finearts:island_dimension") {
                this.clearSession(player);
                continue;
            }
            const island = this.getIslandBySession(session);
            if (!island || (!session.freeAdmin && !island.isOwner(player.id))) {
                this.clearSession(player);
                continue;
            }
            const cost = session.freeAdmin ? [] : this.getExpansionCost(session.targetUnlockCount);
            if (!cost) {
                this.clearSession(player);
                continue;
            }
            const candidate = this.findNearestCandidate(player, island);
            if (session.freeAdmin)
                this.showAdminFreeExpandActionbar(player);
            else
                this.showExpandActionbar(player, cost);
            if (!candidate) {
                player.sendMessage(translatedChat("§c", "finearts_island_dimension.ui.island.expand.no_adjacent_chunks"));
                this.clearSession(player);
                continue;
            }
            this.updateChunkMarker(player, session, candidate.chunkX, candidate.chunkZ);
            const isJumpPressed = player.isJumping;
            const isSneakPressed = player.isSneaking;
            if (!session.prevJump && isJumpPressed) {
                player.sendMessage(translatedChat("§7", "finearts_island_dimension.ui.island.expand.cancelled"));
                this.clearSession(player);
                continue;
            }
            if (!session.prevSneak && isSneakPressed) {
                if (!session.freeAdmin) {
                    if (!this.hasAllItems(player, cost)) {
                        player.sendMessage(translatedChat("§c", "finearts_island_dimension.ui.island.expand.missing_items"));
                        this.clearSession(player);
                        continue;
                    }
                    if (!this.tryChargeCost(player, cost)) {
                        player.sendMessage(translatedChat("§c", "finearts_island_dimension.ui.island.expand.charge_failed"));
                        this.clearSession(player);
                        continue;
                    }
                }
                island.unlockChunk(candidate);
                player.sendMessage(translatedChatParts(...(session.freeAdmin ? [{ text: "§a" }, ...new MSG_Creator().addText("finearts_island_dimension.ui.island.expand.admin_prefix").composite()] : [{ text: "§a" }]), ...new MSG_Creator().addText("finearts_island_dimension.ui.island.expand.chunk_unlocked").composite(), { text: `§f(${candidate.chunkX}, ${candidate.chunkZ})` }));
                this.clearSession(player);
                continue;
            }
            session.prevJump = isJumpPressed;
            session.prevSneak = isSneakPressed;
            this.sessions.set(player.id, session);
        }
    }
}
const islandExpansionService = new IslandExpansionService();
export function getExpansionCost(nextUnlockCount) {
    return islandExpansionService.getExpansionCost(nextUnlockCount);
}
export function formatExpansionCost(cost) {
    return islandExpansionService.formatExpansionCost(cost);
}
export function startIslandExpandSelection(player, island) {
    islandExpansionService.startIslandExpandSelection(player, island);
}
export function startAdminFreeIslandExpandSelection(player, island) {
    islandExpansionService.startAdminFreeIslandExpandSelection(player, island);
}
export function setupIslandExpansionRuntime() {
    islandExpansionService.setupRuntime();
}
