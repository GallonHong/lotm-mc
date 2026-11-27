import { CROP_CATALOG_DATA } from "../Fruits/CropCatalogData";
const HANGING_PROFILE = Object.freeze({
    durationTicks: 200,
    anchor: "center",
    graceTicks: 10,
});
const DEFAULT_PROFILE = Object.freeze({
    durationTicks: 400,
    anchor: "base",
    graceTicks: 0,
});
function isRecord(value) {
    return typeof value === "object" && value !== null;
}
function readHangingBlockIds() {
    if (!isRecord(CROP_CATALOG_DATA) ||
        !Array.isArray(CROP_CATALOG_DATA.species)) {
        return new Set();
    }
    const ids = new Set();
    for (const species of CROP_CATALOG_DATA.species) {
        if (!isRecord(species) || species.placement !== "hanging")
            continue;
        for (const key of ["plantBlock", "discoveryBlock"]) {
            const id = species[key];
            if (typeof id === "string" && id.length > 0)
                ids.add(id);
        }
    }
    return ids;
}
const HANGING_BLOCK_IDS = readHangingBlockIds();
export function getCropInteractionProfile(blockTypeId) {
    return blockTypeId !== undefined && HANGING_BLOCK_IDS.has(blockTypeId)
        ? HANGING_PROFILE
        : DEFAULT_PROFILE;
}
export function isHangingCropBlock(blockTypeId) {
    return blockTypeId !== undefined && HANGING_BLOCK_IDS.has(blockTypeId);
}
