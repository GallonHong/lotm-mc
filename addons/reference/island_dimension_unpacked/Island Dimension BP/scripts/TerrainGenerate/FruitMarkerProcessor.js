/** biome-ignore-all lint/complexity/noStaticOnlyClass: required static class API */
import { BlockPermutation, BlockVolume, system, } from "@minecraft/server";
import { FruitsTable, } from "../Fruits/FruitsTable";
import { FruitMarkerSelection } from "./FruitMarkerSelection";
export const FRUIT_MARKER_COLLECTION_MAX_ATTEMPTS = 4;
export const FRUIT_MARKER_COLLECTION_RETRY_TICKS = 1;
export class FruitMarkerProcessor {
    static allowed(canMutate) {
        try {
            return canMutate ? canMutate() : true;
        }
        catch {
            return false;
        }
    }
    static unavailable(error) {
        const detail = String(error);
        return (detail.includes("UnloadedChunksError") || detail.includes("unavailable"));
    }
    static wallSupportPosition(position, direction) {
        switch (direction) {
            case "north":
                return { ...position, z: position.z - 1 };
            case "south":
                return { ...position, z: position.z + 1 };
            case "west":
                return { ...position, x: position.x - 1 };
            case "east":
                return { ...position, x: position.x + 1 };
        }
    }
    static isSolidSupport(block) {
        return (block.typeId !== FruitMarkerProcessor.AIR &&
            block.typeId !== FruitMarkerProcessor.WATER &&
            block.typeId !== FruitMarkerProcessor.FLOWING_WATER);
    }
    static isCoconutSupport(fruit, support) {
        const isCoconut = fruit.id === "finearts_island_dimension:salted_coconut" ||
            fruit.id === "finearts_island_dimension:storm_coconut";
        return (!isCoconut ||
            FruitMarkerProcessor.COCONUT_SUPPORT_IDS.has(support.typeId) ||
            support.hasTag("log") ||
            support.hasTag("wood") ||
            support.hasTag("leaves"));
    }
    static volume(bounds) {
        return new BlockVolume({ x: bounds.x, y: bounds.y, z: bounds.z }, {
            x: bounds.x + bounds.sizeX - 1,
            y: bounds.y + bounds.sizeY - 1,
            z: bounds.z + bounds.sizeZ - 1,
        });
    }
    static selectFruit(context) {
        if (context.forcedFruit)
            return context.forcedFruit;
        return FruitMarkerSelection.selectWeightedFruit(context.structureId, context.position.x, context.position.y, context.position.z, context.family.markerBlock, context.family.fruits);
    }
    /** Selects a marker; unselected markers are already cleared by phase A. */
    static activateMarker(context) {
        if (context.dungeonCoordinator)
            return FruitMarkerProcessor.selectFruit(context);
        const probability = FruitMarkerSelection.normalizedMarkerProbability(context.family.targetIslandProbability, context.markerCount);
        const { position, family, structureId } = context;
        if (FruitMarkerSelection.shouldActivateMarker(structureId, position.x, position.y, position.z, family.markerBlock, probability))
            return FruitMarkerProcessor.selectFruit(context);
        if (!FruitMarkerProcessor.allowed(context.canMutate))
            return "blocked";
        return null;
    }
    static targetBlock(context) {
        return context.dimension.getBlock(context.position) ?? undefined;
    }
    static applyStates(permutation, states) {
        const stateful = permutation;
        let result = permutation;
        for (const state of states ?? [])
            result = stateful.withState.call(result, state.name, state.value);
        return result;
    }
    static processHangingMarker(context) {
        const fruit = FruitMarkerProcessor.activateMarker(context);
        if (fruit === "blocked")
            return "blocked";
        if (!fruit)
            return "processed";
        const marker = FruitMarkerProcessor.targetBlock(context);
        if (!marker)
            return "deferred";
        if (marker.typeId !== FruitMarkerProcessor.AIR)
            return "processed";
        if (!FruitMarkerProcessor.allowed(context.canMutate))
            return "blocked";
        marker.setPermutation(BlockPermutation.resolve(context.hangingSupport ? fruit.id : FruitMarkerProcessor.AIR));
        return context.hangingSupport ? "placed" : "processed";
    }
    static processCropMarker(context) {
        const fruit = FruitMarkerProcessor.activateMarker(context);
        if (fruit === "blocked")
            return "blocked";
        if (!fruit)
            return "processed";
        const marker = FruitMarkerProcessor.targetBlock(context);
        if (!marker)
            return "deferred";
        if (marker.typeId !== FruitMarkerProcessor.AIR)
            return "processed";
        if (!context.cropSupportTypeId)
            return "processed";
        const support = context.dimension.getBlock({
            ...context.position,
            y: context.position.y - 1,
        });
        if (!support)
            return "deferred";
        if (support.typeId !== context.cropSupportTypeId)
            return "processed";
        if (!FruitMarkerProcessor.allowed(context.canMutate))
            return "blocked";
        const originalPermutation = support.permutation;
        try {
            support.setPermutation(BlockPermutation.resolve(FruitMarkerProcessor.FARMLAND));
            if (!FruitMarkerProcessor.allowed(context.canMutate)) {
                support.setPermutation(originalPermutation);
                return "blocked";
            }
            marker.setPermutation(FruitMarkerProcessor.applyStates(BlockPermutation.resolve(fruit.id), fruit.states));
        }
        catch (error) {
            try {
                support.setPermutation(originalPermutation);
            }
            catch {
                // Best-effort support restoration after a failed paired mutation.
            }
            throw error;
        }
        return "placed";
    }
    static processGroundMarker(context) {
        const fruit = FruitMarkerProcessor.activateMarker(context);
        if (fruit === "blocked")
            return "blocked";
        if (!fruit)
            return "processed";
        const marker = FruitMarkerProcessor.targetBlock(context);
        if (!marker)
            return "deferred";
        if (marker.typeId !== FruitMarkerProcessor.AIR)
            return "processed";
        if (!context.groundSupport)
            return "processed";
        if (!FruitMarkerProcessor.allowed(context.canMutate))
            return "blocked";
        marker.setPermutation(FruitMarkerProcessor.applyStates(BlockPermutation.resolve(fruit.id), fruit.states));
        return "placed";
    }
    static processWallMarker(context) {
        const fruit = FruitMarkerProcessor.activateMarker(context);
        if (fruit === "blocked")
            return "blocked";
        if (!fruit)
            return "processed";
        const marker = FruitMarkerProcessor.targetBlock(context);
        if (!marker)
            return "deferred";
        if (marker.typeId !== FruitMarkerProcessor.AIR)
            return "processed";
        if (!FruitMarkerProcessor.allowed(context.canMutate))
            return "blocked";
        if (context.wallDirections.length === 0)
            return "processed";
        const direction = context.wallDirections[FruitMarkerSelection.selectWallSupportIndex(context.structureId, context.position.x, context.position.y, context.position.z, context.wallDirections.length)];
        const supportPosition = FruitMarkerProcessor.wallSupportPosition(context.position, direction);
        let support;
        try {
            support = context.dimension.getBlock(supportPosition) ?? undefined;
        }
        catch (error) {
            if (FruitMarkerProcessor.unavailable(error))
                return "deferred";
            return "processed";
        }
        if (!support)
            return "processed";
        if (!FruitMarkerProcessor.isSolidSupport(support) ||
            !FruitMarkerProcessor.isCoconutSupport(fruit, support))
            return "processed";
        if (!FruitMarkerProcessor.allowed(context.canMutate))
            return "blocked";
        let operation = "resolve";
        let stateDetail = "";
        try {
            let permutation = BlockPermutation.resolve(fruit.id);
            for (const state of [
                { name: FruitMarkerProcessor.CARDINAL_DIRECTION, value: direction },
                ...(fruit.states ?? []),
            ]) {
                operation = "withState";
                stateDetail = ` state=${state.name} value=${state.value}`;
                permutation = FruitMarkerProcessor.applyStates(permutation, [state]);
            }
            operation = "setPermutation";
            marker.setPermutation(permutation);
        }
        catch (error) {
            throw new Error(`fruit=${fruit.id} operation=${operation}${operation === "withState" ? stateDetail : ""} error=${error}`);
        }
        return "placed";
    }
    static processMarker(context) {
        const placement = context.family.fruits[0]?.placement;
        if (placement === "hanging")
            return FruitMarkerProcessor.processHangingMarker(context);
        if (placement === "crop")
            return FruitMarkerProcessor.processCropMarker(context);
        if (placement === "ground")
            return FruitMarkerProcessor.processGroundMarker(context);
        return FruitMarkerProcessor.processWallMarker(context);
    }
    static collectAndClear(dimension, postprocess) {
        if (!FruitMarkerProcessor.allowed(postprocess.canMutate))
            return { state: "stale" };
        const supportedMarkers = FruitsTable.getSupportedMarkerBlocks();
        let found;
        try {
            found = dimension.getBlocks(FruitMarkerProcessor.volume(postprocess.bounds), { includeTypes: [...supportedMarkers] }, false);
        }
        catch (error) {
            return { state: "retry", detail: `query-unavailable: ${error}` };
        }
        const records = new Map();
        try {
            for (const location of found.getBlockLocationIterator()) {
                if (!FruitMarkerProcessor.allowed(postprocess.canMutate))
                    return { state: "stale" };
                const position = { x: location.x, y: location.y, z: location.z };
                const block = dimension.getBlock(position);
                if (!block)
                    return { state: "retry", detail: "marker-block-unavailable" };
                const family = FruitsTable.getFamily(block.typeId, postprocess.acquisitionContext ?? "wilderness");
                if (!family)
                    continue;
                const list = records.get(block.typeId) ?? [];
                list.push({ position, markerType: block.typeId });
                records.set(block.typeId, list);
            }
        }
        catch (error) {
            return { state: "retry", detail: `query-iteration-failed: ${error}` };
        }
        if (records.size === 0)
            return { state: "retry", detail: "empty-marker-query" };
        if (!FruitMarkerProcessor.allowed(postprocess.canMutate))
            return { state: "stale" };
        try {
            dimension.fillBlocks(FruitMarkerProcessor.volume(postprocess.bounds), FruitMarkerProcessor.AIR, {
                blockFilter: { includeTypes: [...supportedMarkers] },
                ignoreChunkBoundErrors: false,
            });
        }
        catch (error) {
            return FruitMarkerProcessor.unavailable(error)
                ? { state: "retry", detail: `marker-clear-unavailable: ${error}` }
                : { state: "failed", detail: `marker-clear-failed: ${error}` };
        }
        return { state: "collected", records };
    }
    static prepareMarkers(dimension, records, acquisitionContext) {
        const prepared = [];
        let failed = false;
        let deferred = false;
        const ordered = [...records.values()]
            .flat()
            .sort((left, right) => left.position.x - right.position.x ||
            left.position.y - right.position.y ||
            left.position.z - right.position.z ||
            left.markerType.localeCompare(right.markerType));
        for (const record of ordered) {
            try {
                const family = FruitsTable.getFamily(record.markerType, acquisitionContext);
                if (!family)
                    continue;
                const placement = family.fruits[0].placement;
                const below = placement === "crop" || placement === "ground"
                    ? dimension.getBlock({
                        ...record.position,
                        y: record.position.y - 1,
                    })
                    : undefined;
                const above = placement === "hanging"
                    ? dimension.getBlock({
                        ...record.position,
                        y: record.position.y + 1,
                    })
                    : undefined;
                if (((placement === "crop" || placement === "ground") && !below) ||
                    (placement === "hanging" && !above)) {
                    deferred = true;
                    continue;
                }
                const wallDirections = [];
                if (placement === "wall") {
                    const neighbors = [
                        {
                            position: { ...record.position, z: record.position.z - 1 },
                            direction: "north",
                        },
                        {
                            position: { ...record.position, z: record.position.z + 1 },
                            direction: "south",
                        },
                        {
                            position: { ...record.position, x: record.position.x - 1 },
                            direction: "west",
                        },
                        {
                            position: { ...record.position, x: record.position.x + 1 },
                            direction: "east",
                        },
                    ];
                    for (const neighbor of neighbors) {
                        const block = dimension.getBlock(neighbor.position);
                        if (!block) {
                            deferred = true;
                            break;
                        }
                        if (block.typeId !== FruitMarkerProcessor.AIR &&
                            block.typeId !== FruitMarkerProcessor.WATER &&
                            block.typeId !== FruitMarkerProcessor.FLOWING_WATER)
                            wallDirections.push(neighbor.direction);
                    }
                }
                prepared.push({
                    ...record,
                    family,
                    markerCount: records.get(record.markerType)?.length ?? 0,
                    hangingSupport: above !== undefined && above.typeId !== FruitMarkerProcessor.AIR,
                    cropSupportTypeId: placement === "crop" ? below?.typeId : undefined,
                    groundSupport: below !== undefined &&
                        below.typeId !== FruitMarkerProcessor.AIR &&
                        below.typeId !== FruitMarkerProcessor.WATER &&
                        below.typeId !== FruitMarkerProcessor.FLOWING_WATER,
                    wallDirections,
                });
            }
            catch (error) {
                if (FruitMarkerProcessor.unavailable(error))
                    deferred = true;
                else
                    failed = true;
            }
        }
        if (failed)
            return { state: "failed" };
        if (deferred)
            return { state: "deferred" };
        return { state: "prepared", prepared };
    }
    static processCollectedMarkers(dimension, postprocess, records, coordinator) {
        if (!FruitMarkerProcessor.allowed(postprocess.canMutate))
            return "stale";
        const acquisitionContext = postprocess.acquisitionContext ?? "wilderness";
        if (postprocess.dungeonCoordinator)
            postprocess.dungeonCoordinator.register([...records.values()].flat().map((record) => ({
                position: record.position,
                markerType: record.markerType,
            })));
        const snapshot = FruitMarkerProcessor.prepareMarkers(dimension, records, acquisitionContext);
        if (snapshot.state !== "prepared")
            return snapshot.state;
        let failedMarkerCount = 0;
        const preparedByPosition = new Map(snapshot.prepared.map((marker) => [
            `${marker.position.x},${marker.position.y},${marker.position.z}`,
            marker,
        ]));
        const legendaryMarkers = coordinator && postprocess.finalTier === "dungeon_3"
            ? coordinator
                .ordered("legendary")
                .map((marker) => preparedByPosition.get(`${marker.position.x},${marker.position.y},${marker.position.z}`))
                .filter((marker) => Boolean(marker?.family.fruits.some((fruit) => fruit.tier === "legendary")))
            : [];
        // The ordinary pass sees every collected marker; claims made by the
        // Legendary pre-pass are consumed, while unclaimed authored markers remain
        // eligible for ordinary allocation.
        const ordinaryMarkers = snapshot.prepared;
        const processOne = (marker, phase, forcedFruit) => {
            if (!FruitMarkerProcessor.allowed(postprocess.canMutate))
                return "blocked";
            const claim = coordinator?.claim(marker, phase);
            if (coordinator && !claim)
                return "claimed-out";
            try {
                const markerResult = FruitMarkerProcessor.processMarker({
                    dimension,
                    position: marker.position,
                    structureId: acquisitionContext === "wilderness"
                        ? postprocess.structureId
                        : `${postprocess.structureId}|fruit:${acquisitionContext}`,
                    family: marker.family,
                    markerCount: marker.markerCount,
                    hangingSupport: marker.hangingSupport,
                    cropSupportTypeId: marker.cropSupportTypeId,
                    groundSupport: marker.groundSupport,
                    wallDirections: marker.wallDirections,
                    canMutate: postprocess.canMutate,
                    dungeonCoordinator: coordinator,
                    forcedFruit,
                });
                if (coordinator && claim)
                    coordinator.finalize(claim, markerResult === "placed");
                return markerResult;
            }
            catch (error) {
                if (coordinator && claim)
                    coordinator.finalize(claim, false);
                if (FruitMarkerProcessor.unavailable(error))
                    return "deferred";
                failedMarkerCount++;
                console.warn(`[FruitMarkerProcessor] degraded-marker failedMarkerCount=${failedMarkerCount} structure=${postprocess.structureId} marker=${marker.markerType} position=${marker.position.x},${marker.position.y},${marker.position.z} error=${error}`);
                return "processed";
            }
        };
        for (const marker of legendaryMarkers) {
            const legendary = marker.family.fruits.find((fruit) => fruit.tier === "legendary");
            const result = processOne(marker, "legendary", legendary);
            if (result === "blocked")
                return "stale";
            if (result === "deferred")
                return "deferred";
            if (result === "placed")
                break;
        }
        for (const marker of ordinaryMarkers) {
            const result = processOne(marker, "ordinary");
            if (result === "blocked")
                return "stale";
            if (result === "deferred")
                return "deferred";
        }
        return FruitMarkerProcessor.allowed(postprocess.canMutate)
            ? { failedMarkerCount }
            : "stale";
        /*
            try {
                const claim = coordinator?.claim(marker, "ordinary");
                if (coordinator && !claim) continue;
                const markerResult = FruitMarkerProcessor.processMarker({
                if (markerResult === "deferred") return "deferred";
            } catch (error) {
                if (FruitMarkerProcessor.unavailable(error)) return "deferred";
                failedMarkerCount++;
                console.warn(
                    `[FruitMarkerProcessor] degraded-marker failedMarkerCount=${failedMarkerCount} structure=${postprocess.structureId} marker=${marker.markerType} position=${marker.position.x},${marker.position.y},${marker.position.z} error=${error}`,
                );
            }
        }
        */
    }
    static schedule(dimension, postprocess, onComplete) {
        let finished = false;
        const finish = (result) => {
            if (finished)
                return;
            finished = true;
            if (!result.success && result.disposition === "failed")
                console.warn(`[FruitMarkerProcessor] ${result.diagnostic}`);
            try {
                onComplete(result);
            }
            catch (error) {
                console.warn(`[FruitMarkerProcessor] completion-callback-failed structure=${postprocess.structureId}: ${error}`);
            }
        };
        const fail = (disposition, reason, attempts, markerCount, detail) => finish({
            success: false,
            disposition,
            reason,
            attempts,
            markerCount,
            diagnostic: `${disposition === "deferred" ? "deferred-unloaded" : reason} structure=${postprocess.structureId} attempts=${attempts} detail=${detail}`,
        });
        const markerCount = (records) => [...records.values()].reduce((total, group) => total + group.length, 0);
        const scheduleTask = (callback, delay, attempts, count) => {
            try {
                system.runTimeout(callback, delay);
                return true;
            }
            catch (error) {
                fail("failed", "scheduling-failed", attempts, count, String(error));
                return false;
            }
        };
        const process = (records, attempts) => {
            if (finished)
                return;
            const count = markerCount(records);
            const result = FruitMarkerProcessor.processCollectedMarkers(dimension, postprocess, records, postprocess.dungeonCoordinator);
            if (result === "stale") {
                fail("failed", "stale-guard", attempts, count, "phase-b-guard-rejected");
                return;
            }
            if (result === "deferred") {
                fail("deferred", "processing-failed", attempts, count, "phase-b-unavailable");
                return;
            }
            if (result === "failed") {
                fail("failed", "processing-failed", attempts, count, "phase-b-failed");
                return;
            }
            finish({
                success: true,
                attempts,
                markerCount: count,
                failedMarkerCount: result.failedMarkerCount,
            });
        };
        const collect = (attempt) => {
            if (finished)
                return;
            const result = FruitMarkerProcessor.collectAndClear(dimension, postprocess);
            if (result.state === "stale") {
                fail("failed", "stale-guard", attempt, 0, "phase-a-guard-rejected");
                return;
            }
            if (result.state === "failed") {
                fail("failed", "clear-failed", attempt, 0, result.detail);
                return;
            }
            if (result.state === "retry") {
                if (attempt >= FRUIT_MARKER_COLLECTION_MAX_ATTEMPTS) {
                    fail("deferred", "collection-exhausted", attempt, 0, result.detail);
                    return;
                }
                scheduleTask(() => collect(attempt + 1), FRUIT_MARKER_COLLECTION_RETRY_TICKS, attempt, 0);
                return;
            }
            const count = markerCount(result.records);
            scheduleTask(() => process(result.records, attempt), 1, attempt, count);
        };
        scheduleTask(() => collect(1), 1, 0, 0);
    }
}
FruitMarkerProcessor.AIR = "minecraft:air";
FruitMarkerProcessor.FARMLAND = "minecraft:farmland";
FruitMarkerProcessor.WATER = "minecraft:water";
FruitMarkerProcessor.FLOWING_WATER = "minecraft:flowing_water";
FruitMarkerProcessor.CARDINAL_DIRECTION = "minecraft:cardinal_direction";
FruitMarkerProcessor.COCONUT_SUPPORT_IDS = new Set([
    "minecraft:mangrove_roots",
    "minecraft:muddy_mangrove_roots",
    "minecraft:oak_log",
    "minecraft:spruce_log",
    "minecraft:birch_log",
    "minecraft:jungle_log",
    "minecraft:acacia_log",
    "minecraft:dark_oak_log",
    "minecraft:mangrove_log",
    "minecraft:cherry_log",
    "minecraft:pale_oak_log",
    "minecraft:crimson_stem",
    "minecraft:warped_stem",
    "minecraft:stripped_oak_log",
    "minecraft:stripped_spruce_log",
    "minecraft:stripped_birch_log",
    "minecraft:stripped_jungle_log",
    "minecraft:stripped_acacia_log",
    "minecraft:stripped_dark_oak_log",
    "minecraft:stripped_mangrove_log",
    "minecraft:stripped_cherry_log",
    "minecraft:stripped_pale_oak_log",
    "minecraft:stripped_crimson_stem",
    "minecraft:stripped_warped_stem",
    "minecraft:oak_wood",
    "minecraft:spruce_wood",
    "minecraft:birch_wood",
    "minecraft:jungle_wood",
    "minecraft:acacia_wood",
    "minecraft:dark_oak_wood",
    "minecraft:mangrove_wood",
    "minecraft:cherry_wood",
    "minecraft:pale_oak_wood",
    "minecraft:stripped_oak_wood",
    "minecraft:stripped_spruce_wood",
    "minecraft:stripped_birch_wood",
    "minecraft:stripped_jungle_wood",
    "minecraft:stripped_acacia_wood",
    "minecraft:stripped_dark_oak_wood",
    "minecraft:stripped_mangrove_wood",
    "minecraft:stripped_cherry_wood",
    "minecraft:stripped_pale_oak_wood",
    "minecraft:oak_leaves",
    "minecraft:spruce_leaves",
    "minecraft:birch_leaves",
    "minecraft:jungle_leaves",
    "minecraft:acacia_leaves",
    "minecraft:dark_oak_leaves",
    "minecraft:mangrove_leaves",
    "minecraft:cherry_leaves",
    "minecraft:pale_oak_leaves",
]);
