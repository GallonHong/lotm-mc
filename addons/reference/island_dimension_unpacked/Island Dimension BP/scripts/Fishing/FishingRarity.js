const failure = (reason) => ({
    ok: false,
    reason,
});
const TIERS = ["common", "rare", "exotic", "legendary"];
const entries = (values) => Object.freeze(values.map((entry) => Object.freeze({ ...entry })));
export const ACTIVE_FISH_CATALOG = Object.freeze({
    common: entries([
        { item: "finearts_island_dimension:shrimp", weight: 25 },
        { item: "finearts_island_dimension:sardine", weight: 20 },
    ]),
    rare: entries([
        { item: "finearts_island_dimension:silver_mylossoma", weight: 15 },
        { item: "finearts_island_dimension:blue_tang", weight: 10 },
    ]),
    exotic: entries([
        { item: "finearts_island_dimension:gold_fish", weight: 12 },
        { item: "finearts_island_dimension:butterfly_fish", weight: 8 },
    ]),
    legendary: entries([
        { item: "finearts_island_dimension:ocean_sunfish", weight: 5 },
    ]),
});
const distribution = (values) => Object.freeze({ ...values });
export const TIER_DISTRIBUTIONS = Object.freeze({
    ocean: distribution({ common: 65, rare: 25, exotic: 9, legendary: 1 }),
    dungeon_1: distribution({ common: 50, rare: 30, exotic: 17, legendary: 3 }),
    dungeon_2: distribution({ common: 45, rare: 30, exotic: 20, legendary: 5 }),
    dungeon_3: distribution({ common: 35, rare: 30, exotic: 25, legendary: 10 }),
});
export function selectWeighted(input, sample) {
    if (!Number.isFinite(sample) || sample < 0 || sample >= 1)
        return failure("invalid-sample");
    if (input.length === 0)
        return failure("empty-table");
    if (input.some((entry) => !entry || !Number.isFinite(entry.weight) || entry.weight <= 0))
        return failure("invalid-weight");
    const total = input.reduce((sum, entry) => sum + entry.weight, 0);
    if (!Number.isFinite(total) || total <= 0)
        return failure("invalid-weight");
    let cumulative = 0;
    for (const entry of input) {
        cumulative += entry.weight / total;
        if (sample < cumulative)
            return entry.value;
    }
    return input[input.length - 1].value;
}
export function selectFish(catalog, distributionTable, tierSample, fishSample) {
    const validTiers = [];
    for (const tier of TIERS) {
        const weight = distributionTable?.[tier];
        if (!Number.isFinite(weight) || weight <= 0)
            return failure("invalid-weight");
        const fish = catalog?.[tier];
        if (fish === undefined || (Array.isArray(fish) && fish.length === 0))
            continue;
        if (!Array.isArray(fish))
            return failure("invalid-weight");
        if (fish.some((entry) => !entry ||
            typeof entry.item !== "string" ||
            !Number.isFinite(entry.weight) ||
            entry.weight <= 0))
            return failure("invalid-weight");
        validTiers.push({ value: tier, weight });
    }
    if (validTiers.length === 0)
        return failure("empty-table");
    const tier = selectWeighted(validTiers, tierSample);
    if (typeof tier !== "string")
        return tier;
    const fish = catalog[tier];
    const selected = selectWeighted(fish.map((entry) => ({ value: entry.item, weight: entry.weight })), fishSample);
    if (typeof selected !== "string") {
        if (selected.reason === "empty-table")
            return failure("empty-tier");
        if (selected.reason === "invalid-weight")
            return failure("impossible-selection");
        return selected;
    }
    return { ok: true, item: selected, tier };
}
export function zoneForSentinelState(state) {
    return state === "dungeon_1" || state === "dungeon_2" || state === "dungeon_3"
        ? state
        : "ocean";
}
export function chunkSentinelLocation(location) {
    return {
        x: Math.floor(location.x / 16) * 16,
        y: -64,
        z: Math.floor(location.z / 16) * 16,
    };
}
