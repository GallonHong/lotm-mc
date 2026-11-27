import { BlockPermutation, world, } from "@minecraft/server";
const VOLCANO_MELON_CROP = "finearts_island_dimension:volcano_melon_crop";
const VOLCANO_MELON = "finearts_island_dimension:volcano_melon";
const VOLCANO_MELON_DIRECTION_STATE = "finearts_island_dimension:fruit_direction";
const UNLINKED_DIRECTION = "none";
const DIRECTION_OFFSETS = [
    { direction: "north", x: 0, z: -1 },
    { direction: "south", x: 0, z: 1 },
    { direction: "west", x: -1, z: 0 },
    { direction: "east", x: 1, z: 0 },
];
export class CropFruitSpawner {
    constructor() {
        this.started = false;
        this.component = {
            onRandomTick: (event, context) => this.onRandomTick(event, context),
        };
    }
    static getComponent() {
        return CropFruitSpawner.instance.component;
    }
    static start() {
        CropFruitSpawner.instance.startBreakListener();
    }
    startBreakListener() {
        if (this.started)
            return;
        this.started = true;
        world.afterEvents.playerBreakBlock.subscribe((event) => this.onPlayerBreakBlock(event));
    }
    getParameters(context) {
        const value = context.params;
        if (!value || typeof value !== "object")
            return undefined;
        const candidate = value;
        if (typeof candidate.growth_state !== "string" ||
            candidate.growth_state.length === 0 ||
            typeof candidate.mature_growth !== "number" ||
            !Number.isFinite(candidate.mature_growth) ||
            !Number.isInteger(candidate.mature_growth) ||
            typeof candidate.fruit_block !== "string" ||
            candidate.fruit_block.length === 0 ||
            typeof candidate.fruit_direction_state !== "string" ||
            candidate.fruit_direction_state.length === 0 ||
            typeof candidate.fruit_spawn_speed_multiplier !== "number" ||
            !Number.isFinite(candidate.fruit_spawn_speed_multiplier) ||
            candidate.fruit_spawn_speed_multiplier <= 0 ||
            typeof candidate.required_dimension !== "string" ||
            candidate.required_dimension.length === 0)
            return undefined;
        return candidate;
    }
    onRandomTick(event, context) {
        const parameters = this.getParameters(context);
        if (!parameters || event.dimension.id !== parameters.required_dimension)
            return;
        if (this.getGrowth(event.block, parameters.growth_state) !==
            parameters.mature_growth)
            return;
        const neighbors = this.getDirectionalNeighbors(event.block);
        const existingFruit = neighbors.find(({ block }) => block?.typeId === parameters.fruit_block);
        if (existingFruit) {
            this.setDirection(event.block, parameters.fruit_direction_state, existingFruit.direction);
            return;
        }
        this.setDirection(event.block, parameters.fruit_direction_state, UNLINKED_DIRECTION);
        // Independent base chance is 1/25 per mature random tick; the reusable
        // multiplier scales it and the clamp prevents probabilities above 100%.
        const spawnChance = Math.min(1, parameters.fruit_spawn_speed_multiplier / 25);
        if (Math.random() >= spawnChance)
            return;
        const candidates = neighbors.filter((candidate) => candidate.block?.isAir === true &&
            this.hasSolidSupport(candidate.block));
        if (candidates.length === 0)
            return;
        const candidate = candidates[Math.floor(Math.random() * candidates.length)];
        candidate.block.setPermutation(BlockPermutation.resolve(parameters.fruit_block));
        this.setDirection(event.block, parameters.fruit_direction_state, candidate.direction);
    }
    onPlayerBreakBlock(event) {
        if (event.brokenBlockPermutation.type.id !== VOLCANO_MELON)
            return;
        for (const { direction, x, z } of DIRECTION_OFFSETS) {
            const crop = event.dimension.getBlock({
                x: event.block.location.x - x,
                y: event.block.location.y,
                z: event.block.location.z - z,
            });
            if (crop?.typeId !== VOLCANO_MELON_CROP)
                continue;
            if (this.getStringState(crop, VOLCANO_MELON_DIRECTION_STATE) !== direction)
                continue;
            this.setDirection(crop, VOLCANO_MELON_DIRECTION_STATE, UNLINKED_DIRECTION);
        }
    }
    getDirectionalNeighbors(block) {
        return DIRECTION_OFFSETS.map(({ direction, x, z }) => ({
            direction,
            block: this.offset(block, x, z),
        }));
    }
    setDirection(block, state, direction) {
        if (this.getStringState(block, state) === direction)
            return;
        const permutation = block.permutation;
        block.setPermutation(permutation.withState(state, direction));
    }
    offset(block, x, z) {
        return block.dimension.getBlock({
            x: block.location.x + x,
            y: block.location.y,
            z: block.location.z + z,
        });
    }
    hasSolidSupport(block) {
        const below = block.dimension.getBlock({
            x: block.location.x,
            y: block.location.y - 1,
            z: block.location.z,
        });
        if (!below)
            return false;
        const runtimeSolid = below.isSolid;
        return typeof runtimeSolid === "boolean"
            ? runtimeSolid
            : !below.isAir && !below.isLiquid;
    }
    getGrowth(block, state) {
        const permutation = block.permutation;
        const value = permutation.getState(state);
        return typeof value === "number" ? value : undefined;
    }
    getStringState(block, state) {
        const permutation = block.permutation;
        const value = permutation.getState(state);
        return typeof value === "string" ? value : undefined;
    }
}
CropFruitSpawner.componentName = "finearts_island_dimension:crop_fruit_spawner";
CropFruitSpawner.instance = new CropFruitSpawner();
