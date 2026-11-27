import { EntityComponentTypes, ItemStack, system, world, } from "@minecraft/server";
import { ACTIVE_FISH_CATALOG, CUSTOM_CATCH_CHANCE, ISLAND_DIMENSION, TIER_DISTRIBUTIONS, } from "../CONFIG";
import { CAST_MAX_AGE_TICKS, itemStackRetryDelay, PLAYER_DISTANCE, qualifiesFishingCatch, } from "../Fishing/FishingLifecycle";
import { selectFish } from "../Fishing/FishingRarity";
import { readFishingZone } from "../Fishing/FishingZone";
const VANILLA_FISH = new Set([
    "minecraft:cod",
    "minecraft:salmon",
    "minecraft:tropical_fish",
    "minecraft:pufferfish",
]);
const CLEANUP_INTERVAL_TICKS = 100;
const recentCasts = new Map();
const scheduledCatches = new WeakSet();
export function setupFishing() {
    world.afterEvents.itemUse.subscribe(({ itemStack, source }) => {
        if (!source.isValid)
            return;
        const dimension = source.dimension;
        if (dimension.id !== ISLAND_DIMENSION)
            return;
        if (itemStack.typeId !== "minecraft:fishing_rod")
            return;
        recentCasts.set(source.id, {
            tick: system.currentTick,
            dimensionId: dimension.id,
        });
    });
    const processCatch = (entity, attempt) => {
        if (!entity.isValid)
            return;
        let item;
        try {
            item = entity.getComponent(EntityComponentTypes.Item)?.itemStack;
        }
        catch {
            item = undefined;
        }
        if (!item) {
            const delay = itemStackRetryDelay(attempt);
            if (delay !== undefined && entity.isValid)
                system.runTimeout(() => processCatch(entity, attempt + 1), delay);
            return;
        }
        if (!VANILLA_FISH.has(item.typeId) || !entity.isValid)
            return;
        const dimension = entity.dimension;
        if (dimension.id !== ISLAND_DIMENSION)
            return;
        const location = entity.location;
        let correlatedPlayer;
        try {
            correlatedPlayer = dimension
                .getPlayers({ location, maxDistance: PLAYER_DISTANCE })
                .map((player) => ({
                player,
                distance: Math.hypot(player.location.x - location.x, player.location.y - location.y, player.location.z - location.z),
            }))
                .filter(({ player, distance }) => recentCasts.has(player.id) && distance <= PLAYER_DISTANCE)
                .sort((left, right) => left.distance - right.distance)[0]?.player;
        }
        catch {
            return;
        }
        if (!correlatedPlayer)
            return;
        const cast = recentCasts.get(correlatedPlayer.id);
        if (!cast)
            return;
        recentCasts.delete(correlatedPlayer.id);
        const conversionRoll = Math.random();
        if (!qualifiesFishingCatch({
            dimensionId: dimension.id,
            itemTypeId: item.typeId,
            playerDistance: Math.hypot(correlatedPlayer.location.x - location.x, correlatedPlayer.location.y - location.y, correlatedPlayer.location.z - location.z),
            cast,
            currentTick: system.currentTick,
            conversionRoll,
            conversionChance: CUSTOM_CATCH_CHANCE,
        }))
            return;
        let amount;
        let fishingVelocity;
        try {
            amount = item.amount;
            fishingVelocity = entity.getVelocity();
        }
        catch {
            return;
        }
        const selection = selectFish(ACTIVE_FISH_CATALOG, TIER_DISTRIBUTIONS[readFishingZone(dimension, location)], Math.random(), Math.random());
        if (!selection.ok || !entity.isValid)
            return;
        let caughtEntity;
        try {
            caughtEntity = dimension.spawnItem(new ItemStack(selection.item, amount), location);
            caughtEntity.applyImpulse({
                x: fishingVelocity.x * 0.75,
                y: fishingVelocity.y * 0.75,
                z: fishingVelocity.z * 0.75,
            });
        }
        catch {
            try {
                if (caughtEntity?.isValid)
                    caughtEntity.remove();
            }
            catch {
                // Preserve the original whenever the API permits it.
            }
            return;
        }
        try {
            if (entity.isValid)
                entity.remove();
        }
        catch {
            // Replacement succeeded; the engine owns final removal if this API call fails.
        }
    };
    world.afterEvents.entitySpawn.subscribe(({ entity }) => {
        if (!entity.isValid || entity.typeId !== "minecraft:item")
            return;
        if (scheduledCatches.has(entity))
            return;
        scheduledCatches.add(entity);
        system.run(() => processCatch(entity, 0));
    });
    system.runInterval(() => {
        const oldestAllowedTick = system.currentTick - CAST_MAX_AGE_TICKS;
        for (const [playerId, cast] of recentCasts) {
            if (cast.tick < oldestAllowedTick)
                recentCasts.delete(playerId);
        }
    }, CLEANUP_INTERVAL_TICKS);
}
