const NAMESPACE = "finearts_island_dimension:";
const TIERS = new Set([
    "dungeon_1",
    "dungeon_2",
    "dungeon_3",
]);
function freezeCopy(input) {
    if (!input || typeof input.id !== "string" || input.id.trim() === "")
        throw new Error("invalid variant id");
    if (!Number.isInteger(input.size) || input.size < 2 || input.size > 7)
        throw new Error("invalid variant size");
    if (!Number.isFinite(input.weight) || input.weight <= 0)
        throw new Error("invalid variant weight");
    if (typeof input.enabled !== "boolean" || !TIERS.has(input.finalTier))
        throw new Error("invalid variant metadata");
    const defaultMin = input.finalTier === "dungeon_1"
        ? 3
        : input.finalTier === "dungeon_2"
            ? 5
            : 10;
    const defaultMax = input.finalTier === "dungeon_1"
        ? 7
        : input.finalTier === "dungeon_2"
            ? 10
            : 20;
    const quotaMin = input.quotaMin ?? defaultMin;
    const quotaMax = input.quotaMax ?? defaultMax;
    if (!Number.isInteger(quotaMin) ||
        !Number.isInteger(quotaMax) ||
        quotaMin < 0 ||
        quotaMin > quotaMax)
        throw new Error("invalid variant quota range");
    if (!Array.isArray(input.pieces) ||
        input.pieces.length !== input.size * input.size)
        throw new Error("invalid variant pieces");
    const pieces = input.pieces.map((piece) => {
        if (typeof piece !== "string" ||
            !piece.startsWith(NAMESPACE) ||
            piece.slice(NAMESPACE.length).trim() === "")
            throw new Error("invalid structure ID");
        return piece;
    });
    if (new Set(pieces).size !== pieces.length)
        throw new Error("duplicate structure ID");
    return Object.freeze({
        id: input.id,
        size: input.size,
        offset: Math.floor((9 - input.size) / 2),
        weight: input.weight,
        enabled: input.enabled,
        finalTier: input.finalTier,
        quotaMin,
        quotaMax,
        pieces: Object.freeze(pieces),
    });
}
function score(seed, plot, configVersion) {
    const input = `dungeon-variant|${configVersion}|${seed}|${plot.plotX},${plot.plotZ}`;
    let hash = 2166136261;
    for (let i = 0; i < input.length; i++) {
        hash ^= input.charCodeAt(i);
        hash = Math.imul(hash, 16777619) >>> 0;
    }
    return hash / 0x100000000;
}
function membershipFor(entry, localIndex) {
    if (!Number.isInteger(localIndex) || localIndex < 0 || localIndex >= 81)
        return { footprint: false };
    const dx = localIndex % 9;
    const dz = Math.floor(localIndex / 9);
    const relativeX = dx - entry.offset;
    const relativeZ = dz - entry.offset;
    if (relativeX < 0 ||
        relativeX >= entry.size ||
        relativeZ < 0 ||
        relativeZ >= entry.size)
        return { footprint: false };
    const pieceIndex = relativeZ * entry.size + relativeX;
    const structureId = entry.pieces[pieceIndex];
    return structureId === undefined
        ? { footprint: false }
        : { footprint: true, pieceIndex, structureId };
}
export function createDungeonVariantFactory(registry, configVersion) {
    if (!Array.isArray(registry) ||
        registry.length === 0 ||
        typeof configVersion !== "string" ||
        configVersion === "")
        throw new Error("invalid variant registry");
    const entries = registry.map(freezeCopy);
    if (new Set(entries.map((entry) => entry.id)).size !== entries.length)
        throw new Error("duplicate variant id");
    const frozenRegistry = Object.freeze(entries);
    return Object.freeze({
        registry: frozenRegistry,
        select(seed, plot) {
            const enabled = entries.filter((entry) => entry.enabled);
            const total = enabled.reduce((sum, entry) => sum + entry.weight, 0);
            if (total <= 0)
                return undefined;
            let cursor = score(seed, plot, configVersion) * total;
            for (const entry of enabled) {
                if (cursor < entry.weight)
                    return entry;
                cursor -= entry.weight;
            }
            return enabled[enabled.length - 1];
        },
        resolve(id, persistedSize, persistedTier, persistedConfigVersion) {
            return entries.find((entry) => entry.id === id &&
                entry.size === persistedSize &&
                entry.finalTier === persistedTier &&
                persistedConfigVersion === configVersion);
        },
        membership(entry, localIndex) {
            return membershipFor(entry, localIndex);
        },
        structureId(entry, localIndex) {
            const membership = membershipFor(entry, localIndex);
            return membership.footprint ? membership.structureId : undefined;
        },
        finalTier(entry) {
            return entry.finalTier;
        },
    });
}
const descendingPieces = (path, count) => Array.from({ length: count * count }, (_, index) => `${NAMESPACE}${path}_${count * count - index}`);
const FOUR_A_PIECE_SUFFIXES = [
    4, 8, 12, 16, 3, 7, 11, 15, 2, 6, 10, 14, 1, 5, 9, 13,
];
const fourAPieces = () => FOUR_A_PIECE_SUFFIXES.map((suffix) => `${NAMESPACE}dungeons/A4x4/4a_${suffix}`);
const launchRegistryInputs = Object.freeze([
    ...["2a", "2b"].map((id) => ({
        id,
        size: 2,
        weight: 1,
        enabled: true,
        finalTier: "dungeon_1",
        quotaMin: 3,
        quotaMax: 7,
        pieces: descendingPieces(`dungeons/${id}`, 2),
    })),
    {
        id: "2d",
        size: 2,
        weight: 2,
        enabled: true,
        finalTier: "dungeon_2",
        quotaMin: 5,
        quotaMax: 10,
        pieces: descendingPieces("dungeons/2d", 2),
    },
    {
        id: "4a",
        size: 4,
        weight: 3,
        enabled: true,
        finalTier: "dungeon_3",
        quotaMin: 10,
        quotaMax: 20,
        pieces: fourAPieces(),
    },
]);
export const DUNGEON_VARIANT_FACTORY = createDungeonVariantFactory(launchRegistryInputs, "launch-dungeon-square-v1");
export const DUNGEON_VARIANT_REGISTRY = DUNGEON_VARIANT_FACTORY.registry;
/** Legacy fluent layout retained solely for existing callers. */
export class Footprint {
    constructor() {
        this.structureIds = [];
    }
    add(structureId) {
        if (!structureId.trim())
            throw new Error("A footprint structure ID cannot be empty.");
        this.structureIds.push(structureId);
        return this;
    }
    get size() {
        return this.structureIds.length;
    }
    get width() {
        if (this.size === 0)
            return undefined;
        const width = Math.sqrt(this.size);
        return Number.isInteger(width) ? width : undefined;
    }
    structureAt(relativeDx, relativeDz) {
        const width = this.width;
        if (width === undefined ||
            !Number.isInteger(relativeDx) ||
            !Number.isInteger(relativeDz) ||
            relativeDx < 0 ||
            relativeDz < 0 ||
            relativeDx >= width ||
            relativeDz >= width)
            return undefined;
        return this.structureIds[relativeDz * width + relativeDx];
    }
}
export const footprint = Footprint;
export const DUNGEON_FOOTPRINT_2X2 = new Footprint()
    .add("finearts_island_dimension:dungeons/2a_4")
    .add("finearts_island_dimension:dungeons/2a_3")
    .add("finearts_island_dimension:dungeons/2a_2")
    .add("finearts_island_dimension:dungeons/2a_1");
export const DUNGEON_FOOTPRINT_4X4 = new Footprint();
for (const structureId of fourAPieces())
    DUNGEON_FOOTPRINT_4X4.add(structureId);
