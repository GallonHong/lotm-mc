import { classifySentinel, DEFAULT_TABLES, ProximityMobSpawner, volumeSize, } from "./ProximityMobSpawner";
const ok = (value, label) => {
    if (!value)
        throw new Error(`Dungeon D2b check failed: ${label}`);
};
export function runDungeonProximityChecks() {
    ok(classifySentinel("ocean") === "ocean", "ocean classification");
    ok(classifySentinel("dungeon_ocean") === "dungeon_ocean", "dungeon ocean classification");
    ok(classifySentinel("wilderness_islet") === "islet", "islet classification");
    for (const state of ["dungeon_1", "dungeon_2", "dungeon_3"])
        ok(classifySentinel(state) === "dungeon", `${state} classification`);
    for (const state of ["unknown", "bad", null, undefined])
        ok(classifySentinel(state) === undefined, `unknown ${String(state)} fails closed`);
    const ocean = DEFAULT_TABLES.ocean;
    const dungeonOcean = DEFAULT_TABLES.dungeon_ocean;
    ok(ocean !== dungeonOcean && ocean.length === 6 && dungeonOcean.length === 6, "distinct six-entry aquatic tables");
    const aquaticIds = [
        "finearts_island_dimension:shark",
        "minecraft:cod",
        "minecraft:salmon",
        "minecraft:tropical_fish",
        "minecraft:pufferfish",
        "finearts_island_dimension:piranha",
    ];
    ok(ocean.map(({ id }) => id).join(",") === aquaticIds.join(",") &&
        dungeonOcean.map(({ id }) => id).join(",") === aquaticIds.join(","), "intended aquatic IDs");
    ok(ocean.map(({ id, weight }) => `${id}:${weight}`).join(",") ===
        aquaticIds
            .map((id, index) => `${id}:${[1, 3, 2, 1, 1, 2][index]}`)
            .join(","), "aquatic IDs and ocean weights");
    ok(dungeonOcean.every((entry, index) => entry.id === ocean[index]?.id &&
        entry.weight === ocean[index]?.weight &&
        entry.localCap === [2, 10, 10, 4, 4, 6][index] &&
        entry.cooldownTicks === [100, 50, 50, 100, 150, 100][index]), "dungeon aquatic caps and cooldowns");
    ok(Object.isFrozen(dungeonOcean) && dungeonOcean.every(Object.isFrozen), "deep-frozen aquatic table");
    const volumes = [];
    let state = "dungeon_ocean";
    let inspected = 0;
    let spawns = 0;
    const host = {
        heightRange: { min: -64, max: 95 },
        isChunkLoaded: () => true,
        isOwned: (chunk) => chunk.chunkX === 9,
        readSentinel: () => ({
            block: {
                typeId: "finearts_island_dimension:chunk_sentinel",
                location: { x: 0, y: -64, z: 0 },
            },
            state,
        }),
        getVolumeLocations: (volume) => {
            volumes.push(volume);
            return [{ x: volume.from.x, y: -59, z: volume.from.z }];
        },
        getBlock: (location) => ({ typeId: "minecraft:water", location }),
        getEntities: () => {
            inspected++;
            return [];
        },
        spawnEntity: () => {
            spawns++;
        },
    };
    ok(new ProximityMobSpawner(host, () => 0).runPass([{ chunkX: 1, chunkZ: 1 }], 0), "dungeon ocean spawn");
    ok(spawns === 1 &&
        volumes.length === 1 &&
        volumeSize(volumes[0].from, volumes[0].to).join("x") === "16x3x16", "aquatic band only");
    state = "wilderness_islet";
    volumes.length = 0;
    const islet = new ProximityMobSpawner(host, () => 0);
    islet.runPass([{ chunkX: 1, chunkZ: 1 }], 0);
    ok(volumes[0]?.from.y !== -60, "islet retains land placement");
    state = "dungeon_ocean";
    inspected = 0;
    spawns = 0;
    ok(new ProximityMobSpawner(host, () => 0).runPass([{ chunkX: 9, chunkZ: 9 }], 0) &&
        inspected === 1 &&
        spawns === 1, "owned aquatic sentinel allows proximity spawning");
    inspected = 0;
    spawns = 0;
    const fair = new ProximityMobSpawner(host, () => 0);
    fair.runPass([
        { chunkX: 1, chunkZ: 1 },
        { chunkX: 1, chunkZ: 1 },
        { chunkX: 2, chunkZ: 1 },
        { chunkX: 3, chunkZ: 1 },
        { chunkX: 4, chunkZ: 1 },
    ], 0);
    ok(inspected <= 3 && spawns === 1, "dedupe rotation and one spawn");
    console.log("Dungeon D2b checks passed");
}
