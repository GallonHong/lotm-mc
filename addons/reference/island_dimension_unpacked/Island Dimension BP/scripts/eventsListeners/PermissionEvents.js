import { BlockComponentTypes, BlockTypes, Direction, ItemComponentTypes, EntityComponentTypes, system, world, } from "@minecraft/server";
import { ISLAND_ITEM } from "../CONFIG";
import { Island } from "../IslandManager/Island";
import { IslandManager } from "../IslandManager/IslandManager";
import { classifyBlockAction, classifyEntityAction, decideBlockInteraction, decideEntityInteraction, decideItemUse, recordUnsupportedObservation, resolveFaceDestination, Direction as PolicyDirection, } from "./PermissionPolicy";
function isPlayer(entity) {
    return entity?.typeId === "minecraft:player";
}
const UNSUPPORTED_OBSERVATION_ENABLED = false;
const UNSUPPORTED_OBSERVATION_CAP = 64;
let unsupportedObservationState = {
    enabled: UNSUPPORTED_OBSERVATION_ENABLED,
    count: 0,
    cap: UNSUPPORTED_OBSERVATION_CAP,
};
function IsDomesticEntity(entity) {
    if (entity.getComponent(EntityComponentTypes.TypeFamily)?.hasTypeFamily("wolf"))
        return true;
    if (entity
        .getComponent(EntityComponentTypes.TypeFamily)
        ?.hasTypeFamily("ocelot"))
        return true;
    if (entity.getComponent(EntityComponentTypes.TypeFamily)?.hasTypeFamily("cat"))
        return true;
    return false;
}
function isBlockContainer(block) {
    return block.hasComponent(BlockComponentTypes.Inventory);
}
const EXACT_BLOCK_PLACER_ITEM_IDS = new Set([
    "finearts_island_dimension:_wild_jade_nut",
    "finearts_island_dimension:bitter_pineapple_stem",
    "finearts_island_dimension:crimson_dragon_fruit",
    "finearts_island_dimension:crystal_citrus",
    "finearts_island_dimension:electric_grape",
    "finearts_island_dimension:frozen_pineapple_stem",
    "finearts_island_dimension:glowing_banana",
    "finearts_island_dimension:salted_coconut_slice",
    "finearts_island_dimension:spicy_mango",
    "finearts_island_dimension:storm_coconut_slice",
    "finearts_island_dimension:volcano_melon_seeds",
    "finearts_island_dimension:island_portal",
    "minecraft:wheat_seeds",
    "minecraft:beetroot_seeds",
    "minecraft:melon_seeds",
    "minecraft:pumpkin_seeds",
    "minecraft:torchflower_seeds",
    "minecraft:pitcher_pod",
    "minecraft:cocoa_beans",
    "minecraft:nether_wart",
    "minecraft:carrot",
    "minecraft:potato",
    "minecraft:sweet_berries",
    "minecraft:glow_berries",
    "minecraft:oak_sapling",
    "minecraft:spruce_sapling",
    "minecraft:birch_sapling",
    "minecraft:jungle_sapling",
    "minecraft:acacia_sapling",
    "minecraft:dark_oak_sapling",
    "minecraft:mangrove_propagule",
    "minecraft:bamboo",
    "minecraft:cactus",
    "minecraft:sugar_cane",
    "minecraft:kelp",
    "minecraft:sea_pickle",
    "minecraft:lily_pad",
]);
const POLICY_ITEM_TAGS = [
    "minecraft:is_food",
    "minecraft:is_boat",
    "minecraft:boats",
    "minecraft:bookshelf_books",
    "minecraft:potion",
    "minecraft:is_armor",
    "minecraft:is_weapon",
    "minecraft:is_block",
    "minecraft:is_axe",
    "minecraft:is_hoe",
    "minecraft:is_shovel",
    "minecraft:is_fertilizer",
    "minecraft:is_wax",
];
function itemFacts(itemStack) {
    if (!itemStack)
        return undefined;
    const tags = POLICY_ITEM_TAGS.filter((tag) => itemStack.hasTag(tag));
    return {
        id: itemStack.typeId,
        tags,
        isBlockPlaceable: BlockTypes.get(itemStack.typeId) !== undefined ||
            EXACT_BLOCK_PLACER_ITEM_IDS.has(itemStack.typeId),
        isFood: tags.includes("minecraft:is_food") ||
            itemStack.getComponent(ItemComponentTypes.Food) !== undefined,
        isMilkBucket: itemStack.typeId === "minecraft:milk_bucket",
        isPotion: tags.includes("minecraft:potion") ||
            itemStack.getComponent(ItemComponentTypes.Potion) !== undefined,
        isArmor: tags.includes("minecraft:is_armor") ||
            /_(helmet|chestplate|leggings|boots)$/.test(itemStack.typeId),
        isBook: tags.includes("minecraft:bookshelf_books") ||
            itemStack.getComponent(ItemComponentTypes.Book) !== undefined,
        isMap: [
            "minecraft:map",
            "minecraft:empty_map",
            "minecraft:filled_map",
        ].includes(itemStack.typeId),
        isSpyglass: itemStack.typeId === "minecraft:spyglass",
    };
}
function policyDirection(face) {
    switch (face) {
        case Direction.North:
            return PolicyDirection.North;
        case Direction.South:
            return PolicyDirection.South;
        case Direction.East:
            return PolicyDirection.East;
        case Direction.West:
            return PolicyDirection.West;
        case Direction.Up:
            return PolicyDirection.Up;
        case Direction.Down:
            return PolicyDirection.Down;
    }
}
function entityFacts(entity) {
    const familyComponent = entity.getComponent(EntityComponentTypes.TypeFamily);
    const families = [
        "cow",
        "goat",
        "mooshroom",
        "fish",
        "axolotl",
        "tadpole",
    ].filter((family) => familyComponent?.hasTypeFamily(family) ?? false);
    return { typeId: entity.typeId, families };
}
function permissionsAt(manager, player, location) {
    return {
        interactBlocks: manager.canPlayerDoInThisCoord(player, location.x, location.y, location.z, "interactBlocks"),
        useItems: manager.canPlayerDoInThisCoord(player, location.x, location.y, location.z, "useItems"),
        openContainers: manager.canPlayerDoInThisCoord(player, location.x, location.y, location.z, "openContainers"),
        interactEntities: manager.canPlayerDoInThisCoord(player, location.x, location.y, location.z, "interactEntities"),
    };
}
function cancelWithReject(event, player) {
    event.cancel = true;
    system.run(() => player.playSound("ui.reject"));
}
function chunkAt(x, z) {
    return { chunkX: Math.floor(x / 16), chunkZ: Math.floor(z / 16) };
}
export function setupPermissionEvents() {
    world.beforeEvents.explosion.subscribe((ev) => {
        if (ev.dimension.id !== "finearts:island_dimension")
            return;
        const source = ev.source;
        if (!source?.isValid) {
            ev.setImpactedBlocks([]);
            return;
        }
        const sourceIsland = Island.atLocation(source.location.x, source.location.z);
        if (!sourceIsland?.isChunkUnlocked(chunkAt(source.location.x, source.location.z))) {
            ev.setImpactedBlocks([]);
            return;
        }
        const chunkPermissionCache = new Map();
        ev.setImpactedBlocks(ev.getImpactedBlocks().filter((block) => {
            const chunk = chunkAt(block.location.x, block.location.z);
            const key = `${chunk.chunkX},${chunk.chunkZ}`;
            const cached = chunkPermissionCache.get(key);
            if (cached !== undefined)
                return cached;
            const allowed = sourceIsland.isChunkUnlocked(chunk);
            chunkPermissionCache.set(key, allowed);
            return allowed;
        }));
    });
    world.beforeEvents.itemUse.subscribe((ev) => {
        const { source, itemStack } = ev;
        const decision = decideItemUse({
            dimensionId: source.dimension.id,
            item: itemFacts(itemStack),
            specialItemId: ISLAND_ITEM,
        });
        if (decision.cancel) {
            cancelWithReject(ev, source);
            return;
        }
        if (decision.observeUnsupported) {
            const observation = recordUnsupportedObservation(unsupportedObservationState, decision);
            unsupportedObservationState = {
                enabled: observation.enabled,
                count: observation.count,
                cap: observation.cap,
            };
            if (observation.emit) {
                console.warn(`[PermissionEvents] unsupported allowed ${decision.observationCategory}/${decision.observationEventShape}`);
            }
        }
    });
    world.beforeEvents.playerBreakBlock.subscribe((ev) => {
        const { dimension, player, block } = ev;
        if (dimension.id !== "finearts:island_dimension")
            return;
        const mgr = IslandManager.getInstance();
        if (mgr.canPlayerBreakAt(player, block.location.x, block.location.y, block.location.z, block.hasTag("finearts_island_dimension:is_wilderness_harvestable")))
            return;
        ev.cancel = true;
        system.run(() => player.playSound("ui.reject"));
    });
    world.beforeEvents.playerInteractWithEntity.subscribe((ev) => {
        const { player, target, itemStack } = ev;
        if (player.dimension.id !== "finearts:island_dimension")
            return;
        const mgr = IslandManager.getInstance();
        const targetFacts = entityFacts(target);
        const facts = itemFacts(itemStack);
        const action = classifyEntityAction(facts, targetFacts, !itemStack);
        const milkable = targetFacts.families.some((family) => ["cow", "goat", "mooshroom"].includes(family)) ||
            ["minecraft:cow", "minecraft:goat", "minecraft:mooshroom"].includes(targetFacts.typeId);
        const decision = decideEntityInteraction({
            action,
            targetTerritory: mgr.classifyTerritoryAt(player, target.location.x, target.location.y, target.location.z),
            permissions: permissionsAt(mgr, player, target.location),
            restrictedHeight: mgr.isGloballyRestrictedHeight(target.location.y),
            admin: mgr.isPlayerAdmin(player),
            milkable,
            emptyBucket: itemStack?.typeId === "minecraft:bucket",
            domesticEmptyHand: IsDomesticEntity(target) && !itemStack,
        });
        if (!decision.allow)
            cancelWithReject(ev, player);
    });
    world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
        const { player, block, blockFace } = ev;
        if (player.dimension.id !== "finearts:island_dimension")
            return;
        const mgr = IslandManager.getInstance();
        const facts = itemFacts(ev.itemStack);
        const container = isBlockContainer(block);
        const action = classifyBlockAction(facts, {
            container,
            sneaking: player.isSneaking,
        });
        const hit = block.location;
        const destination = resolveFaceDestination(hit, policyDirection(blockFace));
        const decision = decideBlockInteraction({
            action,
            hitTerritory: mgr.classifyTerritoryAt(player, hit.x, hit.y, hit.z),
            destinationTerritory: mgr.classifyTerritoryAt(player, destination.x, destination.y, destination.z),
            hitPermissions: permissionsAt(mgr, player, hit),
            destinationPermissions: permissionsAt(mgr, player, destination),
            container,
            sneaking: player.isSneaking,
            hitRestrictedHeight: mgr.isGloballyRestrictedHeight(hit.y),
            destinationRestrictedHeight: mgr.isGloballyRestrictedHeight(destination.y),
            admin: mgr.isPlayerAdmin(player),
        });
        if (!decision.allow)
            cancelWithReject(ev, player);
    });
    world.beforeEvents.entityHurt.subscribe((ev) => {
        const attacker = ev.damageSource.damagingEntity;
        if (!isPlayer(attacker))
            return;
        if (attacker.dimension.id !== "finearts:island_dimension")
            return;
        const target = ev.hurtEntity;
        // Mobs can be fought anywhere so shared areas and future dungeons remain playable.
        // PvP is unrestricted outside player islands. Inside one, the island-wide PvP
        // setting applies equally to owners, friends, and visitors; admins bypass it.
        if (target.typeId !== "minecraft:player")
            return;
        const island = Island.atLocation(target.location.x, target.location.z);
        if (!island)
            return;
        if (IslandManager.getInstance().isPlayerAdmin(attacker))
            return;
        if (island.canVisitor("pvp"))
            return;
        ev.cancel = true;
        system.run(() => attacker.playSound("ui.reject", { volume: 0.05 }));
    });
}
