import { BlockVolume, system, world, } from "@minecraft/server";
import { contextForTerrainId, createCompletionBarrier, mapDungeonSurroundingOutcome, } from "../Spawns/SentinelContext";
import { MSG_Creator } from "../utils/MSGcreator";
import { FruitMarkerProcessor } from "./FruitMarkerProcessor";
const CHUNK_SIZE = 16;
export const BEDROCK_Y = -63;
export const OCEAN_FLOOR_Y = -60;
export const OCEAN_TOP_Y = -58;
// ─── Clase principal ─────────────────────────────────────────────────────────
export class TerrainType {
    constructor(id, layers) {
        this.id = id;
        this.layers = layers;
    }
    /**
     * Schedules/applies layers and returns whether scheduling was accepted.
     * `onComplete` is the only authority for final terrain/sentinel completion.
     */
    apply(dim, chunkX, chunkZ, onComplete, canMutate, acquisitionContext = "wilderness") {
        const x0 = chunkX * CHUNK_SIZE;
        const z0 = chunkZ * CHUNK_SIZE;
        const x1 = x0 + CHUNK_SIZE - 1;
        const z1 = z0 + CHUNK_SIZE - 1;
        let accepted = true;
        const allowed = () => {
            try {
                return canMutate ? canMutate() : true;
            }
            catch {
                return false;
            }
        };
        let failureResult;
        const barrier = createCompletionBarrier(this.layers.length, (success) => onComplete(success, success ? "ok" : (failureResult ?? "failed")));
        const settleFailure = (result = "failed") => {
            accepted = false;
            if (result === "failed" || !failureResult)
                failureResult = result;
            barrier.settle(false);
        };
        const schedule = (delay, write) => {
            if (delay) {
                try {
                    system
                        .waitTicks(delay)
                        .then(write, settleFailure)
                        .catch(settleFailure);
                }
                catch (error) {
                    console.warn(`[TerrainType] delayed layer scheduling failed: ${error}`);
                    settleFailure();
                }
            }
            else
                write();
        };
        for (const layer of this.layers) {
            if (layer.type === "fill") {
                const vol = new BlockVolume({ x: x0, y: layer.fromY, z: z0 }, { x: x1, y: layer.toY, z: z1 });
                schedule(layer.tickDelay, () => {
                    if (!allowed())
                        return settleFailure();
                    try {
                        dim.fillBlocks(vol, layer.block);
                        barrier.settle(true);
                    }
                    catch (error) {
                        console.warn(`[TerrainType] fill failed: ${error}`);
                        settleFailure();
                    }
                });
            }
            else {
                const pos = { x: x0, y: layer.y, z: z0 };
                schedule(layer.tickDelay, () => {
                    if (!allowed())
                        return settleFailure();
                    try {
                        world.structureManager.place(layer.id, dim, pos);
                        if (layer.fruitMarkers) {
                            FruitMarkerProcessor.schedule(dim, {
                                structureId: layer.id,
                                bounds: {
                                    x: pos.x,
                                    y: pos.y,
                                    z: pos.z,
                                    sizeX: layer.fruitMarkers.bounds.x,
                                    sizeY: layer.fruitMarkers.bounds.y,
                                    sizeZ: layer.fruitMarkers.bounds.z,
                                },
                                acquisitionContext,
                                canMutate,
                            }, (result) => {
                                if (result.success)
                                    barrier.settle(true);
                                else
                                    settleFailure(result.disposition);
                            });
                            return;
                        }
                        barrier.settle(true);
                    }
                    catch (error) {
                        console.warn(`[TerrainType] No pude colocar structure ${layer.id}: ${error}`);
                        settleFailure();
                    }
                });
            }
        }
        return accepted;
    }
}
// ─── Presets ─────────────────────────────────────────────────────────────────
export const OceanTerrain = new TerrainType("ocean", [
    {
        type: "fill",
        block: "minecraft:bedrock",
        fromY: BEDROCK_Y,
        toY: BEDROCK_Y,
    },
    {
        type: "fill",
        block: "minecraft:sand",
        fromY: OCEAN_FLOOR_Y - 2,
        toY: OCEAN_FLOOR_Y - 1,
        tickDelay: 1,
    },
    {
        type: "fill",
        block: "minecraft:water",
        fromY: OCEAN_FLOOR_Y,
        toY: OCEAN_TOP_Y - 1,
        tickDelay: 2,
    },
]);
export const OceanTerrainStruct0 = new TerrainType("ocean0", [
    { type: "structure", id: "finearts_island_dimension:ocean_0", y: BEDROCK_Y },
]);
export const OceanTerrainStruct1 = new TerrainType("ocean1", [
    { type: "structure", id: "finearts_island_dimension:ocean_1", y: BEDROCK_Y },
]);
export const OceanTerrainStruct2 = new TerrainType("ocean2", [
    { type: "structure", id: "finearts_island_dimension:ocean_2", y: BEDROCK_Y },
]);
export const OceanTerrainStruct3 = new TerrainType("ocean3", [
    { type: "structure", id: "finearts_island_dimension:ocean_3", y: BEDROCK_Y },
]);
export const OceanTerrainStruct4 = new TerrainType("ocean4", [
    { type: "structure", id: "finearts_island_dimension:ocean_4", y: BEDROCK_Y },
]);
export const OceanTerrainStruct5 = new TerrainType("ocean5", [
    { type: "structure", id: "finearts_island_dimension:ocean_5", y: BEDROCK_Y },
]);
export const OCEAN_TERRAIN_VARIANTS = [
    OceanTerrainStruct0,
    OceanTerrainStruct1,
    OceanTerrainStruct2,
    OceanTerrainStruct3,
    OceanTerrainStruct4,
    OceanTerrainStruct5,
];
export const OceanIslandTerrainStruct0 = new TerrainType("ocean_island_0", [
    {
        type: "structure",
        id: "finearts_island_dimension:ocean_island_0",
        y: BEDROCK_Y,
        fruitMarkers: { bounds: { x: 16, y: 22, z: 16 } },
    },
]);
export const OceanIslandTerrainStruct1 = new TerrainType("ocean_island_1", [
    {
        type: "structure",
        id: "finearts_island_dimension:ocean_island_1",
        y: BEDROCK_Y,
        fruitMarkers: { bounds: { x: 16, y: 20, z: 16 } },
    },
]);
export const OceanIslandTerrainStruct2 = new TerrainType("ocean_island_2", [
    {
        type: "structure",
        id: "finearts_island_dimension:ocean_island_2",
        y: BEDROCK_Y,
        fruitMarkers: { bounds: { x: 16, y: 12, z: 16 } },
    },
]);
export const OceanIslandTerrainStruct3 = new TerrainType("ocean_island_3", [
    {
        type: "structure",
        id: "finearts_island_dimension:ocean_island_3",
        y: BEDROCK_Y,
        fruitMarkers: { bounds: { x: 16, y: 21, z: 16 } },
    },
]);
export const OceanIslandTerrainStruct4 = new TerrainType("ocean_island_4", [
    {
        type: "structure",
        id: "finearts_island_dimension:ocean_island_4",
        y: BEDROCK_Y,
        fruitMarkers: { bounds: { x: 16, y: 13, z: 16 } },
    },
]);
export const OceanIslandTerrainStruct5 = new TerrainType("ocean_island_5", [
    {
        type: "structure",
        id: "finearts_island_dimension:ocean_island_5",
        y: BEDROCK_Y,
        fruitMarkers: { bounds: { x: 16, y: 21, z: 16 } },
    },
]);
export const OCEAN_ISLAND_TERRAIN_VARIANTS = [
    OceanIslandTerrainStruct0,
    OceanIslandTerrainStruct1,
    OceanIslandTerrainStruct2,
    OceanIslandTerrainStruct3,
    OceanIslandTerrainStruct4,
    OceanIslandTerrainStruct5,
];
export const OCEAN_ISLAND_CHANCE = 0.025; // 2.5% de que un chunk oceánico tenga isla
export const OceanTerrainStructReload = new TerrainType("ocean_reload", [
    { type: "structure", id: "finearts_island_dimension:ocean_0", y: BEDROCK_Y },
    {
        type: "structure",
        id: "finearts_island_dimension:air_structure_45",
        y: OCEAN_TOP_Y + 1,
        tickDelay: 2,
    },
    {
        type: "structure",
        id: "finearts_island_dimension:air_structure_45",
        y: OCEAN_TOP_Y + 45,
        tickDelay: 4,
    },
    {
        type: "structure",
        id: "finearts_island_dimension:air_structure_45",
        y: OCEAN_TOP_Y + 90,
        tickDelay: 6,
    },
    {
        type: "structure",
        id: "finearts_island_dimension:air_structure_45",
        y: OCEAN_TOP_Y + 135,
        tickDelay: 8,
    },
    {
        type: "structure",
        id: "finearts_island_dimension:air_structure_45",
        y: OCEAN_TOP_Y + 180,
        tickDelay: 10,
    },
    {
        type: "structure",
        id: "finearts_island_dimension:air_structure_45",
        y: OCEAN_TOP_Y + 225,
        tickDelay: 12,
    },
    {
        type: "structure",
        id: "finearts_island_dimension:air_structure_45",
        y: OCEAN_TOP_Y + 270,
        tickDelay: 14,
    },
    {
        type: "structure",
        id: "finearts_island_dimension:air_structure_45",
        y: OCEAN_TOP_Y + 315,
        tickDelay: 16,
    },
    {
        type: "structure",
        id: "finearts_island_dimension:air_structure_45",
        y: OCEAN_TOP_Y + 360,
        tickDelay: 18,
    },
    { type: "fill", block: "minecraft:air", fromY: 256, toY: 319, tickDelay: 20 },
]);
export const DEFAULT_ISLAND_TERRAIN_PRESET_ID = "empty";
export const IslandTerrainVoid0 = new TerrainType("island_void_0", [
    {
        type: "structure",
        id: "finearts_island_dimension:island_void_0",
        y: BEDROCK_Y,
    },
]);
export const IslandTerrainVoid1 = new TerrainType("island_void_1", [
    {
        type: "structure",
        id: "finearts_island_dimension:island_void_1",
        y: BEDROCK_Y,
    },
]);
export const IslandTerrainVoid2 = new TerrainType("island_void_2", [
    {
        type: "structure",
        id: "finearts_island_dimension:island_void_2",
        y: BEDROCK_Y,
    },
]);
export const IslandTerrainVoid3 = new TerrainType("island_void_3", [
    {
        type: "structure",
        id: "finearts_island_dimension:island_void_3",
        y: BEDROCK_Y,
    },
]);
export const ISLAND_VOID_TERRAIN_VARIANTS = [
    IslandTerrainVoid0,
    IslandTerrainVoid1,
    IslandTerrainVoid2,
    IslandTerrainVoid3,
];
export const IslandTerrainEmpty = IslandTerrainVoid0;
export const IslandTerrainStruct0 = new TerrainType("island_struct_0", [
    { type: "structure", id: "finearts_island_dimension:island_0", y: BEDROCK_Y },
]);
export const IslandTerrainStruct1 = new TerrainType("island_struct_1", [
    { type: "structure", id: "finearts_island_dimension:island_1", y: BEDROCK_Y },
]);
export const IslandTerrainStruct2 = new TerrainType("island_struct_2", [
    { type: "structure", id: "finearts_island_dimension:island_2", y: BEDROCK_Y },
]);
export const IslandTerrainStruct3 = new TerrainType("island_struct_3", [
    { type: "structure", id: "finearts_island_dimension:island_3", y: BEDROCK_Y },
]);
export const ISLAND_TERRAIN_PRESETS = [
    {
        id: "empty",
        label: new MSG_Creator()
            .addText("finearts_island_dimension.ui.island.preset.empty", true)
            .compositeRaw(),
        image: "textures/finearts/island_dimension/ui/presets_icons/empty.png",
        terrain: IslandTerrainEmpty,
    },
    {
        id: "bungalow",
        label: new MSG_Creator()
            .addText("finearts_island_dimension.ui.island.preset.prebuilt_bungalow", true)
            .compositeRaw(),
        image: "textures/finearts/island_dimension/ui/presets_icons/bungalow.png",
        terrain: IslandTerrainStruct0,
    },
    {
        id: "sand_castle",
        label: new MSG_Creator()
            .addText("finearts_island_dimension.ui.island.preset.prebuilt_sand_castle", true)
            .compositeRaw(),
        image: "textures/finearts/island_dimension/ui/presets_icons/sand_castle.png",
        terrain: IslandTerrainStruct1,
    },
    {
        id: "fortress",
        label: new MSG_Creator()
            .addText("finearts_island_dimension.ui.island.preset.prebuilt_fortress", true)
            .compositeRaw(),
        image: "textures/finearts/island_dimension/ui/presets_icons/fortress.png",
        terrain: IslandTerrainStruct2,
    },
    {
        id: "villa",
        label: new MSG_Creator()
            .addText("finearts_island_dimension.ui.island.preset.prebuilt_villa", true)
            .compositeRaw(),
        image: "textures/finearts/island_dimension/ui/presets_icons/villa.png",
        terrain: IslandTerrainStruct3,
    },
];
function randomTerrain(variants) {
    return variants[Math.floor(Math.random() * variants.length)] ?? variants[0];
}
const DUNGEON_SURROUNDING_SELECTOR_VERSION = "dungeon-surrounding-v1";
function dungeonSurroundingSample(key, domain) {
    const input = `${DUNGEON_SURROUNDING_SELECTOR_VERSION}|${domain}|${key.seedDigest}|${key.reservationId}|${key.revision}|${key.localIndex}`;
    let hash = 0x811c9dc5;
    for (let index = 0; index < input.length; index++) {
        hash ^= input.charCodeAt(index);
        hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0) / 0x100000000;
}
export function selectDungeonSurroundingTerrain(key) {
    const variants = dungeonSurroundingSample(key, "kind") < OCEAN_ISLAND_CHANCE
        ? OCEAN_ISLAND_TERRAIN_VARIANTS
        : OCEAN_TERRAIN_VARIANTS;
    const index = Math.floor(dungeonSurroundingSample(key, "variant") * variants.length);
    const terrain = variants[index] ?? variants[0];
    return { terrain, context: contextForTerrainId(terrain.id) };
}
export function getRandomOceanTerrain() {
    const terrain = Math.random() < OCEAN_ISLAND_CHANCE
        ? randomTerrain(OCEAN_ISLAND_TERRAIN_VARIANTS)
        : randomTerrain(OCEAN_TERRAIN_VARIANTS);
    return { terrain, context: contextForTerrainId(terrain.id) };
}
/** Reuses the ordinary ocean pool and delayed layer/fruit completion protocol. */
export function applyDungeonSurroundingTerrain(dim, chunkX, chunkZ, selectionKey, onComplete, canMutate) {
    const selection = selectDungeonSurroundingTerrain(selectionKey);
    const context = selection.context;
    if (context === "unknown")
        return false;
    return selection.terrain.apply(dim, chunkX, chunkZ, (_success, result) => onComplete(result, mapDungeonSurroundingOutcome(context)), canMutate, "dungeon");
}
export function getRandomIslandVoidTerrain() {
    const terrain = randomTerrain(ISLAND_VOID_TERRAIN_VARIANTS);
    return { terrain, context: "unknown" };
}
export function getIslandTerrainByPreset(presetId) {
    if (presetId === DEFAULT_ISLAND_TERRAIN_PRESET_ID)
        return getRandomIslandVoidTerrain();
    const terrain = ISLAND_TERRAIN_PRESETS.find((p) => p.id === presetId)?.terrain ??
        getRandomIslandVoidTerrain().terrain;
    return { terrain, context: "unknown" };
}
