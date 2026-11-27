import { asciiBytes } from "./AsciiBytes";
export const APPROVED_SELECTION_CONFIG = {
    algorithmVersion: "dungeon-map-v1",
    configVersion: "launch-dungeon-square-v1",
    approval: {
        status: "approved",
        authority: "FineArts",
        record: "dungeon-terrain-reservations-v1",
    },
    candidateWeight: 5,
    emptyWeight: 95,
    tiers: [
        { size: 2, weight: 60 },
        { size: 4, weight: 25 },
        { size: 6, weight: 10 },
        { size: 7, weight: 5 },
    ],
};
/** Explicitly injected only for copied-world manual checks; never production approval. */
export const TEST_ONLY_SELECTION_CONFIG = {
    algorithmVersion: "dungeon-map-v1",
    configVersion: "launch-dungeon-square-v1",
    approval: {
        status: "approved",
        authority: "FineArts",
        record: "dungeon-terrain-reservations-v1",
    },
    candidateWeight: 25,
    emptyWeight: 75,
    tiers: [
        { size: 2, weight: 60 },
        { size: 4, weight: 25 },
        { size: 6, weight: 10 },
        { size: 7, weight: 5 },
    ],
};
/** Structural validation for injected pure-check configurations. It is not production approval. */
export function validateSelectionConfig(c) {
    if (!isRecord(c) ||
        typeof c.algorithmVersion !== "string" ||
        typeof c.configVersion !== "string" ||
        !Array.isArray(c.tiers) ||
        c.tiers.length !== 4)
        return { ok: false, code: "invalid-config" };
    if (![c.candidateWeight, c.emptyWeight].every(weight))
        return { ok: false, code: "invalid-weight" };
    const candidateWeight = c.candidateWeight;
    const emptyWeight = c.emptyWeight;
    if (candidateWeight + emptyWeight <= 0)
        return { ok: false, code: "invalid-weight" };
    const sizes = [2, 4, 6, 7];
    if (!c.tiers.every((t, i) => isRecord(t) && t.size === sizes[i] && weight(t.weight)))
        return { ok: false, code: "invalid-tier" };
    const tiers = c.tiers;
    if (!(tiers[0].weight > tiers[1].weight &&
        tiers[1].weight > tiers[2].weight &&
        tiers[2].weight > tiers[3].weight))
        return { ok: false, code: "invalid-ranking" };
    return { ok: true, value: c };
}
export function validateProductionSelectionConfig(c) {
    const basic = validateSelectionConfig(c);
    if (!basic.ok ||
        JSON.stringify(basic.value) !== JSON.stringify(APPROVED_SELECTION_CONFIG))
        return { ok: false, code: "unapproved-production-config" };
    return basic;
}
export function selectDungeon(plot, seed, config) {
    const candidateSample = sample(seed, plot, config, "candidate");
    if (candidateSample >=
        config.candidateWeight / (config.candidateWeight + config.emptyWeight))
        return { candidate: false, candidateSample };
    const tierSample = sample(seed, plot, config, "tier");
    const total = config.tiers.reduce((a, t) => a + t.weight, 0);
    let cursor = tierSample * total;
    let tier = config.tiers[3];
    for (const item of config.tiers) {
        cursor -= item.weight;
        if (cursor < 0) {
            tier = item;
            break;
        }
    }
    // Centered, persisted north-west anchors: 2→3, 4→2, 6→1, 7→1.
    return {
        candidate: true,
        candidateSample,
        tierSample,
        size: tier.size,
        anchor: centeredAnchor(tier.size),
    };
}
export function centeredAnchor(size) {
    const offset = Math.floor((9 - size) / 2);
    return { dx: offset, dz: offset };
}
/** Algorithm v1: UTF-8 domain input, paired uint32 FNV lanes, then documented avalanche. */
export function sampleForChecks(seed, plot, config, stream) {
    return sample(seed, plot, config, stream);
}
function sample(seed, plot, c, stream) {
    const bytes = asciiBytes(`dungeon-map-v1|${seed}|${plot.plotX}|${plot.plotZ}|${c.algorithmVersion}|${c.configVersion}|${stream}`);
    let lo = 0x811c9dc5;
    let hi = 0x9e3779b9;
    for (const byte of bytes) {
        lo = Math.imul(lo ^ byte, 0x01000193);
        hi = Math.imul(hi ^ byte, 0x85ebca6b);
    }
    lo = Math.imul(lo ^ (lo >>> 16), 0x7feb352d);
    hi = Math.imul(hi ^ (hi >>> 15), 0x846ca68b);
    lo = Math.imul(lo ^ (lo >>> 15), 0x846ca68b);
    hi = Math.imul(hi ^ (hi >>> 16), 0x7feb352d);
    lo ^= hi;
    hi ^= lo;
    lo ^= hi;
    return ((hi >>> 0) * 2097152 + (lo >>> 11)) / 9007199254740992;
}
function isRecord(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
}
function weight(v) {
    return typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
}
