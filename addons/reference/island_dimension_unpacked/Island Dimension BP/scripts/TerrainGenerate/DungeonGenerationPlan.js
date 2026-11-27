const LEGACY_FIELDS = "plot,reservationId,revision,seedDigest,structures,surroundings,variantConfigVersion,variantId,variantSize,variantTier";
const CURRENT_FIELDS = `placedStructures,${LEGACY_FIELDS}`;
function record(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
}
function exactFields(value, fields) {
    return Object.keys(value).sort().join(",") === fields;
}
function exactIdentity(value) {
    if (!record(value))
        return false;
    return (typeof value.reservationId === "string" &&
        Number.isInteger(value.revision) &&
        typeof value.seedDigest === "string" &&
        typeof value.variantId === "string" &&
        Number.isInteger(value.variantSize) &&
        typeof value.variantTier === "string" &&
        record(value.plot) &&
        Object.keys(value.plot).sort().join(",") === "plotX,plotZ" &&
        Number.isInteger(value.plot.plotX) &&
        Number.isInteger(value.plot.plotZ));
}
function validArray(values, members) {
    return (Array.isArray(values) &&
        values.every((value, index) => Number.isInteger(value) &&
            members.has(value) &&
            (index === 0 ||
                (values[index - 1] !== undefined && values[index - 1] < value))));
}
function canonical(value, placedStructures) {
    return Object.freeze({
        ...value,
        plot: Object.freeze({ ...value.plot }),
        structures: Object.freeze([...value.structures]),
        placedStructures: Object.freeze([...placedStructures]),
        surroundings: Object.freeze([...value.surroundings]),
    });
}
/** Decode the exact legacy or current wire shape; present malformed data fails closed. */
export function normalizeDungeonProgress(value, plan) {
    if (!record(value) || !exactIdentity(value))
        return undefined;
    const wire = value;
    const fields = Object.keys(value).sort().join(",");
    if (fields !== LEGACY_FIELDS && fields !== CURRENT_FIELDS)
        return undefined;
    const structures = new Set(plan.structureIndices);
    const surroundings = new Set(plan.surroundingIndices);
    // Legacy records predate the canonical sorted-set boundary. Normalize their
    // completed structure list by sorting a copy, while still rejecting duplicates,
    // wrong types, and out-of-plan values. Current records remain exact/canonical.
    const normalizedStructures = fields === LEGACY_FIELDS
        ? [...wire.structures].sort((a, b) => a - b)
        : wire.structures;
    if (!validArray(normalizedStructures, structures) ||
        !validArray(wire.surroundings, surroundings))
        return undefined;
    if (normalizedStructures.some((index) => surroundings.has(index)))
        return undefined;
    const placed = wire.placedStructures === undefined
        ? [...normalizedStructures]
        : wire.placedStructures;
    if (!validArray(placed, structures) ||
        normalizedStructures.some((index) => !placed.includes(index)))
        return undefined;
    return canonical({ ...wire, structures: normalizedStructures }, placed);
}
/** Validate only canonical current values accepted for new writes. */
export function validateDungeonProgress(value, plan) {
    if (!record(value) ||
        !exactIdentity(value) ||
        !exactFields(value, CURRENT_FIELDS))
        return false;
    const normalized = normalizeDungeonProgress(value, plan);
    return !!normalized && JSON.stringify(normalized) === JSON.stringify(value);
}
export function appendDungeonPlacement(value, localIndex, plan) {
    if (!validateDungeonProgress(value, plan) ||
        !plan.structureIndices.includes(localIndex) ||
        value.placedStructures.includes(localIndex))
        return undefined;
    return canonical(value, [...value.placedStructures, localIndex].sort((a, b) => a - b));
}
export function appendDungeonPostprocess(value, localIndex, plan) {
    if (!validateDungeonProgress(value, plan) ||
        !value.placedStructures.includes(localIndex) ||
        value.structures.includes(localIndex) ||
        !plan.structureIndices.includes(localIndex))
        return undefined;
    return canonical({
        ...value,
        structures: [...value.structures, localIndex].sort((a, b) => a - b),
    }, value.placedStructures);
}
/** Compatibility append for surrounding callers; structure callers should use phase helpers. */
export function appendDungeonProgress(value, operation, plan) {
    if (operation.kind === "surrounding") {
        if (!validateDungeonProgress(value, plan) ||
            !plan.surroundingIndices.includes(operation.localIndex) ||
            value.surroundings.includes(operation.localIndex))
            return undefined;
        return canonical({
            ...value,
            surroundings: [...value.surroundings, operation.localIndex].sort((a, b) => a - b),
        }, value.placedStructures);
    }
    // Legacy executor compatibility: this atomic helper records both phases. Unit B splits them.
    const placed = appendDungeonPlacement(value, operation.localIndex, plan);
    return placed
        ? appendDungeonPostprocess(placed, operation.localIndex, plan)
        : appendDungeonPostprocess(value, operation.localIndex, plan);
}
export function isDungeonPlanComplete(value, plan) {
    return (validateDungeonProgress(value, plan) &&
        value.structures.length === plan.structureIndices.length &&
        value.surroundings.length === plan.surroundingIndices.length &&
        value.structures.every((index, i) => index === plan.structureIndices[i]) &&
        value.surroundings.every((index, i) => index === plan.surroundingIndices[i]));
}
export function buildDungeonGenerationPlan(factory, variant) {
    const structures = [], surroundings = [];
    for (let localIndex = 0; localIndex < 81; localIndex++) {
        if (factory.membership(variant, localIndex).footprint)
            structures.push(localIndex);
        else
            surroundings.push(localIndex);
    }
    return Object.freeze({
        structureIndices: Object.freeze(structures),
        surroundingIndices: Object.freeze(surroundings),
    });
}
export function createDungeonProgress(plan) {
    void plan;
    return Object.freeze({
        structures: Object.freeze([]),
        placedStructures: Object.freeze([]),
        surroundings: Object.freeze([]),
    });
}
/*
 * World mutation and checkpoint persistence are not atomic: an unconfirmed
 * placement remains at-least-once and may replay on retry.
 * Rollout is forward-only: deploy this reader before eleven-field writers;
 * never blindly revert after new records exist.
 */
