import { BlockPermutation, Direction, EquipmentSlot, GameMode, } from "@minecraft/server";
import { cardinalDirectionFromPlacementFace } from "./CropGrowth";
const DIMENSION = "finearts:island_dimension";
const GROWTH_STATE = "finearts_island_dimension:growth";
const GROUND_BLOCK = "finearts_island_dimension:portobello_moshroom";
const WALL_BLOCK = "finearts_island_dimension:portobello_moshroom_side";
const ITEM = "finearts_island_dimension:portobello_moshroom_item";
function offsetForFace(face) {
    switch (face) {
        case Direction.Up:
            return { x: 0, y: 1, z: 0 };
        case Direction.North:
            return { x: 0, y: 0, z: -1 };
        case Direction.South:
            return { x: 0, y: 0, z: 1 };
        case Direction.East:
            return { x: 1, y: 0, z: 0 };
        case Direction.West:
            return { x: -1, y: 0, z: 0 };
        default:
            return undefined;
    }
}
function withState(permutation, state, value) {
    return permutation.withState(state, value);
}
function isValidSupport(typeId) {
    return ![
        "minecraft:air",
        "minecraft:water",
        "minecraft:flowing_water",
        "minecraft:lava",
        "minecraft:flowing_lava",
    ].includes(typeId);
}
function consumeOne(player) {
    if (player.getGameMode() === GameMode.Creative)
        return;
    const slot = player
        .getComponent("minecraft:equippable")
        ?.getEquipmentSlot(EquipmentSlot.Mainhand);
    const held = slot?.getItem();
    if (!slot || !held || held.typeId !== ITEM)
        return;
    if (held.amount > 1) {
        held.amount -= 1;
        slot.setItem(held);
    }
    else
        slot.setItem(undefined);
}
function place(event) {
    if (event.source.typeId !== "minecraft:player")
        return;
    const player = event.source;
    if (event.block.dimension.id !== DIMENSION) {
        player.sendMessage("§cPortobello can only be planted in the Island Dimension.");
        return;
    }
    if (!isValidSupport(event.block.typeId))
        return;
    const offset = offsetForFace(event.blockFace);
    if (!offset)
        return;
    const target = event.block.offset(offset);
    if (!target || target.typeId !== "minecraft:air")
        return;
    let permutation;
    if (event.blockFace === Direction.Up) {
        permutation = withState(BlockPermutation.resolve(GROUND_BLOCK), GROWTH_STATE, 0);
    }
    else {
        const direction = cardinalDirectionFromPlacementFace(event.blockFace);
        if (!direction)
            return;
        permutation = withState(withState(BlockPermutation.resolve(WALL_BLOCK), GROWTH_STATE, 0), "minecraft:cardinal_direction", direction);
    }
    target.setPermutation(permutation);
    consumeOne(player);
    event.block.dimension.playSound("dig.grass", target.center());
}
export const PORTOBELLO_PLANTER_COMPONENT_NAME = "finearts_island_dimension:portobello_planter";
export const PortobelloPlanterComponent = {
    onUseOn: place,
};
