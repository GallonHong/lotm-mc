export var Direction;
(function (Direction) {
    Direction["North"] = "North";
    Direction["South"] = "South";
    Direction["East"] = "East";
    Direction["West"] = "West";
    Direction["Up"] = "Up";
    Direction["Down"] = "Down";
})(Direction || (Direction = {}));
export const ISLAND_DIMENSION_ID = "finearts:island_dimension";
const CHUNK_SIZE = 16;
const UNSUPPORTED_WORLD_MUTATION_REASON = "unsupported_world_mutation_allowed";
const ENTITY_PLACEMENT_ITEM_IDS = new Set([
    "minecraft:boat",
    "minecraft:chest_boat",
    "minecraft:bamboo_raft",
    "minecraft:bamboo_chest_raft",
    "minecraft:oak_boat",
    "minecraft:oak_chest_boat",
    "minecraft:birch_boat",
    "minecraft:birch_chest_boat",
    "minecraft:spruce_boat",
    "minecraft:spruce_chest_boat",
    "minecraft:jungle_boat",
    "minecraft:jungle_chest_boat",
    "minecraft:acacia_boat",
    "minecraft:acacia_chest_boat",
    "minecraft:dark_oak_boat",
    "minecraft:dark_oak_chest_boat",
    "minecraft:mangrove_boat",
    "minecraft:mangrove_chest_boat",
    "minecraft:pale_oak_boat",
    "minecraft:pale_oak_chest_boat",
    "minecraft:minecart",
    "minecraft:chest_minecart",
    "minecraft:hopper_minecart",
    "minecraft:tnt_minecart",
    "minecraft:furnace_minecart",
    "minecraft:command_block_minecart",
    "minecraft:armor_stand",
    "minecraft:painting",
    "minecraft:item_frame",
    "minecraft:glow_item_frame",
    "minecraft:end_crystal",
    "finearts_island_dimension:pirate_ship_item",
    "finearts_island_dimension:big_pirate_ship_item",
]);
const HARMLESS_ITEM_IDS = new Set([
    "minecraft:apple",
    "minecraft:golden_apple",
    "minecraft:enchanted_golden_apple",
    "minecraft:bread",
    "minecraft:cookie",
    "minecraft:melon_slice",
    "minecraft:sweet_berries",
    "minecraft:glow_berries",
    "minecraft:carrot",
    "minecraft:golden_carrot",
    "minecraft:potato",
    "minecraft:baked_potato",
    "minecraft:poisonous_potato",
    "minecraft:beetroot",
    "minecraft:chorus_fruit",
    "minecraft:dried_kelp",
    "minecraft:beef",
    "minecraft:cooked_beef",
    "minecraft:chicken",
    "minecraft:cooked_chicken",
    "minecraft:mutton",
    "minecraft:cooked_mutton",
    "minecraft:porkchop",
    "minecraft:cooked_porkchop",
    "minecraft:rabbit",
    "minecraft:cooked_rabbit",
    "minecraft:cod",
    "minecraft:cooked_cod",
    "minecraft:salmon",
    "minecraft:cooked_salmon",
    "minecraft:tropical_fish",
    "minecraft:pufferfish",
    "minecraft:mushroom_stew",
    "minecraft:suspicious_stew",
    "minecraft:rabbit_stew",
    "minecraft:milk_bucket",
    "minecraft:potion",
    "minecraft:splash_potion",
    "minecraft:lingering_potion",
    "minecraft:book",
    "minecraft:writable_book",
    "minecraft:written_book",
    "minecraft:map",
    "minecraft:empty_map",
    "minecraft:filled_map",
    "minecraft:spyglass",
]);
const FOOD_TAGS = new Set(["minecraft:is_food", "minecraft:food"]);
const HARMLESS_TAGS = new Set([
    "minecraft:is_potion",
    "minecraft:is_armor",
    "minecraft:is_book",
    "minecraft:is_map",
    "minecraft:is_spyglass",
    "minecraft:is_milk",
]);
export function classifyTerritory(_coord, input) {
    if (!input.island?.unlocked)
        return "public";
    return input.island.ownerOrMember
        ? "ownedMemberUnlocked"
        : "foreignPrivateUnlocked";
}
export function classifyTargetTerritory(coord, input) {
    return classifyTerritory(coord, input);
}
export function chunkFromCoord(x, z) {
    return {
        chunkX: Math.floor(x / CHUNK_SIZE),
        chunkZ: Math.floor(z / CHUNK_SIZE),
    };
}
export function blockBreakContextForTarget(harvestable, restrictedHeight, admin, interactBlocks) {
    return { harvestable, restrictedHeight, admin, interactBlocks };
}
export function decideBlockBreak(territory, context) {
    if (context.restrictedHeight)
        return { allow: false, reason: "restricted_height" };
    if (context.admin)
        return { allow: true, reason: "admin" };
    if (territory === "ownedMemberUnlocked")
        return { allow: true, reason: "owned_member" };
    if (territory === "foreignPrivateUnlocked")
        return context.interactBlocks
            ? { allow: true, reason: "visitor_interact_blocks" }
            : { allow: false, reason: "visitor_interact_blocks_denied" };
    return context.harvestable
        ? { allow: true, reason: "public_wilderness_harvestable" }
        : { allow: false, reason: "public_ordinary_block_denied" };
}
export function resolveFaceDestination(block, face) {
    switch (face) {
        case Direction.North:
            return { x: block.x, y: block.y, z: block.z - 1 };
        case Direction.South:
            return { x: block.x, y: block.y, z: block.z + 1 };
        case Direction.East:
            return { x: block.x + 1, y: block.y, z: block.z };
        case Direction.West:
            return { x: block.x - 1, y: block.y, z: block.z };
        case Direction.Up:
            return { x: block.x, y: block.y + 1, z: block.z };
        case Direction.Down:
            return { x: block.x, y: block.y - 1, z: block.z };
    }
}
export function decidePermission(action, territory, permissions, context = {}) {
    if (action === "otherWorldMutation" && context.targetAvailable === false)
        return {
            allow: true,
            cancel: false,
            reason: UNSUPPORTED_WORLD_MUTATION_REASON,
        };
    if (!territory)
        return denied("missing_target_territory_denied");
    if (action === "harmlessItemUse")
        return allowed("harmless_item_use_allowed");
    if (territory === "public") {
        if (action === "normalBlockPlacement")
            return denied("public_normal_placement_denied");
        if (action === "otherWorldMutation" && context.approved !== true)
            return denied("unapproved_public_mutation_denied");
        return allowed(`public_${action}_allowed`);
    }
    if (territory === "ownedMemberUnlocked")
        return allowed(`owned_member_${action}_allowed`);
    switch (action) {
        case "entityInteraction":
            return requires(permissions, ["interactEntities"], "foreign_entity_interaction");
        case "containerAccess":
            return requires(permissions, ["openContainers"], "foreign_container_access");
        case "nonDestructiveBlockInteraction":
            return requires(permissions, ["interactBlocks"], "foreign_block_interaction");
        case "normalBlockPlacement":
        case "approvedBlockTransformation":
        case "contextualBucket":
        case "otherWorldMutation":
            return requires(permissions, ["interactBlocks", "useItems"], `foreign_${action}`);
        case "entityPlacement":
            return requires(permissions, ["interactEntities", "useItems"], "foreign_entity_placement");
    }
}
function allowed(reason) {
    return { allow: true, cancel: false, reason };
}
function denied(reason, required) {
    return { allow: false, cancel: true, reason, required };
}
function requires(permissions, required, reason) {
    return required.every((permission) => permissions[permission] === true)
        ? allowed(`${reason}_allowed`)
        : denied(`${reason}_denied`, required);
}
const BUCKET_ITEM_PATTERN = /(?:^|:)bucket$|(?:water|lava|powder_snow|cod|salmon|tropical_fish|pufferfish|axolotl|tadpole)_bucket$/;
const TRANSFORMATION_TAGS = new Set([
    "minecraft:is_axe",
    "minecraft:is_hoe",
    "minecraft:is_shovel",
    "minecraft:is_fertilizer",
    "minecraft:is_wax",
]);
const TRANSFORMATION_ITEM_IDS = new Set([
    "minecraft:bone_meal",
    "minecraft:rapid_fertilizer",
    "minecraft:honeycomb",
]);
const ENTITY_PLACEMENT_TAGS = new Set(["minecraft:boat", "minecraft:boats"]);
function isTransformationItemId(itemId) {
    return (/(?:^|:)\w+_(?:axe|hoe|shovel)$/.test(itemId) ||
        TRANSFORMATION_ITEM_IDS.has(itemId));
}
function adapterDecision(decision) {
    return {
        allow: decision.allow,
        cancel: decision.cancel,
        reason: decision.reason,
    };
}
export function classifyBlockAction(item, context) {
    if (context.container &&
        !(context.sneaking &&
            item &&
            (item.isBlockPlaceable ||
                ENTITY_PLACEMENT_ITEM_IDS.has(item.id) ||
                item.id.endsWith("_spawn_egg"))))
        return "containerAccess";
    if (!item)
        return "nonDestructiveBlockInteraction";
    const tags = new Set(item.tags ?? []);
    const itemAction = classifyItemAction(item);
    if (itemAction === "entityPlacement")
        return "entityPlacement";
    if (item.isBlockPlaceable || tags.has("minecraft:is_block"))
        return "normalBlockPlacement";
    if (BUCKET_ITEM_PATTERN.test(item.id))
        return "contextualBucket";
    if (isTransformationItemId(item.id) ||
        [...tags].some((tag) => TRANSFORMATION_TAGS.has(tag)))
        return "approvedBlockTransformation";
    if (item.id === "minecraft:milk_bucket")
        return "nonDestructiveBlockInteraction";
    return "nonDestructiveBlockInteraction";
}
export function decideBlockInteraction(input) {
    const action = input.container && !(input.sneaking && input.action !== "containerAccess")
        ? "containerAccess"
        : input.action;
    const destinationAction = action === "normalBlockPlacement" || action === "entityPlacement";
    const hitPermissions = input.hitPermissions ?? input.permissions ?? {};
    const destinationPermissions = input.destinationPermissions ?? input.permissions ?? {};
    const hitRestrictedHeight = input.hitRestrictedHeight ?? input.restrictedHeight ?? false;
    const destinationRestrictedHeight = input.destinationRestrictedHeight ?? input.restrictedHeight ?? false;
    if (action === "normalBlockPlacement") {
        if (hitRestrictedHeight || destinationRestrictedHeight)
            return { allow: false, cancel: true, reason: "restricted_height" };
        if (input.admin)
            return { allow: true, cancel: false, reason: "admin" };
        const hit = decidePermission("nonDestructiveBlockInteraction", input.hitTerritory, hitPermissions);
        if (!hit.allow)
            return adapterDecision(hit);
        if (!input.destinationTerritory)
            return {
                allow: false,
                cancel: true,
                reason: "missing_target_territory_denied",
            };
        return adapterDecision(decidePermission("normalBlockPlacement", input.destinationTerritory, destinationPermissions));
    }
    const restricted = destinationAction
        ? destinationRestrictedHeight
        : hitRestrictedHeight;
    if (restricted)
        return { allow: false, cancel: true, reason: "restricted_height" };
    if (input.admin)
        return { allow: true, cancel: false, reason: "admin" };
    const territory = destinationAction
        ? input.destinationTerritory
        : input.hitTerritory;
    const permissions = destinationAction
        ? destinationPermissions
        : hitPermissions;
    if (!territory || !permissions)
        return {
            allow: false,
            cancel: true,
            reason: "missing_target_territory_denied",
        };
    return adapterDecision(decidePermission(action, territory, permissions));
}
function isMilkableEntity(entity) {
    return (entity.families.some((family) => ["cow", "goat", "mooshroom"].includes(family)) ||
        ["minecraft:cow", "minecraft:goat", "minecraft:mooshroom"].includes(entity.typeId));
}
function isAquaticCaptureTarget(entity) {
    return (entity.families.some((family) => ["fish", "axolotl", "tadpole"].includes(family)) || /(?:fish|axolotl|tadpole)$/.test(entity.typeId));
}
export function classifyEntityAction(item, entity, _emptyHand) {
    if (item?.id === "minecraft:bucket" &&
        (isMilkableEntity(entity) || isAquaticCaptureTarget(entity)))
        return "contextualBucket";
    if (item && classifyItemAction(item) === "entityPlacement")
        return "entityPlacement";
    return "entityInteraction";
}
export function decideEntityInteraction(input) {
    if (input.milkable && input.emptyBucket)
        return { allow: true, cancel: false, reason: "milking_allowed" };
    if (input.domesticEmptyHand)
        return {
            allow: true,
            cancel: false,
            reason: "domestic_empty_hand_allowed",
        };
    if (input.restrictedHeight)
        return { allow: false, cancel: true, reason: "restricted_height" };
    if (input.admin)
        return { allow: true, cancel: false, reason: "admin" };
    return adapterDecision(decidePermission(input.action, input.targetTerritory, input.permissions));
}
export function classifyItemAction(item) {
    const itemId = item.id;
    const tags = new Set(item.tags ?? []);
    const armorId = /_(helmet|chestplate|leggings|boots)$/.test(itemId);
    if (HARMLESS_ITEM_IDS.has(itemId) ||
        armorId ||
        [...tags].some((tag) => FOOD_TAGS.has(tag) || HARMLESS_TAGS.has(tag)))
        return "harmlessItemUse";
    if (ENTITY_PLACEMENT_ITEM_IDS.has(itemId) ||
        itemId.endsWith("_spawn_egg") ||
        [...tags].some((tag) => ENTITY_PLACEMENT_TAGS.has(tag)))
        return "entityPlacement";
    return "otherWorldMutation";
}
export function isDimensionWideBannedItem(itemId, dimensionId) {
    return (dimensionId === ISLAND_DIMENSION_ID &&
        (itemId === "minecraft:ender_pearl" || itemId === "minecraft:chorus_fruit"));
}
function isHarmlessItem(item) {
    return Boolean(item.isFood ||
        item.isMilkBucket ||
        item.isPotion ||
        item.isArmor ||
        item.isBook ||
        item.isMap ||
        item.isSpyglass ||
        classifyItemAction(item) === "harmlessItemUse");
}
export function decideItemUse(input) {
    if (input.dimensionId !== ISLAND_DIMENSION_ID)
        return {
            allow: true,
            cancel: false,
            reject: false,
            reason: "outside_dimension_unchanged",
            observeUnsupported: false,
        };
    if (input.item.id === "minecraft:ender_pearl" ||
        input.item.id === "minecraft:chorus_fruit")
        return {
            allow: false,
            cancel: true,
            reject: true,
            reason: "island_dimension_item_banned",
            observeUnsupported: false,
        };
    if (input.item.id === input.specialItemId)
        return {
            allow: true,
            cancel: false,
            reject: false,
            reason: "special_island_item_allowed",
            observeUnsupported: false,
        };
    if (isHarmlessItem(input.item))
        return {
            allow: true,
            cancel: false,
            reject: false,
            reason: "harmless_item_allowed",
            observeUnsupported: false,
        };
    const entityPlacement = classifyItemAction(input.item) === "entityPlacement";
    return {
        allow: true,
        cancel: false,
        reject: false,
        reason: UNSUPPORTED_WORLD_MUTATION_REASON,
        observeUnsupported: true,
        observationCategory: entityPlacement
            ? "entity_placement"
            : "world_mutation",
        observationEventShape: "itemUse_targetless",
    };
}
export function recordUnsupportedObservation(state, decision) {
    if (!state.enabled ||
        !decision.observeUnsupported ||
        state.count >= state.cap)
        return { ...state, emit: false };
    const count = state.count + 1;
    const emit = (count & (count - 1)) === 0;
    return { ...state, count, emit };
}
export const UNSUPPORTED_WORLD_MUTATION_METRIC = UNSUPPORTED_WORLD_MUTATION_REASON;
