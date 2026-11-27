import { DUNGEON_VARIANT_FACTORY, } from "../TerrainGenerate/Foorprint";
import { SENTINEL_BLOCK_ID } from "./SentinelContext";
function exact(values, expected) {
    if (!Array.isArray(values) || values.length !== expected.length)
        return false;
    const wanted = new Set(expected), seen = new Set();
    for (const value of values) {
        if (!Number.isInteger(value) || !wanted.has(value) || seen.has(value))
            return false;
        seen.add(value);
    }
    return seen.size === wanted.size;
}
function identityMatches(progress, reservation) {
    return (progress.reservationId === reservation.reservationId &&
        progress.revision === reservation.revision &&
        progress.seedDigest === reservation.seedDigest &&
        progress.plot.plotX === reservation.plot.plotX &&
        progress.plot.plotZ === reservation.plot.plotZ &&
        progress.variantId === reservation.variant.id &&
        progress.variantSize === reservation.variant.size &&
        progress.variantTier === reservation.variant.finalTier &&
        progress.variantConfigVersion === reservation.variant.configVersion);
}
export function buildDungeonFinalizationPlan(snapshot, factory = DUNGEON_VARIANT_FACTORY) {
    const r = snapshot.reservation;
    if (snapshot.state !== "dungeon" ||
        !snapshot.canMutate ||
        r.schemaVersion !== 2 ||
        r.definitionId !== "launch-dungeon-square-v1" ||
        r.generation.state !== "complete")
        return { ok: false, code: "NOT_READY" };
    const variant = factory.resolve(r.variant.id, r.variant.size, r.variant.finalTier, r.variant.configVersion);
    if (!variant ||
        r.configVersion !== r.variant.configVersion ||
        r.footprint.width !== variant.size ||
        r.footprint.height !== variant.size ||
        r.footprint.anchor.dx !== variant.offset ||
        r.footprint.anchor.dz !== variant.offset)
        return { ok: false, code: "INVALID_VARIANT" };
    const footprint = [], coordinates = [];
    for (let i = 0; i < 81; i++)
        if (factory.membership(variant, i).footprint) {
            footprint.push(i);
            coordinates.push({
                chunkX: snapshot.plot.plotX * 9 + (i % 9),
                chunkZ: snapshot.plot.plotZ * 9 + Math.floor(i / 9),
            });
        }
    const surrounding = Array.from({ length: 81 }, (_, i) => i).filter((i) => !footprint.includes(i));
    if (!snapshot.progress ||
        !identityMatches(snapshot.progress, r) ||
        !exact(snapshot.progress.structures, footprint) ||
        !exact(snapshot.progress.surroundings, surrounding))
        return { ok: false, code: "INCOMPLETE_PROGRESS" };
    return {
        ok: true,
        value: {
            reservationId: r.reservationId,
            revision: r.revision,
            tier: variant.finalTier,
            coordinates,
        },
    };
}
export function sameDungeonPlan(a, b) {
    return (a.reservationId === b.reservationId &&
        a.revision === b.revision &&
        a.tier === b.tier &&
        a.coordinates.length === b.coordinates.length &&
        a.coordinates.every((c, i) => c.chunkX === b.coordinates[i].chunkX &&
            c.chunkZ === b.coordinates[i].chunkZ));
}
function isSentinel(value) {
    return (value !== "deferred" &&
        value.typeId === SENTINEL_BLOCK_ID &&
        typeof value.state === "string");
}
function isWritten(value, tier) {
    return isSentinel(value) && value.state === tier;
}
export function executeDungeonFinalization(plan, io) {
    const prior = new Map();
    for (const coordinate of plan.coordinates) {
        const observed = io.read(coordinate);
        if (!isSentinel(observed))
            return "deferred";
        prior.set(coordinate, observed);
    }
    const touched = [];
    for (const coordinate of plan.coordinates) {
        const previous = prior.get(coordinate);
        if (!previous)
            return "deferred";
        if (isWritten(previous, plan.tier))
            continue;
        if (!io.guard())
            return "aborted";
        try {
            if (!io.write(coordinate, plan.tier))
                throw new Error("finalization write");
            touched.push(coordinate);
            if (!isWritten(io.read(coordinate), plan.tier))
                throw new Error("finalization readback");
        }
        catch {
            for (const target of touched) {
                const previous = prior.get(target);
                if (previous && isWritten(io.read(target), plan.tier))
                    try {
                        io.restore(target, previous);
                    }
                    catch {
                        /* best effort */
                    }
            }
            return "aborted";
        }
    }
    return "complete";
}
