/** biome-ignore-all lint/complexity/noStaticOnlyClass: required static class API */
import { CROP_CATALOG_DATA } from "./CropCatalogData";
const CATALOG = CROP_CATALOG_DATA;
const TIERS = ["common", "rare", "exotic", "legendary"];
const CONTEXTS = ["wilderness", "dungeon"];
const TARGET_ISLAND_PROBABILITY = 0.271;
const PROBABILITY_TOLERANCE = 0.000001;
export class FruitsTable {
    static createFamilies() {
        FruitsTable.validateCatalog();
        const result = {};
        for (const context of CONTEXTS) {
            const byMarker = new Map();
            const markers = new Set(CATALOG.species
                .filter((species) => species.contexts.includes(context))
                .map((species) => species.markerBlock));
            for (const markerBlock of markers) {
                const candidates = CATALOG.species.filter((species) => species.markerBlock === markerBlock &&
                    species.contexts.includes(context));
                const availableTiers = TIERS.filter((tier) => candidates.some((species) => species.tier === tier));
                const totalTierWeight = availableTiers.reduce((sum, tier) => sum + CATALOG.tierWeights[context][tier], 0);
                if (totalTierWeight <= 0)
                    throw new Error(`No positive fruit weights: ${context}/${markerBlock}`);
                const fruits = candidates.map((species) => {
                    const tierCount = candidates.filter((candidate) => candidate.tier === species.tier).length;
                    const probability = CATALOG.tierWeights[context][species.tier] /
                        totalTierWeight /
                        tierCount;
                    return Object.freeze({
                        id: species.discoveryBlock,
                        probability,
                        tier: species.tier,
                        markerBlock,
                        placement: species.placement,
                        states: species.discoveryBlock === species.plantBlock
                            ? Object.freeze([
                                Object.freeze({
                                    name: "finearts_island_dimension:growth",
                                    value: 4,
                                }),
                            ])
                            : undefined,
                    });
                });
                const total = fruits.reduce((sum, fruit) => sum + fruit.probability, 0);
                if (Math.abs(total - 1) > PROBABILITY_TOLERANCE)
                    throw new Error(`Fruit probabilities do not sum to one: ${context}/${markerBlock}`);
                byMarker.set(markerBlock, Object.freeze({
                    markerBlock,
                    targetIslandProbability: TARGET_ISLAND_PROBABILITY,
                    fruits: Object.freeze(fruits),
                }));
            }
            result[context] = byMarker;
        }
        return Object.freeze(result);
    }
    static validateCatalog() {
        const slugs = new Set();
        for (const species of CATALOG.species) {
            if (!species.slug || slugs.has(species.slug))
                throw new Error(`Duplicate or empty crop slug: ${species.slug}`);
            slugs.add(species.slug);
            if (!TIERS.includes(species.tier))
                throw new Error(`Invalid crop tier: ${species.slug}`);
            if (species.contexts.length === 0)
                throw new Error(`Crop has no acquisition context: ${species.slug}`);
            if (species.tier === "legendary" &&
                species.contexts.some((context) => context !== "dungeon"))
                throw new Error(`Legendary crop leaks outside dungeons: ${species.slug}`);
            if (!species.markerBlock ||
                !species.plantBlock ||
                !species.discoveryBlock ||
                !species.productItem ||
                !species.plantingItem)
                throw new Error(`Incomplete crop definition: ${species.slug}`);
        }
        for (const context of CONTEXTS) {
            const weights = CATALOG.tierWeights[context];
            for (const tier of TIERS) {
                if (!Number.isFinite(weights[tier]) || weights[tier] < 0)
                    throw new Error(`Invalid tier weight: ${context}/${tier}`);
            }
            if (!(weights.common > weights.rare && weights.rare > weights.exotic))
                throw new Error(`Tier weights are not monotonic: ${context}`);
            if (context === "wilderness" && weights.legendary !== 0)
                throw new Error("Legendary wilderness weight must be zero");
            if (context === "dungeon" && !(weights.exotic > weights.legendary))
                throw new Error("Dungeon Exotic weight must exceed Legendary");
        }
    }
    static getFamily(markerBlock, context = "wilderness") {
        return FruitsTable.familiesByContext[context].get(markerBlock);
    }
    static getSupportedMarkerBlocks() {
        return Object.freeze([
            ...new Set(CONTEXTS.flatMap((context) => [
                ...FruitsTable.familiesByContext[context].keys(),
            ])),
        ]);
    }
    static getTierWeights(context) {
        return CATALOG.tierWeights[context];
    }
}
FruitsTable.familiesByContext = FruitsTable.createFamilies();
