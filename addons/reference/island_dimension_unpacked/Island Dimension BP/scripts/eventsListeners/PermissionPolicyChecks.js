import { Direction, classifyTerritory, decidePermission, isDimensionWideBannedItem, classifyItemAction, classifyTargetTerritory, chunkFromCoord, decideBlockBreak, blockBreakContextForTarget, classifyBlockAction, classifyEntityAction, decideBlockInteraction, decideEntityInteraction, decideItemUse, recordUnsupportedObservation, resolveFaceDestination, } from "./PermissionPolicy";
const none = {};
const bothBlocks = { interactBlocks: true, useItems: true };
export function runPermissionPolicyChecks() {
    checkTerritories();
    checkTargetComposition();
    checkDestinations();
    checkActionMatrix();
    checkBlockBreakPolicy();
    checkBlockAdapterPolicy();
    checkEntityAdapterPolicy();
    checkItemClassification();
    checkUnsupportedFallback();
    checkItemUsePolicy();
}
function checkTerritories() {
    const publicInputs = [
        {},
        { island: { unlocked: false, ownerOrMember: true } },
        { island: { unlocked: false, ownerOrMember: false } },
    ];
    for (const input of publicInputs)
        assertEqual(classifyTerritory({ x: 0, y: 64, z: 0 }, input), "public", "public territory");
    assertEqual(classifyTerritory({ x: 0, y: 64, z: 0 }, { island: { unlocked: true, ownerOrMember: true } }), "ownedMemberUnlocked", "owned/member territory");
    assertEqual(classifyTerritory({ x: 0, y: 64, z: 0 }, { island: { unlocked: true, ownerOrMember: false } }), "foreignPrivateUnlocked", "foreign territory");
}
function checkTargetComposition() {
    const target = { x: 16, y: 64, z: -1 };
    assertDeepEqual(chunkFromCoord(target.x, target.z), { chunkX: 1, chunkZ: -1 }, "negative chunk math");
    assertDeepEqual(chunkFromCoord(15, 15), { chunkX: 0, chunkZ: 0 }, "lower chunk boundary");
    assertDeepEqual(chunkFromCoord(16, 16), { chunkX: 1, chunkZ: 1 }, "upper chunk boundary");
    const cases = [
        [{}, "public"],
        [{ island: { unlocked: false, ownerOrMember: true } }, "public"],
        [
            { island: { unlocked: true, ownerOrMember: true } },
            "ownedMemberUnlocked",
        ],
        [
            { island: { unlocked: true, ownerOrMember: false } },
            "foreignPrivateUnlocked",
        ],
    ];
    for (const [input, expected] of cases)
        assertEqual(classifyTargetTerritory(target, input), expected, `target composition ${expected}`);
    assertEqual(classifyTargetTerritory(target, {
        island: { unlocked: true, ownerOrMember: false },
    }), "foreignPrivateUnlocked", "target not actor location");
}
function checkBlockBreakPolicy() {
    const lockedIslandPublic = classifyTargetTerritory({ x: 16, y: 64, z: 16 }, { island: { unlocked: false, ownerOrMember: true } });
    assertEqual(lockedIslandPublic, "public", "locked island chunk is public for break");
    assert(decideBlockBreak(lockedIslandPublic, blockBreakContextForTarget(true, false, false, false)).allow, "locked public harvestable break");
    assert(!decideBlockBreak(lockedIslandPublic, {
        harvestable: false,
        restrictedHeight: false,
        admin: false,
        interactBlocks: false,
    }).allow, "locked public ordinary break denied");
    assert(decideBlockBreak("public", {
        harvestable: true,
        restrictedHeight: false,
        admin: false,
        interactBlocks: false,
    }).allow, "public harvestable break");
    assert(!decideBlockBreak("public", {
        harvestable: false,
        restrictedHeight: false,
        admin: false,
        interactBlocks: false,
    }).allow, "ordinary public break denied");
    assert(decideBlockBreak("ownedMemberUnlocked", {
        harvestable: false,
        restrictedHeight: false,
        admin: false,
        interactBlocks: false,
    }).allow, "owner/member break");
    assert(!decideBlockBreak("foreignPrivateUnlocked", {
        harvestable: false,
        restrictedHeight: false,
        admin: false,
        interactBlocks: false,
    }).allow, "foreign break denied");
    assert(decideBlockBreak("foreignPrivateUnlocked", {
        harvestable: false,
        restrictedHeight: false,
        admin: false,
        interactBlocks: true,
    }).allow, "foreign interactBlocks break");
    assert(!decideBlockBreak("public", {
        harvestable: true,
        restrictedHeight: true,
        admin: true,
        interactBlocks: true,
    }).allow, "restricted height before admin");
    assert(decideBlockBreak("public", {
        harvestable: false,
        restrictedHeight: false,
        admin: true,
        interactBlocks: false,
    }).allow, "admin outside restricted height");
}
function checkDestinations() {
    const origin = { x: 15, y: 10, z: 16 };
    assertDeepEqual(resolveFaceDestination(origin, Direction.East), { x: 16, y: 10, z: 16 }, "east boundary");
    assertDeepEqual(resolveFaceDestination({ x: 16, y: 10, z: 16 }, Direction.West), { x: 15, y: 10, z: 16 }, "west boundary");
    assertDeepEqual(resolveFaceDestination({ x: -1, y: 10, z: -1 }, Direction.North), { x: -1, y: 10, z: -2 }, "negative north");
    assertDeepEqual(resolveFaceDestination(origin, Direction.South), { x: 15, y: 10, z: 17 }, "south");
    assertDeepEqual(resolveFaceDestination(origin, Direction.Up), { x: 15, y: 11, z: 16 }, "up y");
    assertDeepEqual(resolveFaceDestination(origin, Direction.Down), { x: 15, y: 9, z: 16 }, "down y");
    assertEqual(Math.floor(-1 / 16), -1, "negative chunk boundary");
}
function checkActionMatrix() {
    const actions = [
        "harmlessItemUse",
        "nonDestructiveBlockInteraction",
        "containerAccess",
        "normalBlockPlacement",
        "approvedBlockTransformation",
        "contextualBucket",
        "entityInteraction",
        "entityPlacement",
        "otherWorldMutation",
    ];
    for (const action of actions) {
        const publicDecision = decidePermission(action, "public", none, action === "otherWorldMutation" ? { approved: true } : undefined);
        if (action === "normalBlockPlacement")
            assert(!publicDecision.allow, "public placement denied");
        else
            assert(publicDecision.allow, `public ${action} allowed`);
    }
    assert(decidePermission("normalBlockPlacement", "ownedMemberUnlocked", none).allow, "owned placement");
    assert(!decidePermission("entityInteraction", "foreignPrivateUnlocked", none)
        .allow, "foreign entity denied");
    assert(decidePermission("entityInteraction", "foreignPrivateUnlocked", {
        interactEntities: true,
    }).allow, "foreign entity permission");
    assert(!decidePermission("containerAccess", "foreignPrivateUnlocked", none).allow, "foreign container denied");
    assert(decidePermission("containerAccess", "foreignPrivateUnlocked", {
        openContainers: true,
    }).allow, "foreign container permission");
    assert(decidePermission("nonDestructiveBlockInteraction", "foreignPrivateUnlocked", { interactBlocks: true }).allow, "foreign block permission");
    for (const action of [
        "normalBlockPlacement",
        "approvedBlockTransformation",
        "contextualBucket",
        "otherWorldMutation",
    ]) {
        const context = action === "otherWorldMutation"
            ? { targetAvailable: true, approved: true }
            : undefined;
        for (const permissions of [
            none,
            { interactBlocks: true },
            { useItems: true },
        ])
            assert(!decidePermission(action, "foreignPrivateUnlocked", permissions, context).allow, `${action} missing dual permission`);
        assert(decidePermission(action, "foreignPrivateUnlocked", bothBlocks, context)
            .allow, `${action} dual permission`);
    }
    for (const permissions of [
        none,
        { interactEntities: true },
        { useItems: true },
    ])
        assert(!decidePermission("entityPlacement", "foreignPrivateUnlocked", permissions).allow, "entity placement missing dual permission");
    assert(decidePermission("entityPlacement", "foreignPrivateUnlocked", {
        interactEntities: true,
        useItems: true,
    }).allow, "entity placement dual permission");
    assert(decidePermission("harmlessItemUse", "foreignPrivateUnlocked", none).allow, "harmless foreign use");
    assert(!decidePermission("otherWorldMutation", "public", none).allow, "public mutation omitted approval denied");
    assert(!decidePermission("otherWorldMutation", "public", none, { approved: false })
        .allow, "public mutation explicit denial");
    assert(decidePermission("otherWorldMutation", "public", none, { approved: true })
        .allow, "public mutation explicit approval");
    assert(!decidePermission("containerAccess", undefined, none).allow, "missing target territory fails closed");
    assertEqual(decidePermission("containerAccess", undefined, none).reason, "missing_target_territory_denied", "missing territory reason");
}
function checkBlockAdapterPolicy() {
    const foreign = "foreignPrivateUnlocked";
    const publicTerritory = "public";
    const owned = "ownedMemberUnlocked";
    const deniedPermissions = [
        none,
        { interactBlocks: true },
        { useItems: true },
    ];
    const actions = [
        "normalBlockPlacement",
        "approvedBlockTransformation",
        "contextualBucket",
    ];
    for (const action of actions) {
        const foreignHit = action === "normalBlockPlacement" ? publicTerritory : foreign;
        const foreignDestination = action === "normalBlockPlacement" ? foreign : publicTerritory;
        for (const permissions of deniedPermissions) {
            const input = {
                action,
                hitTerritory: foreignHit,
                destinationTerritory: foreignDestination,
                permissions,
                restrictedHeight: false,
                admin: false,
            };
            const denied = decideBlockInteraction(input);
            assert(!denied.allow && denied.cancel, `${action} foreign missing permission cancels`);
        }
        const foreignAllowed = decideBlockInteraction({
            action,
            hitTerritory: foreignHit,
            destinationTerritory: foreignDestination,
            permissions: bothBlocks,
            restrictedHeight: false,
            admin: false,
        });
        assert(foreignAllowed.allow && !foreignAllowed.cancel, `${action} foreign both permissions`);
        const publicDecision = decideBlockInteraction({
            action,
            hitTerritory: publicTerritory,
            destinationTerritory: publicTerritory,
            permissions: none,
            restrictedHeight: false,
            admin: false,
        });
        assert(action === "normalBlockPlacement"
            ? !publicDecision.allow && publicDecision.cancel
            : publicDecision.allow && !publicDecision.cancel, `${action} public decision`);
    }
    assert(!decideBlockInteraction({
        action: "normalBlockPlacement",
        hitTerritory: publicTerritory,
        destinationTerritory: publicTerritory,
        permissions: none,
        restrictedHeight: false,
        admin: false,
    }).allow, "public placement denied");
    assert(decideBlockInteraction({
        action: "approvedBlockTransformation",
        hitTerritory: publicTerritory,
        destinationTerritory: publicTerritory,
        permissions: none,
        restrictedHeight: false,
        admin: false,
    }).allow, "locked/public approved mutation policy");
    assert(decideBlockInteraction({
        action: "normalBlockPlacement",
        hitTerritory: owned,
        destinationTerritory: owned,
        permissions: none,
        restrictedHeight: false,
        admin: false,
    }).allow, "owned placement allowed");
    assert(!decideBlockInteraction({
        action: "normalBlockPlacement",
        hitTerritory: foreign,
        destinationTerritory: owned,
        hitPermissions: none,
        destinationPermissions: none,
        hitRestrictedHeight: false,
        destinationRestrictedHeight: false,
        admin: false,
    }).allow, "foreign hit requires hit interactBlocks");
    assert(decideBlockInteraction({
        action: "normalBlockPlacement",
        hitTerritory: foreign,
        destinationTerritory: owned,
        hitPermissions: { interactBlocks: true },
        destinationPermissions: none,
        hitRestrictedHeight: false,
        destinationRestrictedHeight: false,
        admin: false,
    }).allow, "foreign hit with interactBlocks reaches owned destination");
    assert(decideBlockInteraction({
        action: "normalBlockPlacement",
        hitTerritory: publicTerritory,
        destinationTerritory: owned,
        hitPermissions: none,
        destinationPermissions: none,
        hitRestrictedHeight: false,
        destinationRestrictedHeight: false,
        admin: false,
    }).allow, "public hit owned destination allowed");
    assert(!decideBlockInteraction({
        action: "normalBlockPlacement",
        hitTerritory: publicTerritory,
        destinationTerritory: foreign,
        hitPermissions: none,
        destinationPermissions: { interactBlocks: true },
        hitRestrictedHeight: false,
        destinationRestrictedHeight: false,
        admin: false,
    }).allow, "foreign destination requires both permissions");
    assert(decideBlockInteraction({
        action: "normalBlockPlacement",
        hitTerritory: publicTerritory,
        destinationTerritory: foreign,
        hitPermissions: none,
        destinationPermissions: bothBlocks,
        hitRestrictedHeight: false,
        destinationRestrictedHeight: false,
        admin: false,
    }).allow, "foreign destination dual permission");
    assert(decideBlockInteraction({
        action: "containerAccess",
        hitTerritory: foreign,
        destinationTerritory: publicTerritory,
        permissions: { openContainers: true },
        container: true,
        restrictedHeight: false,
        admin: false,
    }).allow, "container uses hit target");
    assert(!decideBlockInteraction({
        action: "containerAccess",
        hitTerritory: foreign,
        destinationTerritory: publicTerritory,
        permissions: none,
        container: true,
        restrictedHeight: false,
        admin: false,
    }).allow, "container foreign denied before held action");
    assert(decideBlockInteraction({
        action: "nonDestructiveBlockInteraction",
        hitTerritory: publicTerritory,
        destinationTerritory: foreign,
        permissions: none,
        restrictedHeight: false,
        admin: false,
    }).allow, "block interaction uses hit target");
    assert(!decideBlockInteraction({
        action: "normalBlockPlacement",
        hitTerritory: publicTerritory,
        destinationTerritory: foreign,
        permissions: none,
        restrictedHeight: false,
        admin: false,
    }).allow, "actor public destination foreign denied");
    assert(decideBlockInteraction({
        action: "normalBlockPlacement",
        hitTerritory: foreign,
        destinationTerritory: publicTerritory,
        permissions: none,
        restrictedHeight: false,
        admin: false,
    }).allow === false, "public destination still normal placement denied");
    assert(!decideBlockInteraction({
        action: "approvedBlockTransformation",
        hitTerritory: publicTerritory,
        destinationTerritory: publicTerritory,
        permissions: none,
        restrictedHeight: true,
        admin: true,
    }).allow, "restricted mutation before admin");
    assert(decideBlockInteraction({
        action: "approvedBlockTransformation",
        hitTerritory: publicTerritory,
        destinationTerritory: publicTerritory,
        permissions: none,
        restrictedHeight: false,
        admin: true,
    }).allow, "admin mutation outside restricted band");
    assertEqual(classifyBlockAction({ id: "minecraft:diamond_pickaxe", tags: ["minecraft:is_tool"] }, { container: true }), "containerAccess", "container precedence");
    assertEqual(classifyBlockAction({ id: "minecraft:stone", isBlockPlaceable: true }, { container: true, sneaking: true }), "normalBlockPlacement", "sneak container block placement");
    assertEqual(classifyBlockAction({ id: "minecraft:boat" }, { container: true, sneaking: true }), "entityPlacement", "sneak container entity placement");
    assertEqual(classifyBlockAction({ id: "minecraft:stone", isBlockPlaceable: true }, {}), "normalBlockPlacement", "vanilla block placement without tag");
    assertEqual(classifyBlockAction({ id: "minecraft:wheat_seeds", isBlockPlaceable: true }, {}), "normalBlockPlacement", "vanilla seed placer");
    assertEqual(classifyBlockAction({
        id: "finearts_island_dimension:storm_coconut_slice",
        isBlockPlaceable: true,
    }, {}), "normalBlockPlacement", "custom coconut placer");
    assertEqual(classifyBlockAction({
        id: "finearts_island_dimension:crimson_dragon_fruit",
        isBlockPlaceable: true,
    }, {}), "normalBlockPlacement", "custom crop placer");
    assertEqual(classifyBlockAction({ id: "finearts_island_dimension:island_portal", isBlockPlaceable: true }, {}), "normalBlockPlacement", "custom portal placer");
    assertEqual(classifyBlockAction({ id: "minecraft:iron_axe" }, {}), "approvedBlockTransformation", "untagged axe transformation");
    assertEqual(classifyBlockAction({ id: "minecraft:diamond_hoe" }, {}), "approvedBlockTransformation", "untagged hoe transformation");
    assertEqual(classifyBlockAction({ id: "minecraft:stone_shovel" }, {}), "approvedBlockTransformation", "untagged shovel transformation");
    assertEqual(classifyBlockAction({ id: "minecraft:diamond_pickaxe" }, {}), "nonDestructiveBlockInteraction", "pickaxe not transformation");
    assertEqual(classifyBlockAction({ id: "minecraft:water_bucket" }, {}), "contextualBucket", "fluid bucket");
    assertEqual(classifyBlockAction({ id: "minecraft:cod_bucket" }, {}), "contextualBucket", "fish bucket");
    assertEqual(classifyBlockAction({ id: "minecraft:bone_meal" }, {}), "approvedBlockTransformation", "fertilizer transformation");
    assertEqual(classifyBlockAction({ id: "minecraft:rapid_fertilizer" }, {}), "approvedBlockTransformation", "rapid fertilizer transformation");
    assertEqual(classifyBlockAction({ id: "minecraft:milk_bucket" }, {}), "nonDestructiveBlockInteraction", "milk bucket is not block mutation");
    assertEqual(classifyBlockAction({ id: "finearts_island_dimension:pirate_ship_item" }, {}), "entityPlacement", "custom pirate ship entity placement");
    assertEqual(classifyBlockAction({ id: "minecraft:boat", tags: ["minecraft:boats"] }, {}), "entityPlacement", "boat tag entity placement");
}
function checkEntityAdapterPolicy() {
    const foreign = "foreignPrivateUnlocked";
    const publicTerritory = "public";
    assert(decideEntityInteraction({
        action: "entityInteraction",
        targetTerritory: publicTerritory,
        permissions: none,
        restrictedHeight: false,
        admin: false,
    }).allow, "public entity interaction");
    const foreignEntityDenied = decideEntityInteraction({
        action: "entityInteraction",
        targetTerritory: foreign,
        permissions: none,
        restrictedHeight: false,
        admin: false,
    });
    assert(!foreignEntityDenied.allow && foreignEntityDenied.cancel, "foreign entity interaction denied");
    assert(decideEntityInteraction({
        action: "entityInteraction",
        targetTerritory: foreign,
        permissions: { interactEntities: true },
        restrictedHeight: false,
        admin: false,
    }).allow, "foreign entity interaction permission");
    for (const permissions of [
        none,
        { interactEntities: true },
        { useItems: true },
    ])
        assert(!decideEntityInteraction({
            action: "entityPlacement",
            targetTerritory: foreign,
            permissions,
            restrictedHeight: false,
            admin: false,
        }).allow, "foreign entity placement missing permission");
    assert(decideEntityInteraction({
        action: "entityPlacement",
        targetTerritory: foreign,
        permissions: { interactEntities: true, useItems: true },
        restrictedHeight: false,
        admin: false,
    }).allow, "foreign entity placement both permissions");
    assert(decideEntityInteraction({
        action: "contextualBucket",
        targetTerritory: foreign,
        permissions: { interactBlocks: true, useItems: true },
        restrictedHeight: false,
        admin: false,
        milkable: false,
        emptyBucket: true,
    }).allow, "foreign aquatic capture dual permission");
    const aquaticDenied = decideEntityInteraction({
        action: "contextualBucket",
        targetTerritory: foreign,
        permissions: none,
        restrictedHeight: false,
        admin: false,
        milkable: false,
        emptyBucket: true,
    });
    assert(!aquaticDenied.allow && aquaticDenied.cancel, "foreign aquatic capture denied");
    assert(decideEntityInteraction({
        action: "contextualBucket",
        targetTerritory: foreign,
        permissions: none,
        restrictedHeight: false,
        admin: false,
        milkable: true,
        emptyBucket: true,
    }).allow, "milking exempt");
    assert(decideEntityInteraction({
        action: "contextualBucket",
        targetTerritory: foreign,
        permissions: none,
        restrictedHeight: true,
        admin: true,
        milkable: true,
        emptyBucket: true,
    }).allow, "milking precedes restricted height");
    assert(decideEntityInteraction({
        action: "entityInteraction",
        targetTerritory: foreign,
        permissions: none,
        restrictedHeight: false,
        admin: false,
        domesticEmptyHand: true,
    }).allow, "domestic empty hand preserved");
    assert(decideEntityInteraction({
        action: "entityInteraction",
        targetTerritory: foreign,
        permissions: none,
        restrictedHeight: true,
        admin: true,
        domesticEmptyHand: true,
    }).allow, "domestic empty hand precedes restricted height");
    assert(!decideEntityInteraction({
        action: "contextualBucket",
        targetTerritory: foreign,
        permissions: bothBlocks,
        restrictedHeight: true,
        admin: true,
        milkable: false,
        emptyBucket: true,
    }).allow, "aquatic capture restricted height denied");
    assert(!decideEntityInteraction({
        action: "entityInteraction",
        targetTerritory: foreign,
        permissions: { interactEntities: true },
        restrictedHeight: true,
        admin: true,
    }).allow, "entity interaction restricted height denied");
    assertEqual(classifyEntityAction({ id: "minecraft:bucket" }, { typeId: "minecraft:cow", families: ["cow"] }, true), "contextualBucket", "milkable bucket");
    assertEqual(classifyEntityAction({ id: "minecraft:bucket" }, { typeId: "minecraft:cod", families: ["fish"] }, true), "contextualBucket", "fish bucket");
    assertEqual(classifyEntityAction({ id: "minecraft:boat" }, { typeId: "minecraft:cow", families: [] }, false), "entityPlacement", "entity placement on entity");
    assertEqual(classifyEntityAction(undefined, { typeId: "minecraft:cow", families: ["cow"] }, true), "entityInteraction", "empty hand entity interaction");
}
function checkItemClassification() {
    const harmless = [
        { id: "minecraft:apple", tags: ["minecraft:is_food"] },
        { id: "minecraft:tagged_food", tags: ["minecraft:is_food"] },
        { id: "minecraft:bread" },
        { id: "minecraft:beef" },
        { id: "minecraft:potion" },
        { id: "minecraft:diamond_helmet" },
        { id: "minecraft:book" },
        { id: "minecraft:map" },
        { id: "minecraft:filled_map" },
        { id: "minecraft:spyglass" },
        { id: "minecraft:milk_bucket" },
    ];
    for (const item of harmless)
        assertEqual(classifyItemAction(item), "harmlessItemUse", `${item.id} is harmless`);
    for (const item of [
        "oak_boat",
        "oak_chest_boat",
        "bamboo_raft",
        "bamboo_chest_raft",
        "minecart",
        "chest_minecart",
        "hopper_minecart",
        "tnt_minecart",
        "zombie_spawn_egg",
        "armor_stand",
    ])
        assertEqual(classifyItemAction({ id: `minecraft:${item}` }), "entityPlacement", `${item} is entity placement`);
    assertEqual(classifyItemAction({ id: "minecraft:water_bucket" }), "otherWorldMutation", "fluid bucket mutates world");
    assertEqual(classifyItemAction({ id: "minecraft:mystery_item" }), "otherWorldMutation", "unknown defaults to mutation");
    for (const territory of [
        "public",
        "ownedMemberUnlocked",
        "foreignPrivateUnlocked",
    ]) {
        assert(isDimensionWideBannedItem("minecraft:ender_pearl", "finearts:island_dimension"), `${territory} pearl ban`);
        assert(isDimensionWideBannedItem("minecraft:chorus_fruit", "finearts:island_dimension"), `${territory} chorus ban`);
    }
    assert(!isDimensionWideBannedItem("minecraft:ender_pearl", "minecraft:overworld"), "other dimension pearl control");
    assert(!isDimensionWideBannedItem("minecraft:chorus_fruit", "minecraft:overworld"), "other dimension chorus control");
}
function checkUnsupportedFallback() {
    const decision = decidePermission("otherWorldMutation", undefined, none, {
        targetAvailable: false,
    });
    assert(decision.allow, "unsupported mutation allowed");
    assertEqual(decision.reason, "unsupported_world_mutation_allowed", "unsupported reason metric");
    assert(!decision.cancel, "unsupported mutation is not cancelled");
    assert(!decidePermission("otherWorldMutation", "foreignPrivateUnlocked", none, {
        targetAvailable: true,
    }).allow, "supported foreign mutation denied");
}
function checkItemUsePolicy() {
    const territories = [
        "public",
        "locked",
        "ownedMemberUnlocked",
        "foreignPrivateUnlocked",
    ];
    for (const territory of territories) {
        const pearl = decideItemUse({
            dimensionId: "finearts:island_dimension",
            item: { id: "minecraft:ender_pearl" },
            specialItemId: "finearts_island_dimension:island_manager",
        });
        const chorus = decideItemUse({
            dimensionId: "finearts:island_dimension",
            item: { id: "minecraft:chorus_fruit" },
            specialItemId: "finearts_island_dimension:island_manager",
        });
        assert(!pearl.allow && pearl.cancel && pearl.reject, `${territory} pearl banned`);
        assert(!chorus.allow && chorus.cancel && chorus.reject, `${territory} chorus banned`);
    }
    for (const item of [
        { id: "minecraft:apple", isFood: true },
        { id: "minecraft:bread", tags: ["minecraft:is_food"] },
        { id: "finearts_island_dimension:custom_food", isFood: true },
        { id: "minecraft:milk_bucket", isMilkBucket: true },
        { id: "minecraft:potion", isPotion: true },
        { id: "minecraft:diamond_helmet", isArmor: true },
        { id: "minecraft:book", isBook: true },
        { id: "minecraft:filled_map", isMap: true },
        { id: "minecraft:spyglass", isSpyglass: true },
    ]) {
        const decision = decideItemUse({
            dimensionId: "finearts:island_dimension",
            item,
            specialItemId: "finearts_island_dimension:island_manager",
        });
        assert(decision.allow && !decision.cancel && !decision.observeUnsupported, `${item.id} harmless allow`);
    }
    const special = decideItemUse({
        dimensionId: "finearts:island_dimension",
        item: { id: "finearts_island_dimension:island_manager" },
        specialItemId: "finearts_island_dimension:island_manager",
    });
    assert(special.allow && !special.observeUnsupported, "special island item allow");
    for (const item of [
        "minecraft:boat",
        "finearts_island_dimension:pirate_ship_item",
        "minecraft:diamond_sword",
        "minecraft:unknown_item",
    ]) {
        const decision = decideItemUse({
            dimensionId: "finearts:island_dimension",
            item: { id: item },
            specialItemId: "finearts_island_dimension:island_manager",
        });
        assert(decision.allow && !decision.cancel && decision.observeUnsupported, `${item} unsupported allow`);
        assertEqual(decision.reason, "unsupported_world_mutation_allowed", `${item} unsupported reason`);
        assert(decision.observationEventShape === "itemUse_targetless", `${item} unsupported event shape`);
    }
    const outsidePearl = decideItemUse({
        dimensionId: "minecraft:overworld",
        item: { id: "minecraft:ender_pearl" },
        specialItemId: "finearts_island_dimension:island_manager",
    });
    const outsideChorus = decideItemUse({
        dimensionId: "minecraft:nether",
        item: { id: "minecraft:chorus_fruit" },
        specialItemId: "finearts_island_dimension:island_manager",
    });
    assert(outsidePearl.allow &&
        !outsidePearl.cancel &&
        !outsidePearl.observeUnsupported, "outside pearl unchanged");
    assert(outsideChorus.allow &&
        !outsideChorus.cancel &&
        !outsideChorus.observeUnsupported, "outside chorus unchanged");
    const disabled = recordUnsupportedObservation({ enabled: false, count: 0, cap: 4 }, { observeUnsupported: true });
    assertEqual(disabled.count, 0, "disabled observation does not count");
    const first = recordUnsupportedObservation({ enabled: true, count: 0, cap: 4 }, { observeUnsupported: true });
    assert(first.emit && first.count === 1, "first observation sampled");
    const capped = recordUnsupportedObservation({ enabled: true, count: 4, cap: 4 }, { observeUnsupported: true });
    assert(!capped.emit && capped.count === 4, "observation cap bounded");
}
function assert(condition, message) {
    if (!condition)
        throw new Error(message);
}
function assertEqual(actual, expected, message) {
    if (actual !== expected)
        throw new Error(`${message}: ${String(actual)} !== ${String(expected)}`);
}
function assertDeepEqual(actual, expected, message) {
    if (JSON.stringify(actual) !== JSON.stringify(expected))
        throw new Error(`${message}: ${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`);
}
