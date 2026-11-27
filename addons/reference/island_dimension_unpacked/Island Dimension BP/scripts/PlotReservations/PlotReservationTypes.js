import { DUNGEON_VARIANT_FACTORY, } from "../TerrainGenerate/Foorprint";
const sizes = new Set([2, 4, 6, 7]);
const playerFields = [
    "schemaVersion",
    "kind",
    "reservationId",
    "revision",
    "plot",
    "ownerId",
    "operationId",
];
const dungeonV1Fields = [
    "schemaVersion",
    "kind",
    "reservationId",
    "revision",
    "plot",
    "algorithmVersion",
    "configVersion",
    "seedDigest",
    "definitionId",
    "footprint",
    "selection",
    "generation",
];
const dungeonV2Fields = [
    "schemaVersion",
    "kind",
    "reservationId",
    "revision",
    "plot",
    "algorithmVersion",
    "configVersion",
    "seedDigest",
    "definitionId",
    "footprint",
    "variant",
    "generation",
];
export function decodePlotReservation(input) {
    if (!isRecord(input))
        return fail("malformed", "reservation must be an object");
    if (input.schemaVersion !== 1 && input.schemaVersion !== 2)
        return fail("unsupported", "unsupported schema version");
    if (input.kind !== "player" && input.kind !== "dungeon")
        return fail("malformed", "unknown reservation kind");
    if (input.schemaVersion === 2 && input.kind === "player")
        return fail("unsupported", "player schema 2 is unsupported");
    const fields = input.kind === "player"
        ? playerFields
        : input.schemaVersion === 1
            ? dungeonV1Fields
            : dungeonV2Fields;
    if (!hasExactFields(input, fields))
        return fail("malformed", "missing or extra reservation field");
    if (!validCommon(input))
        return fail("malformed", "invalid reservation identity, revision, or plot");
    if (input.kind === "player") {
        if (!nonEmptyString(input.ownerId) || !nonEmptyString(input.operationId))
            return fail("malformed", "invalid player fields");
        return { ok: true, value: input };
    }
    if (!nonEmptyString(input.algorithmVersion) ||
        !nonEmptyString(input.configVersion) ||
        !nonEmptyString(input.seedDigest))
        return fail("malformed", "invalid dungeon metadata");
    if (input.schemaVersion === 1) {
        if (input.definitionId !== "proof-leaves-v1" ||
            !validFootprint(input.footprint) ||
            !validSelection(input.selection) ||
            !validGeneration(input.generation))
            return fail("malformed", "invalid legacy dungeon plan");
        return { ok: true, value: input };
    }
    if (input.definitionId !== "launch-dungeon-square-v1" ||
        !validV2Footprint(input.footprint) ||
        !validVariant(input.variant, input.configVersion) ||
        !validGeneration(input.generation))
        return fail("malformed", "invalid schema 2 dungeon plan");
    const variant = input.variant;
    if (!DUNGEON_VARIANT_FACTORY.resolve(variant.id, variant.size, variant.finalTier, variant.configVersion) ||
        input.reservationId !==
            dungeonReservationIdentity(input))
        return fail("unsupported", "unknown or stale dungeon variant identity");
    return { ok: true, value: input };
}
export function dungeonReservationIdentity(value) {
    return `dungeon-${value.seedDigest}-${value.plot.plotX}-${value.plot.plotZ}-${value.algorithmVersion}-${value.configVersion}-${value.variant.id}-${value.variant.configVersion}`;
}
function validCommon(value) {
    return (nonEmptyString(value.reservationId) &&
        isPositiveInteger(value.revision) &&
        validPlot(value.plot));
}
function validPlot(value) {
    return (isRecord(value) &&
        hasExactFields(value, ["plotX", "plotZ"]) &&
        isInteger(value.plotX) &&
        isInteger(value.plotZ));
}
function validFootprint(value) {
    if (!isRecord(value) ||
        !hasExactFields(value, ["width", "height", "anchor"]) ||
        value.width !== value.height ||
        !sizes.has(value.width))
        return false;
    if (!isRecord(value.anchor) ||
        !hasExactFields(value.anchor, ["dx", "dz"]) ||
        !isInteger(value.anchor.dx) ||
        !isInteger(value.anchor.dz))
        return false;
    return (value.anchor.dx >= 0 &&
        value.anchor.anchorless === undefined &&
        value.anchor.dz >= 0 &&
        value.anchor.dx + value.width <= 9 &&
        value.anchor.dz + value.height <= 9);
}
function validV2Footprint(value) {
    if (!isRecord(value) || !hasExactFields(value, ["width", "height", "anchor"]))
        return false;
    if (!isInteger(value.width) ||
        value.width !== value.height ||
        value.width < 2 ||
        value.width > 7)
        return false;
    if (!isRecord(value.anchor) || !hasExactFields(value.anchor, ["dx", "dz"]))
        return false;
    if (!isInteger(value.anchor.dx) || !isInteger(value.anchor.dz))
        return false;
    const offset = Math.floor((9 - value.width) / 2);
    return value.anchor.dx === offset && value.anchor.dz === offset;
}
function validVariant(value, configVersion) {
    return (isRecord(value) &&
        hasExactFields(value, ["id", "size", "finalTier", "configVersion"]) &&
        nonEmptyString(value.id) &&
        isInteger(value.size) &&
        value.size >= 2 &&
        value.size <= 7 &&
        TIERS.has(value.finalTier) &&
        value.configVersion === configVersion);
}
const TIERS = new Set([
    "dungeon_1",
    "dungeon_2",
    "dungeon_3",
]);
function validSelection(value) {
    return (isRecord(value) &&
        hasExactFields(value, ["candidateSample", "tierSample"]) &&
        isFiniteNumber(value.candidateSample) &&
        isFiniteNumber(value.tierSample) &&
        value.candidateSample >= 0 &&
        value.candidateSample < 1 &&
        value.tierSample >= 0 &&
        value.tierSample < 1);
}
function validGeneration(value) {
    if (!isRecord(value) || typeof value.state !== "string")
        return false;
    if (value.state === "planned")
        return hasExactFields(value, ["state"]);
    if (value.state === "in-progress")
        return (hasExactFields(value, ["state", "attempt"]) &&
            isPositiveInteger(value.attempt));
    if (value.state === "complete")
        return (hasExactFields(value, value.completedAtTick === undefined
            ? ["state"]
            : ["state", "completedAtTick"]) &&
            (value.completedAtTick === undefined ||
                isNonNegativeInteger(value.completedAtTick)));
    if (value.state === "failed")
        return (hasExactFields(value, ["state", "attempt", "code", "retryable"]) &&
            isPositiveInteger(value.attempt) &&
            nonEmptyString(value.code) &&
            typeof value.retryable === "boolean");
    return false;
}
function hasExactFields(value, fields) {
    const keys = Object.keys(value).sort();
    return (keys.length === fields.length &&
        fields.every((field) => keys.includes(field)));
}
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function nonEmptyString(value) {
    return typeof value === "string" && value.length > 0;
}
function isFiniteNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
}
function isInteger(value) {
    return isFiniteNumber(value) && Number.isInteger(value);
}
function isPositiveInteger(value) {
    return isInteger(value) && value >= 1;
}
function isNonNegativeInteger(value) {
    return isInteger(value) && value >= 0;
}
function fail(code, message) {
    return { ok: false, code, message };
}
