import { appendDungeonPlacement, appendDungeonPostprocess, appendDungeonProgress, buildDungeonGenerationPlan, createDungeonProgress, isDungeonPlanComplete, } from "./DungeonGenerationPlan";
import { DUNGEON_VARIANT_FACTORY } from "./Foorprint";
const BEDROCK_Y = -63;
const OUTCOME_FINALIZATION_POLL_ATTEMPTS = 4;
export function createBedrockStructurePlacementAdapter(manager) {
    return {
        placeStructure: (pieceId, dimension, location) => manager.place(pieceId, dimension, location),
    };
}
function planFor(variant) {
    return buildDungeonGenerationPlan(DUNGEON_VARIANT_FACTORY, variant);
}
function progressFor(reservation, plan) {
    return {
        reservationId: reservation.reservationId,
        revision: reservation.revision,
        seedDigest: reservation.seedDigest,
        plot: reservation.plot,
        variantId: reservation.variant.id,
        variantSize: reservation.variant.size,
        variantTier: reservation.variant.finalTier,
        variantConfigVersion: reservation.variant.configVersion,
        ...createDungeonProgress(plan),
    };
}
export async function executeDungeonOperation(request, adapters) {
    const variant = DUNGEON_VARIANT_FACTORY.resolve(request.reservation.variant.id, request.reservation.variant.size, request.reservation.variant.finalTier, request.reservation.variant.configVersion);
    if (!variant ||
        !Number.isInteger(request.localIndex) ||
        request.localIndex < 0 ||
        request.localIndex >= 81 ||
        !adapters.isLive(request.reservation))
        return "failed";
    const membership = DUNGEON_VARIANT_FACTORY.membership(variant, request.localIndex);
    const plan = planFor(variant);
    const raw = adapters.readProgress(request.reservation, plan);
    if (raw && "state" in raw && raw.state === "malformed")
        return "failed";
    const current = raw && "state" in raw && raw.state === "present"
        ? raw.progress
        : raw && !("state" in raw)
            ? raw
            : progressFor(request.reservation, plan);
    const operation = {
        kind: membership.footprint ? "structure" : "surrounding",
        localIndex: request.localIndex,
    };
    const persist = (next) => {
        if (!adapters.isLive(request.reservation))
            return "failed";
        try {
            if (!adapters.saveProgress(request.reservation, next, plan))
                return "failed";
        }
        catch {
            return "failed";
        }
        if (!adapters.isLive(request.reservation))
            return "failed";
        if (isDungeonPlanComplete(next, plan) && adapters.completeGeneration) {
            try {
                if (!adapters.completeGeneration(request.reservation))
                    return "failed";
            }
            catch {
                return "failed";
            }
        }
        return "completed";
    };
    const completed = operation.kind === "structure" ? current.structures : current.surroundings;
    if (completed.includes(request.localIndex)) {
        if (isDungeonPlanComplete(current, plan) &&
            adapters.completeGeneration &&
            !(adapters.isGenerationComplete?.(request.reservation) ?? false)) {
            if (!adapters.isLive(request.reservation))
                return "failed";
            try {
                if (!adapters.completeGeneration(request.reservation))
                    return "failed";
            }
            catch {
                return "failed";
            }
            return "completed";
        }
        return "skipped";
    }
    const chunk = {
        chunkX: request.reservation.plot.plotX * 9 + (request.localIndex % 9),
        chunkZ: request.reservation.plot.plotZ * 9 + Math.floor(request.localIndex / 9),
    };
    if (membership.footprint) {
        const structureId = membership.structureId;
        if (!structureId || !adapters.isLive(request.reservation))
            return "failed";
        const location = {
            x: chunk.chunkX * 16,
            y: BEDROCK_Y,
            z: chunk.chunkZ * 16,
        };
        let durable = current;
        if (!current.placedStructures.includes(request.localIndex)) {
            try {
                adapters.placeStructure(membership.structureId, request.dimension, location);
            }
            catch {
                return "failed";
            }
            if (!adapters.isLive(request.reservation))
                return "failed";
            const placement = appendDungeonPlacement(current, request.localIndex, plan);
            if (!placement || persist(placement) !== "completed")
                return "failed";
            durable = placement;
        }
        const finishPostprocess = () => {
            if (!adapters.postprocessStructure)
                return Promise.resolve("ok");
            return new Promise((resolve) => {
                let settled = false;
                const finish = (result) => {
                    if (settled)
                        return;
                    settled = true;
                    resolve(result === "ok"
                        ? "ok"
                        : result === "deferred"
                            ? "deferred"
                            : "failed");
                };
                try {
                    const result = adapters.postprocessStructure?.(structureId, request.dimension, location, {
                        seedDigest: request.reservation.seedDigest,
                        reservationId: request.reservation.reservationId,
                        revision: request.reservation.revision,
                        localIndex: request.localIndex,
                    }, () => adapters.isLive(request.reservation), finish, {
                        variantId: variant.id,
                        finalTier: variant.finalTier,
                        quotaMin: variant.quotaMin,
                        quotaMax: variant.quotaMax,
                        reservationLocation: {
                            x: location.x -
                                ((request.localIndex % 9) -
                                    Math.floor((9 - variant.size) / 2)) *
                                    16,
                            y: location.y,
                            z: location.z -
                                (Math.floor(request.localIndex / 9) -
                                    Math.floor((9 - variant.size) / 2)) *
                                    16,
                        },
                    });
                    if (result !== "ok" && !settled)
                        finish(result ?? "failed");
                }
                catch {
                    finish("failed");
                }
            });
        };
        const result = await finishPostprocess();
        if (result !== "ok" || !adapters.isLive(request.reservation))
            return result === "deferred" ? "deferred" : "failed";
        const completedProgress = appendDungeonPostprocess(durable, request.localIndex, plan);
        return completedProgress ? persist(completedProgress) : "failed";
    }
    else {
        if (!adapters.isLive(request.reservation))
            return "failed";
        const existing = adapters.readOutcome?.(request.reservation, chunk);
        if (existing === "dungeon_ocean" || existing === "wilderness_islet") {
            const reconciled = appendDungeonProgress(current, operation, plan);
            return reconciled ? persist(reconciled) : "failed";
        }
        return new Promise((resolve) => {
            let settled = false;
            const finalizeOutcome = async (outcome) => {
                for (let attempt = 0; attempt < OUTCOME_FINALIZATION_POLL_ATTEMPTS; attempt++) {
                    if (adapters.deferOutcomePoll)
                        await adapters.deferOutcomePoll();
                    if (!adapters.isLive(request.reservation))
                        return "failed";
                    const before = adapters.readOutcome?.(request.reservation, chunk);
                    if (before === outcome)
                        return "completed";
                    if (before === "dungeon_ocean" || before === "wilderness_islet")
                        return "failed";
                    const wrote = await adapters.writeOutcome(request.reservation, chunk, outcome);
                    if (!adapters.isLive(request.reservation))
                        return "failed";
                    if (wrote === "deferred")
                        return "deferred";
                    if (wrote === "failed")
                        return "failed";
                    if (!adapters.readOutcome) {
                        if (wrote === true || wrote === "ok")
                            return "completed";
                        continue;
                    }
                    const after = adapters.readOutcome(request.reservation, chunk);
                    if (after === outcome)
                        return "completed";
                    if (after === "dungeon_ocean" || after === "wilderness_islet")
                        return "failed";
                }
                return "failed";
            };
            const finish = async (result, outcome) => {
                if (settled)
                    return;
                settled = true;
                if (result !== "ok" || !adapters.isLive(request.reservation))
                    return resolve(result === "deferred" ? "deferred" : "failed");
                try {
                    const finalized = await finalizeOutcome(outcome);
                    if (finalized !== "completed")
                        return resolve(finalized);
                    if (!adapters.isLive(request.reservation))
                        return resolve("failed");
                    const next = appendDungeonProgress(current, operation, plan);
                    resolve(next ? persist(next) : "failed");
                }
                catch {
                    resolve("failed");
                }
            };
            try {
                const result = adapters.generateSurrounding(chunk, {
                    seedDigest: request.reservation.seedDigest,
                    reservationId: request.reservation.reservationId,
                    revision: request.reservation.revision,
                    localIndex: request.localIndex,
                }, () => adapters.isLive(request.reservation), finish);
                if (result !== "ok" && !settled) {
                    settled = true;
                    resolve(result === "deferred" ? "deferred" : "failed");
                }
            }
            catch {
                settled = true;
                resolve("failed");
            }
        });
    }
}
