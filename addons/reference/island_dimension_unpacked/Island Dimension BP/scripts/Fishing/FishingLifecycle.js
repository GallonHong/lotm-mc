export const ITEM_STACK_RETRY_LIMIT = 1;
// Vanilla fishing permits a long wait between cast and bite and a long line to the bobber.
export const CAST_MAX_AGE_TICKS = 1200;
export const PLAYER_DISTANCE = 40;
const ISLAND_DIMENSION = "finearts:island_dimension";
const VANILLA_FISH = new Set([
    "minecraft:cod",
    "minecraft:salmon",
    "minecraft:tropical_fish",
    "minecraft:pufferfish",
]);
export function qualifiesFishingCatch(input) {
    return (input.dimensionId === ISLAND_DIMENSION &&
        VANILLA_FISH.has(input.itemTypeId) &&
        Number.isFinite(input.playerDistance) &&
        input.playerDistance <= PLAYER_DISTANCE &&
        input.cast !== undefined &&
        input.cast.dimensionId === ISLAND_DIMENSION &&
        input.currentTick - input.cast.tick <= CAST_MAX_AGE_TICKS &&
        input.currentTick >= input.cast.tick &&
        Number.isFinite(input.conversionRoll) &&
        Number.isFinite(input.conversionChance) &&
        input.conversionChance === 0.35 &&
        input.conversionRoll < input.conversionChance);
}
export function itemStackRetryDelay(attempt) {
    return Number.isInteger(attempt) &&
        attempt >= 0 &&
        attempt < ITEM_STACK_RETRY_LIMIT
        ? 1
        : undefined;
}
