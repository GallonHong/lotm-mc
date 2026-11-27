import { normalizeSentinelState } from "./SentinelContext";
const DENY = new Set([
    "finearts_island_dimension:chunk_sentinel",
    "minecraft:bedrock",
    "minecraft:barrier",
    "minecraft:structure_void",
    "minecraft:light",
    "minecraft:allow",
    "minecraft:deny",
    "minecraft:border_block",
]);
const LAND_FLOORS = new Set(["minecraft:grass_block", "minecraft:moss_block"]);
const mob = (id, weight, localCap, cooldownTicks) => Object.freeze({
    id,
    weight,
    localCap,
    cooldownTicks,
});
export const DEFAULT_TABLES = Object.freeze({
    ocean: Object.freeze([
        mob("finearts_island_dimension:shark", 1, 2, 200),
        mob("minecraft:cod", 3, 10, 100),
        mob("minecraft:salmon", 2, 10, 100),
        mob("minecraft:tropical_fish", 1, 2, 200),
        mob("minecraft:pufferfish", 1, 2, 300),
        mob("finearts_island_dimension:piranha", 2, 3, 200),
    ]),
    dungeon_ocean: Object.freeze([
        mob("finearts_island_dimension:shark", 1, 2, 100),
        mob("minecraft:cod", 3, 10, 50),
        mob("minecraft:salmon", 2, 10, 50),
        mob("minecraft:tropical_fish", 1, 4, 100),
        mob("minecraft:pufferfish", 1, 4, 150),
        mob("finearts_island_dimension:piranha", 2, 6, 100),
    ]),
    islet: Object.freeze([
        mob("finearts_island_dimension:crab", 2, 3, 300),
        mob("finearts_island_dimension:pirate_skeleton", 1, 1, 300),
        mob("finearts_island_dimension:pirate_slingshot", 1, 1, 300),
    ]),
    player_island: Object.freeze([
        mob("finearts_island_dimension:crow", 2, 2, 300),
    ]),
    dungeon: Object.freeze([
        mob("finearts_island_dimension:crab", 2, 3, 100),
        mob("minecraft:wither_skeleton", 2, 2, 100),
        mob("finearts_island_dimension:pirate_skeleton", 3, 1, 100),
        mob("finearts_island_dimension:pirate_slingshot", 3, 2, 100),
    ]),
});
const MAX_CHUNKS_PER_PASS = 3;
export class ProximityMobSpawner {
    constructor(dimension, random = Math.random, tables = DEFAULT_TABLES) {
        this.dimension = dimension;
        this.random = random;
        this.passNumber = 0;
        this.cooldowns = new Map();
        this.tables = validateTables(tables);
    }
    runPass(chunks, tick) {
        const unique = dedupeChunks(chunks);
        if (!unique.length || !this.tables)
            return false;
        const start = this.passNumber++ % unique.length;
        const limit = Math.min(unique.length, MAX_CHUNKS_PER_PASS);
        for (let offset = 0; offset < limit; offset++) {
            const chunk = unique[(start + offset) % unique.length];
            try {
                if (!this.dimension.isChunkLoaded(chunk))
                    continue;
                const owned = this.dimension.isOwned(chunk);
                let category;
                const sentinel = this.dimension.readSentinel(chunk);
                const validSentinel = !!sentinel.block &&
                    sentinel.block.typeId === "finearts_island_dimension:chunk_sentinel";
                if (!validSentinel) {
                    if (!owned)
                        continue;
                    category = "player_island";
                }
                else {
                    const sentinelCategory = classifySentinel(sentinel.state);
                    category =
                        owned &&
                            (sentinelCategory === "ocean" ||
                                sentinelCategory === "dungeon_ocean")
                            ? sentinelCategory
                            : owned
                                ? "player_island"
                                : sentinelCategory;
                }
                if (!category)
                    continue;
                const selected = chooseWeighted(this.tables[category], this.random());
                const chosen = this.tables[category].find((candidate) => candidate.id === selected);
                if (!chosen)
                    continue;
                if (tick - (this.cooldowns.get(chosen.id) ?? -Infinity) <
                    chosen.cooldownTicks)
                    continue;
                const location = category === "ocean" || category === "dungeon_ocean"
                    ? this.oceanLocation(chunk)
                    : this.landLocation(chunk);
                if (!location)
                    continue;
                const count = this.dimension.getEntities(chosen.id, location, 16);
                if ((typeof count === "number" ? count : count.length) >= chosen.localCap)
                    continue;
                try {
                    this.dimension.spawnEntity(chosen.id, location);
                }
                catch {
                    return false;
                }
                this.cooldowns.set(chosen.id, tick);
                return true;
            }
            catch (error) {
                void error;
            }
        }
        return false;
    }
    landLocation(chunk) {
        const x0 = chunk.chunkX * 16;
        const z0 = chunk.chunkZ * 16;
        const y0 = selectBand(this.dimension.heightRange, this.passNumber + chunk.chunkX + chunk.chunkZ);
        const xA = x0 + Math.floor(Math.max(0, Math.min(0.999999, this.random())) * 16);
        const xB = x0 + Math.floor(Math.max(0, Math.min(0.999999, this.random())) * 16);
        const z = z0 + Math.floor(Math.max(0, Math.min(0.999999, this.random())) * 16);
        const volumes = [
            { from: { x: xA, y: y0, z: z0 }, to: { x: xA, y: y0 + 15, z: z0 + 15 } },
            { from: { x: xB, y: y0, z: z0 }, to: { x: xB, y: y0 + 15, z: z0 + 15 } },
            { from: { x: x0, y: y0, z }, to: { x: x0 + 15, y: y0 + 15, z } },
        ];
        for (const volume of volumes) {
            for (const point of this.dimension.getVolumeLocations(volume)) {
                const floor = this.dimension.getBlock(point);
                const above = [
                    this.dimension.getBlock({ ...point, y: point.y + 1 }),
                    this.dimension.getBlock({ ...point, y: point.y + 2 }),
                ];
                if (!floor || above.some((block) => !block))
                    continue;
                const collision = this.dimension.getBlockFromRay?.({ ...point, y: point.y + 3 }, point) ?? false;
                if (floorCandidate(floor, above, collision))
                    return { x: point.x + 0.5, y: point.y + 1, z: point.z + 0.5 };
            }
        }
        return undefined;
    }
    oceanLocation(chunk) {
        const x0 = chunk.chunkX * 16;
        const z0 = chunk.chunkZ * 16;
        const volume = {
            from: { x: x0, y: -60, z: z0 },
            to: { x: x0 + 15, y: -58, z: z0 + 15 },
        };
        if (volume.from.y < this.dimension.heightRange.min ||
            volume.to.y > this.dimension.heightRange.max)
            return undefined;
        for (const point of this.dimension.getVolumeLocations(volume)) {
            const current = this.dimension.getBlock(point);
            const below = this.dimension.getBlock({ ...point, y: point.y - 1 });
            const above = this.dimension.getBlock({ ...point, y: point.y + 1 });
            if (current &&
                below &&
                above &&
                waterCandidate([below.typeId, current.typeId, above.typeId], 1))
                return { x: point.x + 0.5, y: point.y, z: point.z + 0.5 };
        }
        return undefined;
    }
}
export const chunkKey = (x, z) => `${x},${z}`;
export const collectNearbyChunks = (centers, radius) => {
    const nearby = new Map();
    for (const center of centers)
        for (let dx = -radius; dx <= radius; dx++)
            for (let dz = -radius; dz <= radius; dz++) {
                const chunk = {
                    chunkX: center.chunkX + dx,
                    chunkZ: center.chunkZ + dz,
                };
                nearby.set(chunkKey(chunk.chunkX, chunk.chunkZ), chunk);
            }
    return [...nearby.values()];
};
export const dedupeChunks = (chunks) => [
    ...new Map(chunks.map((chunk) => [chunkKey(chunk.chunkX, chunk.chunkZ), chunk])).values(),
];
export const classifySentinel = (state) => {
    switch (normalizeSentinelState(state)) {
        case "ocean":
            return "ocean";
        case "dungeon_ocean":
            return "dungeon_ocean";
        case "wilderness_islet":
            return "islet";
        case "dungeon_1":
        case "dungeon_2":
        case "dungeon_3":
            return "dungeon";
        default:
            return undefined;
    }
};
export const volumeSize = (from, to) => [
    Math.abs(to.x - from.x) + 1,
    Math.abs(to.y - from.y) + 1,
    Math.abs(to.z - from.z) + 1,
];
export const selectBand = (range, sequence) => {
    const bands = [];
    for (let y = range.min; y + 15 <= range.max; y += 16)
        bands.push(y);
    return bands.length
        ? bands[((sequence % bands.length) + bands.length) % bands.length]
        : range.min;
};
export const isLandSupport = (typeId) => LAND_FLOORS.has(typeId);
export const floorCandidate = (floor, above, collisionHit) => isLandSupport(floor.typeId) &&
    !DENY.has(floor.typeId) &&
    floor.isAir !== true &&
    floor.isLiquid !== true &&
    above.length === 2 &&
    above.every((block) => block.isAir === true || block.typeId === "minecraft:air") &&
    collisionHit;
