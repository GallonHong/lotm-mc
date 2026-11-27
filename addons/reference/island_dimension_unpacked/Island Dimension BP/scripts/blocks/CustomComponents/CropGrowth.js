import { BlockPermutation, Direction, EquipmentSlot, GameMode, } from "@minecraft/server";
const CARDINAL_DIRECTION_STATE = "minecraft:cardinal_direction";
export function cardinalDirectionFromPlacementFace(face) {
    switch (face) {
        case Direction.North:
            return "south";
        case Direction.South:
            return "north";
        case Direction.East:
            return "west";
        case Direction.West:
            return "east";
        default:
            return undefined;
    }
}
export class CropGrowth {
    constructor() {
        this.component = {
            beforeOnPlayerPlace: (event, context) => this.beforePlace(event, context),
            onPlace: (event, context) => this.onPlace(event, context),
            onRandomTick: (event, context) => this.onRandomTick(event, context),
            onPlayerInteract: (event, context) => this.onPlayerInteract(event, context),
        };
    }
    static getComponent() {
        return CropGrowth.instance.component;
    }
    getParameters(context) {
        const value = context.params;
        if (!value || typeof value !== "object")
            return undefined;
        const candidate = value;
        const fertilizer = candidate.growth_on_fertilize;
        if (typeof candidate.growth_state !== "string" ||
            typeof candidate.max_growth !== "number" ||
            typeof candidate.min_light_level !== "number" ||
            typeof candidate.farmland_search_range !== "number" ||
            typeof candidate.farmland_speed_modifier !== "number" ||
            typeof candidate.farmland_moisture_speed_modifier !== "number" ||
            typeof candidate.neighboring_farmland_speed_multiplier !== "number" ||
            typeof candidate.crowding_speed_multiplier !== "number" ||
            typeof candidate.growth_speed_multiplier !== "number" ||
            !Number.isFinite(candidate.growth_speed_multiplier) ||
            candidate.growth_speed_multiplier <= 0 ||
            typeof candidate.required_dimension !== "string" ||
            (candidate.direction_from_face !== undefined &&
                typeof candidate.direction_from_face !== "boolean") ||
            !Array.isArray(fertilizer) ||
            fertilizer.length !== 2 ||
            typeof fertilizer[0] !== "number" ||
            typeof fertilizer[1] !== "number")
            return undefined;
        return {
            growth_state: candidate.growth_state,
            max_growth: candidate.max_growth,
            min_light_level: candidate.min_light_level,
            farmland_search_range: candidate.farmland_search_range,
            farmland_speed_modifier: candidate.farmland_speed_modifier,
            farmland_moisture_speed_modifier: candidate.farmland_moisture_speed_modifier,
            neighboring_farmland_speed_multiplier: candidate.neighboring_farmland_speed_multiplier,
            crowding_speed_multiplier: candidate.crowding_speed_multiplier,
            growth_speed_multiplier: candidate.growth_speed_multiplier,
            growth_on_fertilize: [fertilizer[0], fertilizer[1]],
            required_dimension: candidate.required_dimension,
            direction_from_face: candidate.direction_from_face === true,
        };
    }
    beforePlace(event, context) {
        const parameters = this.getParameters(context);
        if (!parameters)
            return;
        if (event.dimension.id !== parameters.required_dimension) {
            event.cancel = true;
            event.player?.sendMessage("§cThis crop can only be planted in the Island Dimension.");
            return;
        }
        if (!parameters.direction_from_face)
            return;
        const direction = cardinalDirectionFromPlacementFace(event.face);
        if (!direction) {
            event.cancel = true;
            return;
        }
        event.permutationToPlace = event.permutationToPlace.withState(CARDINAL_DIRECTION_STATE, direction);
    }
    onPlace(event, context) {
        if (!event.dimension.isChunkLoaded(event.block.location))
            return;
        const parameters = this.getParameters(context);
        if (parameters && event.dimension.id !== parameters.required_dimension)
            this.pop(event.block);
    }
    onRandomTick(event, context) {
        if (!event.dimension.isChunkLoaded(event.block.location))
            return;
        const parameters = this.getParameters(context);
        if (!parameters)
            return;
        if (event.dimension.id !== parameters.required_dimension) {
            this.pop(event.block);
            return;
        }
        if (event.block.getLightLevel() < parameters.min_light_level)
            return;
        const growth = this.getGrowth(event.block, parameters.growth_state);
        if (growth === undefined || growth >= parameters.max_growth)
            return;
        const speed = this.getGrowthSpeed(event.block, parameters);
        if (this.randomInt(0, Math.floor(25 / Math.max(0.001, speed))) === 0) {
            this.grow(event.block, parameters.growth_state, growth + 1);
        }
    }
    getGrowthSpeed(block, parameters) {
        let speed = 1;
        const range = Math.max(0, Math.floor(parameters.farmland_search_range));
        for (let x = -range; x <= range; x++) {
            for (let z = -range; z <= range; z++) {
                const farmland = block.dimension.getBlock({
                    x: block.location.x + x,
                    y: block.location.y - 1,
                    z: block.location.z + z,
                });
                if (farmland?.typeId !== "minecraft:farmland")
                    continue;
                const moisture = farmland.permutation.getState("moisturized_amount");
                let contribution = parameters.farmland_speed_modifier;
                if (typeof moisture === "number" && moisture > 0) {
                    contribution += parameters.farmland_moisture_speed_modifier;
                }
                if (x !== 0 || z !== 0)
                    contribution *= parameters.neighboring_farmland_speed_multiplier;
                speed += contribution;
            }
        }
        const sameCrop = (x, z) => block.dimension.getBlock({
            x: block.location.x + x,
            y: block.location.y,
            z: block.location.z + z,
        })?.typeId === block.typeId;
        const crowdedAcrossAxes = (sameCrop(-1, 0) || sameCrop(1, 0)) &&
            (sameCrop(0, -1) || sameCrop(0, 1));
        const crowdedDiagonally = sameCrop(-1, -1) || sameCrop(-1, 1) || sameCrop(1, -1) || sameCrop(1, 1);
        if (crowdedAcrossAxes || crowdedDiagonally)
            speed *= parameters.crowding_speed_multiplier;
        return speed * parameters.growth_speed_multiplier;
    }
    randomInt(minimum, maximum) {
        return minimum + Math.floor(Math.random() * (maximum - minimum + 1));
    }
    onPlayerInteract(event, context) {
        if (!event.dimension.isChunkLoaded(event.block.location))
            return;
        const parameters = this.getParameters(context);
        if (!parameters || !event.player)
            return;
        if (event.dimension.id !== parameters.required_dimension) {
            this.pop(event.block);
            return;
        }
        const slot = event.player
            .getComponent("minecraft:equippable")
            ?.getEquipmentSlot(EquipmentSlot.Mainhand);
        const item = slot?.getItem();
        if (!slot || !item || item.typeId !== "minecraft:bone_meal")
            return;
        const growth = this.getGrowth(event.block, parameters.growth_state);
        if (growth === undefined || growth >= parameters.max_growth)
            return;
        const [minimum, maximum] = parameters.growth_on_fertilize;
        this.grow(event.block, parameters.growth_state, Math.min(parameters.max_growth, growth + minimum + Math.floor(Math.random() * (maximum - minimum + 1))));
        if (event.player.getGameMode() !== GameMode.Creative) {
            if (item.amount > 1) {
                item.amount--;
                slot.setItem(item);
            }
            else
                slot.setItem(undefined);
        }
        const location = event.block.center();
        event.dimension.playSound("item.bone_meal.use", location);
        event.dimension.spawnParticle("minecraft:crop_growth_emitter", location);
    }
    getGrowth(block, state) {
        // Custom state names are runtime data and cannot be represented by the vanilla BlockStateSuperset.
        const permutation = block.permutation;
        const value = permutation.getState(state);
        return typeof value === "number" ? value : undefined;
    }
    grow(block, state, growth) {
        // See getGrowth: the generated typings only enumerate vanilla state names.
        const permutation = block.permutation;
        block.setPermutation(permutation.withState(state, growth));
    }
    pop(block) {
        block.setPermutation(BlockPermutation.resolve("minecraft:air"));
    }
}
CropGrowth.componentName = "finearts_island_dimension:crop_growth";
CropGrowth.instance = new CropGrowth();
