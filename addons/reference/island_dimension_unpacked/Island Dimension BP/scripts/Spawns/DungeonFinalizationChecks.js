import { createDungeonVariantFactory } from "../TerrainGenerate/Foorprint";
import { buildDungeonFinalizationPlan, executeDungeonFinalization, } from "./DungeonContextFinalization";
function check(value, message) {
    if (!value)
        throw new Error(message);
}
const factory = createDungeonVariantFactory([
    {
        id: "2a",
        size: 2,
        weight: 1,
        enabled: false,
        finalTier: "dungeon_1",
        pieces: [
            "finearts_island_dimension:a",
            "finearts_island_dimension:b",
            "finearts_island_dimension:c",
            "finearts_island_dimension:d",
        ],
    },
], "launch-dungeon-square-v1");
function snapshot(size, factoryFor = factory) {
    const variant = factoryFor.registry[0];
    const structures = Array.from({ length: 81 }, (_, i) => i).filter((i) => factoryFor.membership(variant, i).footprint);
    const progress = {
        reservationId: "r",
        revision: 1,
        seedDigest: "seed",
        plot: { plotX: 1, plotZ: 2 },
        variantId: variant.id,
        variantSize: size,
        variantTier: variant.finalTier,
        variantConfigVersion: "launch-dungeon-square-v1",
        structures,
        placedStructures: structures,
        surroundings: Array.from({ length: 81 }, (_, i) => i).filter((i) => !structures.includes(i)),
    };
    const reservation = {
        schemaVersion: 2,
        kind: "dungeon",
        reservationId: "r",
        revision: 1,
        plot: { plotX: 1, plotZ: 2 },
        algorithmVersion: "a",
        configVersion: "launch-dungeon-square-v1",
        seedDigest: "seed",
        definitionId: "launch-dungeon-square-v1",
        footprint: {
            width: size,
            height: size,
            anchor: { dx: variant.offset, dz: variant.offset },
        },
        variant: {
            id: variant.id,
            size,
            finalTier: variant.finalTier,
            configVersion: "launch-dungeon-square-v1",
        },
        generation: { state: "complete" },
    };
    return {
        reservationId: "r",
        revision: 1,
        plot: reservation.plot,
        state: "dungeon",
        canMutate: true,
        reservation,
        progress,
    };
}
export function runDungeonFinalizationChecks() {
    const launch = buildDungeonFinalizationPlan(snapshot(2));
    check(launch.ok && launch.value.coordinates.length === 4, "launch footprint");
    const future = createDungeonVariantFactory([
        {
            id: "3x",
            size: 3,
            weight: 1,
            enabled: true,
            finalTier: "dungeon_1",
            pieces: Array.from({ length: 9 }, (_, i) => `finearts_island_dimension:f${i}`),
        },
    ], "launch-dungeon-square-v1");
    const generic = buildDungeonFinalizationPlan(snapshot(3, future), future);
    check(generic.ok && generic.value.coordinates.length === 9, "generic footprint");
    const bad = snapshot(2);
    bad.progress = bad.progress
        ? { ...bad.progress, structures: [30, 31, 39] }
        : undefined;
    check(!buildDungeonFinalizationPlan(bad).ok, "incomplete progress");
    const placementOnly = snapshot(2);
    placementOnly.progress = placementOnly.progress
        ? { ...placementOnly.progress, structures: [] }
        : undefined;
    check(!buildDungeonFinalizationPlan(placementOnly).ok, "placement-only progress cannot finalize");
    const surroundingIncomplete = snapshot(2);
    surroundingIncomplete.progress = surroundingIncomplete.progress
        ? { ...surroundingIncomplete.progress, surroundings: [] }
        : undefined;
    check(!buildDungeonFinalizationPlan(surroundingIncomplete).ok, "surrounding-incomplete progress cannot finalize");
    const transitionFailed = snapshot(2);
    transitionFailed.reservation = {
        ...transitionFailed.reservation,
        generation: { state: "planned" },
    };
    check(!buildDungeonFinalizationPlan(transitionFailed).ok, "failed completion transition is not ready");
    let writes = 0, reads = 0, values = new Map();
    if (!launch.ok)
        throw new Error("plan");
    const plan = launch.value;
    const result = executeDungeonFinalization(plan, {
        read: (c) => {
            reads++;
            return {
                typeId: "finearts_island_dimension:chunk_sentinel",
                state: values.get(`${c.chunkX},${c.chunkZ}`) ?? "unknown",
            };
        },
        guard: () => true,
        write: (c, tier) => {
            writes++;
            values.set(`${c.chunkX},${c.chunkZ}`, tier);
            return true;
        },
        restore: () => undefined,
    });
    check(result === "complete" && writes === 4 && reads >= 8, "safe footprint writes");
    const footprintKeys = new Set(plan.coordinates.map((c) => `${c.chunkX},${c.chunkZ}`));
    let surroundingReads = 0, surroundingWrites = 0, surroundingRestores = 0;
    const surroundingIndices = Array.from({ length: 81 }, (_, i) => i).filter((i) => !plan.coordinates.some((c) => c.chunkX === 9 + (i % 9) && c.chunkZ === 18 + Math.floor(i / 9)));
    check(surroundingIndices.length === 77, "77 surrounding fixture");
    const fixtureValues = new Map();
    for (const i of surroundingIndices) {
        const coordinate = { chunkX: 9 + (i % 9), chunkZ: 18 + Math.floor(i / 9) };
        if (footprintKeys.has(`${coordinate.chunkX},${coordinate.chunkZ}`))
            continue;
        const untouched = executeDungeonFinalization(plan, {
            read: (c) => {
                if (!footprintKeys.has(`${c.chunkX},${c.chunkZ}`))
                    surroundingReads++;
                return {
                    typeId: "finearts_island_dimension:chunk_sentinel",
                    state: fixtureValues.get(`${c.chunkX},${c.chunkZ}`) ?? "unknown",
                };
            },
            guard: () => true,
            write: (c, tier) => {
                if (!footprintKeys.has(`${c.chunkX},${c.chunkZ}`))
                    surroundingWrites++;
                fixtureValues.set(`${c.chunkX},${c.chunkZ}`, tier);
                return true;
            },
            restore: (c) => {
                if (!footprintKeys.has(`${c.chunkX},${c.chunkZ}`))
                    surroundingRestores++;
            },
        });
        check(untouched === "complete", "surrounding fixture plan");
        break;
    }
    check(surroundingReads === 0 &&
        surroundingWrites === 0 &&
        surroundingRestores === 0, "surroundings untouched");
    function partial(failAt, failReadback) {
        const restored = [], values = new Map();
        let writesSeen = 0, failedReadback = false;
        const outcome = executeDungeonFinalization(plan, {
            read: (c) => {
                const key = `${c.chunkX},${c.chunkZ}`;
                if (failReadback &&
                    writesSeen === failAt &&
                    !failedReadback &&
                    values.has(key)) {
                    failedReadback = true;
                    return {
                        typeId: "finearts_island_dimension:chunk_sentinel",
                        state: "unknown",
                    };
                }
                return {
                    typeId: "finearts_island_dimension:chunk_sentinel",
                    state: values.get(key) ?? "unknown",
                };
            },
            guard: () => true,
            write: (c, tier) => {
                writesSeen++;
                if (writesSeen === failAt && !failReadback)
                    return false;
                values.set(`${c.chunkX},${c.chunkZ}`, tier);
                return true;
            },
            restore: (c, prior) => {
                restored.push(`${c.chunkX},${c.chunkZ}:${prior.state}`);
                values.set(`${c.chunkX},${c.chunkZ}`, String(prior.state));
            },
        });
        check(outcome === "aborted", "partial failure aborts");
        return restored;
    }
    check(partial(1, true).length === 1, "write-success readback compensation");
    check(partial(3, false).length === 2, "later-write compensation");
    console.log("Dungeon D2a checks passed");
}
