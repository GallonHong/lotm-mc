import { BlockVolume, system, world } from "@minecraft/server";
import "./blocks/BlockHandler";
import { GUIDE_ITEM, ISLAND_ITEM } from "./CONFIG";
import { setupIslandCommands } from "./commands/IslandCommands";
import { setupCrowBehavior } from "./entities/CrowBehavior";
import { setupFishing } from "./eventsListeners/Fishing";
import { setupIslandFog } from "./eventsListeners/IslandFog";
import { setupIslandWaypoints } from "./eventsListeners/IslandWaypoints";
import { setupPermissionEvents } from "./eventsListeners/PermissionEvents";
import { setupSlingshotRockDespawn } from "./eventsListeners/slingshotRock";
import { Island } from "./IslandManager/Island";
import { setupIslandExpansionRuntime } from "./IslandManager/IslandExpansion";
import { IslandManager } from "./IslandManager/IslandManager";
import { setupIslandVisitNotifier } from "./IslandManager/IslandVisitNotifier";
import { setupPlayerRegistry } from "./IslandManager/PlayerRegistry";
import { bootstrapDungeonMapSeed } from "./PlotReservations/DungeonMapSeed";
import { DungeonStartupService } from "./PlotReservations/DungeonStartupService";
import { DUNGEON_DIAGNOSTICS_ENABLED } from "./PlotReservations/FeatureGates";
import { decodePlotReservation, } from "./PlotReservations/PlotReservationTypes";
import { createDungeonContextFinalizer } from "./Spawns/DungeonContextFinalizer";
import { executeDungeonOperation } from "./TerrainGenerate/DungeonOperationExecutor";
import { scheduleDungeonPieceMarkers } from "./TerrainGenerate/DungeonPieceMarkerProcessor";
import { DungeonPlaceholderGenerator } from "./TerrainGenerate/DungeonPlaceholderGenerator";
import { DUNGEON_FOOTPRINT_2X2, DUNGEON_FOOTPRINT_4X4, } from "./TerrainGenerate/Foorprint";
import { TerrainChunk } from "./TerrainGenerate/TerrainChunk";
import { TerrainManager } from "./TerrainGenerate/TerrainManager";
import { BEDROCK_Y } from "./TerrainGenerate/TerrainsTypes";
import { GuideMenu } from "./ui/GuideMenu";
import { UIIslandManager } from "./ui/IslandManagerUI";
import { Database } from "./utils/DataBase";
import { setCameraForPlayersInBigBoat } from "./boats/camera";
import "./entities/piranha";
// Bedrock-safe: no world/database access during module evaluation. Candidate services remain absent.
let terrain;
let dungeonBootstrapStarted = false;
const emitDungeonDiagnostic = (code, reservationId) => {
    if (DUNGEON_DIAGNOSTICS_ENABLED)
        console.warn(`[DungeonTest] ${code} reservation=${reservationId}`);
};
let dungeonItemUseStarted = false;
function deferDungeonBootstrapUnsafe() {
    if (dungeonBootstrapStarted)
        return;
    const db = Database.getInstance();
    const seed = bootstrapDungeonMapSeed(db);
    if (!seed.ready && seed.code === "MAP_SEED_RETRYABLE_BOOTSTRAP") {
        system.run(deferDungeonBootstrap);
        return;
    }
    const startup = DungeonStartupService.create(db);
    // A permanent block still starts exactly one fail-closed protection path.
    dungeonBootstrapStarted = true;
    let generator;
    let routingReader;
    if (startup.repository && startup.status.generation) {
        const repository = startup.repository;
        const dungeonStateCache = new Map();
        let dungeonStateCacheTick;
        const plotCacheKey = (plot) => `${plot.plotX},${plot.plotZ}`;
        const invalidateDungeonState = (plot) => {
            dungeonStateCache.delete(plotCacheKey(plot));
        };
        const readEffective = (plot) => {
            const tick = system.currentTick;
            if (dungeonStateCacheTick !== tick) {
                dungeonStateCache.clear();
                dungeonStateCacheTick = tick;
            }
            const key = plotCacheKey(plot);
            const cached = dungeonStateCache.get(key);
            if (cached)
                return cached;
            const state = repository.readEffective(plot);
            if (state.state === "dungeon")
                dungeonStateCache.set(key, state);
            return state;
        };
        const reader = (plot) => {
            const state = readEffective(plot);
            if (state.state === "dungeon") {
                const legacy = state.reservation;
                if (legacy.schemaVersion === 1 || legacy.schemaVersion === 2)
                    return { state: "dungeon", reservation: legacy };
            }
            if (state.state === "free" || state.state === "player")
                return state;
            return { state: "blocked", code: "repository-state-blocked" };
        };
        routingReader = {
            readEffective: reader,
            materializeDungeonCandidate: (plot) => {
                invalidateDungeonState(plot);
                try {
                    const result = repository.materializeDungeonCandidate(plot);
                    return result.state === "dungeon" &&
                        result.reservation.schemaVersion === 2
                        ? {
                            state: "blocked",
                            code: "schema-2-awaits-launch-routing",
                        }
                        : result;
                }
                finally {
                    invalidateDungeonState(plot);
                }
            },
        };
        const dimension = world.getDimension("finearts:island_dimension");
        const finalizeDungeon = createDungeonContextFinalizer(repository, dimension, emitDungeonDiagnostic);
        generator = new DungeonPlaceholderGenerator(reader, {
            read: (id) => {
                for (const key of db.getIds("plotReservation_v1_")) {
                    const decoded = decodePlotReservation(db.readData(key));
                    if (decoded.ok &&
                        decoded.value.kind === "dungeon" &&
                        decoded.value.reservationId === id) {
                        const state = readEffective(decoded.value.plot);
                        if (state.state === "dungeon" &&
                            state.reservation.schemaVersion === 1 &&
                            state.reservation.reservationId === id)
                            return state.reservation;
                        return undefined;
                    }
                }
                return undefined;
            },
            readProgress: (id, revision) => repository.readDungeonProgress(id, revision),
            saveDungeonRevision: (id, revision, next) => {
                invalidateDungeonState(next.plot);
                try {
                    return repository.saveDungeonRevision(id, revision, next);
                }
                finally {
                    invalidateDungeonState(next.plot);
                }
            },
            saveProgress: (id, revision, progress) => repository.saveDungeonProgress(id, revision, progress),
            promoteProgress: (id, fromRevision, toRevision) => repository.promoteDungeonProgress(id, fromRevision, toRevision),
        }, {
            ocean: (chunk, canMutate) => {
                if (!canMutate())
                    return "failed";
                try {
                    const result = new TerrainChunk(chunk, dimension).generateDungeonOcean(canMutate);
                    return result;
                }
                catch {
                    return "failed";
                }
            },
            leaf: (chunk, canMutate, target) => {
                if (!canMutate())
                    return "failed";
                try {
                    try {
                        if (!dimension.getBlock({
                            x: chunk.chunkX * 16,
                            y: BEDROCK_Y,
                            z: chunk.chunkZ * 16,
                        }))
                            return "deferred";
                    }
                    catch {
                        return "deferred";
                    }
                    if (!canMutate())
                        return "failed";
                    const localDx = target ? target.localIndex % 9 : -1;
                    const localDz = target ? Math.floor(target.localIndex / 9) : -1;
                    const reservationFootprint = target?.job.footprint;
                    const isSquareFootprint = reservationFootprint &&
                        reservationFootprint.width === reservationFootprint.height;
                    const dungeonFootprint = isSquareFootprint && reservationFootprint.width === 2
                        ? DUNGEON_FOOTPRINT_2X2
                        : isSquareFootprint && reservationFootprint.width === 4
                            ? DUNGEON_FOOTPRINT_4X4
                            : undefined;
                    const structureId = dungeonFootprint && reservationFootprint
                        ? dungeonFootprint.structureAt(localDx - reservationFootprint.anchor.dx, localDz - reservationFootprint.anchor.dz)
                        : undefined;
                    if (structureId) {
                        world.structureManager.place(structureId, dimension, {
                            x: chunk.chunkX * 16,
                            y: BEDROCK_Y,
                            z: chunk.chunkZ * 16,
                        });
                        return "ok";
                    }
                    dimension.fillBlocks(new BlockVolume({ x: chunk.chunkX * 16, y: 64, z: chunk.chunkZ * 16 }, { x: chunk.chunkX * 16 + 15, y: 64, z: chunk.chunkZ * 16 + 15 }), "minecraft:oak_leaves");
                    return "ok";
                }
                catch {
                    return "failed";
                }
            },
        }, {
            schema2Operation: (job, localIndex, _chunk) => executeDungeonOperation({ reservation: job, localIndex, dimension }, {
                isLive: (reservation) => {
                    const live = readEffective(reservation.plot);
                    return (live.state === "dungeon" &&
                        live.reservation.schemaVersion === 2 &&
                        live.reservation.reservationId ===
                            reservation.reservationId &&
                        live.reservation.revision === reservation.revision &&
                        live.reservation.seedDigest === reservation.seedDigest &&
                        live.reservation.plot.plotX === reservation.plot.plotX &&
                        live.reservation.plot.plotZ === reservation.plot.plotZ &&
                        live.reservation.variant.id === reservation.variant.id &&
                        live.reservation.variant.size === reservation.variant.size &&
                        live.reservation.variant.configVersion ===
                            reservation.variant.configVersion);
                },
                placeStructure: (pieceId, dim, location) => world.structureManager.place(pieceId, dim, location),
                postprocessStructure: (pieceId, dim, location, selectionKey, canMutate, complete, metadata) => {
                    scheduleDungeonPieceMarkers(dim, world.structureManager, { pieceId, location, selectionKey, canMutate, metadata }, complete);
                    return "ok";
                },
                readProgress: (reservation, plan) => repository.readSchema2DungeonProgressState(reservation, plan),
                saveProgress: (reservation, progress, plan) => repository.saveSchema2DungeonProgress(reservation, progress, plan),
                generateSurrounding: (target, selectionKey, canMutate, complete) => new TerrainChunk(target, dimension).generateDungeonSurrounding(selectionKey, complete, canMutate),
                readOutcome: (_reservation, target) => {
                    const state = new TerrainChunk(target, dimension).getSpawnContext();
                    return state === "dungeon_ocean" ||
                        state === "wilderness_islet" ||
                        state === "ocean"
                        ? state
                        : "unknown";
                },
                writeOutcome: (reservation, target, outcome) => new TerrainChunk(target, dimension).writeDungeonOutcomeResult(outcome, () => readEffective(reservation.plot).state === "dungeon"),
                deferOutcomePoll: () => new Promise((resolve) => system.runTimeout(resolve, 1)),
                completeGeneration: (reservation) => repository.completeSchema2Generation(reservation),
                isGenerationComplete: (reservation) => repository.readDungeonRevision(reservation.reservationId)
                    ?.generation.state === "complete",
            }),
            diagnostic: emitDungeonDiagnostic,
            onComplete: finalizeDungeon,
        });
    }
    terrain = new TerrainManager(startup.repository ? routingReader : undefined, generator, startup.status.materialization);
    terrain.start();
    if (startup.repository)
        system.runInterval(() => startup.reconcileStep(8), 20);
    if (!dungeonItemUseStarted) {
        dungeonItemUseStarted = true;
        world.afterEvents.itemUse.subscribe(({ itemStack, source }) => {
            if (itemStack.typeId === ISLAND_ITEM) {
                const hasIsland = !!Island.forPlayer(source.id);
                if (hasIsland || IslandManager.getInstance().isPlayerAdmin(source))
                    new UIIslandManager().mainMenu(source);
                else
                    new GuideMenu().show(source);
                return;
            }
            if (itemStack.typeId === GUIDE_ITEM)
                new GuideMenu().show(source);
        });
    }
}
function deferDungeonBootstrap() {
    try {
        deferDungeonBootstrapUnsafe();
    }
    catch (error) {
        console.error(`[Dungeon] Startup exception: ${error}`);
    }
}
setupPermissionEvents();
setupIslandFog();
setupIslandWaypoints();
setupPlayerRegistry();
setupIslandExpansionRuntime();
setupIslandVisitNotifier();
setupIslandCommands();
setupFishing();
setupCrowBehavior();
setupSlingshotRockDespawn();
system.beforeEvents.startup.subscribe((ev) => {
    ev.dimensionRegistry.registerCustomDimension("finearts:island_dimension");
    system.run(deferDungeonBootstrap);
});
// Startup is the Bedrock-safe boundary; all DB/world-dependent bootstrap is deferred past it.
system.runInterval(() => {
    setCameraForPlayersInBigBoat();
}, 20);