export const waterCandidate = (types, index) => types[index] === "minecraft:water" &&
    (types[index - 1] === "minecraft:water" ||
        types[index + 1] === "minecraft:water");
export const isValidTables = (entries) => entries.length > 0 &&
    entries.every((entry) => typeof entry.id === "string" &&
        entry.id.length > 0 &&
        Number.isFinite(entry.weight) &&
        entry.weight > 0 &&
        Number.isInteger(entry.localCap) &&
        entry.localCap > 0 &&
        Number.isInteger(entry.cooldownTicks) &&
        entry.cooldownTicks > 0);
export const validateTables = (tables) => {
    if (!tables || typeof tables !== "object")
        return undefined;
    const source = tables;
    if (!source.ocean ||
        !source.dungeon_ocean ||
        !source.islet ||
        !source.player_island ||
        !source.dungeon ||
        Object.keys(source).some((key) => ![
            "ocean",
            "dungeon_ocean",
            "islet",
            "player_island",
            "dungeon",
        ].includes(key)) ||
        !Object.values(source).every(isValidTables))
        return undefined;
    return Object.freeze({
        ocean: Object.freeze(source.ocean.map((entry) => Object.freeze({ ...entry }))),
        dungeon_ocean: Object.freeze(source.dungeon_ocean.map((entry) => Object.freeze({ ...entry }))),
        islet: Object.freeze(source.islet.map((entry) => Object.freeze({ ...entry }))),
        player_island: Object.freeze(source.player_island.map((entry) => Object.freeze({ ...entry }))),
        dungeon: Object.freeze(source.dungeon.map((entry) => Object.freeze({ ...entry }))),
    });
};
export const chooseWeighted = (entries, random) => {
    const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
    let cursor = Math.min(1 - Number.EPSILON, Math.max(0, random)) * total;
    for (const entry of entries) {
        cursor -= entry.weight;
        if (cursor < 0)
            return entry.id;
    }
    return entries[entries.length - 1].id;
};
