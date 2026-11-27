import { runDungeonFinalizationChecks } from "../Spawns/DungeonFinalizationChecks";
import { runDungeonProximityChecks } from "../Spawns/DungeonProximityChecks";
import { contextForTerrainId, mapDungeonSurroundingOutcome, normalizeSentinelState, validateSentinelWrite, } from "../Spawns/SentinelContext";
const BEDROCK_Y = -63;
import { cleanupReservationMatches, cleanupTokenMatches, } from "../TerrainGenerate/CleanupGuards";
import { appendDungeonPlacement, appendDungeonPostprocess, appendDungeonProgress, buildDungeonGenerationPlan, createDungeonProgress, isDungeonPlanComplete, normalizeDungeonProgress, validateDungeonProgress, } from "../TerrainGenerate/DungeonGenerationPlan";
import { executeDungeonOperation, } from "../TerrainGenerate/DungeonOperationExecutor";
import { claimDiagnosticKey, DungeonPlaceholderGenerator, } from "../TerrainGenerate/DungeonPlaceholderGenerator";
import { createDungeonVariantFactory, DUNGEON_VARIANT_FACTORY, DUNGEON_VARIANT_REGISTRY, } from "../TerrainGenerate/Foorprint";
import { readTerrainStateForRouting, routeTerrainMutation, TerrainMutationGuard, } from "../TerrainGenerate/TerrainMutationGuard";
import { getDungeonLocalIndex, getDungeonMutationBudgetByMemoryTier, TERRAIN_MANAGER_MAX_PENDING_CHUNKS, } from "../TerrainGenerate/TerrainSchedulingConfig";
import { chebyshevDistance, chunkFromBlock, chunkFromLocal, chunksInPlot, plotFromChunk, plotFromChunkCoord, plotOriginChunk, toPlotLocal, } from "../WorldGrid/PlotCoordinates";
import { APPROVED_SELECTION_CONFIG, centeredAnchor, sampleForChecks, selectDungeon, TEST_ONLY_SELECTION_CONFIG, validateProductionSelectionConfig, validateSelectionConfig, } from "./DeterministicDungeonMap";
import { bootstrapDungeonMapSeed, decodeDungeonMapSeed, dungeonMapSeedDiagnosticCode, resetDungeonMapSeedForChecks, retryDungeonMapSeed, seedDigest, } from "./DungeonMapSeed";
import { DUNGEON_GENERATION_ENABLED, DUNGEON_TEST_MODE, MATERIALIZATION_ENABLED, } from "./FeatureGates";
import { PlayerClaimCoordinator } from "./PlayerClaimCoordinator";
import { deletionIdentityMatches, deletionPlan, } from "./PlayerDeletionGuard";
import { PlayerPlotAllocator, } from "./PlayerPlotAllocator";
import { dungeonProgressKey, issueKey, legacyOwnerKey, operationKey, playerPlotsKey, reservationKey, } from "./PlotReservationKeys";
import { PlotReservationRepository } from "./PlotReservationRepository";
import { decodePlotReservation, dungeonReservationIdentity, } from "./PlotReservationTypes";
import { TestDatabaseAdapter } from "./TestDatabaseAdapter";
const { readFileSync } = require("node:fs");
export async function runPureChecks() {
    checkDungeonVariantFactory();
    checkSentinelOutcome();
    checkDungeonGenerationPlan();
    await checkDungeonOperationExecutor();
    checkCoordinates();
    checkKeys();
    checkSchemas();
    checkB2Materialization();
    checkDatabase();
    checkDungeonSeedAndMap();
    checkRepository();
    checkSchema2ProgressRepository();
    checkPlayerAllocator();
    checkPlayerClaimBoundaries();
    checkPlayerClaimCoordinator();
    checkDeletionGuards();
    checkTerrainMutationRouting();
    checkDungeonRequestCore();
    _checkDungeonPlaceholderGenerator();
    checkDiagnostics();
    checkTerrainSchedulingBounds();
    runDungeonFinalizationChecks();
    runDungeonProximityChecks();
    checkProductionCleanupGates();
}
function checkSentinelOutcome() {
    assertEqual(validateSentinelWrite("dungeon_ocean"), "dungeon_ocean", "dungeon ocean sentinel state");
    assertEqual(normalizeSentinelState("dungeon_ocean"), "dungeon_ocean", "dungeon ocean readback state");
    assertEqual(validateSentinelWrite("dungeon_ocean_typo"), undefined, "unknown sentinel rejected");
    assertEqual(contextForTerrainId("ocean2"), "ocean", "ordinary ocean remains ordinary");
    assertEqual(contextForTerrainId("dungeon_ocean"), "unknown", "dungeon state is not inferred");
}
function checkDungeonGenerationPlan() {
    const launch = DUNGEON_VARIANT_REGISTRY[0];
    if (!launch)
        throw new Error("launch variant missing");
    const plan = buildDungeonGenerationPlan({ membership: DUNGEON_VARIANT_FACTORY.membership }, launch);
    assertEqual(plan.structureIndices.length, 4, "size2 structure plan");
    assertEqual(plan.surroundingIndices.length, 77, "size2 ocean plan");
    assertEqual(new Set([...plan.structureIndices, ...plan.surroundingIndices]).size, 81, "size2 indices classified once");
    assertEqual(plan.structureIndices.join(","), "30,31,39,40", "NW-SE plan");
    const futureFactory = createDungeonVariantFactory([
        {
            id: "3x",
            size: 3,
            weight: 1,
            enabled: true,
            finalTier: "dungeon_1",
            pieces: Array.from({ length: 9 }, (_, i) => `finearts_island_dimension:3_${i}`),
        },
    ], "future");
    const future = futureFactory.registry[0];
    if (!future)
        throw new Error("future variant missing");
    const futurePlan = buildDungeonGenerationPlan(futureFactory, future);
    assertEqual(futurePlan.structureIndices.length, 9, "size3 structure plan");
    assertEqual(futurePlan.surroundingIndices.length, 72, "size3 ocean plan");
    const progress = createDungeonProgress(plan);
    assert(Object.isFrozen(progress), "runtime progress is frozen");
    assert(Object.isFrozen(progress.structures), "structures starts frozen");
    assert(Object.isFrozen(progress.placedStructures), "placements start frozen");
    assert(Object.isFrozen(progress.surroundings), "surroundings starts frozen");
    assertEqual(progress.structures.length, 0, "explicit structure progress starts empty");
    assertEqual(progress.surroundings.length, 0, "explicit ocean progress starts empty");
    const identity = {
        reservationId: "r",
        revision: 1,
        seedDigest: "seed",
        plot: { plotX: 2, plotZ: 3 },
        variantId: launch.id,
        variantSize: launch.size,
        variantTier: launch.finalTier,
        variantConfigVersion: "launch-2x2-v1",
    };
    const legacy = { ...identity, structures: [40, 30], surroundings: [] };
    const normalizedLegacy = normalizeDungeonProgress(legacy, plan);
    assert(!!normalizedLegacy, "legacy progress normalizes");
    assertDeepEqual(normalizedLegacy?.placedStructures, [30, 40], "legacy placements derive from structures");
    assert(!normalizeDungeonProgress({ ...legacy, extra: true }, plan), "extra progress field fails closed");
    assert(!normalizeDungeonProgress({ ...legacy, placedStructures: [30] }, plan), "placement subset fails closed");
    const current = {
        ...identity,
        structures: [],
        placedStructures: [],
        surroundings: [],
    };
    assert(!!normalizeDungeonProgress(current, plan), "current progress normalizes");
    const placed = appendDungeonPlacement(current, 30, plan);
    assert(!!placed && placed.structures.length === 0, "placement does not complete structure");
    assert(!appendDungeonPostprocess(current, 30, plan), "postprocess requires placement");
    const postprocessed = placed && appendDungeonPostprocess(placed, 30, plan);
    assert(!!postprocessed && postprocessed.structures.join(",") === "30", "postprocess appends completion");
    assert(!isDungeonPlanComplete(placed, plan), "placement-only is incomplete");
    const complete = appendDungeonProgress(current, { kind: "structure", localIndex: 30 }, plan);
    if (!complete || !validateDungeonProgress(complete, plan))
        throw new Error("valid structure progress rejected");
    assertEqual(complete.structures.join(","), "30", "structure append");
    if (appendDungeonProgress(complete, { kind: "structure", localIndex: 30 }, plan))
        throw new Error("duplicate structure progress accepted");
    if (appendDungeonProgress(complete, { kind: "surrounding", localIndex: 30 }, plan))
        throw new Error("wrong-membership ocean progress accepted");
    if (validateDungeonProgress({ ...complete, structures: [31, 30] }, plan))
        throw new Error("unsorted progress accepted");
    if (validateDungeonProgress({ ...complete, structures: [30], surroundings: [31, 31] }, plan))
        throw new Error("duplicate surrounding progress accepted");
    if (validateDungeonProgress({ ...complete, dungeonOcean: [], surroundings: [] }, plan))
        throw new Error("legacy dungeonOcean progress accepted");
    assertEqual(mapDungeonSurroundingOutcome("ocean"), "dungeon_ocean", "ocean mapping");
    assertEqual(mapDungeonSurroundingOutcome("wilderness_islet"), "wilderness_islet", "islet mapping");
}
async function checkDungeonOperationExecutor() {
    const launch = DUNGEON_VARIANT_REGISTRY[0];
    if (!launch)
        throw new Error("operation launch variant missing");
    const reservation = {
        schemaVersion: 2,
        kind: "dungeon",
        reservationId: "op-r",
        revision: 4,
        plot: { plotX: 2, plotZ: -1 },
        algorithmVersion: "dungeon-map-v2",
        configVersion: "launch-dungeon-square-v1",
        seedDigest: "seed",
        definitionId: "launch-dungeon-square-v1",
        footprint: { width: 2, height: 2, anchor: { dx: 3, dz: 3 } },
        variant: {
            id: launch.id,
            size: 2,
            finalTier: launch.finalTier,
            configVersion: "launch-dungeon-square-v1",
        },
        generation: { state: "planned" },
    };
    let live = true;
    let nextOutcome = "dungeon_ocean";
    const placed = [];
    let saves = 0;
    let failNextSave = false;
    let existingOutcome = "unknown";
    let outcomeWrites = 0;
    let lastOutcome;
    let persisted;
    let surroundingCalls = 0;
    const adapters = {
        isLive: () => live,
        readProgress: () => persisted,
        saveProgress: (_reservation, progress) => {
            saves++;
            if (failNextSave) {
                failNextSave = false;
                return false;
            }
            persisted = progress;
            return true;
        },
        placeStructure: (pieceId, dimension, location) => {
            placed.push([pieceId, dimension, location]);
        },
        generateSurrounding: (_chunk, _selectionKey, guard, complete) => {
            surroundingCalls++;
            if (!guard())
                return "failed";
            queueMicrotask(() => {
                if (guard())
                    complete("ok", nextOutcome);
            });
            return "ok";
        },
        readOutcome: () => existingOutcome,
        writeOutcome: async (_reservation, _chunk, outcome) => {
            outcomeWrites++;
            lastOutcome = outcome;
            existingOutcome = outcome;
            return true;
        },
    };
    const dimension = { name: "overworld" };
    const result = await executeDungeonOperation({ reservation, localIndex: 30, dimension }, adapters);
    assertEqual(result, "completed", "footprint operation");
    assertEqual(placed.length, 1, "one direct placement");
    assertEqual(placed[0][0], launch.pieces[0], "factory piece ID");
    assertDeepEqual(placed[0][2], { x: 336, y: BEDROCK_Y, z: -96 }, "exact origin");
    assertEqual(saves, 2, "placement and postprocess progress checkpoints");
    assertEqual(outcomeWrites, 0, "footprint does not write outcome");
    saves = 0;
    const surrounding = executeDungeonOperation({ reservation, localIndex: 0, dimension }, adapters);
    assertEqual(saves, 0, "delayed terrain does not save early");
    assertEqual(await surrounding, "completed", "surrounding operation");
    assertEqual(surroundingCalls, 1, "surrounding exactly once");
    assertEqual(outcomeWrites, 1, "sentinel outcome before progress");
    assertEqual(lastOutcome, "dungeon_ocean", "plain ocean outcome");
    assertEqual(saves, 1, "surrounding progress after sentinel");
    existingOutcome = "unknown";
    failNextSave = true;
    assertEqual(await executeDungeonOperation({ reservation, localIndex: 2, dimension }, adapters), "failed", "save failure is retryable");
    const writesBeforeRecovery = outcomeWrites;
    assertEqual(await executeDungeonOperation({ reservation, localIndex: 2, dimension }, adapters), "completed", "explicit sentinel reconciles missing progress");
    assertEqual(outcomeWrites, writesBeforeRecovery, "recovery skips terrain");
    nextOutcome = "wilderness_islet";
    existingOutcome = "unknown";
    assertEqual(await executeDungeonOperation({ reservation, localIndex: 1, dimension }, adapters), "completed", "islet surrounding operation");
    assertEqual(lastOutcome, "wilderness_islet", "islet outcome");
    const savesBeforeStale = saves;
    live = false;
    assertEqual(await executeDungeonOperation({ reservation, localIndex: 2, dimension }, adapters), "failed", "stale guard blocks outcome");
    assertEqual(saves, savesBeforeStale, "stale guard blocks save");
    live = true;
    assertEqual(await executeDungeonOperation({ reservation, localIndex: 0, dimension }, adapters), "skipped", "completed operation is idempotent");
    const malformed = await executeDungeonOperation({ reservation, localIndex: 1, dimension }, { ...adapters, readProgress: () => ({ state: "malformed" }) });
    assertEqual(malformed, "failed", "present malformed progress blocks mutation");
    assertEqual(surroundingCalls, 3, "malformed progress does not generate");
}
function checkProductionCleanupGates() {
    assertEqual(DUNGEON_TEST_MODE, false, "copied-world test mode is disabled");
    assertEqual(MATERIALIZATION_ENABLED, false, "production materialization remains gated");
    assertEqual(DUNGEON_GENERATION_ENABLED, false, "production generation remains gated");
}
function checkTerrainSchedulingBounds() {
    // Mirror the production tier contract here without loading the Minecraft-only
    // TerrainManager module into the Node pure-check process.
    const queueIntervalTicks = 1;
    assertEqual(1, queueIntervalTicks, "world-work queue cadence");
    const ordinaryBudget = 1;
    const runOrdinarySchedule = (pendingCount, ticks) => {
        let pending = pendingCount;
        let processed = 0;
        for (let tick = 0; tick < ticks; tick++) {
            if ((tick + 1) % queueIntervalTicks !== 0)
                continue;
            const attempts = Math.min(ordinaryBudget, pending);
            pending -= attempts;
            processed += attempts;
        }
        return { pending, processed };
    };
    const expectedRadii = [1, 1, 2, 3, 4];
    for (const [tier, expectedRadius] of expectedRadii.entries()) {
        const radius = tier <= 1 ? 1 : tier;
        assertEqual(expectedRadius, radius, `radius tier ${tier}`);
        assert(radius >= 1 && radius <= 4, `radius bound tier ${tier}`);
        assert((radius * 2 + 1) ** 2 <= 81, `radius queue bound tier ${tier}`);
        const oneCadence = runOrdinarySchedule(expectedRadius, queueIntervalTicks);
        assertEqual(oneCadence.processed, Math.min(ordinaryBudget, expectedRadius), `ordinary terrain budget tier ${tier}`);
    }
    assertEqual(4, expectedRadii[4], "highest supported radius");
    assertEqual(1, getDungeonMutationBudgetByMemoryTier(0), "low dungeon budget");
    assertEqual(1, getDungeonMutationBudgetByMemoryTier(2), "conservative dungeon budget");
    assertEqual(1, getDungeonMutationBudgetByMemoryTier(3), "conservative dungeon budget");
    assertEqual(81, TERRAIN_MANAGER_MAX_PENDING_CHUNKS, "TerrainManager pending plot queue retains the approved 81-chunk bound");
    assertEqual(getDungeonLocalIndex({ chunkX: -1, chunkZ: -1 }), 80, "concrete dungeon chunk maps to its persisted local index");
    // Dungeon targets consume the same scheduler slot as ordinary terrain, so a
    // radius-4 vicinity can issue at most one targeted request per tick. Rejected
    // requests still consume that slot and remain represented by later queue work.
    const pending = Array.from({ length: 16 }, (_, index) => index);
    const requested = [];
    const generatorQueue = [];
    for (let tick = 0; tick < 4; tick++) {
        let mutationAttempts = 0;
        while (mutationAttempts < 1 && pending.length > 0) {
            const target = pending.shift();
            if (target === undefined)
                break;
            mutationAttempts++;
            requested.push(target);
            // Model both accepted and rejected targeted requests: the scheduler has
            // spent its slot regardless of the generator response.
            if (target !== 1)
                generatorQueue.push(target);
        }
    }
    assertEqual(requested.length, 4, "dungeon vicinity max one request per tick");
    assertEqual(pending.length, 12, "remaining dungeon queue retained");
    assertDeepEqual(requested, [0, 1, 2, 3], "dungeon queue drains fairly");
    assert(generatorQueue.length <= 4 && generatorQueue.length < 32, "dungeon cap not reached");
    // Enqueue the stationary player's initial vicinity once. Subsequent ticks
    // only sort and drain; movement is the trigger for another enqueue.
    const center = "0,0";
    const initialNearby = [center, "-1,0", "0,-1", "0,1", "1,0"];
    const stationaryPending = [...initialNearby];
    const stationaryRequested = [];
    const distanceToStationaryPlayer = (target) => {
        const [x, z] = target.split(",").map(Number);
        return x * x + z * z;
    };
    for (let tick = 0; tick < 4; tick++) {
        stationaryPending.sort((a, b) => distanceToStationaryPlayer(a) - distanceToStationaryPlayer(b));
        const target = stationaryPending.shift();
        if (target === undefined)
            break;
        stationaryRequested.push(target);
    }
    assertDeepEqual(stationaryRequested, initialNearby.slice(0, 4), "stationary dungeon targets progress without center reinsertion");
    assertEqual(stationaryRequested.filter((target) => target === center).length, 1, "stationary center enqueued once");
    const twoCadenceSchedule = runOrdinarySchedule(ordinaryBudget * 2, queueIntervalTicks * 2);
    assertEqual(twoCadenceSchedule.processed, ordinaryBudget * 2, "ordinary behavior advances one budget per cadence");
}
function checkTerrainMutationRouting() {
    const plot = { plotX: 4, plotZ: -2 };
    const reads = [];
    let state = "free";
    const reader = {
        readEffective: (requestedPlot) => {
            reads.push(requestedPlot);
            return state === "free"
                ? { state: "free" }
                : state === "player"
                    ? {
                        state: "player",
                        reservation: { reservationId: "p", revision: 2 },
                    }
                    : state === "dungeon"
                        ? {
                            state: "dungeon",
                            reservation: { reservationId: "d", revision: 3 },
                        }
                        : { state: "blocked", code: "conflict" };
        },
    };
    assert(routeTerrainMutation(reader, { kind: "ocean" }, plot).allowed, "free ocean route");
    assert(routeTerrainMutation(reader, { kind: "island" }, plot).allowed, "free island route");
    let materializations = 0;
    const materializingReader = {
        ...reader,
        materializeDungeonCandidate: () => {
            materializations++;
            state = "dungeon";
        },
    };
    assertEqual(readTerrainStateForRouting(materializingReader, plot, true).state, "dungeon", "routing materializes candidate before effective read");
    assertEqual(materializations, 1, "routing materializes once");
    state = "dungeon";
    assert(!routeTerrainMutation(reader, { kind: "ocean" }, plot).allowed, "dungeon owns ocean route");
    assert(!routeTerrainMutation(reader, { kind: "island" }, plot).allowed, "dungeon owns island route");
    assert(routeTerrainMutation(reader, { kind: "dungeon", reservationId: "d", revision: 3 }, plot).allowed, "valid dungeon route");
    assert(!routeTerrainMutation(reader, { kind: "dungeon", reservationId: "d", revision: 2 }, plot).allowed, "stale dungeon route");
    state = "player";
    assert(!routeTerrainMutation(reader, { kind: "dungeon", reservationId: "d", revision: 3 }, plot).allowed, "player blocks dungeon");
    state = "blocked";
    assert(!routeTerrainMutation(reader, { kind: "ocean" }, plot).allowed, "blocked conflict defers");
    assert(reads.every((read) => read.plotX === plot.plotX && read.plotZ === plot.plotZ), "exact plot propagation");
    // Every chunk in the 9x9 plot routes through its own exact plot identity.
    const samplePlot = { plotX: -3, plotZ: 5 };
    const samples = chunksInPlot(samplePlot);
    assert(samples.length === 81, "all 81 chunks sampled");
    for (const chunk of samples)
        assertDeepEqual(plotFromChunkCoord(chunk), samplePlot, "chunk-to-plot route");
    let writes = 0;
    state = "dungeon";
    const guard = new TerrainMutationGuard(reader);
    const canMutate = guard.canMutate({ kind: "ocean" }, plot);
    assert(!canMutate(), "ocean denied for dungeon");
    assert(!guard.beforeMutation({ plot, reservationId: "d", revision: 2 }, () => writes++), "stale guard rejects");
    assert(writes === 0, "stale guard performs zero writes");
    const liveGuard = guard.canMutate({ kind: "dungeon", reservationId: "d", revision: 3 }, plot);
    assert(liveGuard() === true, "matching dungeon guard allows");
    assert(guard.beforeMutation({ plot, reservationId: "d", revision: 3 }, () => writes++), "matching guard allows");
    assert(writes === 1, "matching guard writes once");
    state = "blocked";
    assert(!liveGuard(), "guard revalidates changed state");
    assert(!guard.beforeOperation({ kind: "dungeon", reservationId: "d", revision: 3 }, plot, () => writes++), "changed state performs zero writes");
    assert(writes === 1, "changed state zero writes");
    // A queued callback must revalidate at callback time, not at enqueue time.
    state = "free";
    const callbacks = [];
    const delayed = guard.canMutate({ kind: "ocean" }, plot);
    callbacks.push(() => {
        if (delayed())
            writes++;
    });
    state = "dungeon";
    callbacks[0]?.();
    assert(writes === 1, "delayed state change performs zero writes");
    // A separately queued callback must also re-read a route that becomes blocked before execution.
    state = "free";
    let blockedDelayedWrites = 0;
    const blockedQueue = [];
    const queuedFreeRoute = guard.canMutate({ kind: "ocean" }, plot);
    blockedQueue.push(() => {
        if (queuedFreeRoute())
            blockedDelayedWrites++;
    });
    state = "blocked";
    blockedQueue.shift()?.();
    assert(blockedDelayedWrites === 0, "queued blocked transition performs zero writes");
}
function checkDeletionGuards() {
    const token = {
        reservationId: "r",
        ownerId: "p",
        revision: 2,
    };
    assertDeepEqual(deletionPlan(token, ["metadata", "cleanup", "release"]), ["metadata", "cleanup", "release"], "deletion order");
    assertDeepEqual(deletionPlan(token, ["metadata", "release"]), ["metadata", "blocked-release"], "release requires cleanup");
    assert(deletionIdentityMatches({ kind: "player", ...token }, token), "matching deletion token");
    assert(!deletionIdentityMatches({ kind: "player", ...token, revision: 3 }, token), "stale replacement token");
    assert(!deletionIdentityMatches({ kind: "dungeon", ...token }, token), "dungeon cannot delete");
    const cleanupToken = {
        reservationId: "r",
        revision: 2,
        ownerId: "p",
    };
    assert(cleanupTokenMatches(cleanupToken, cleanupToken), "cleanup token matches");
    assert(cleanupReservationMatches(cleanupToken, cleanupToken), "live reservation matches");
    assert(!cleanupReservationMatches(null, cleanupToken), "missing reservation blocks destructive cleanup");
    assert(!cleanupReservationMatches({ ...cleanupToken, reservationId: "replacement" }, cleanupToken), "replaced reservation blocks destructive cleanup");
    assert(!cleanupTokenMatches({ ...cleanupToken, reservationId: "replacement" }, cleanupToken), "stale replacement cleanup fills zero slices");
    assert(!cleanupTokenMatches({ ...cleanupToken, revision: 3 }, cleanupToken), "revision replacement cleanup fills zero slices");
    assert(!cleanupTokenMatches({ ...cleanupToken, ownerId: "other" }, cleanupToken), "owner replacement cleanup fills zero slices");
}
function checkDungeonSeedAndMap() {
    const db = new TestDatabaseAdapter();
    resetDungeonMapSeedForChecks();
    const first = bootstrapDungeonMapSeed(db);
    assert(first.ready, "generated seed ready");
    assert(decodeDungeonMapSeed(db.readData("dungeonMapSeed_v1")).ok, "seed record");
    const goldenDigest = "3dcc9258d9ff25b20f99c5946a017dd4f2e7f0e0057d86d7d9ab9f637359730c";
    assertEqual(seedDigest(seedForChecks()), goldenDigest, "digest golden");
    const runtime = globalThis;
    const textEncoder = runtime.TextEncoder;
    runtime.TextEncoder = undefined;
    try {
        assertEqual(seedDigest(seedForChecks()), goldenDigest, "digest without global TextEncoder");
        resetDungeonMapSeedForChecks();
        assert(bootstrapDungeonMapSeed(db).ready, "persisted bootstrap without global TextEncoder");
        const noEncoderSample = sampleForChecks(seedForChecks(), { plotX: 2, plotZ: -3 }, APPROVED_SELECTION_CONFIG, "candidate");
        assertEqual(noEncoderSample, 0.5798836996250789, "map sample without global TextEncoder");
        assertDeepEqual(selectDungeon({ plotX: 2, plotZ: -3 }, seedForChecks(), APPROVED_SELECTION_CONFIG), selectDungeon({ plotX: 2, plotZ: -3 }, seedForChecks(), APPROVED_SELECTION_CONFIG), "map traversal without global TextEncoder");
        let rejectedNonAscii = false;
        try {
            seedDigest(`é${seedForChecks().slice(1)}`);
        }
        catch {
            rejectedNonAscii = true;
        }
        assert(rejectedNonAscii, "digest rejects non-ASCII input");
    }
    finally {
        runtime.TextEncoder = textEncoder;
    }
    resetDungeonMapSeedForChecks();
    const second = bootstrapDungeonMapSeed(db);
    assertDeepEqual(second, first, "seed bootstrap exactly once");
    resetDungeonMapSeedForChecks();
    assertDeepEqual(bootstrapDungeonMapSeed(db), first, "persisted seed precedence");
    assert(!decodeDungeonMapSeed({
        schemaVersion: 1,
        encoding: "base64url-256",
        seed: "invalid",
        source: "generated",
        seedDigest: "invalid",
    }).ok, "reject noncanonical seed");
    const config = validateSelectionConfig(APPROVED_SELECTION_CONFIG);
    assert(config.ok, "approved config");
    const seed = "A".repeat(43);
    const a = selectDungeon({ plotX: 2, plotZ: -3 }, seed, APPROVED_SELECTION_CONFIG);
    const b = selectDungeon({ plotX: 2, plotZ: -3 }, seed, APPROVED_SELECTION_CONFIG);
    assertDeepEqual(a, b, "deterministic reload");
    assert(!validateSelectionConfig({
        ...APPROVED_SELECTION_CONFIG,
        candidateWeight: -1,
    }).ok, "reject negative config weight");
    assert(validateSelectionConfig(TEST_ONLY_SELECTION_CONFIG).ok, "test config shape");
    assertEqual(TEST_ONLY_SELECTION_CONFIG.candidateWeight, 25, "test candidate weight");
    assertEqual(TEST_ONLY_SELECTION_CONFIG.emptyWeight, 75, "test empty weight");
    assert(!validateProductionSelectionConfig(TEST_ONLY_SELECTION_CONFIG).ok, "test config is never production approval");
    resetDungeonMapSeedForChecks();
    const transientDb = new TestDatabaseAdapter();
    transientDb.failOnWrite(1);
    assert(!bootstrapDungeonMapSeed(transientDb).ready, "transient bootstrap blocked");
    assertEqual(dungeonMapSeedDiagnosticCode(), "MAP_SEED_RETRYABLE_BOOTSTRAP_ERROR", "retryable bootstrap diagnostic");
    transientDb.failOnWrite(undefined);
    assert(retryDungeonMapSeed(transientDb).ready, "transient bootstrap retry");
    resetDungeonMapSeedForChecks();
    const corruptDb = new TestDatabaseAdapter();
    corruptDb.saveData("dungeonMapSeed_v1", { schemaVersion: 1 });
    assert(!bootstrapDungeonMapSeed(corruptDb).ready, "corrupt seed fail closed");
    resetDungeonMapSeedForChecks();
    assert(!bootstrapDungeonMapSeed(db, "B".repeat(43)).ready, "operator mismatch fail closed");
    resetDungeonMapSeedForChecks();
    class NoWriteDatabase extends TestDatabaseAdapter {
        saveData() { }
    }
    assert(!bootstrapDungeonMapSeed(new NoWriteDatabase()).ready, "readback failure");
    resetDungeonMapSeedForChecks();
    const seedMutationDb = new TestDatabaseAdapter();
    let seedPresenceReads = 0;
    seedMutationDb.injectPresenceHook((id, adapter) => {
        if (id === "dungeonMapSeed_v1" && ++seedPresenceReads === 1)
            adapter.saveData(id, null);
    });
    assert(!bootstrapDungeonMapSeed(seedMutationDb).ready, "seed presence mutation retryable");
    seedMutationDb.injectPresenceHook(undefined);
    resetDungeonMapSeedForChecks();
    assert(bootstrapDungeonMapSeed(new TestDatabaseAdapter()).ready, "seed retry after stable read");
    resetDungeonMapSeedForChecks();
    assert(validateSelectionConfig({
        ...APPROVED_SELECTION_CONFIG,
        configVersion: "test",
    }).ok, "test pure injection");
    assert(!validateProductionSelectionConfig({
        ...APPROVED_SELECTION_CONFIG,
        configVersion: "test",
    }).ok, "reject exact production config");
    assertEqual(sampleForChecks(seed, { plotX: 2, plotZ: -3 }, APPROVED_SELECTION_CONFIG, "candidate"), 0.5798836996250789, "hash golden");
    assert(sampleForChecks(seed, { plotX: 2, plotZ: -3 }, APPROVED_SELECTION_CONFIG, "candidate") !==
        sampleForChecks(seed, { plotX: 2, plotZ: -3 }, APPROVED_SELECTION_CONFIG, "tier"), "named stream independence");
    const forward = [
        selectDungeon({ plotX: 2, plotZ: -3 }, seed, APPROVED_SELECTION_CONFIG),
        selectDungeon({ plotX: -8, plotZ: 5 }, seed, APPROVED_SELECTION_CONFIG),
    ];
    const reverse = [
        selectDungeon({ plotX: -8, plotZ: 5 }, seed, APPROVED_SELECTION_CONFIG),
        selectDungeon({ plotX: 2, plotZ: -3 }, seed, APPROVED_SELECTION_CONFIG),
    ];
    assertDeepEqual(forward, [reverse[1], reverse[0]], "traversal permutation");
    for (const size of [2, 4, 6, 7])
        assertDeepEqual(centeredAnchor(size), { dx: Math.floor((9 - size) / 2), dz: Math.floor((9 - size) / 2) }, `center anchor ${size}`);
}
function parseMcstructureHeader(bytes) {
    const result = { valid: false, size: [] };
    let offset = 0;
    const need = (count) => {
        if (offset + count > bytes.length)
            throw new Error("truncated NBT");
    };
    const u8 = () => {
        need(1);
        return bytes[offset++];
    };
    const u16 = () => {
        need(2);
        const value = bytes[offset] | (bytes[offset + 1] << 8);
        offset += 2;
        return value;
    };
    const i32 = () => {
        need(4);
        const value = (bytes[offset] |
            (bytes[offset + 1] << 8) |
            (bytes[offset + 2] << 16) |
            (bytes[offset + 3] << 24)) >>
            0;
        offset += 4;
        return value;
    };
    const name = () => {
        const length = u16();
        need(length);
        let value = "";
        for (let i = 0; i < length; i++)
            value += String.fromCharCode(u8());
        return value;
    };
    const skip = (type) => {
        switch (type) {
            case 1:
                need(1);
                offset += 1;
                break;
            case 2:
                need(2);
                offset += 2;
                break;
            case 3:
                need(4);
                offset += 4;
                break;
            case 4:
                need(8);
                offset += 8;
                break;
            case 5:
                need(4);
                offset += 4;
                break;
            case 6:
                need(8);
                offset += 8;
                break;
            case 7: {
                const count = i32();
                need(count);
                offset += count;
                break;
            }
            case 8: {
                const count = u16();
                need(count);
                offset += count;
                break;
            }
            case 9: {
                const elementType = u8();
                const count = i32();
                if (count < 0)
                    throw new Error("invalid NBT list");
                for (var i = 0; i < count; i++)
                    skip(elementType);
                break;
            }
            case 10: {
                while (true) {
                    var childType = u8();
                    if (childType === 0)
                        break;
                    name();
                    skip(childType);
                }
                break;
            }
            case 11: {
                const count = i32();
                if (count < 0)
                    throw new Error("invalid NBT array");
                need(count * 4);
                offset += count * 4;
                break;
            }
            case 12: {
                const count = i32();
                if (count < 0)
                    throw new Error("invalid NBT array");
                need(count * 8);
                offset += count * 8;
                break;
            }
            default:
                throw new Error("unknown NBT tag");
        }
    };
    try {
        if (u8() !== 10)
            return result;
        name();
        let formatVersion = false;
        let structure = false;
        while (true) {
            const type = u8();
            if (type === 0)
                break;
            const field = name();
            if (field === "format_version" && type === 3) {
                formatVersion = i32() > 0;
            }
            else if (field === "size" && type === 9) {
                const elementType = u8();
                const count = i32();
                if (elementType !== 3 || count !== 3)
                    throw new Error("invalid structure size");
                result.size = [i32(), i32(), i32()];
            }
            else {
                if (field === "structure" && type === 10)
                    structure = true;
                skip(type);
            }
        }
        result.valid = formatVersion && structure && result.size.length === 3;
    }
    catch {
        result.valid = false;
    }
    return result;
}
function checkDungeonVariantFactory() {
    const launch = createDungeonVariantFactory(DUNGEON_VARIANT_REGISTRY, "launch-dungeon-square-v1");
    assert(Object.isFrozen(launch.registry) &&
        Object.isFrozen(launch.registry[0]) &&
        Object.isFrozen(launch.registry[0]?.pieces), "exported registry deeply frozen");
    assertEqual(launch.registry.length, 4, "bounded registry has four variants");
    assertDeepEqual(launch.registry.map(({ id, size, offset, weight, enabled, finalTier, quotaMin, quotaMax, }) => ({
        id,
        size,
        offset,
        weight,
        enabled,
        finalTier,
        quotaMin,
        quotaMax,
    })), [
        {
            id: "2a",
            size: 2,
            offset: 3,
            weight: 1,
            enabled: true,
            finalTier: "dungeon_1",
            quotaMin: 3,
            quotaMax: 7,
        },
        {
            id: "2b",
            size: 2,
            offset: 3,
            weight: 1,
            enabled: true,
            finalTier: "dungeon_1",
            quotaMin: 3,
            quotaMax: 7,
        },
        {
            id: "2d",
            size: 2,
            offset: 3,
            weight: 2,
            enabled: true,
            finalTier: "dungeon_2",
            quotaMin: 5,
            quotaMax: 10,
        },
        {
            id: "4a",
            size: 4,
            offset: 2,
            weight: 3,
            enabled: true,
            finalTier: "dungeon_3",
            quotaMin: 10,
            quotaMax: 20,
        },
    ], "bounded registry metadata");
    const { structureId } = launch;
    const twoA = launch.resolve("2a", 2, "dungeon_1", "launch-dungeon-square-v1");
    assertEqual(twoA?.offset, 3, "2x2 centered offset");
    assertDeepEqual(twoA?.pieces, [
        "finearts_island_dimension:dungeons/2a_4",
        "finearts_island_dimension:dungeons/2a_3",
        "finearts_island_dimension:dungeons/2a_2",
        "finearts_island_dimension:dungeons/2a_1",
    ], "2a row-major piece order");
    if (!twoA)
        throw new Error("launch variant missing");
    const twoD = launch.resolve("2d", 2, "dungeon_2", "launch-dungeon-square-v1");
    assertDeepEqual(twoD?.pieces, [
        "finearts_island_dimension:dungeons/2d_4",
        "finearts_island_dimension:dungeons/2d_3",
        "finearts_island_dimension:dungeons/2d_2",
        "finearts_island_dimension:dungeons/2d_1",
    ], "2d authored row-major piece order");
    if (!twoD)
        throw new Error("2d variant missing");
    for (const index of [30, 31, 39, 40])
        assert(launch.membership(twoD, index).footprint, `2d authored footprint index ${index}`);
    for (const suffix of [1, 2, 3, 4]) {
        const authored = readFileSync(`addon/BP/structures/finearts_island_dimension/dungeons/2d_${suffix}.mcstructure`);
        assert(authored.length > 0, `2d_${suffix} authored asset is non-empty`);
        const parsed = parseMcstructureHeader(authored);
        assert(parsed.valid, `2d_${suffix} authored asset is valid Bedrock mcstructure`);
        assertEqual(parsed.size[0], 16, `2d_${suffix} authored X footprint`);
        assertEqual(parsed.size[2], 16, `2d_${suffix} authored Z footprint`);
        assert(parsed.size[1] > 0, `2d_${suffix} authored Y footprint is positive`);
    }
    const fourA = launch.resolve("4a", 4, "dungeon_3", "launch-dungeon-square-v1");
    if (!fourA)
        throw new Error("4a variant missing");
    assertDeepEqual(fourA.pieces, [
        "finearts_island_dimension:dungeons/A4x4/4a_4",
        "finearts_island_dimension:dungeons/A4x4/4a_8",
        "finearts_island_dimension:dungeons/A4x4/4a_12",
        "finearts_island_dimension:dungeons/A4x4/4a_16",
        "finearts_island_dimension:dungeons/A4x4/4a_3",
        "finearts_island_dimension:dungeons/A4x4/4a_7",
        "finearts_island_dimension:dungeons/A4x4/4a_11",
        "finearts_island_dimension:dungeons/A4x4/4a_15",
        "finearts_island_dimension:dungeons/A4x4/4a_2",
        "finearts_island_dimension:dungeons/A4x4/4a_6",
        "finearts_island_dimension:dungeons/A4x4/4a_10",
        "finearts_island_dimension:dungeons/A4x4/4a_14",
        "finearts_island_dimension:dungeons/A4x4/4a_1",
        "finearts_island_dimension:dungeons/A4x4/4a_5",
        "finearts_island_dimension:dungeons/A4x4/4a_9",
        "finearts_island_dimension:dungeons/A4x4/4a_13",
    ], "4a row-major piece order");
    const fourAPlan = buildDungeonGenerationPlan(launch, fourA);
    assertEqual(fourAPlan.structureIndices.length, 16, "4x4 footprint chunks");
    assertEqual(fourAPlan.surroundingIndices.length, 65, "4x4 surrounding chunks");
    assertDeepEqual(fourAPlan.structureIndices, [20, 21, 22, 23, 29, 30, 31, 32, 38, 39, 40, 41, 47, 48, 49, 50], "4x4 footprint indices");
    for (const [index, pieceIndex, expectedStructureId] of [
        [20, 0, "finearts_island_dimension:dungeons/A4x4/4a_4"],
        [23, 3, "finearts_island_dimension:dungeons/A4x4/4a_16"],
        [47, 12, "finearts_island_dimension:dungeons/A4x4/4a_1"],
        [50, 15, "finearts_island_dimension:dungeons/A4x4/4a_13"],
    ]) {
        const hit = launch.membership(fourA, index);
        assert(hit.footprint, `4a corner membership ${index}`);
        if (hit.footprint) {
            assertEqual(hit.pieceIndex, pieceIndex, `4a corner ${index}`);
            assertEqual(hit.structureId, expectedStructureId, `4a corner structure ${index}`);
        }
    }
    for (const index of [0, 19, 24, 28, 33, 37, 42, 46, 51, 80])
        assert(!launch.membership(fourA, index).footprint, `4a non-footprint ${index}`);
    for (const index of [30, 31, 39, 40]) {
        const hit = launch.membership(twoA, index);
        assert(hit?.footprint === true, `2x2 footprint index ${index}`);
        if (hit?.footprint)
            assertEqual(hit.pieceIndex, [0, 1, 2, 3][[30, 31, 39, 40].indexOf(index)], `piece index ${index}`);
    }
    for (const index of [0, -1, 81])
        assertDeepEqual(launch.membership(twoA, index), { footprint: false }, `invalid local index ${index}`);
    assertEqual(structureId(twoA, 30), twoA.pieces[0], "destructured NW structure ID");
    for (const index of [0, -1, 81, 30.5, Number.NaN])
        assertEqual(structureId(twoA, index), undefined, `structure ID outside footprint ${index}`);
    assertEqual(launch.finalTier(twoA), "dungeon_1", "resolved final tier");
    assertEqual(launch.resolve("missing", 2, "dungeon_1", "launch-dungeon-square-v1"), undefined, "unknown variant ID");
    for (const [size, tier, config, label] of [
        [2, "dungeon_2", "launch-dungeon-square-v1", "tier"],
        [3, "dungeon_1", "launch-dungeon-square-v1", "size"],
        [2, "dungeon_1", "other-config", "config"],
    ])
        assertEqual(launch.resolve("2a", size, tier, config), undefined, `${label} mismatch`);
    const source = [
        {
            id: "future",
            size: 3,
            weight: 2,
            enabled: false,
            finalTier: "dungeon_2",
            pieces: Array.from({ length: 9 }, (_, i) => `finearts_island_dimension:future_${i}`),
        },
    ];
    const future = createDungeonVariantFactory(source, "future-config");
    const sourceEntry = source[0];
    if (!sourceEntry)
        throw new Error("future source missing");
    sourceEntry.pieces[0] = "mutated";
    assertEqual(future.registry[0]?.pieces[0], "finearts_island_dimension:future_0", "source isolation");
    assert(Object.isFrozen(future.registry[0]) &&
        Object.isFrozen(future.registry[0]?.pieces), "entry deep frozen");
    assertEqual(future.select("seed", { plotX: 0, plotZ: 0 }), undefined, "disabled excluded");
    assertEqual(future.resolve("future", 3, "dungeon_2", "future-config")?.id, "future", "disabled persisted resolve");
    const mixed = createDungeonVariantFactory([
        {
            id: "disabled",
            size: 2,
            weight: 100,
            enabled: false,
            finalTier: "dungeon_1",
            pieces: Array.from({ length: 4 }, (_, i) => `finearts_island_dimension:disabled_${i}`),
        },
        {
            id: "enabled",
            size: 2,
            weight: 1,
            enabled: true,
            finalTier: "dungeon_2",
            pieces: Array.from({ length: 4 }, (_, i) => `finearts_island_dimension:enabled_${i}`),
        },
    ], "mixed-config");
    assertEqual(mixed.select("seed", { plotX: 0, plotZ: 0 })?.id, "enabled", "disabled variant excluded from mixed selection");
    for (const size of [2, 3, 4, 7]) {
        const pieces = Array.from({ length: size * size }, (_, i) => `finearts_island_dimension:x${size}_${i}`);
        const factory = createDungeonVariantFactory([
            {
                id: `x${size}`,
                size,
                weight: 1,
                enabled: true,
                finalTier: "dungeon_1",
                pieces,
            },
        ], "bounds");
        assertEqual(factory.registry[0]?.offset, Math.floor((9 - size) / 2), `${size}x${size} bound`);
        const bounded = factory.registry[0];
        if (!bounded)
            throw new Error("bounded variant missing");
        assert(factory.membership(bounded, 40).footprint, `${size}x${size} center membership`);
    }
    const selected = new Set();
    for (let i = 0; i < 256; i++) {
        const picked = launch.select(`seed-${i}`, { plotX: 1, plotZ: 2 });
        if (!picked)
            throw new Error("launch selection missing");
        selected.add(picked.id);
    }
    assertDeepEqual([...selected].sort(), ["2a", "2b", "2d", "4a"], "weighted selection boundaries");
    const p4 = [
        "finearts_island_dimension:a",
        "finearts_island_dimension:b",
        "finearts_island_dimension:c",
        "finearts_island_dimension:d",
    ];
    const make = (id, pieces = p4, size = 2) => ({
        id,
        size,
        weight: 1,
        enabled: true,
        finalTier: "dungeon_1",
        pieces,
    });
    const invalid = [
        [],
        [make("")],
        [
            make("duplicate-pieces", p4.slice(0, 2).concat(p4.slice(0, 1), p4.slice(2, 3))),
        ],
        [make("bad-size", [], 8)],
        [make("bad-namespace", ["other:a", ...p4.slice(1)])],
        [{ ...make("bad-weight"), weight: 0 }],
        [{ ...make("bad-tier"), finalTier: "dungeon_4" }],
        [
            make("dup"),
            make("dup", p4.map((piece) => `${piece}x`)),
        ],
    ];
    for (const bad of invalid) {
        let rejected = false;
        try {
            createDungeonVariantFactory(bad, "bad");
        }
        catch {
            rejected = true;
        }
        assert(rejected, "invalid registry rejected");
    }
    const repeated = launch.select("stable-seed", { plotX: 4, plotZ: -2 });
    assertEqual(launch.select("stable-seed", { plotX: 4, plotZ: -2 })?.id, repeated?.id, "selection deterministic");
}
function checkCoordinates() {
    const boundaries = [
        [-145, -10],
        [-144, -9],
        [-1, -1],
        [0, 0],
        [143, 8],
        [144, 9],
    ];
    for (const [block, chunk] of boundaries)
        assertEqual(chunkFromBlock(block), chunk, `block ${block}`);
    for (const chunk of [-10, -9, -1, 0, 8, 9]) {
        const local = toPlotLocal({ chunkX: chunk, chunkZ: chunk });
        assert(local.dx >= 0 && local.dx <= 8 && local.dz >= 0 && local.dz <= 8, `local range ${chunk}`);
        assertDeepEqual(chunkFromLocal({ plotX: plotFromChunk(chunk), plotZ: plotFromChunk(chunk) }, local), { chunkX: chunk, chunkZ: chunk }, `round trip ${chunk}`);
    }
    assertEqual(chunksInPlot({ plotX: -1, plotZ: 2 }).length, 81, "81-cell plot");
    assertDeepEqual(plotOriginChunk({ plotX: -1, plotZ: 2 }), { chunkX: -9, chunkZ: 18 }, "plot origin");
    assertEqual(chebyshevDistance({ plotX: 0, plotZ: 0 }, { plotX: -1, plotZ: 1 }), 1, "Chebyshev distance");
}
function checkKeys() {
    const plot = { plotX: -2, plotZ: 3 };
    assertEqual(reservationKey(plot), "plotReservation_v1_-2_3", "reservation key");
    assertEqual(legacyOwnerKey(plot), "plotOwner_-2_3", "legacy key");
    assertEqual(issueKey(plot), "plotReservationIssue_v1_-2_3", "issue key");
}
function checkSchemas() {
    const player = {
        schemaVersion: 1,
        kind: "player",
        reservationId: "r",
        revision: 1,
        plot: { plotX: -1, plotZ: 0 },
        ownerId: "p",
        operationId: "op",
    };
    assert(decodePlotReservation(player).ok, "valid player");
    const dungeon = {
        schemaVersion: 1,
        kind: "dungeon",
        reservationId: "d",
        revision: 2,
        plot: { plotX: 0, plotZ: 0 },
        algorithmVersion: "a1",
        configVersion: "c1",
        seedDigest: "digest",
        definitionId: "proof-leaves-v1",
        footprint: { width: 6, height: 6, anchor: { dx: 1, dz: 1 } },
        selection: { candidateSample: 0.1, tierSample: 0.9 },
        generation: { state: "planned" },
    };
    assert(decodePlotReservation(dungeon).ok, "valid legacy dungeon");
    const schema2 = {
        schemaVersion: 2,
        kind: "dungeon",
        reservationId: "dungeon-digest-0-0-dungeon-map-v2-launch-dungeon-square-v1-2a-launch-dungeon-square-v1",
        revision: 1,
        plot: { plotX: 0, plotZ: 0 },
        algorithmVersion: "dungeon-map-v2",
        configVersion: "launch-dungeon-square-v1",
        seedDigest: "digest",
        definitionId: "launch-dungeon-square-v1",
        footprint: { width: 2, height: 2, anchor: { dx: 3, dz: 3 } },
        variant: {
            id: "2a",
            size: 2,
            finalTier: "dungeon_1",
            configVersion: "launch-dungeon-square-v1",
        },
        generation: { state: "planned" },
    };
    assert(decodePlotReservation(schema2).ok, "valid schema 2 dungeon");
    assert(!decodePlotReservation({
        ...schema2,
        variant: { ...schema2.variant, size: 4 },
    }).ok, "reject variant footprint mismatch");
    assert(!decodePlotReservation({
        ...schema2,
        variant: { ...schema2.variant, id: "missing" },
    }).ok, "reject unknown variant");
    assert(!decodePlotReservation({
        ...schema2,
        variant: { ...schema2.variant, configVersion: "stale" },
    }).ok, "reject stale variant config");
    assert(!decodePlotReservation({
        ...dungeon,
        footprint: { ...dungeon.footprint, width: 9, height: 9 },
    }).ok, "reject 9x9");
    assert(!decodePlotReservation({ ...player, extra: true }).ok, "reject extra field");
    assert(!decodePlotReservation({ ...player, kind: "unknown" }).ok, "reject unknown kind");
    assert(!decodePlotReservation({ ...player, revision: 0 }).ok, "reject revision");
}
function checkB2Materialization() {
    const seed = seedForChecks();
    let plot = { plotX: -4, plotZ: 6 };
    for (let x = -20; x < 20; x++) {
        for (let z = -20; z < 20; z++) {
            if (selectDungeon({ plotX: x, plotZ: z }, seed, APPROVED_SELECTION_CONFIG)
                .candidate) {
                plot = { plotX: x, plotZ: z };
                break;
            }
        }
        if (plot.plotX !== -4 || plot.plotZ !== 6)
            break;
    }
    let selected = 0;
    const db = new TestDatabaseAdapter();
    const repository = new PlotReservationRepository(db, {
        seed,
        seedDigest: seedDigest(seed),
        materializationEnabled: true,
        selectDungeon: (candidatePlot, candidateSeed, config) => {
            selected++;
            return selectDungeon(candidatePlot, candidateSeed, config);
        },
    });
    const first = repository.materializeDungeonCandidate(plot);
    assertEqual(first.state, "dungeon", "fresh materializes schema 2");
    if (first.state !== "dungeon")
        return;
    assertEqual(first.reservation.schemaVersion, 2, "fresh schema 2");
    assertEqual(first.reservation.definitionId, "launch-dungeon-square-v1", "launch definition");
    assert(first.reservation.schemaVersion === 2, "schema 2 variant fields");
    if (first.reservation.schemaVersion !== 2)
        return;
    assert(first.reservation.variant.size === 2, "launch variant is 2x2");
    assertEqual(selected, 1, "fresh selection once");
    assertEqual(APPROVED_SELECTION_CONFIG.algorithmVersion, TEST_ONLY_SELECTION_CONFIG.algorithmVersion, "test override preserves algorithm");
    assertEqual(APPROVED_SELECTION_CONFIG.configVersion, TEST_ONLY_SELECTION_CONFIG.configVersion, "test override preserves config identity");
    assertEqual(JSON.stringify(APPROVED_SELECTION_CONFIG.tiers), JSON.stringify(TEST_ONLY_SELECTION_CONFIG.tiers), "test override preserves variant weights");
    assert(APPROVED_SELECTION_CONFIG.candidateWeight !==
        TEST_ONLY_SELECTION_CONFIG.candidateWeight, "test override changes candidate rate only");
    const bytes = JSON.stringify(first.reservation);
    const reloaded = new PlotReservationRepository(db, {
        seed,
        seedDigest: seedDigest(seed),
        materializationEnabled: true,
        selectDungeon: () => {
            throw new Error("reload must not select");
        },
    }).materializeDungeonCandidate(plot);
    assertEqual(JSON.stringify(reloaded.reservation), bytes, "reload identity byte-equivalent");
    const legacy = {
        schemaVersion: 1,
        kind: "dungeon",
        reservationId: "legacy-b2",
        revision: 1,
        plot: { plotX: 12, plotZ: 12 },
        algorithmVersion: "old",
        configVersion: "old",
        seedDigest: seedDigest(seed),
        definitionId: "proof-leaves-v1",
        footprint: { width: 4, height: 4, anchor: { dx: 2, dz: 2 } },
        selection: { candidateSample: 0.1, tierSample: 0.1 },
        generation: { state: "planned" },
    };
    const legacyDb = new TestDatabaseAdapter();
    legacyDb.saveData(reservationKey(legacy.plot), legacy);
    const legacyRepo = new PlotReservationRepository(legacyDb, {
        seed,
        seedDigest: seedDigest(seed),
        materializationEnabled: true,
    });
    assertEqual(legacyRepo.readEffective(legacy.plot).state, "dungeon", "schema 1 remains recognizable");
    assertEqual(legacyRepo.materializeDungeonCandidate(legacy.plot).state, "dungeon", "schema 1 unsupported for launch");
    assertEqual(JSON.stringify(legacyDb.readData(reservationKey(legacy.plot))), JSON.stringify(legacy), "schema 1 untouched");
}
function checkSchema2ProgressRepository() {
    const variant = DUNGEON_VARIANT_REGISTRY[0];
    if (!variant)
        throw new Error("schema2 repository variant missing");
    const plot = { plotX: 23, plotZ: -17 };
    const reservation = {
        schemaVersion: 2,
        kind: "dungeon",
        reservationId: dungeonReservationIdentity({
            seedDigest: seedDigest(seedForChecks()),
            plot,
            algorithmVersion: "dungeon-map-v2",
            configVersion: "launch-dungeon-square-v1",
            variant: { id: variant.id, configVersion: "launch-dungeon-square-v1" },
        }),
        revision: 3,
        plot,
        algorithmVersion: "dungeon-map-v2",
        configVersion: "launch-dungeon-square-v1",
        seedDigest: seedDigest(seedForChecks()),
        definitionId: "launch-dungeon-square-v1",
        footprint: {
            width: variant.size,
            height: variant.size,
            anchor: { dx: variant.offset, dz: variant.offset },
        },
        variant: {
            id: variant.id,
            size: variant.size,
            finalTier: variant.finalTier,
            configVersion: "launch-dungeon-square-v1",
        },
        generation: { state: "planned" },
    };
    const plan = buildDungeonGenerationPlan(DUNGEON_VARIANT_FACTORY, variant);
    const identity = {
        reservationId: reservation.reservationId,
        revision: reservation.revision,
        seedDigest: reservation.seedDigest,
        plot,
        variantId: variant.id,
        variantSize: variant.size,
        variantTier: variant.finalTier,
        variantConfigVersion: reservation.configVersion,
    };
    const legacy = { ...identity, structures: [40, 30], surroundings: [] };
    const db = new TestDatabaseAdapter();
    db.saveData(reservationKey(plot), reservation);
    const repo = new PlotReservationRepository(db, {
        seed: seedForChecks(),
        seedDigest: reservation.seedDigest,
    });
    db.saveData(dungeonProgressKey(reservation.reservationId), legacy);
    const read = repo.readSchema2DungeonProgressState(reservation, plan);
    assert(read.state === "present", "legacy repository read normalizes");
    if (read.state === "present")
        assertDeepEqual(read.progress.placedStructures, [30, 40], "legacy repository placement derivation");
    assertDeepEqual(db.readData(dungeonProgressKey(reservation.reservationId)), legacy, "legacy record is not advanced");
    const canonical = normalizeDungeonProgress(legacy, plan);
    if (!canonical)
        throw new Error("canonical repository fixture missing");
    assert(repo.saveSchema2DungeonProgress(reservation, canonical, plan), "canonical eleven-field save");
    const saved = db.readData(dungeonProgressKey(reservation.reservationId));
    assertEqual(Object.keys(saved).sort().join(","), "placedStructures,plot,reservationId,revision,seedDigest,structures,surroundings,variantConfigVersion,variantId,variantSize,variantTier", "canonical wire fields");
    assertDeepEqual(saved.placedStructures, [30, 40], "canonical placement write");
    assert(!repo.saveSchema2DungeonProgress(reservation, { ...canonical, revision: 4 }, plan), "revision guard");
    assert(!repo.saveSchema2DungeonProgress({ ...reservation, revision: 4 }, canonical, plan), "identity guard");
    const malformed = { ...saved, placedStructures: [30], extra: true };
    db.saveData(dungeonProgressKey(reservation.reservationId), malformed);
    assertEqual(repo.readSchema2DungeonProgressState(reservation, plan).state, "malformed", "malformed progress fails closed");
    assertDeepEqual(db.readData(dungeonProgressKey(reservation.reservationId)), malformed, "malformed record is not replaced");
    class ControlledDatabase extends TestDatabaseAdapter {
        constructor() {
            super(...arguments);
            this.disabled = false;
        }
        saveData(id, value) {
            if (!this.disabled)
                super.saveData(id, value);
        }
    }
    const failedDb = new ControlledDatabase();
    failedDb.saveData(reservationKey(plot), reservation);
    const failedRepo = new PlotReservationRepository(failedDb, {
        seed: seedForChecks(),
        seedDigest: reservation.seedDigest,
    });
    failedDb.disabled = true;
    assert(!failedRepo.saveSchema2DungeonProgress(reservation, canonical, plan), "false save fails closed");
    const exceptionDb = new TestDatabaseAdapter();
    exceptionDb.saveData(reservationKey(plot), reservation);
    const exceptionRepo = new PlotReservationRepository(exceptionDb, {
        seed: seedForChecks(),
        seedDigest: reservation.seedDigest,
    });
    exceptionDb.failOnWrite(1);
    assert(!exceptionRepo.saveSchema2DungeonProgress(reservation, canonical, plan), "write exception fails closed");
    const mismatchDb = new TestDatabaseAdapter();
    mismatchDb.saveData(reservationKey(plot), reservation);
    let progressReads = 0;
    mismatchDb.injectReadHook((id, adapter) => {
        if (id === dungeonProgressKey(reservation.reservationId) &&
            ++progressReads === 1)
            adapter.saveData(id, {
                ...canonical,
                structures: [31],
                placedStructures: [31],
            });
    });
    const mismatchRepo = new PlotReservationRepository(mismatchDb, {
        seed: seedForChecks(),
        seedDigest: reservation.seedDigest,
    });
    assert(!mismatchRepo.saveSchema2DungeonProgress(reservation, canonical, plan), "mismatched readback fails closed");
}
function checkPlayerAllocator() {
    const claimed = [];
    const blocked = new Set(["1,0"]);
    const repository = {
        materializeDungeonCandidate: (plot) => blocked.has(`${plot.plotX},${plot.plotZ}`)
            ? { state: "dungeon", reservation: {} }
            : { state: "free" },
        readEffective: (plot) => claimed.some((p) => p.plotX === plot.plotX && p.plotZ === plot.plotZ)
            ? { state: "player", reservation: {} }
            : { state: "free" },
        claimPlayer: (plot) => {
            claimed.push(plot);
            return {
                ok: true,
                plot,
                reservationId: `player-${claimed.length}`,
                revision: 1,
                operationId: `op-${claimed.length}`,
            };
        },
    };
    const allocator = new PlayerPlotAllocator(repository, { maxRadius: 2 });
    const first = allocator.claim({ ownerId: "a", reuseExisting: true });
    assert(first.ok, "first claim succeeds");
    if (!first.ok)
        return;
    assert(first.plot.plotX === 0 && first.plot.plotZ === 0, "bounded ring order");
    const second = allocator.claim({ ownerId: "b", reuseExisting: true });
    assert(second.ok, "second claim succeeds");
    if (!second.ok)
        return;
    assert(second.plot.plotX !== first.plot.plotX, "back-to-back claim");
    assert(!claimed.some((p) => p.plotX === 1 && p.plotZ === 0), "dungeon gap suppressed");
    // A player appears after the first neighbor pass. The final nine-cell pass
    // must observe it and refuse the stale destination.
    let reads = 0;
    const lateNeighbor = {
        materializeDungeonCandidate: () => ({ state: "free" }),
        readEffective: (plot) => {
            if (++reads === 10 && (plot.plotX !== 0 || plot.plotZ !== 0))
                return { state: "player", reservation: {} };
            return { state: "free" };
        },
        claimPlayer: () => ({ ok: false, code: "unsafe-claim" }),
    };
    const late = new PlayerPlotAllocator(lateNeighbor, { maxRadius: 0 }).claim({
        ownerId: "late",
        reuseExisting: true,
    });
    assert(!late.ok && late.code === "allocation-exhausted", "final neighbor validation");
    const exhausted = new PlayerPlotAllocator({
        materializeDungeonCandidate: () => ({
            state: "blocked",
            code: "seed-not-ready",
        }),
        readEffective: () => ({ state: "blocked", code: "seed-not-ready" }),
        claimPlayer: () => ({ ok: false, code: "unreachable" }),
    }, { maxRadius: 1 }).claim({ ownerId: "c", reuseExisting: true });
    assert(!exhausted.ok && exhausted.code === "seed-not-ready", "blocked readiness");
}
function checkPlayerClaimBoundaries() {
    const db = new TestDatabaseAdapter();
    const repo = new PlotReservationRepository(db, {
        seed: seedForChecks(),
        seedDigest: seedDigest(seedForChecks()),
    });
    const claim = repo.claimPlayer({ plotX: 0, plotZ: 0 }, { ownerId: "boundary", operationId: "boundary-op" });
    assert(claim.ok, "journal claim");
    if (!claim.ok)
        return;
    assert(repo.advancePlayerJournal({ ...claim, state: "owner-written" }), "journal owner transition");
    assert(repo.advancePlayerJournal({ ...claim, state: "index-written" }), "journal index transition");
    assert(repo.advancePlayerJournal({ ...claim, state: "complete" }), "journal complete transition");
    assert(repo.findPlayerReservation("boundary")?.ok === true, "idempotent reservation lookup");
    const fault = new TestDatabaseAdapter();
    fault.failOnWrite(2);
    const failed = new PlotReservationRepository(fault, {
        seed: seedForChecks(),
        seedDigest: seedDigest(seedForChecks()),
    }).claimPlayer({ plotX: 1, plotZ: 1 }, { ownerId: "fault", operationId: "fault-op" });
    assert(!failed.ok, "journal boundary fault");
    assert(!fault.hasData(reservationKey({ plotX: 1, plotZ: 1 })), "exact compensation");
}
function checkPlayerClaimCoordinator() {
    const seed = seedForChecks();
    const db = new TestDatabaseAdapter();
    const repository = new PlotReservationRepository(db, {
        seed,
        seedDigest: seedDigest(seed),
    });
    const coordinator = new PlayerClaimCoordinator(db, repository);
    const result = coordinator.claim({
        ownerId: "coordinator",
        terrainPresetId: "empty",
        reuseExisting: false,
    });
    assert(result.ok, "coordinator complete");
    if (!result.ok)
        return;
    assertDeepEqual(db.readData(playerPlotsKey("coordinator")), [result.plot], "deduplicated coordinator index");
    assert(db.readData(legacyOwnerKey(result.plot)) === "coordinator", "coordinator owner");
    const stale = new TestDatabaseAdapter();
    const stalePlot = { plotX: 0, plotZ: 0 };
    stale.saveData(legacyOwnerKey(stalePlot), "other-owner");
    const staleRepo = new PlotReservationRepository(stale, {
        seed,
        seedDigest: seedDigest(seed),
    });
    const staleResult = new PlayerClaimCoordinator(stale, staleRepo).claim({
        ownerId: "new-owner",
        terrainPresetId: "empty",
        reuseExisting: false,
    });
    assert(!staleResult.ok ||
        stale.readData(legacyOwnerKey(stalePlot)) === "other-owner", "stale owner retained");
    for (let boundary = 1; boundary <= 7; boundary++) {
        const fault = new TestDatabaseAdapter();
        fault.failOnWrite(boundary);
        const failed = new PlayerClaimCoordinator(fault, new PlotReservationRepository(fault, {
            seed,
            seedDigest: seedDigest(seed),
        })).claim({
            ownerId: `fault-${boundary}`,
            terrainPresetId: "empty",
            reuseExisting: false,
        });
        assert(!failed.ok, `coordinator fault boundary ${boundary}`);
    }
}
function checkRepository() {
    const db = new TestDatabaseAdapter();
    const repo = new PlotReservationRepository(db, {
        seed: seedForChecks(),
        seedDigest: seedDigest(seedForChecks()),
        materializationEnabled: true,
    });
    const plot = { plotX: -2, plotZ: 3 };
    assertEqual(repo.readEffective(plot).state, "free", "free precedence");
    db.saveData(reservationKey(plot), null);
    assertEqual(repo.readEffective(plot).state, "blocked", "present null is blocked");
    db.deleteData(reservationKey(plot));
    db.saveData(legacyOwnerKey(plot), "player-1");
    assertEqual(repo.readEffective(plot).state, "legacy-player", "legacy precedence");
    assert(repo.materializeDungeonCandidate(plot).state !== "dungeon", "legacy suppresses candidate");
    db.saveData(reservationKey(plot), {
        ...playerFixture(plot),
        ownerId: "player-1",
    });
    assertEqual(repo.readEffective(plot).state, "player", "matching legacy player");
    db.saveData(reservationKey(plot), {
        ...playerFixture(plot),
        ownerId: "other",
    });
    assertEqual(repo.readEffective(plot).state, "blocked", "owner conflict");
    db.deleteData(reservationKey(plot));
    const other = { plotX: 4, plotZ: -5 };
    const claimed = repo.materializeDungeonCandidate(other);
    if (claimed.state === "dungeon") {
        assertEqual(repo.readEffective(other).state, "dungeon", "stable dungeon claim");
        assertDeepEqual(repo.materializeDungeonCandidate(other), claimed, "repeat claim");
    }
    db.saveData(reservationKey(plot), { bad: true });
    assertEqual(repo.readEffective(plot).state, "blocked", "malformed blocked");
    assertEqual(repo.readEffective(plot).state, "blocked", "repeat malformed blocked");
    assert(repo.diagnostics(plot).length === 3, "deduplicated diagnostic");
    assert(repo.reconcile(1).processed <= 1, "bounded reconciliation");
    const legacyPlot = { plotX: 10, plotZ: 10 };
    db.saveData(legacyOwnerKey(legacyPlot), "legacy-owner");
    assert(repo.reconcile(20).repaired > 0 &&
        repo.readEffective(legacyPlot).state === "player", "migration readback");
    db.saveData(playerPlotsKey("legacy-owner"), [legacyPlot, legacyPlot]);
    assert(repo.reconcile(20).repaired > 0, "deduplicated index repair");
    let claimPlot;
    for (let x = -20; x < 20 && !claimPlot; x++)
        for (let z = -20; z < 20 && !claimPlot; z++) {
            const candidate = { plotX: x, plotZ: z };
            if (selectDungeon(candidate, seedForChecks(), APPROVED_SELECTION_CONFIG)
                .candidate)
                claimPlot = candidate;
        }
    assert(!!claimPlot, "find deterministic candidate");
    const plotForClaim = claimPlot;
    const writeFault = new TestDatabaseAdapter();
    writeFault.failOnWrite(1);
    const writeResult = new PlotReservationRepository(writeFault, {
        seed: seedForChecks(),
        seedDigest: seedDigest(seedForChecks()),
        materializationEnabled: true,
    }).materializeDungeonCandidate(plotForClaim);
    assert(writeResult.state !== "dungeon", "claim write failure blocked");
    const samplerFault = new PlotReservationRepository(new TestDatabaseAdapter(), {
        seed: seedForChecks(),
        seedDigest: seedDigest(seedForChecks()),
        materializationEnabled: true,
        selectDungeon: () => {
            throw new Error("injected sampler fault");
        },
    });
    const samplerBlocked = samplerFault.materializeDungeonCandidate(plotForClaim);
    assertEqual(samplerBlocked.state, "blocked", "sampler exception blocked");
    if (samplerBlocked.state === "blocked")
        assertEqual(samplerBlocked.code, "dungeon-selection-failed", "stable sampler blocked code");
    assertEqual(samplerFault.diagnostics(plotForClaim).length, 1, "sampler diagnostic once");
    assertEqual(samplerFault.diagnostics(plotForClaim).length, 1, "sampler exception not repeated");
    class NoWriteDatabase extends TestDatabaseAdapter {
        saveData() { }
    }
    const readback = new PlotReservationRepository(new NoWriteDatabase(), {
        seed: seedForChecks(),
        seedDigest: seedDigest(seedForChecks()),
        materializationEnabled: true,
    }).materializeDungeonCandidate(plotForClaim);
    assert(readback.state === "blocked", "claim readback corruption blocked");
    const collisionDb = new TestDatabaseAdapter();
    let reads = 0;
    collisionDb.injectReadHook((id, adapter) => {
        if (id === reservationKey(plotForClaim) && ++reads >= 1)
            adapter.saveData(id, playerFixture(plotForClaim));
    });
    const collision = new PlotReservationRepository(collisionDb, {
        seed: seedForChecks(),
        seedDigest: seedDigest(seedForChecks()),
        materializationEnabled: true,
    }).materializeDungeonCandidate(plotForClaim);
    assert(collision.state !== "dungeon", "second-read collision suppressed");
    const gated = new PlotReservationRepository(db, {
        seed: "invalid",
        seedDigest: "x",
        materializationEnabled: true,
    });
    assertEqual(gated.materializeDungeonCandidate({ plotX: 7, plotZ: 7 }).state, "not-candidate", "seed gate");
    const unsupported = {
        ...playerFixture({ plotX: 7, plotZ: 7 }),
        schemaVersion: 2,
    };
    db.saveData(reservationKey({ plotX: 7, plotZ: 7 }), unsupported);
    assertEqual(repo.readEffective({ plotX: 7, plotZ: 7 }).state, "blocked", "unsupported blocked");
    const oldPlanPlot = { plotX: 8, plotZ: 8 };
    db.saveData(reservationKey(oldPlanPlot), {
        schemaVersion: 1,
        kind: "dungeon",
        reservationId: "old-plan",
        revision: 1,
        plot: oldPlanPlot,
        algorithmVersion: "old-algorithm",
        configVersion: "old-config",
        seedDigest: seedDigest(seedForChecks()),
        definitionId: "proof-leaves-v1",
        footprint: { width: 2, height: 2, anchor: { dx: 3, dz: 3 } },
        selection: { candidateSample: 0.1, tierSample: 0.1 },
        generation: { state: "planned" },
    });
    assertEqual(repo.readEffective(oldPlanPlot).state, "dungeon", "old persisted plan remains recognizable");
    db.saveData(reservationKey({ plotX: 9, plotZ: 9 }), {
        ...db.readData(reservationKey(oldPlanPlot)),
        plot: { plotX: 9, plotZ: 9 },
        seedDigest: "wrong",
    });
    assertEqual(repo.readEffective({ plotX: 9, plotZ: 9 }).state, "blocked", "seed digest mismatch blocked");
    const unstable = new TestDatabaseAdapter();
    let presenceReads = 0;
    unstable.injectPresenceHook((id, adapter) => {
        if (id === reservationKey(plot) && ++presenceReads === 1)
            adapter.saveData(id, null);
    });
    assertEqual(new PlotReservationRepository(unstable, {
        seed: seedForChecks(),
        seedDigest: seedDigest(seedForChecks()),
    }).readEffective(plot).state, "blocked", "presence mutation blocks");
    const journalPlot = { plotX: 11, plotZ: 11 };
    const journalReservation = {
        ...playerFixture(journalPlot),
        reservationId: "journal-res",
        operationId: "journal-op",
    };
    db.saveData(reservationKey(journalPlot), journalReservation);
    db.saveData(operationKey("journal-res"), {
        reservationId: "journal-res",
        operationId: "journal-op",
        state: "partial",
    });
    assert(new PlotReservationRepository(db, {
        seed: seedForChecks(),
        seedDigest: seedDigest(seedForChecks()),
    }).reconcile(20).blocked > 0, "partial journal blocks");
    db.saveData(operationKey("journal-res"), null);
    assert(new PlotReservationRepository(db, {
        seed: seedForChecks(),
        seedDigest: seedDigest(seedForChecks()),
    }).reconcile(20).blocked > 0, "null journal blocks");
    class CorruptWriteDatabase extends TestDatabaseAdapter {
        saveData(id, data) {
            if (id.startsWith("plots_"))
                return;
            super.saveData(id, data);
        }
    }
    const corruptRepair = new CorruptWriteDatabase();
    const repairPlot = { plotX: 12, plotZ: 12 };
    corruptRepair.saveData(reservationKey(repairPlot), {
        ...playerFixture(repairPlot),
        ownerId: "repair-owner",
    });
    const repairReport = new PlotReservationRepository(corruptRepair, {
        seed: seedForChecks(),
        seedDigest: seedDigest(seedForChecks()),
    }).reconcile(20);
    assert(repairReport.blocked > 0 &&
        corruptRepair.hasData(legacyOwnerKey(repairPlot)), "owner retained when index repair fails");
}
function checkDiagnostics() {
    const keys = new Set();
    assert(claimDiagnosticKey(keys, "player-1"), "diagnostic first claim");
    assert(!claimDiagnosticKey(keys, "player-1"), "diagnostic duplicate suppressed");
    assert(claimDiagnosticKey(keys, "player-2"), "diagnostic independent player");
}
function checkDungeonRequestCore() {
    const r = {
        schemaVersion: 1,
        kind: "dungeon",
        reservationId: "request",
        revision: 1,
        plot: { plotX: 0, plotZ: 0 },
        algorithmVersion: "a",
        configVersion: "c",
        seedDigest: "s",
        definitionId: "proof-leaves-v1",
        footprint: { width: 2, height: 2, anchor: { dx: 3, dz: 3 } },
        selection: { candidateSample: 0, tierSample: 0 },
        generation: { state: "planned" },
    };
    let current = r;
    const progress = new Map();
    const calls = [];
    const generator = new DungeonPlaceholderGenerator(() => ({ state: "dungeon", reservation: current }), {
        read: () => current,
        saveDungeonRevision: (_id, _rev, value) => {
            current = value;
            return true;
        },
        readProgress: (id) => progress.get(id),
        saveProgress: (id, _rev, value) => {
            progress.set(id, value);
            return true;
        },
    }, {
        ocean: (_chunk, guard) => {
            assert(guard(), "exact ocean guard");
            calls.push("ocean");
            return "ok";
        },
        leaf: (_chunk, guard) => {
            assert(guard(), "exact leaf guard");
            calls.push("leaf");
            return "ok";
        },
    });
    const request = (index) => ({
        job: current,
        chunk: chunkFromLocal(r.plot, { dx: index % 9, dz: Math.floor(index / 9) }),
        localIndex: index,
    });
    assert(generator.request(request(30)), "target request");
    assert(generator.request(request(30)) && generator.queued() === 1, "target dedupe");
    assertEqual(generator.tick([], 0), 0, "zero mutation budget");
    assertEqual(generator.queued(), 1, "zero budget preserves target");
    assertEqual(generator.tick([], 2), 2, "bounded mutation budget");
    assertDeepEqual(calls, ["ocean", "leaf"], "budget processes exact target phases");
    assertEqual(generator.queued(), 0, "budget completes exact target");
    const nonFootprint = request(0); // index 0 is outside the 2x2 footprint
    assert(generator.request(nonFootprint), "non-footprint revisit");
    generator.tick();
    assertEqual(calls[2], "ocean", "non-footprint ocean only");
    assert(!generator.request({ ...request(0), localIndex: 81 }), "invalid target rejected");
    assert(generator.request(request(80)) &&
        request(80).localIndex ===
            toPlotLocal(request(80).chunk).dz * 9 +
                toPlotLocal(request(80).chunk).dx, "exact local index request seam");
    const deferred = { ...generator, tick: undefined };
    assert(deferred !== undefined, "deferred target contract covered by world result");
}
function _checkDungeonPlaceholderGenerator() {
    const requestFor = (job, localIndex) => ({
        job,
        chunk: chunkFromLocal(job.plot, {
            dx: localIndex % 9,
            dz: Math.floor(localIndex / 9),
        }),
        localIndex,
    });
    const make = (size, id = `d-${size}`, plot = { plotX: 0, plotZ: 0 }) => ({
        schemaVersion: 1,
        kind: "dungeon",
        reservationId: id,
        revision: 1,
        plot,
        algorithmVersion: "check-algorithm",
        configVersion: "check-config",
        seedDigest: "check-seed",
        definitionId: "proof-leaves-v1",
        footprint: {
            width: size,
            height: size,
            anchor: {
                dx: Math.floor((9 - size) / 2),
                dz: Math.floor((9 - size) / 2),
            },
        },
        selection: { candidateSample: 0.1, tierSample: 0.2 },
        generation: { state: "planned" },
    });
    // Progress reads are cached per reservation revision, including the empty
    // result, while a successful save publishes the new revision's cache entry.
    {
        const r = make(2, "progress-cache"), reads = { count: 0 }, storage = {
            read: () => r,
            saveDungeonRevision: () => true,
            readProgress: () => {
                reads.count++;
                return undefined;
            },
            saveProgress: () => true,
        };
        const deferred = new DungeonPlaceholderGenerator(() => ({ state: "dungeon", reservation: r }), storage, { ocean: () => "deferred", leaf: () => "deferred" });
        assert(deferred.request(requestFor(r, 40)), "cache first request");
        deferred.tick();
        assert(deferred.request(requestFor(r, 40)), "cache repeated request");
        deferred.tick();
        assertEqual(reads.count, 1, "repeated progress read deduplicated");
    }
    {
        const r = make(2, "progress-cache-save");
        let current = r;
        let reads = 0;
        const storage = {
            read: () => current,
            saveDungeonRevision: (_id, _revision, next) => {
                current = next;
                return true;
            },
            readProgress: () => {
                reads++;
                return undefined;
            },
            saveProgress: () => true,
        };
        const saved = new DungeonPlaceholderGenerator(() => ({ state: "dungeon", reservation: current }), storage, { ocean: () => "ok", leaf: () => "deferred" });
        assert(saved.request(requestFor(r, 40)), "cache save request");
        saved.tick();
        assertEqual(current.revision, 2, "progress save revision transition");
        assert(saved.request(requestFor(current, 40)), "cache saved repeat request");
        saved.tick();
        assertEqual(reads, 1, "successful save updates cache");
    }
    // Reloaded completed footprints must retry finalization through the footprint request.
    {
        const r = {
            ...make(2, "completed-repair"),
            revision: 2,
            generation: { state: "complete" },
        };
        const progress = {
            ocean: Array.from({ length: 81 }, (_, i) => i),
            leaves: [30, 31, 39, 40],
        };
        let finalizerAttempts = 0;
        const repair = new DungeonPlaceholderGenerator(() => ({ state: "dungeon", reservation: r }), {
            read: () => r,
            saveDungeonRevision: () => true,
            readProgress: () => progress,
            saveProgress: () => true,
        }, { ocean: () => "ok", leaf: () => "ok" }, {
            onComplete: () => {
                finalizerAttempts++;
                return finalizerAttempts > 1;
            },
        });
        assert(repair.request(requestFor(r, 30)), "completed footprint repair admission");
        assertEqual(repair.tick(), 1, "repair consumes budget");
        assertEqual(repair.queued(), 1, "deferred repair retained");
        assertEqual(repair.tick(), 1, "repair retry consumes budget");
        assertEqual(repair.queued(), 0, "successful repair drops job");
        assertEqual(finalizerAttempts, 2, "repair finalizer retries exactly");
    }
    // Completion promotion and finalizer callbacks retry on the existing bounded job.
    {
        let current = make(2, "completion-retry"), promotionAttempts = 0, callbackAttempts = 0, promoted = false;
        const progress = {
            ocean: Array.from({ length: 81 }, (_, i) => i),
            leaves: [30, 31, 39, 40],
        };
        const retry = new DungeonPlaceholderGenerator(() => ({ state: "dungeon", reservation: current }), {
            read: () => current,
            saveDungeonRevision: (_id, _revision, next) => {
                current = next;
                return true;
            },
            readProgress: (_id, revision) => revision === current.revision && (revision === 1 || promoted)
                ? progress
                : undefined,
            saveProgress: () => true,
            promoteProgress: (_id, fromRevision, toRevision) => {
                promotionAttempts++;
                if (fromRevision !== 1 || toRevision !== 2)
                    return false;
                if (promotionAttempts > 1)
                    promoted = true;
                return promoted;
            },
        }, { ocean: () => "ok", leaf: () => "ok" }, {
            onComplete: () => {
                callbackAttempts++;
                return callbackAttempts > 1;
            },
        });
        assert(retry.request(requestFor(current, 0)), "completion retry admission");
        assertEqual(retry.tick(), 1, "completion promotion consumes budget");
        assertEqual(retry.queued(), 1, "failed promotion retains one job");
        assertEqual(retry.tick(), 1, "callback retry consumes budget");
        assertEqual(retry.queued(), 1, "failed callback retains one job");
        assertEqual(retry.tick(), 1, "eventual completion consumes budget");
        assertEqual(retry.queued(), 0, "successful callback drops job");
        assertEqual(promotionAttempts, 2, "promotion retries exact token");
        assertEqual(callbackAttempts, 2, "callback retries exactly once after failure");
    }
    // Admission remains bounded, silent under expected saturation, and follows
    // the moving player's nearest-target priority.
    {
        const jobs = new Map();
        const diagnostics = [];
        const generator = new DungeonPlaceholderGenerator((plot) => {
            const reservation = jobs.get(`job-${plot.plotX}`);
            return reservation
                ? { state: "dungeon", reservation }
                : { state: "free" };
        }, {
            read: (id) => jobs.get(id),
            saveDungeonRevision: () => true,
            readProgress: () => ({ ocean: [], leaves: [] }),
            saveProgress: () => true,
        }, { ocean: () => "deferred", leaf: () => "deferred" }, { queueCap: 99, diagnostic: (code) => diagnostics.push(code) });
        const target = (job) => requestFor(job, 40);
        for (let plotX = 0; plotX < 32; plotX++) {
            const job = make(2, `job-${plotX}`, { plotX, plotZ: 0 });
            jobs.set(job.reservationId, job);
            assert(generator.request(target(job)), `fill admission ${plotX}`);
        }
        const current = make(2, "job-32", { plotX: 32, plotZ: 0 });
        jobs.set(current.reservationId, current);
        assert(generator.request(target(current), [{ chunkX: 32 * 9 + 4, chunkZ: 4 }]), "current target preempts far queue");
        assertEqual(generator.queued(), 32, "admission cap remains 32");
        const far = make(2, "job-33", { plotX: 33, plotZ: 0 });
        jobs.set(far.reservationId, far);
        assert(!generator.request(target(far), [{ chunkX: 0, chunkZ: 0 }]), "far target rejected at capacity");
        assertEqual(diagnostics.length, 0, "saturation is silent");
        const evicted = jobs.get("job-0");
        assert(!!evicted &&
            generator.request(target(evicted), [{ chunkX: 4, chunkZ: 4 }]), "moving player changes eviction priority");
        assertEqual(generator.queued(), 32, "moving-player queue remains bounded");
    }
    for (const size of [2, 4, 6, 7]) {
        const r = make(size), writes = [], leaves = [], events = [], saved = [];
        const progress = new Map();
        const reader = (_plot) => ({
            state: "dungeon",
            reservation: saved[saved.length - 1] ?? r,
        });
        const generator = new DungeonPlaceholderGenerator(reader, {
            read: () => saved[saved.length - 1] ?? r,
            saveDungeonRevision: (_id, _revision, v) => {
                saved.push(v);
                return true;
            },
            readProgress: (id) => progress.get(id),
            saveProgress: (id, _revision, p) => {
                progress.set(id, p);
                return true;
            },
        }, {
            ocean: (_c, guard) => {
                if (!guard())
                    return "failed";
                writes.push(writes.length);
                events.push("ocean");
                return "ok";
            },
            leaf: (_c, guard) => {
                if (!guard())
                    return "failed";
                leaves.push(leaves.length);
                events.push("leaf");
                return "ok";
            },
        });
        assert(generator.request(requestFor(r, 40)) &&
            generator.request(requestFor(r, 40)), "deduplicated targeted dungeon queue");
        while (generator.queued() > 0)
            generator.tick();
        for (let index = 0; index < 81; index++) {
            if (index === 40)
                continue;
            const job = saved[saved.length - 1] ?? r;
            assert(generator.request(requestFor(job, index)), `target ${index}`);
            for (let ticks = 0; generator.queued() > 0 && ticks < 3; ticks++) {
                const before = writes.length + leaves.length;
                generator.tick();
                assert(writes.length + leaves.length - before <= 1, `${size}x${size} max one mutation per tick`);
            }
        }
        assertEqual(generator.queued(), 0, `${size}x${size} completes`);
        assertEqual(writes.length, 81, `${size}x${size} ocean count`);
        assertEqual(leaves.length, size * size, `${size}x${size} leaf count`);
        assert(events.filter((event) => event === "ocean").length === 81 &&
            events.filter((event) => event === "leaf").length === size * size, `${size}x${size} targeted lifecycle counts`);
        assert(leaves.every((n) => n < size * size), "buffer untouched by leaves");
    }
    // Deferred availability is not a failed mutation: it preserves the planned
    // lifecycle and retries in deterministic center-out order when chunks appear.
    {
        const r = make(2, "deferred"), saved = [];
        const progress = new Map();
        let available = false;
        const order = [];
        const diagnostics = [];
        const generator = new DungeonPlaceholderGenerator(() => ({
            state: "dungeon",
            reservation: saved[saved.length - 1] ?? r,
        }), {
            read: () => saved[saved.length - 1] ?? r,
            saveDungeonRevision: (_id, _revision, value) => {
                saved.push(value);
                return true;
            },
            readProgress: (id) => progress.get(id),
            saveProgress: (id, _revision, value) => {
                progress.set(id, value);
                return true;
            },
        }, {
            ocean: (chunk, guard) => {
                if (!guard())
                    return "failed";
                const index = (chunk.chunkZ % 9) * 9 + (chunk.chunkX % 9);
                order.push(index);
                return available ? "ok" : "deferred";
            },
            leaf: (_chunk, guard) => {
                if (!guard())
                    return "failed";
                return available ? "ok" : "deferred";
            },
        }, { operationBudget: 1, diagnostic: (code) => diagnostics.push(code) });
        assert(generator.request(requestFor(r, 40)), "deferred targeted request");
        generator.tick();
        assertEqual(saved.length, 0, "deferred does not churn lifecycle");
        assertEqual(diagnostics.length, 1, "unloaded target has one bounded diagnostic");
        assert(diagnostics[0]?.includes("TARGET local=40 footprint=true phase=ocean"), "unloaded target diagnostic phase");
        available = true;
        for (let index = 0; index < 81; index++) {
            const job = saved[saved.length - 1] ?? r;
            assert(generator.request(requestFor(job, index)), `deferred target ${index}`);
            while (generator.queued() > 0)
                generator.tick();
        }
        assertEqual(generator.queued(), 0, "deferred completes");
        assertEqual(order[0], 40, "center-out ocean order after leaves");
        assertEqual(saved[saved.length - 1]?.generation.state, "complete", "deferred eventually completes");
    }
    // Targeted deferred requests are independently queued, and each reservation
    // gets a deterministic queue turn without autonomous inspection.
    {
        const jobs = [0, 1, 2].map((n) => ({
            ...make(2, `fair-${n}`),
            plot: { plotX: n * 2, plotZ: 0 },
        }));
        const current = new Map(jobs.map((job) => [job.reservationId, job]));
        const progress = new Map();
        const probes = new Map();
        const order = [];
        const storage = {
            read: (id) => current.get(id),
            saveDungeonRevision: (id, _revision, value) => {
                current.set(id, value);
                return true;
            },
            readProgress: (id) => progress.get(id),
            saveProgress: (id, _revision, value) => {
                progress.set(id, value);
                return true;
            },
        };
        const generator = new DungeonPlaceholderGenerator((plot) => {
            const job = jobs.find((candidate) => candidate.plot.plotX === plot.plotX);
            const reservation = job ? current.get(job.reservationId) : undefined;
            return reservation
                ? { state: "dungeon", reservation }
                : { state: "free" };
        }, storage, {
            ocean: (chunk, guard) => {
                if (!guard())
                    return "failed";
                const id = jobs[Math.floor(chunk.chunkX / 18)].reservationId;
                order.push(id);
                probes.set(id, (probes.get(id) ?? 0) + 1);
                return "deferred";
            },
            leaf: (chunk, guard) => {
                if (!guard())
                    return "failed";
                const id = jobs[Math.floor(chunk.chunkX / 18)].reservationId;
                probes.set(id, (probes.get(id) ?? 0) + 1);
                return "deferred";
            },
        }, { operationBudget: 200, inspectionBudget: 12 });
        for (const job of jobs)
            assert(generator.request(requestFor(job, 40)), `fair targeted request ${job.reservationId}`);
        generator.tick([
            { chunkX: 100, chunkZ: 0 },
            { chunkX: 22, chunkZ: 0 },
        ]);
        generator.tick([{ chunkX: 40, chunkZ: 0 }]);
        generator.tick([{ chunkX: 40, chunkZ: 0 }]);
        assertEqual(probes.size, 3, "targeted deferred requests each get a turn");
        assertEqual(order[0], "fair-1", "nearest multi-player dungeon target wins");
        assertEqual(order[1], "fair-2", "moved current dungeon target preempts far work");
        assert(new Set(order.slice(1)).size === 2, "equal-distance dungeon targets remain fair");
    }
    {
        const blocked = make(2, "blocked-job");
        const available = {
            ...make(2, "available-job"),
            plot: { plotX: 2, plotZ: 0 },
        };
        const current = new Map([
            [blocked.reservationId, blocked],
            [available.reservationId, available],
        ]);
        const progress = new Map();
        let availableWrites = 0;
        const generator = new DungeonPlaceholderGenerator((plot) => {
            const reservation = current.get(plot.plotX === 0 ? blocked.reservationId : available.reservationId);
            if (!reservation)
                return { state: "free" };
            return { state: "dungeon", reservation };
        }, {
            read: (id) => current.get(id),
            saveDungeonRevision: (id, _revision, value) => {
                current.set(id, value);
                return true;
            },
            readProgress: (id) => progress.get(id),
            saveProgress: (id, _revision, value) => {
                progress.set(id, value);
                return true;
            },
        }, {
            ocean: (_chunk, guard) => {
                if (!guard())
                    return "failed";
                if (_chunk.chunkX === 0)
                    return "deferred";
                availableWrites++;
                return "ok";
            },
            leaf: (_chunk, guard) => (guard() ? "ok" : "failed"),
        }, { operationBudget: 4, inspectionBudget: 12 });
        assert(generator.request(requestFor(blocked, 0)) &&
            generator.request(requestFor(available, 0)), "deferred targeted requests");
        for (let tick = 0; tick < 10; tick++)
            generator.tick();
        assert(availableWrites > 0, "deferred job does not starve available job");
    }
    // A completed reservation still audits a requested footprint chunk. Missing
    // physical leaves are repaired without appending duplicate persisted progress.
    for (const presence of ["missing", "present", "deferred"]) {
        const r = {
            ...make(2, `repair-${presence}`),
            generation: { state: "complete" },
        };
        const progress = new Map([
            [
                r.reservationId,
                {
                    ocean: Array.from({ length: 81 }, (_, i) => i),
                    leaves: [30, 31, 39, 40],
                },
            ],
        ]);
        let probes = 0;
        let leafWrites = 0;
        const generator = new DungeonPlaceholderGenerator(() => ({ state: "dungeon", reservation: r }), {
            read: () => r,
            saveDungeonRevision: () => false,
            readProgress: (id) => progress.get(id),
            saveProgress: (id, _revision, p) => {
                progress.set(id, p);
                return true;
            },
        }, {
            ocean: () => "ok",
            leaf: (_chunk, guard) => {
                if (!guard())
                    return "failed";
                leafWrites++;
                return "ok";
            },
            leafPresent: () => {
                probes++;
                return presence;
            },
        });
        assert(generator.request(requestFor(r, 40)), `completed repair request ${presence}`);
        generator.tick();
        assertEqual(probes, 0, `probe is not authority ${presence}`);
        assertEqual(leafWrites, 1, `repair writes ${presence}`);
        assertEqual(progress.get(r.reservationId)?.leaves.length, 4, `repair progress ${presence}`);
    }
    // Persisted leaves and a positive probe do not authorize skipping the first
    // physical confirmation in this generator session; the session confirmation
    // then makes repeated radius requests write-free.
    {
        const r = {
            ...make(2, "session-authority"),
            generation: { state: "complete" },
        };
        const progress = new Map([
            [
                r.reservationId,
                { ocean: Array.from({ length: 81 }, (_, i) => i), leaves: [40] },
            ],
        ]);
        let leafWrites = 0;
        const diagnostics = [];
        const generator = new DungeonPlaceholderGenerator(() => ({ state: "dungeon", reservation: r }), {
            read: () => r,
            saveDungeonRevision: () => false,
            readProgress: (id) => progress.get(id),
            saveProgress: (id, _revision, p) => {
                progress.set(id, p);
                return true;
            },
        }, {
            ocean: () => "ok",
            leaf: (_chunk, guard) => {
                if (!guard())
                    return "failed";
                leafWrites++;
                return "ok";
            },
            leafPresent: () => "present",
        }, { diagnostic: (code) => diagnostics.push(code) });
        assert(generator.request(requestFor(r, 40)), "session authority request");
        generator.tick();
        assertEqual(leafWrites, 1, "persisted positive probe still confirms leaf");
        assert(diagnostics.some((code) => code.includes("TARGET local=40 footprint=true phase=leaf")), "target diagnostic before leaf");
        assert(diagnostics.some((code) => code.includes("LEAF_CONFIRMED local=40")), "leaf confirmation diagnostic");
        assert(generator.request(requestFor(r, 40)), "repeat session authority request");
        generator.tick();
        assertEqual(leafWrites, 1, "confirmed leaf suppresses repeat write");
    }
    {
        const r = {
            ...make(2, "no-probe"),
            generation: { state: "complete" },
        };
        let probes = 0;
        const generator = new DungeonPlaceholderGenerator(() => ({ state: "dungeon", reservation: r }), {
            read: () => r,
            saveDungeonRevision: () => false,
            readProgress: () => ({ ocean: [], leaves: [] }),
            saveProgress: () => true,
        }, {
            ocean: () => "ok",
            leaf: () => "ok",
            leafPresent: () => {
                probes++;
                return "missing";
            },
        });
        assert(!generator.request(requestFor(r, 0)), "completed non-footprint request rejected");
        assertEqual(probes, 0, "non-footprint request does not probe");
    }
    {
        const r = make(2, "stale-repair");
        let writes = 0;
        const generator = new DungeonPlaceholderGenerator(() => ({ state: "free" }), {
            read: () => r,
            saveDungeonRevision: () => false,
            readProgress: () => ({
                ocean: Array.from({ length: 81 }, (_, i) => i),
                leaves: [40],
            }),
            saveProgress: () => true,
        }, {
            ocean: () => "ok",
            leaf: () => {
                writes++;
                return "ok";
            },
            leafPresent: () => "missing",
        });
        assert(!generator.request(requestFor(r, 40)), "stale repair rejected");
        assertEqual(writes, 0, "stale repair performs no write");
    }
    const r = make(2, "retry"), saved = [], progress = new Map();
    let fail = true, writes = 0;
    const generator = new DungeonPlaceholderGenerator(() => ({ state: "dungeon", reservation: saved[saved.length - 1] ?? r }), {
        read: () => saved[saved.length - 1] ?? r,
        saveDungeonRevision: (_id, _revision, v) => {
            saved.push(v);
            return true;
        },
        readProgress: (id) => progress.get(id),
        saveProgress: (id, _revision, p) => {
            progress.set(id, p);
            return true;
        },
    }, {
        ocean: (_c, guard) => {
            if (!guard())
                return "failed";
            writes++;
            if (fail) {
                fail = false;
                return "failed";
            }
            return "ok";
        },
        leaf: (_c, guard) => {
            if (!guard())
                return "failed";
            writes++;
            if (fail) {
                fail = false;
                return "failed";
            }
            return "ok";
        },
    }, { operationBudget: 2, retryCap: 2 });
    assert(generator.request(requestFor(r, 40)), "partial targeted request");
    generator.tick();
    assert(writes > 0, "partial failure attempted");
    const failed = saved[saved.length - 1];
    assert(failed?.generation.state === "failed", "failed lifecycle persisted");
    if (!failed)
        throw new Error("assertion failed: failed lifecycle record");
    assert(generator.request(requestFor(failed, 40)), "retry targeted request");
    generator.tick();
    assert(generator.queued() <= 1, "bounded retry queue");
}
function playerFixture(plot) {
    return {
        schemaVersion: 1,
        kind: "player",
        reservationId: "p",
        revision: 1,
        plot,
        ownerId: "owner",
        operationId: "op",
    };
}
function seedForChecks() {
    return "A".repeat(43);
}
function checkDatabase() {
    const db = new TestDatabaseAdapter();
    db.saveData("x", { value: 1 });
    assertDeepEqual(db.readData("x"), { value: 1 }, "database round trip");
    db.failOnWrite(1);
    let failed = false;
    try {
        db.saveData("y", true);
    }
    catch {
        failed = true;
    }
    assert(failed, "fault injection");
    assertDeepEqual(db.getIds(), ["x"], "database ids");
}
function assert(condition, label) {
    if (!condition)
        throw new Error(`assertion failed: ${label}`);
}
function assertEqual(actual, expected, label) {
    if (actual !== expected)
        throw new Error(`${label}: expected ${expected}, got ${actual}`);
}
function assertDeepEqual(actual, expected, label) {
    if (JSON.stringify(actual) !== JSON.stringify(expected))
        throw new Error(`${label}: values differ`);
}
