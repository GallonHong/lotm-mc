import { system, world } from "@minecraft/server";
import { Island } from "../IslandManager/Island";
import { BedrockProximityDimension } from "../Spawns/BedrockProximityDimension";
import { collectNearbyChunks, ProximityMobSpawner, } from "../Spawns/ProximityMobSpawner";
import { plotFromChunkCoord } from "../WorldGrid/PlotCoordinates";
import { TerrainChunk } from "./TerrainChunk";
import { readTerrainStateForRouting, routeTerrainMutation, TerrainMutationGuard, } from "./TerrainMutationGuard";
import { getDungeonLocalIndex, getDungeonMutationBudgetByMemoryTier, TERRAIN_MANAGER_MAX_PENDING_CHUNKS, } from "./TerrainSchedulingConfig";
const CHUNK_SIZE = 16;
const ISLAND_DIM_ID = "finearts:island_dimension";
const PREGEN_RADIUS = 2;
/** World-work cadence: one game tick; player scanning stays at 10 ticks. */
export const TERRAIN_QUEUE_INTERVAL_TICKS = 1;
/** One periodic-player-scan cadence before retrying the arrival cache invalidation. */
export const ARRIVAL_RESCAN_DELAY_TICKS = 10;
const MAX_PENDING_CHUNKS = TERRAIN_MANAGER_MAX_PENDING_CHUNKS;
let activeTerrainManager;
function getChunkFromBlock(x, z) {
    return {
        chunkX: Math.floor(x / CHUNK_SIZE),
        chunkZ: Math.floor(z / CHUNK_SIZE),
    };
}
export function getRadiusByMemoryTier(memoryTier) {
    // Keep the low tier conservative while preventing desktop pregen backlogs.
    return Math.min(4, Math.max(1, memoryTier));
}
export function getChunkBudgetByMemoryTier(_memoryTier) {
    // One ordinary generation attempt is the per-tick safety limit for every tier.
    return 1;
}
function getOffsetsByDistance(radius) {
    const offsets = [];
    for (let dx = -radius; dx <= radius; dx++) {
        for (let dz = -radius; dz <= radius; dz++) {
            const dist = Math.abs(dx) + Math.abs(dz);
            offsets.push({ dx, dz, dist });
        }
    }
    offsets.sort((a, b) => a.dist - b.dist);
    return offsets.map(({ dx, dz }) => ({ dx, dz }));
}
function getSquaredDistanceToNearestPlayer(chunk, playerChunks) {
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const playerChunk of playerChunks) {
        const dx = chunk.chunkX - playerChunk.chunkX;
        const dz = chunk.chunkZ - playerChunk.chunkZ;
        nearestDistance = Math.min(nearestDistance, dx * dx + dz * dz);
    }
    return nearestDistance;
}
export class TerrainManager {
    constructor(reservations, dungeonGenerator, materializationEnabled = false) {
        this.reservations = reservations;
        this.dungeonGenerator = dungeonGenerator;
        this.materializationEnabled = materializationEnabled;
        this.lastChunkKeyPerPlayer = new Map();
        this.pendingQueue = [];
        this.pendingSet = new Set();
        this.latestPlayerChunks = [];
    }
    start() {
        if (this.intervalId !== undefined)
            return;
        activeTerrainManager = this;
        this.intervalId = system.runInterval(() => {
            this.tickPlayers();
        }, 10);
        this.queueIntervalId = system.runInterval(() => this.tickQueue(), TERRAIN_QUEUE_INTERVAL_TICKS);
    }
    stop() {
        if (this.intervalId !== undefined) {
            system.clearRun(this.intervalId);
            this.intervalId = undefined;
        }
        if (this.queueIntervalId !== undefined) {
            system.clearRun(this.queueIntervalId);
            this.queueIntervalId = undefined;
        }
        if (activeTerrainManager === this)
            activeTerrainManager = undefined;
    }
    /** Lets normal player intervals observe a successful dimension arrival. */
    rescanAfterArrival(player) {
        if (!player.isValid || player.dimension.id !== ISLAND_DIM_ID)
            return false;
        this.lastChunkKeyPerPlayer.delete(player.id);
        system.runTimeout(() => {
            if (!player.isValid || player.dimension.id !== ISLAND_DIM_ID)
                return;
            this.lastChunkKeyPerPlayer.delete(player.id);
        }, ARRIVAL_RESCAN_DELAY_TICKS);
        return true;
    }
    tickPlayers() {
        const centers = [];
        for (const player of world.getAllPlayers()) {
            if (player.dimension.id !== ISLAND_DIM_ID) {
                this.lastChunkKeyPerPlayer.delete(player.id);
                continue;
            }
            const current = getChunkFromBlock(player.location.x, player.location.z);
            centers.push(current);
            this.processPlayer(player);
        }
        this.latestPlayerChunks = centers;
        const nearby = collectNearbyChunks(centers, PREGEN_RADIUS);
        this.proximitySpawner ??= new ProximityMobSpawner(new BedrockProximityDimension(world.getDimension(ISLAND_DIM_ID)));
        this.proximitySpawner.runPass(nearby, system.currentTick);
    }
    getActiveMemoryTier() {
        return system.serverSystemInfo.memoryTier ?? PREGEN_RADIUS;
    }
    processPlayer(player) {
        const current = getChunkFromBlock(player.location.x, player.location.z);
        const chunkKey = `${current.chunkX},${current.chunkZ}`;
        if (this.lastChunkKeyPerPlayer.get(player.id) === chunkKey)
            return;
        this.lastChunkKeyPerPlayer.set(player.id, chunkKey);
        const chunksDistance = getRadiusByMemoryTier(this.getActiveMemoryTier());
        this.enqueueChunksAround(current, chunksDistance);
    }
    enqueueChunksAround(center, radius) {
        const offsets = getOffsetsByDistance(radius);
        for (const [offsetIndex, { dx, dz }] of offsets.entries()) {
            const chunkX = center.chunkX + dx;
            const chunkZ = center.chunkZ + dz;
            const key = `${chunkX},${chunkZ}`;
            if (this.pendingSet.has(key))
                continue;
            if (this.pendingQueue.length >= MAX_PENDING_CHUNKS) {
                // The center is always admitted so movement can preempt an older far
                // request without allowing the bounded queue to grow.
                if (offsetIndex !== 0)
                    break;
                const evicted = this.pendingQueue.pop();
                if (evicted)
                    this.pendingSet.delete(`${evicted.chunkX},${evicted.chunkZ}`);
            }
            this.pendingSet.add(key);
            this.pendingQueue.push({ chunkX, chunkZ, attempts: 0 });
        }
    }
    isUnlockedIslandChunk(chunk) {
        const blockX = chunk.chunkX * CHUNK_SIZE + 8;
        const blockZ = chunk.chunkZ * CHUNK_SIZE + 8;
        const island = Island.atLocation(blockX, blockZ);
        if (!island)
            return false;
        return island.isChunkUnlocked(chunk);
    }
    tickQueue() {
        const budget = getChunkBudgetByMemoryTier(this.getActiveMemoryTier());
        const dimension = world.getDimension(ISLAND_DIM_ID);
        const playerChunks = this.latestPlayerChunks;
        if (this.pendingQueue.length > 0 && playerChunks.length > 0) {
            this.pendingQueue.sort((a, b) => getSquaredDistanceToNearestPlayer(a, playerChunks) -
                getSquaredDistanceToNearestPlayer(b, playerChunks));
        }
        let mutationAttempts = 0;
        let inspected = 0;
        const inspectionLimit = this.pendingQueue.length;
        const dungeonBudget = getDungeonMutationBudgetByMemoryTier(this.getActiveMemoryTier());
        if (this.pendingQueue.length === 0) {
            this.dungeonGenerator?.tick(playerChunks, dungeonBudget);
            return;
        }
        while (mutationAttempts < budget && inspected < inspectionLimit) {
            const next = this.pendingQueue.shift();
            if (!next)
                return;
            inspected++;
            const key = `${next.chunkX},${next.chunkZ}`;
            this.pendingSet.delete(key);
            const coord = { chunkX: next.chunkX, chunkZ: next.chunkZ };
            if (this.reservations) {
                const plot = plotFromChunkCoord(coord);
                const effective = readTerrainStateForRouting(this.reservations, plot, this.materializationEnabled);
                const localIndex = getDungeonLocalIndex(coord);
                if (effective.state === "dungeon") {
                    // Dungeon work owns the complete plot; ordinary ocean work must never
                    // compete with it. Enqueue one deduplicated plot job instead.
                    this.dungeonGenerator?.request({
                        job: effective.reservation,
                        chunk: coord,
                        localIndex,
                    }, playerChunks);
                    // A targeted dungeon request is one unit of world work even when the
                    // generator rejects it or merely queues it for a later generator tick.
                    // Count it before continuing so a radius scan cannot flood the queue.
                    mutationAttempts++;
                    continue;
                }
                const route = routeTerrainMutation(this.reservations, { kind: "ocean" }, plot);
                // Conflicts and legacy ambiguity fail closed.
                if (!route.allowed) {
                    continue;
                }
            }
            if (this.isUnlockedIslandChunk(coord)) {
                // Nunca regenerar océano encima de chunks de isla desbloqueados.
                continue;
            }
            const terrainChunk = new TerrainChunk(coord, dimension);
            // This closure is intentionally fresh per dequeued chunk and re-reads the
            // exact plot immediately before every TerrainChunk mutation.
            const plot = plotFromChunkCoord(coord);
            const canMutate = this.reservations
                ? new TerrainMutationGuard(this.reservations).canMutate({ kind: "ocean" }, plot)
                : undefined;
            if (!terrainChunk.isSentinelAccessible()) {
                // An unloaded outer chunk is not a failed generation. Drop it from this
                // pass; player movement naturally enqueues its new vicinity again.
                continue;
            }
            mutationAttempts++;
            const generated = terrainChunk.generateResult(canMutate);
            if (generated === "deferred")
                continue;
            if (generated === "failed" && next.attempts < 20) {
                this.pendingSet.add(key);
                this.pendingQueue.push({ ...next, attempts: next.attempts + 1 });
            }
            else if (generated === "failed") {
            }
        }
        // Requests made by routing above are eligible on this same tick. This must
        // run after ordinary routing so a newly current dungeon chunk can preempt
        // older queued work while retaining the single request/mutation budget.
        this.dungeonGenerator?.tick(playerChunks, dungeonBudget);
    }
}
/** Routes successful new-island arrivals to the running terrain manager. */
export function requestTerrainRescanAfterArrival(player) {
    return activeTerrainManager?.rescanAfterArrival(player) ?? false;
}
