import { chooseWeighted, chunkKey, classifySentinel, collectNearbyChunks, DEFAULT_TABLES, dedupeChunks, floorCandidate, isValidTables, ProximityMobSpawner, selectBand, validateTables, volumeSize, waterCandidate, } from "./ProximityMobSpawner";
const ok = (value, label) => {
    if (!value)
        throw new Error(`Proximity A1 check failed: ${label}`);
};
const block = (typeId, y = 0) => ({
    typeId,
    location: { x: 0, y, z: 0 },
    isAir: typeId === "minecraft:air",
    isLiquid: typeId === "minecraft:water",
});
const valid = [{ id: "mob", weight: 2, localCap: 1, cooldownTicks: 2 }];
export function runProximityMobSpawnerChecks() {
    for (const state of [
        "ocean",
        "wilderness_islet",
        "dungeon_1",
        "dungeon_2",
        "dungeon_3",
    ])
        ok(classifySentinel(state) !== undefined, `supported ${state}`);
    for (const state of [undefined, null, "unknown", "bad", 3])
        ok(classifySentinel(state) === undefined, `fail-closed ${String(state)}`);
    ok(chunkKey(-1, -17) === "-1,-17", "negative chunk key");
    ok(collectNearbyChunks([{ chunkX: -1, chunkZ: -1 }], 1).length === 9 &&
        collectNearbyChunks([
            { chunkX: -1, chunkZ: -1 },
            { chunkX: -1, chunkZ: -1 },
        ], 1).length === 9, "shared-neighborhood dedupe");
    ok(dedupeChunks([
        { chunkX: 1, chunkZ: 2 },
        { chunkX: 1, chunkZ: 2 },
        { chunkX: -1, chunkZ: 0 },
    ]).length === 2, "stable dedupe");
    ok(volumeSize({ x: 0, y: 0, z: 0 }, { x: 0, y: 15, z: 15 }).join("x") ===
        "1x16x16", "vertical sheet");
    ok(volumeSize({ x: 0, y: 0, z: 0 }, { x: 15, y: 15, z: 0 }).join("x") ===
        "16x16x1", "horizontal sheet");
    ok(volumeSize({ x: 0, y: -60, z: 0 }, { x: 15, y: -58, z: 15 }).join("x") ===
        "16x3x16", "ocean volume");
    ok(selectBand({ min: -64, max: 95 }, 0) === -64 &&
        selectBand({ min: -64, max: 95 }, 1) === -48, "rotating bands");
    ok(floorCandidate(block("minecraft:grass_block"), [block("minecraft:air", 1), block("minecraft:air", 2)], true), "floor pass");
    ok(["minecraft:grass_block", "minecraft:moss_block"].every((typeId) => floorCandidate(block(typeId), [block("minecraft:air", 1), block("minecraft:air", 2)], true)), "grass and moss floors pass");
    for (const typeId of [
        "minecraft:stone",
        "minecraft:cobblestone",
        "minecraft:deepslate",
        "minecraft:netherrack",
    ])
        ok(!floorCandidate(block(typeId), [block("minecraft:air", 1), block("minecraft:air", 2)], true), `rock floor deny ${typeId}`);
    ok(!floorCandidate(block("minecraft:barrier"), [], true), "technical deny");
    ok(!floorCandidate(block("minecraft:water"), [block("minecraft:air", 1), block("minecraft:air", 2)], true), "liquid deny");
    ok(!floorCandidate(block("minecraft:stone"), [block("minecraft:air", 1)], true), "missing air deny");
    ok(!floorCandidate(block("minecraft:stone"), [block("minecraft:air", 1), block("minecraft:air", 2)], false), "collision deny");
    ok(waterCandidate(["minecraft:water", "minecraft:water", "minecraft:air"], 1), "water below");
    ok(waterCandidate(["minecraft:air", "minecraft:water", "minecraft:water"], 1), "water above");
    ok(!waterCandidate(["minecraft:air", "minecraft:water", "minecraft:air"], 1), "water clearance");
    ok(isValidTables(valid) &&
        !isValidTables([{ id: "", weight: 0, localCap: 0, cooldownTicks: 1 }]), "table validation");
    const snapshot = validateTables({
        ocean: valid,
        dungeon_ocean: valid,
        islet: valid,
        player_island: valid,
        dungeon: valid,
    });
    ok(snapshot &&
        Object.isFrozen(DEFAULT_TABLES.ocean[0]) &&
        Object.isFrozen(snapshot) &&
        Object.isFrozen(snapshot.ocean) &&
        Object.isFrozen(snapshot.ocean[0]), "immutable tables");
    if (snapshot) {
        valid[0].id = "changed";
        ok(snapshot.ocean[0].id === "mob", "caller mutation isolated");
    }
    ok(!validateTables({
        ocean: valid,
        dungeon_ocean: valid,
        islet: [],
        player_island: valid,
        dungeon: valid,
    }), "invalid category fails closed");
    ok(chooseWeighted([
        { id: "a", weight: 1 },
        { id: "b", weight: 3 },
    ], 0) === "a", "weighted lower bound");
    ok(chooseWeighted([
        { id: "a", weight: 1 },
        { id: "b", weight: 3 },
    ], 0.99) === "b", "weighted upper bound");
}
runProximityMobSpawnerChecks();
export function runProximityMobSpawnerRuntimeChecks() {
    const calls = [];
    const host = {
        heightRange: { min: -64, max: 95 },
        isChunkLoaded: () => true,
        isOwned: () => false,
        readSentinel: () => ({
            block: block("finearts_island_dimension:chunk_sentinel"),
            state: "ocean",
        }),
        getVolumeLocations: (volume) => [
            { x: volume.from.x + 3, y: -59, z: volume.from.z + 4 },
        ],
        getBlock: (location) => ({
            ...block("minecraft:water", location.y),
            location,
        }),
        getEntities: () => [],
        spawnEntity: (_id, location) => calls.push(location),
    };
    const spawner = new ProximityMobSpawner(host, () => 0);
    ok(spawner.runPass([
        { chunkX: 2, chunkZ: -1 },
        { chunkX: 3, chunkZ: -1 },
    ], 10), "ocean runtime");
    ok(calls.length === 1 && calls[0].x === 35.5 && calls[0].z === -11.5, "validated ocean location");
    ok(!spawner.runPass([{ chunkX: 2, chunkZ: -1 }], 11), "cooldown");
    const volumes = [];
    const landCalls = [];
    const land = {
        ...host,
        readSentinel: () => ({
            block: block("finearts_island_dimension:chunk_sentinel"),
            state: "wilderness_islet",
        }),
        getVolumeLocations: (volume) => {
            volumes.push(volume);
            return [{ x: volume.from.x + 2, y: volume.from.y, z: volume.from.z + 3 }];
        },
        getBlock: (location) => volumes.length >= 3 && location.y % 16 === 0
            ? { ...block("minecraft:grass_block", location.y), location }
            : { ...block("minecraft:air", location.y), location },
        getBlockFromRay: () => true,
        spawnEntity: (_id, location) => landCalls.push(location),
    };
    ok(new ProximityMobSpawner(land, (() => {
        const values = [0, 0.125, 0.75, 0.5];
        return () => values.shift() ?? 0;
    })()).runPass([{ chunkX: 0, chunkZ: 0 }], 0), "wilderness islet runtime");
    ok(DEFAULT_TABLES.player_island
        .map((entry) => JSON.stringify(entry))
        .join("|") ===
        DEFAULT_TABLES.islet.map((entry) => JSON.stringify(entry)).join("|"), "player island copies islet entries");
    ok("player_island" in DEFAULT_TABLES, "player island table exists");
    const ownedCalls = [];
    const ownedGrass = {
        ...land,
        isOwned: () => true,
        spawnEntity: (_id, location) => ownedCalls.push(location),
        readSentinel: () => ({
            block: block("finearts_island_dimension:chunk_sentinel"),
            state: "dungeon_2",
        }),
    };
    ok(new ProximityMobSpawner(ownedGrass, () => 0).runPass([{ chunkX: 0, chunkZ: 0 }], 0), "owned grass uses player island table and ignores sentinel");
    const ownedOceanCalls = [];
    const ownedOcean = {
        ...host,
        isOwned: () => true,
        spawnEntity: (_id, location) => ownedOceanCalls.push(location),
    };
    ok(new ProximityMobSpawner(ownedOcean, () => 0).runPass([{ chunkX: 0, chunkZ: 0 }], 0) &&
        ownedOceanCalls.length === 1 &&
        ownedOceanCalls[0].y === -59, "owned ocean uses aquatic table and water path");
    const ownedState = "dungeon_ocean";
    const ownedDungeonOcean = {
        ...ownedOcean,
        readSentinel: () => ({
            block: block("finearts_island_dimension:chunk_sentinel"),
            state: ownedState,
        }),
    };
    ok(new ProximityMobSpawner(ownedDungeonOcean, () => 0).runPass([{ chunkX: 0, chunkZ: 0 }], 0) &&
        ownedOceanCalls.length === 2 &&
        ownedOceanCalls[1].y === -59, "owned dungeon ocean uses aquatic table and water path");
    for (const state of [
        "dungeon_1",
        "dungeon_2",
        "dungeon_3",
        "unknown",
        "wilderness_islet",
    ]) {
        const ownedLand = {
            ...ownedGrass,
            readSentinel: () => ({
                block: block("finearts_island_dimension:chunk_sentinel"),
                state,
            }),
        };
        ok(new ProximityMobSpawner(ownedLand, () => 0).runPass([{ chunkX: 0, chunkZ: 0 }], 0), `owned ${state} uses player island land path`);
    }
    const ownedStone = {
        ...ownedGrass,
        getBlock: (location) => volumes.length >= 3 && location.y % 16 === 0
            ? { ...block("minecraft:stone", location.y), location }
            : { ...block("minecraft:air", location.y), location },
    };
    ok(!new ProximityMobSpawner(ownedStone, () => 0).runPass([{ chunkX: 0, chunkZ: 0 }], 0), "owned stone is not a player island spawn floor");
    const independentIslet = DEFAULT_TABLES.islet.map((entry) => ({ ...entry }));
    const independentTables = validateTables({
        ocean: DEFAULT_TABLES.ocean,
        dungeon_ocean: DEFAULT_TABLES.dungeon_ocean,
        islet: independentIslet,
        dungeon: DEFAULT_TABLES.dungeon,
        player_island: DEFAULT_TABLES.player_island,
    });
    const independentPlayerIsland = independentTables?.player_island;
    ok(independentTables &&
        independentPlayerIsland &&
        independentPlayerIsland !== independentTables.islet &&
        independentPlayerIsland[0] !== independentTables.islet[0], "player island table is independent from islet");
    ok(landCalls.length === 1 && landCalls[0].x === 2.5 && landCalls[0].z === 11.5, "validated land location");
    ok(volumes[0].from.x === 2 && volumes[1].from.x === 12, "independent X sheets");
    ok(volumeSize(volumes[0].from, volumes[0].to).join("x") === "1x16x16" &&
        volumeSize(volumes[1].from, volumes[1].to).join("x") === "1x16x16" &&
        volumeSize(volumes[2].from, volumes[2].to).join("x") === "16x16x1", "independent sheet geometry");
    const bandVolumes = [];
    const bandHost = {
        ...land,
        getVolumeLocations: (volume) => {
            bandVolumes.push(volume);
            return [];
        },
    };
    const fair = new ProximityMobSpawner(bandHost, () => 0);
    for (let pass = 0; pass < 3; pass++)
        fair.runPass([{ chunkX: 0, chunkZ: 0 }], 7);
    ok(bandVolumes[0].from.y === -48 &&
        bandVolumes[3].from.y === -32 &&
        bandVolumes[6].from.y === -16, "fair bands at constant tick");
    const fails = (label, dimension) => ok(!new ProximityMobSpawner(dimension).runPass([{ chunkX: 0, chunkZ: 0 }], 0), label);
    const noRay = { ...land };
    delete noRay.getBlockFromRay;
    fails("missing ray fails closed", noRay);
    fails("false ray fails closed", { ...land, getBlockFromRay: () => false });
    const rejects = (label, getBlock) => fails(label, { ...land, getBlock });
    const air = (location) => ({
        ...block("minecraft:air", location.y),
        location,
    });
    rejects("liquid fails closed", (location) => location.y % 16 === 0
        ? { ...block("minecraft:water", location.y), location }
        : air(location));
    rejects("technical fails closed", (location) => location.y % 16 === 0
        ? { ...block("minecraft:barrier", location.y), location }
        : air(location));
    rejects("two-air fails closed", (location) => location.y % 16 === 0
        ? { ...block("minecraft:stone", location.y), location }
        : { ...block("minecraft:stone", location.y), location });
    fails("volume throw", {
        ...land,
        getVolumeLocations: () => {
            throw new Error("volume");
        },
    });
    fails("block throw", {
        ...land,
        getBlock: () => {
            throw new Error("block");
        },
    });
    fails("ray throw", {
        ...land,
        getBlockFromRay: () => {
            throw new Error("ray");
        },
    });
    fails("ownership throw", {
        ...host,
        isOwned: () => {
            throw new Error("ownership");
        },
    });
    fails("unloaded", { ...host, isChunkLoaded: () => false });
    fails("wrong sentinel", {
        ...host,
        readSentinel: () => ({ block: block("minecraft:stone"), state: "ocean" }),
    });
    fails("malformed sentinel", {
        ...host,
        readSentinel: () => ({
            block: block("finearts_island_dimension:chunk_sentinel"),
            state: "malformed",
        }),
    });
    fails("query throw", {
        ...host,
        getEntities: () => {
            throw new Error("query");
        },
    });
    const dungeon = {
        ...land,
        readSentinel: () => ({
            block: block("finearts_island_dimension:chunk_sentinel"),
            state: "dungeon_2",
        }),
    };
    ok(new ProximityMobSpawner(dungeon, () => 0).runPass([{ chunkX: 0, chunkZ: 0 }], 0), "dungeon land runtime");
    const later = {
        ...host,
        readSentinel: (chunk) => {
            if (chunk.chunkX === 0)
                throw new Error("unreadable");
            return {
                block: block("finearts_island_dimension:chunk_sentinel"),
                state: "ocean",
            };
        },
    };
    ok(new ProximityMobSpawner(later).runPass([
        { chunkX: 0, chunkZ: 0 },
        { chunkX: 1, chunkZ: 0 },
    ], 0), "later candidate");
    let spawnAttempts = 0;
    const throwing = {
        ...host,
        spawnEntity: () => {
            spawnAttempts++;
            throw new Error("spawn");
        },
    };
    ok(!new ProximityMobSpawner(throwing, () => 0).runPass([
        { chunkX: 0, chunkZ: 0 },
        { chunkX: 1, chunkZ: 0 },
    ], 0) && spawnAttempts === 1, "one throwing spawn");
}
runProximityMobSpawnerRuntimeChecks();
