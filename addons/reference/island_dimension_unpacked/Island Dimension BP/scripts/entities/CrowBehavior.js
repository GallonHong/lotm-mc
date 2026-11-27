import { BlockVolume, system, world, } from "@minecraft/server";
import { isWithinCropVolumeDistance } from "./CropInteractionGeometry";
import { getCropInteractionProfile } from "./CropInteractionProfile";
const CROW_TYPE = "finearts_island_dimension:crow";
const DIMENSION_IDS = [
    "minecraft:overworld",
    "minecraft:nether",
    "minecraft:the_end",
    "finearts:island_dimension",
];
const REFRESH_INTERVAL_TICKS = 100;
const EFFECT_DURATION_TICKS = 220;
const BEHAVIOR_CHECK_INTERVAL_TICKS = 5;
const WATER_BLOCKS = new Set(["minecraft:water", "minecraft:flowing_water"]);
const THREAT_TYPES = new Set([
    "minecraft:player",
    "finearts_island_dimension:scarecrow",
]);
const FLEE_RADIUS = 10;
const FLEE_IMPULSE = 0.5;
const CROP_TAG = "minecraft:crop";
const CROP_SEARCH_RANGE = 10;
const CROP_SEARCH_HEIGHT = 6;
const CROP_SEARCH_INTERVAL_TICKS = 100;
const CROP_STAND_HORIZONTAL_RADIUS = 0.65;
const CROP_STAND_VERTICAL_TOLERANCE = 0.8;
const CROP_FLIGHT_IMPULSE = 0.18;
const cropTargets = new Map();
const lastCropSearchTicks = new Map();
const cropStandStartTicks = new Map();
const cropGraceStartTicks = new Map();
const cropTargetBlockTypes = new Map();
function forEachCrow(action) {
    for (const dimensionId of DIMENSION_IDS) {
        try {
            const crows = world
                .getDimension(dimensionId)
                .getEntities({ type: CROW_TYPE });
            for (const crow of crows)
                action(crow);
        }
        catch {
            // A custom dimension may not be available during the first startup ticks.
        }
    }
}
function findNearestCrop(crow) {
    const center = {
        x: Math.floor(crow.location.x),
        y: Math.floor(crow.location.y),
        z: Math.floor(crow.location.z),
    };
    const crops = crow.dimension.getBlocks(new BlockVolume({
        x: center.x - CROP_SEARCH_RANGE,
        y: center.y - CROP_SEARCH_HEIGHT,
        z: center.z - CROP_SEARCH_RANGE,
    }, {
        x: center.x + CROP_SEARCH_RANGE,
        y: center.y + CROP_SEARCH_HEIGHT,
        z: center.z + CROP_SEARCH_RANGE,
    }), { includeTags: [CROP_TAG] }, true);
    let nearest;
    let nearestDistanceSquared = Number.POSITIVE_INFINITY;
    for (const location of crops.getBlockLocationIterator()) {
        const dx = location.x + 0.5 - crow.location.x;
        const dy = location.y + 0.5 - crow.location.y;
        const dz = location.z + 0.5 - crow.location.z;
        const distanceSquared = dx * dx + dy * dy + dz * dz;
        if (distanceSquared >= nearestDistanceSquared)
            continue;
        nearestDistanceSquared = distanceSquared;
        nearest = location;
    }
    return nearest;
}
function cancelCropInteraction(crow) {
    cropTargets.delete(crow.id);
    cropStandStartTicks.delete(crow.id);
    cropGraceStartTicks.delete(crow.id);
    cropTargetBlockTypes.delete(crow.id);
    lastCropSearchTicks.set(crow.id, system.currentTick);
}
function finishCropInteraction(crow, target) {
    const currentTargetBlock = crow.dimension.getBlock(target);
    if (!currentTargetBlock?.hasTag(CROP_TAG) ||
        currentTargetBlock.typeId !== cropTargetBlockTypes.get(crow.id)) {
        cancelCropInteraction(crow);
        return;
    }
    currentTargetBlock.setType("minecraft:air");
    cancelCropInteraction(crow);
}
function moveToAndEatCrop(crow) {
    let target = cropTargets.get(crow.id);
    let targetBlock = target ? crow.dimension.getBlock(target) : undefined;
    if (target &&
        (!targetBlock?.hasTag(CROP_TAG) ||
            targetBlock.typeId !== cropTargetBlockTypes.get(crow.id))) {
        cropTargets.delete(crow.id);
        cropStandStartTicks.delete(crow.id);
        cropGraceStartTicks.delete(crow.id);
        cropTargetBlockTypes.delete(crow.id);
        target = undefined;
        targetBlock = undefined;
    }
    const lastSearchTick = lastCropSearchTicks.get(crow.id) ?? -Infinity;
    if (!target &&
        system.currentTick - lastSearchTick >= CROP_SEARCH_INTERVAL_TICKS) {
        lastCropSearchTicks.set(crow.id, system.currentTick);
        target = findNearestCrop(crow);
        if (target) {
            cropTargets.set(crow.id, target);
            targetBlock = crow.dimension.getBlock(target);
            if (targetBlock)
                cropTargetBlockTypes.set(crow.id, targetBlock.typeId);
        }
    }
    if (!target || !targetBlock?.hasTag(CROP_TAG))
        return;
    const profile = getCropInteractionProfile(targetBlock.typeId);
    const dx = target.x + 0.5 - crow.location.x;
    const dy = target.y - crow.location.y;
    const dz = target.z + 0.5 - crow.location.z;
    const horizontalDistance = Math.hypot(dx, dz);
    const isStandingOnCrop = horizontalDistance <= CROP_STAND_HORIZONTAL_RADIUS &&
        Math.abs(dy) <= CROP_STAND_VERTICAL_TOLERANCE;
    const isNearbyCrop = isWithinCropVolumeDistance(crow.location, target);
    const isInInteractionRange = isStandingOnCrop || isNearbyCrop;
    const graceStartTick = cropGraceStartTicks.get(crow.id);
    const inHangingGrace = profile.graceTicks > 0 &&
        graceStartTick !== undefined &&
        system.currentTick - graceStartTick <= profile.graceTicks;
    if (isInInteractionRange || inHangingGrace) {
        crow.teleport({
            x: target.x + 0.5,
            y: target.y + (profile.anchor === "center" ? 0.5 : 0),
            z: target.z + 0.5,
        });
        crow.clearVelocity();
        if (isInInteractionRange)
            cropGraceStartTicks.delete(crow.id);
        const standStartTick = cropStandStartTicks.get(crow.id);
        if (standStartTick === undefined) {
            cropStandStartTicks.set(crow.id, system.currentTick);
            return;
        }
        if (system.currentTick - standStartTick < profile.durationTicks)
            return;
        finishCropInteraction(crow, target);
        return;
    }
    if (profile.graceTicks > 0 && cropStandStartTicks.has(crow.id)) {
        const graceStart = cropGraceStartTicks.get(crow.id) ?? system.currentTick;
        cropGraceStartTicks.set(crow.id, graceStart);
        if (system.currentTick - graceStart <= profile.graceTicks) {
            crow.teleport({
                x: target.x + 0.5,
                y: target.y + 0.5,
                z: target.z + 0.5,
            });
            crow.clearVelocity();
            return;
        }
    }
    cropStandStartTicks.delete(crow.id);
    cropGraceStartTicks.delete(crow.id);
    const horizontalLength = Math.max(horizontalDistance, 0.001);
    crow.clearVelocity();
    crow.applyImpulse({
        x: (dx / horizontalLength) * CROP_FLIGHT_IMPULSE,
        y: Math.max(-0.1, Math.min(0.25, dy * 0.15)),
        z: (dz / horizontalLength) * CROP_FLIGHT_IMPULSE,
    });
}
export function setupCrowBehavior() {
    system.runInterval(() => {
        forEachCrow((crow) => {
            try {
                crow.addEffect("slow_falling", EFFECT_DURATION_TICKS, {
                    amplifier: 0,
                    showParticles: false,
                });
            }
            catch {
                // The crow may unload while dimensions are being scanned.
            }
        });
    }, REFRESH_INTERVAL_TICKS);
    system.runInterval(() => {
        forEachCrow((crow) => {
            try {
                const { x, y, z } = crow.location;
                const blockBelow = crow.dimension.getBlock({
                    x: Math.floor(x),
                    y: Math.floor(y - 0.5),
                    z: Math.floor(z),
                });
                if (crow.isInWater || WATER_BLOCKS.has(blockBelow?.typeId ?? "")) {
                    cancelCropInteraction(crow);
                    crow.clearVelocity();
                    crow.applyImpulse({ x: 0, y: crow.isInWater ? 0.9 : 0.5, z: 0 });
                    return;
                }
                let nearestThreat;
                let nearestDistanceSquared = FLEE_RADIUS * FLEE_RADIUS;
                for (const entity of crow.dimension.getEntities({
                    location: crow.location,
                    maxDistance: FLEE_RADIUS,
                })) {
                    if (!THREAT_TYPES.has(entity.typeId))
                        continue;
                    const dx = crow.location.x - entity.location.x;
                    const dy = crow.location.y - entity.location.y;
                    const dz = crow.location.z - entity.location.z;
                    const distanceSquared = dx * dx + dy * dy + dz * dz;
                    if (distanceSquared >= nearestDistanceSquared)
                        continue;
                    nearestDistanceSquared = distanceSquared;
                    nearestThreat = entity;
                }
                if (nearestThreat) {
                    cancelCropInteraction(crow);
                    let dx = crow.location.x - nearestThreat.location.x;
                    let dz = crow.location.z - nearestThreat.location.z;
                    let horizontalLength = Math.hypot(dx, dz);
                    if (horizontalLength < 0.001) {
                        dx = 1;
                        dz = 0;
                        horizontalLength = 1;
                    }
                    crow.clearVelocity();
                    crow.applyImpulse({
                        x: (dx / horizontalLength) * FLEE_IMPULSE,
                        y: 0.2,
                        z: (dz / horizontalLength) * FLEE_IMPULSE,
                    });
                    return;
                }
                moveToAndEatCrop(crow);
            }
            catch {
                // The crow or a nearby threat may unload during this tick.
            }
        });
    }, BEHAVIOR_CHECK_INTERVAL_TICKS);
}
