import { chunkFromLocal } from "../WorldGrid/PlotCoordinates";
import { buildDungeonGenerationPlan, createDungeonProgress, } from "./DungeonGenerationPlan";
import { executeDungeonOperation, } from "./DungeonOperationExecutor";
import { DungeonPlaceholderGenerator, } from "./DungeonPlaceholderGenerator";
import { DUNGEON_VARIANT_FACTORY, DUNGEON_VARIANT_REGISTRY } from "./Foorprint";
const assert = (condition, message) => {
    if (!condition)
        throw new Error(`integration: ${message}`);
};
const flush = async () => {
    await Promise.resolve();
    await Promise.resolve();
};
function unitBProgress(reservation, plan, structures = [], placedStructures = structures, surroundings = []) {
    return Object.freeze({
        reservationId: reservation.reservationId,
        revision: reservation.revision,
        seedDigest: reservation.seedDigest,
        plot: reservation.plot,
        variantId: reservation.variant.id,
        variantSize: reservation.variant.size,
        variantTier: reservation.variant.finalTier,
        variantConfigVersion: reservation.variant.configVersion,
        ...createDungeonProgress(plan),
        structures: Object.freeze([...structures]),
        placedStructures: Object.freeze([...placedStructures]),
        surroundings: Object.freeze([...surroundings]),
    });
}
/** Narrow Unit B seam; deliberately runs before the broad suite's unrelated fixtures. */
export async function runDungeonOperationExecutorUnitBChecks() {
    const variant = DUNGEON_VARIANT_REGISTRY[0];
    if (!variant)
        throw new Error("unit B: missing 2x2 variant");
    const reservation = {
        schemaVersion: 2,
        kind: "dungeon",
        reservationId: "unit-b",
        revision: 1,
        plot: { plotX: 2, plotZ: -1 },
        algorithmVersion: "dungeon-map-v2",
        configVersion: "launch-dungeon-square-v1",
        seedDigest: "unit-b-seed",
        definitionId: "launch-dungeon-square-v1",
        footprint: { width: 2, height: 2, anchor: { dx: 3, dz: 3 } },
        variant: {
            id: variant.id,
            size: 2,
            finalTier: variant.finalTier,
            configVersion: "launch-dungeon-square-v1",
        },
        generation: { state: "planned" },
    };
    const plan = buildDungeonGenerationPlan(DUNGEON_VARIANT_FACTORY, variant);
    const events = [];
    let placementCalls = 0;
    let persisted = unitBProgress(reservation, plan);
    let saveResult = true;
    let saveThrows = false;
    let staleOnPlace = false;
    let staleOnPlacementSave = false;
    let staleOnPostprocess = false;
    let live = true;
    let postprocessResult = "ok";
    const adapters = {
        isLive: () => live,
        readProgress: () => persisted,
        saveProgress: (_job, next) => {
            events.push("save");
            if (saveThrows)
                throw new Error("unit-b save");
            if (saveResult)
                persisted = next;
            if (staleOnPlacementSave)
                live = false;
            return saveResult;
        },
        placeStructure: () => {
            events.push("place");
            placementCalls++;
            if (staleOnPlace)
                live = false;
        },
        postprocessStructure: (_id, _dimension, _location, _key, _guard, complete) => {
            events.push("postprocess");
            if (staleOnPostprocess)
                live = false;
            complete(postprocessResult);
            return postprocessResult;
        },
        generateSurrounding: (_chunk, _key, _guard, complete) => {
            complete("ok", "dungeon_ocean");
            return "ok";
        },
        writeOutcome: () => true,
    };
    await executeDungeonOperation({ reservation, localIndex: 30, dimension: "unit-b-dimension" }, adapters);
    assert(events.join(",") === "place,save,postprocess,save", "unplaced checkpoint precedes postprocess");
    assert(persisted.placedStructures.includes(30) &&
        persisted.structures.includes(30), "unplaced reaches both phases");
    // Reload/reconstruction: the durable placed-only record must not place again.
    persisted = unitBProgress(reservation, plan, [], [30]);
    events.length = 0;
    postprocessResult = "ok";
    await executeDungeonOperation({ reservation, localIndex: 30, dimension: "unit-b-dimension" }, adapters);
    assert(!events.includes("place") && events.join(",") === "postprocess,save", "placed-only retry skips placement");
    persisted = unitBProgress(reservation, plan, [30], [30]);
    events.length = 0;
    assert((await executeDungeonOperation({ reservation, localIndex: 30, dimension: "unit-b-dimension" }, adapters)) === "skipped" && events.length === 0, "completed skips both operations");
    // Deferred work keeps placement but never records postprocessing completion; availability retry reuses the same piece.
    persisted = unitBProgress(reservation, plan);
    events.length = 0;
    placementCalls = 0;
    postprocessResult = "deferred";
    assert((await executeDungeonOperation({ reservation, localIndex: 30, dimension: "unit-b-dimension" }, adapters)) === "deferred", "deferred result");
    assert(placementCalls === 1 &&
        events.join(",") === "place,save,postprocess" &&
        persisted.placedStructures.includes(30) &&
        !persisted.structures.includes(30), "deferred retains one durable placement only");
    postprocessResult = "ok";
    events.length = 0;
    assert((await executeDungeonOperation({ reservation, localIndex: 30, dimension: "unit-b-dimension" }, adapters)) === "completed", "available retry completes postprocess");
    assert(placementCalls === 1 &&
        events.join(",") === "postprocess,save" &&
        persisted.structures.includes(30), "available retry performs no placement and saves completion");
    // Unconfirmed placement checkpoint must not start postprocessing and may replay.
    persisted = unitBProgress(reservation, plan);
    events.length = 0;
    postprocessResult = "ok";
    saveResult = false;
    assert((await executeDungeonOperation({ reservation, localIndex: 31, dimension: "unit-b-dimension" }, adapters)) === "failed" && events.join(",") === "place,save", "placement checkpoint failure stops lifecycle");
    // Placement write exceptions do not start postprocessing; postprocess save failures retain placement.
    saveResult = true;
    saveThrows = true;
    persisted = unitBProgress(reservation, plan);
    events.length = 0;
    let saves = 0;
    const originalSave = adapters.saveProgress;
    assert((await executeDungeonOperation({ reservation, localIndex: 39, dimension: "unit-b-dimension" }, adapters)) === "failed" && events.join(",") === "place,save", `placement save exception result=${events.join(",")} durable=${persisted.placedStructures.join(",")}`);
    assert(!persisted.placedStructures.includes(39), "placement exception is not durable");
    saveThrows = false;
    saves = 0;
    persisted = unitBProgress(reservation, plan);
    events.length = 0;
    adapters.saveProgress = (_job, next) => {
        events.push("save");
        saves++;
        if (saves === 2)
            return false;
        persisted = next;
        return true;
    };
    assert((await executeDungeonOperation({ reservation, localIndex: 39, dimension: "unit-b-dimension" }, adapters)) === "failed", "postprocess save failure");
    assert(persisted.placedStructures.includes(39) &&
        !persisted.structures.includes(39), "postprocess failure retains placement");
    adapters.saveProgress = originalSave;
    events.length = 0;
    saves = 0;
    assert((await executeDungeonOperation({ reservation, localIndex: 39, dimension: "unit-b-dimension" }, adapters)) === "completed" && !events.includes("place"), "postprocess retry skips placement");
    // Ownership/revision/player-plot conditions are authoritative `isLive` inputs;
    // Unit B proves mutation stops whenever that adapter flips false at each boundary.
    // Concrete repository/readback failures are covered by Unit A; these checks use
    // false/throwing saveProgress only for the executor contract.
    // Stale guards block each phase boundary and perform no later writes.
    persisted = unitBProgress(reservation, plan);
    events.length = 0;
    live = false;
    assert((await executeDungeonOperation({ reservation, localIndex: 40, dimension: "unit-b-dimension" }, adapters)) === "failed" && events.length === 0, "stale guard blocks placement");
    live = true;
    staleOnPlace = true;
    events.length = 0;
    persisted = unitBProgress(reservation, plan);
    assert((await executeDungeonOperation({ reservation, localIndex: 40, dimension: "unit-b-dimension" }, adapters)) === "failed" && events.join(",") === "place", "stale guard after placement blocks checkpoint");
    staleOnPlace = false;
    staleOnPlacementSave = true;
    live = true;
    events.length = 0;
    persisted = unitBProgress(reservation, plan);
    assert((await executeDungeonOperation({ reservation, localIndex: 40, dimension: "unit-b-dimension" }, adapters)) === "failed" && events.join(",") === "place,save", "stale guard after checkpoint blocks postprocess");
    staleOnPlacementSave = false;
    staleOnPostprocess = true;
    live = true;
    events.length = 0;
    persisted = unitBProgress(reservation, plan);
    assert((await executeDungeonOperation({ reservation, localIndex: 40, dimension: "unit-b-dimension" }, adapters)) === "failed" && events.join(",") === "place,save,postprocess", "stale guard before completion blocks save");
    staleOnPostprocess = false;
    live = true;
    const four = DUNGEON_VARIANT_REGISTRY.find((entry) => entry.size === 4);
    if (!four)
        throw new Error("unit B: missing 4x4 variant");
    const fourPlan = buildDungeonGenerationPlan(DUNGEON_VARIANT_FACTORY, four);
    assert(fourPlan.structureIndices.length === 16 &&
        fourPlan.surroundingIndices.length === 65, "generic 16/65 plan identity");
    const allStructures = [...plan.structureIndices];
    const allSurroundings = [...plan.surroundingIndices].filter((index) => index !== 0);
    persisted = unitBProgress(reservation, plan, allStructures, allStructures, allSurroundings);
    let completionCalls = 0;
    events.length = 0;
    adapters.completeGeneration = () => {
        completionCalls++;
        return completionCalls > 1;
    };
    adapters.isGenerationComplete = () => completionCalls > 1;
    assert((await executeDungeonOperation({ reservation, localIndex: 0, dimension: "unit-b-dimension" }, adapters)) === "failed" &&
        completionCalls === 1 &&
        events.join(",") === "save", "completion transition failure is retryable");
    events.length = 0;
    assert((await executeDungeonOperation({ reservation, localIndex: 0, dimension: "unit-b-dimension" }, adapters)) === "completed" &&
        completionCalls === 2 &&
        events.length === 0, "full-progress retry transitions without world or progress work");
}
/** Central schema-2 acceptance: production generator -> operation executor -> adapter fakes. */
export async function runDungeonIntegrationChecks() {
    const variant = DUNGEON_VARIANT_REGISTRY[0];
    if (!variant)
        throw new Error("integration: launch variant");
    const reservation = {
        schemaVersion: 2,
        kind: "dungeon",
        reservationId: "integration-2x2",
        revision: 7,
        plot: { plotX: 2, plotZ: -1 },
        algorithmVersion: "dungeon-map-v2",
        configVersion: "launch-dungeon-square-v1",
        seedDigest: "seed-digest",
        definitionId: "launch-dungeon-square-v1",
        footprint: { width: 2, height: 2, anchor: { dx: 3, dz: 3 } },
        variant: {
            id: variant.id,
            size: 2,
            finalTier: variant.finalTier,
            configVersion: "launch-dungeon-square-v1",
        },
        generation: { state: "planned" },
    };
    let live = reservation;
    let progress;
    let completionCount = 0;
    let generationComplete = false;
    const structures = [];
    let surroundingCalls = 0;
    let structurePostprocessCalls = 0;
    let mutations = 0;
    let outcomeWrites = 0;
    const saveOrder = [];
    const pending = {};
    const read = () => live ? { state: "dungeon", reservation: live } : { state: "free" };
    const storage = {
        read: (id) => (live?.reservationId === id ? live : undefined),
        saveDungeonRevision: () => true,
        readProgress: () => undefined,
        saveProgress: () => false,
    };
    const adapters = {
        isLive: (job) => !!live &&
            live.reservationId === job.reservationId &&
            live.revision === job.revision,
        readProgress: () => progress,
        saveProgress: (_job, next) => {
            saveOrder.push("progress");
            progress = next;
            return true;
        },
        placeStructure: (pieceId, _dimension, location) => {
            mutations++;
            structures.push([pieceId, location]);
        },
        postprocessStructure: (_pieceId, _dimension, _location, _selectionKey, guard, complete) => {
            structurePostprocessCalls++;
            assert(guard(), "structure postprocess guard");
            complete("ok");
            return "ok";
        },
        generateSurrounding: (_chunk, _selectionKey, guard, complete) => {
            surroundingCalls++;
            if (!guard())
                return "failed";
            pending.complete = () => complete("ok", surroundingCalls === 1 ? "dungeon_ocean" : "wilderness_islet");
            return "ok";
        },
        writeOutcome: async (_job, _chunk, outcome) => {
            if (outcome !== "dungeon_ocean" && outcome !== "wilderness_islet")
                return false;
            outcomeWrites++;
            saveOrder.push("outcome");
            return true;
        },
        completeGeneration: () => {
            completionCount++;
            generationComplete = true;
            return true;
        },
        isGenerationComplete: () => generationComplete,
    };
    const operation = (job, index, _chunk) => executeDungeonOperation({ reservation: job, localIndex: index, dimension: "fake-dimension" }, adapters);
    const generator = new DungeonPlaceholderGenerator(read, storage, { ocean: () => "failed", leaf: () => "failed" }, { queueCap: 81, schema2Operation: operation });
    const request = (index) => ({
        job: reservation,
        localIndex: index,
        chunk: chunkFromLocal(reservation.plot, {
            dx: index % 9,
            dz: Math.floor(index / 9),
        }),
    });
    for (let index = 0; index < 81; index++) {
        assert(generator.request(request(index)), `request ${index}`);
        assert(generator.request(request(index)), `dedupe ${index}`);
    }
    assert(generator.tick([], 1) === 1, "start delayed surrounding operation");
    assert(!!pending.complete, "surrounding operation remains delayed");
    assert(generator.tick([], 1) === 0 && surroundingCalls === 1, "one delayed operation per reservation token");
    const firstComplete = pending.complete;
    pending.complete = undefined;
    if (!firstComplete)
        throw new Error("integration: missing delayed completion");
    firstComplete();
    await flush();
    const settleQueued = async (ticks) => {
        if (!generator.queued() && !pending.complete)
            return;
        const before = mutations;
        assert(generator.tick([], 1) <= 1, "one operation per tick");
        assert(mutations - before <= 1, "one world mutation per tick");
        if (pending.complete) {
            const callback = pending.complete;
            pending.complete = undefined;
            callback();
        }
        await flush();
        assert(ticks + 1 < 200, "bounded settlement");
        return settleQueued(ticks + 1);
    };
    await settleQueued(1);
    if (!progress)
        throw new Error("integration: persisted progress");
    assert(progress.structures.length === 4 && progress.surroundings.length === 77, "4/77 progress");
    assert(structurePostprocessCalls === 4, "all structure pieces postprocessed");
    assert(new Set([...progress.structures, ...progress.surroundings]).size === 81, "exhaustive disjoint progress");
    assert(structures.length === 4 && surroundingCalls === 77, "4 structures and 77 surrounding calls");
    assert(outcomeWrites === 77, "each surrounding outcome written");
    assert(saveOrder.indexOf("outcome") < saveOrder.indexOf("progress"), "outcome before progress");
    assert(structures.every(([, location]) => location.y === -63), "BEDROCK_Y origins");
    assert(structures.every(([id]) => id.startsWith("finearts_island_dimension:")), "factory IDs");
    assert(completionCount === 1, "single completion transition");
    let delayedProgress;
    let delayedOutcome = "unknown";
    let sentinelVisible = false;
    let delayedGenerationCalls = 0;
    let delayedVisiblePlacements = 0;
    let delayedOutcomeWrites = 0;
    let delayedProgressWrites = 0;
    let releaseSentinelPoll;
    const delayedDiagnostics = [];
    const delayedAdapters = {
        isLive: (job) => job.reservationId === reservation.reservationId &&
            job.revision === reservation.revision,
        readProgress: () => delayedProgress,
        saveProgress: (_job, next) => {
            delayedProgressWrites++;
            delayedProgress = next;
            return true;
        },
        placeStructure: () => undefined,
        generateSurrounding: (_chunk, _selectionKey, guard, complete) => {
            delayedGenerationCalls++;
            if (!guard())
                return "failed";
            delayedVisiblePlacements++;
            complete("ok", "dungeon_ocean");
            return "ok";
        },
        readOutcome: () => delayedOutcome,
        writeOutcome: (_job, _chunk, outcome) => {
            delayedOutcomeWrites++;
            if (!sentinelVisible || outcome !== "dungeon_ocean")
                return false;
            delayedOutcome = outcome;
            return true;
        },
        deferOutcomePoll: () => new Promise((resolve) => {
            releaseSentinelPoll = () => {
                sentinelVisible = true;
                resolve();
            };
        }),
    };
    const delayedGenerator = new DungeonPlaceholderGenerator(() => ({ state: "dungeon", reservation }), storage, { ocean: () => "failed", leaf: () => "failed" }, {
        retryCap: 2,
        diagnostic: (code) => delayedDiagnostics.push(code),
        schema2Operation: (job, localIndex) => executeDungeonOperation({ reservation: job, localIndex, dimension: "fake-dimension" }, delayedAdapters),
    });
    const delayedRequest = request(0);
    assert(delayedGenerator.request(delayedRequest), "delayed sentinel admission");
    assert(delayedGenerator.tick([], 1) === 1, "delayed sentinel generation starts");
    assert(delayedGenerationCalls === 1 &&
        delayedVisiblePlacements === 1 &&
        delayedOutcomeWrites === 0 &&
        delayedProgressWrites === 0, "outcome finalization waits for a sentinel visibility poll");
    assert(delayedGenerator.request(delayedRequest) &&
        delayedGenerator.tick([], 1) === 0 &&
        delayedGenerationCalls === 1 &&
        delayedVisiblePlacements === 1, "same local index remains locked while sentinel finalization is pending");
    const exposeSentinel = releaseSentinelPoll;
    if (!exposeSentinel)
        throw new Error("integration: missing delayed sentinel poll");
    exposeSentinel();
    await flush();
    await flush();
    const readDelayedOutcome = () => delayedOutcome;
    assert(readDelayedOutcome() === "dungeon_ocean" &&
        delayedOutcomeWrites === 1 &&
        delayedProgressWrites === 1 &&
        delayedProgress?.surroundings.includes(0), "visible sentinel persists outcome and progress once");
    assert(delayedGenerator.request(delayedRequest), "completed local re-admission");
    assert(delayedGenerator.tick([], 1) === 1, "completed local reconciliation");
    await flush();
    assert(delayedGenerationCalls === 1 &&
        delayedVisiblePlacements === 1 &&
        delayedOutcomeWrites === 1 &&
        delayedProgressWrites === 1, "completed local index does not regenerate or repersist");
    assert(!delayedDiagnostics.some((code) => code.startsWith("SCHEMA2_RETRY_CAP")), "delayed sentinel visibility does not consume retry cap");
    const boundedReservation = {
        ...reservation,
        reservationId: "bounded-sentinel-finalization",
        revision: 8,
    };
    let boundedGenerationCalls = 0;
    let boundedPolls = 0;
    let boundedWrites = 0;
    let boundedProgressWrites = 0;
    const boundedResult = await executeDungeonOperation({
        reservation: boundedReservation,
        localIndex: 0,
        dimension: "fake-dimension",
    }, {
        isLive: () => true,
        readProgress: () => undefined,
        saveProgress: () => {
            boundedProgressWrites++;
            return true;
        },
        placeStructure: () => undefined,
        generateSurrounding: (_chunk, _selectionKey, guard, complete) => {
            boundedGenerationCalls++;
            if (!guard())
                return "failed";
            complete("ok", "dungeon_ocean");
            return "ok";
        },
        readOutcome: () => "unknown",
        writeOutcome: () => {
            boundedWrites++;
            return false;
        },
        deferOutcomePoll: async () => {
            boundedPolls++;
        },
    });
    assert(boundedResult === "failed" &&
        boundedGenerationCalls === 1 &&
        boundedPolls === boundedWrites &&
        boundedPolls > 1 &&
        boundedPolls <= 8 &&
        boundedProgressWrites === 0, "bounded genuine outcome failure does not claim progress or regenerate in-flight");
    let unavailableCalls = 0;
    let unavailableProgressWrites = 0;
    const unavailableDiagnostics = [];
    const unavailableKeys = [];
    const unavailableGenerator = new DungeonPlaceholderGenerator(() => ({ state: "dungeon", reservation }), storage, { ocean: () => "failed", leaf: () => "failed" }, {
        retryCap: 1,
        diagnostic: (code) => unavailableDiagnostics.push(code),
        schema2Operation: (job, localIndex) => executeDungeonOperation({ reservation: job, localIndex, dimension: "fake-dimension" }, {
            isLive: () => true,
            readProgress: () => undefined,
            saveProgress: () => ++unavailableProgressWrites > 0,
            placeStructure: () => undefined,
            generateSurrounding: (_chunk, key, _guard, complete) => {
                unavailableCalls++;
                unavailableKeys.push(JSON.stringify(key));
                queueMicrotask(() => complete(unavailableCalls === 1 ? "deferred" : "ok", "wilderness_islet"));
                return "ok";
            },
            writeOutcome: () => "deferred",
        }),
    });
    assert(unavailableGenerator.request(request(0)) &&
        unavailableGenerator.tick([], 1) === 1, "fruit deferral starts");
    await flush();
    assert(unavailableGenerator.queued() === 0 &&
        unavailableGenerator.tick([], 1) === 0 &&
        unavailableProgressWrites === 0, "fruit deferral releases lock without hot requeue or progress");
    assert(unavailableGenerator.request(request(0)) &&
        unavailableGenerator.tick([], 1) === 1, "later scan readmits sentinel deferral");
    await flush();
    await flush();
    assert(unavailableCalls === 2 &&
        unavailableKeys[0] === unavailableKeys[1] &&
        unavailableProgressWrites === 0 &&
        unavailableDiagnostics.filter((code) => code.startsWith("SCHEMA2_DEFERRED_UNLOADED")).length === 2 &&
        !unavailableDiagnostics.some((code) => code.startsWith("SCHEMA2_RETRY_CAP")), "deferred retries preserve selection inputs and never consume retry cap");
    const beforeMutations = mutations;
    for (let index = 0; index < 81; index++)
        assert(generator.request(request(index)), `reload ${index}`);
    const settleReload = async (remaining) => {
        if (remaining === 0)
            return;
        generator.tick([], 1);
        await flush();
        return settleReload(remaining - 1);
    };
    await settleReload(81);
    assert(mutations === beforeMutations && completionCount === 1, "completed reload is idempotent");
    const stale = { ...reservation, revision: reservation.revision + 1 };
    live = undefined;
    assert((await executeDungeonOperation({ reservation: stale, localIndex: 0, dimension: "fake-dimension" }, adapters)) === "failed", "stale inert");
    assert(mutations === beforeMutations, "stale zero mutation");
    const malformed = { ...reservation, reservationId: "malformed" };
    live = malformed;
    const malformedResult = await executeDungeonOperation({ reservation: malformed, localIndex: 0, dimension: "fake-dimension" }, { ...adapters, readProgress: () => ({ state: "malformed" }) });
    assert(malformedResult === "failed" && mutations === beforeMutations, "malformed present zero mutation");
    let retryLive = {
        ...reservation,
        reservationId: "retry-exhaustion",
        revision: 11,
    };
    let retryCalls = 0;
    const retryDiagnostics = [];
    const retryGenerator = new DungeonPlaceholderGenerator(() => ({ state: "dungeon", reservation: retryLive }), storage, { ocean: () => "failed", leaf: () => "failed" }, {
        retryCap: 2,
        diagnostic: (code) => retryDiagnostics.push(code),
        schema2Operation: async () => {
            retryCalls++;
            return "failed";
        },
    });
    const retryRequest = () => ({
        job: retryLive,
        localIndex: 0,
        chunk: chunkFromLocal(retryLive.plot, { dx: 0, dz: 0 }),
    });
    assert(retryGenerator.request(retryRequest()), "initial retry admission");
    assert(retryGenerator.tick([], 1) === 1, "first retry attempt");
    await flush();
    assert(retryGenerator.tick([], 1) === 1, "second retry attempt");
    await flush();
    assert(retryDiagnostics.filter((code) => code.startsWith("SCHEMA2_RETRY_CAP revision=11 local=0")).length === 1, "retry cap diagnostic emitted once with revision and local index");
    assert(!retryGenerator.request(retryRequest()) &&
        !retryGenerator.request(retryRequest()), "exhausted operation token admission stays rejected");
    assert(retryGenerator.tick([], 1) === 0 && retryCalls === 2, "no retry re-entry");
    assert(retryDiagnostics.filter((code) => code.startsWith("SCHEMA2_RETRY_CAP"))
        .length === 1, "retry cap diagnostic remains singular");
    retryLive = { ...retryLive, revision: retryLive.revision + 1 };
    assert(retryGenerator.request(retryRequest()), "new revision retry admission");
    assert(retryGenerator.tick([], 1) === 1, "new revision retry attempt");
    await flush();
    assert(retryCalls === 3, "new revision does not inherit retry exhaustion");
}
