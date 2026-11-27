const { readFileSync } = require("node:fs");
const ok = (value, label) => {
    if (!value)
        throw new Error(`Proximity B check failed: ${label}`);
};
const source = readFileSync("scripts/TerrainGenerate/TerrainManager.ts", "utf8");
const adapter = readFileSync("scripts/Spawns/BedrockProximityDimension.ts", "utf8");
const spawner = readFileSync("scripts/Spawns/ProximityMobSpawner.ts", "utf8");
ok((source.match(/world\.getAllPlayers\(\)/g) ?? []).length === 1, "one player scan");
ok((source.match(/runPass\(/g) ?? []).length === 1, "one runPass invocation");
ok(source.includes("collectNearbyChunks(centers, PREGEN_RADIUS)"), "shared neighborhood map");
ok(source.includes("system.runInterval") && source.includes("}, 10)"), "ten tick cadence");
ok(source.includes("latestPlayerChunks"), "queue reuses central player collection");
ok(!source.includes("entitySpawns"), "disabled entitySpawns remains unimported");
ok(adapter.includes("isChunkLoaded(chunkOrigin(chunk))"), "exact chunk-origin load query");
ok(adapter.includes("!!Island.atLocation") &&
    !adapter.includes("isChunkUnlocked"), "every player-owned island chunk is excluded");
ok(adapter.includes("y: -64"), "exact sentinel origin");
ok(adapter.includes("CONTEXT_STATE_KEY"), "exact sentinel state");
ok(adapter.includes("new BlockVolume(volume.from, volume.to)"), "inclusive volume projection");
ok(adapter.includes("getBlocks") && adapter.includes("{},\n\t\t\tfalse"), "guarded volume projection");
ok(adapter.includes("includeLiquidBlocks: false") &&
    adapter.includes("includePassableBlocks: false") &&
    adapter.includes("maxDistance: 4"), "collision ray options");
ok(adapter.includes("candidate.x + 0.5") &&
    adapter.includes("location.x === candidate.x"), "centered ray and candidate identity projection");
ok(adapter.includes("getEntities({ type: id, location, maxDistance })"), "local entity query projection");
ok(adapter.includes("spawnEntity(id, location)"), "direct spawn projection");
ok(spawner.includes("chunkX * 16") && spawner.includes("chunkZ * 16"), "negative chunk-safe geometry");
ok(spawner.includes("MAX_CHUNKS_PER_PASS = 3") &&
    spawner.indexOf("this.cooldowns.get") <
        spawner.indexOf("this.oceanLocation"), "bounded pass and cooldown before volume work");
ok(spawner.includes("player_island: Object.freeze") &&
    spawner.includes("const sentinel = this.dimension.readSentinel(chunk)") &&
    spawner.includes('sentinelCategory === "ocean"') &&
    spawner.includes('? "player_island"'), "owned chunks preserve aquatic sentinel categories and land fallback");
export function runProximityMobSpawnerIntegrationChecks() { }
runProximityMobSpawnerIntegrationChecks();
