import { normalizeDungeonProgress, validateDungeonProgress, } from "../TerrainGenerate/DungeonGenerationPlan";
import { DUNGEON_VARIANT_FACTORY } from "../TerrainGenerate/Foorprint";
import { APPROVED_SELECTION_CONFIG, selectDungeon, TEST_ONLY_SELECTION_CONFIG, validateProductionSelectionConfig, } from "./DeterministicDungeonMap";
import { seedDigest as canonicalSeedDigest } from "./DungeonMapSeed";
import { dungeonProgressKey, issueKey, legacyOwnerKey, operationKey, playerPlotsKey, reservationKey, } from "./PlotReservationKeys";
import { decodePlotReservation, dungeonReservationIdentity, } from "./PlotReservationTypes";
function sameSchema2Identity(value, expected) {
    return (!!value &&
        value.schemaVersion === 2 &&
        value.reservationId === expected.reservationId &&
        value.revision === expected.revision &&
        value.seedDigest === expected.seedDigest &&
        value.configVersion === expected.configVersion &&
        value.plot.plotX === expected.plot.plotX &&
        value.plot.plotZ === expected.plot.plotZ &&
        value.variant.id === expected.variant.id &&
        value.variant.size === expected.variant.size &&
        value.variant.finalTier === expected.variant.finalTier &&
        value.variant.configVersion === expected.variant.configVersion);
}
function sameProgressIdentity(value, expected) {
    if (!value || typeof value !== "object")
        return false;
    const progress = value;
    return (progress.reservationId === expected.reservationId &&
        progress.revision === expected.revision &&
        progress.seedDigest === expected.seedDigest &&
        progress.plot.plotX === expected.plot.plotX &&
        progress.plot.plotZ === expected.plot.plotZ &&
        progress.variantId === expected.variant.id &&
        progress.variantSize === expected.variant.size &&
        progress.variantTier === expected.variant.finalTier &&
        progress.variantConfigVersion === expected.variant.configVersion);
}
export class PlotReservationRepository {
    constructor(db, options) {
        this.db = db;
        this.options = options;
        this.config = options.config ?? APPROVED_SELECTION_CONFIG;
        // Materialization is opt-in. A missing flag is never an enablement claim.
        const productionConfig = validateProductionSelectionConfig(this.config).ok;
        const testConfig = options.testMode === true &&
            JSON.stringify(this.config) ===
                JSON.stringify(TEST_ONLY_SELECTION_CONFIG);
        this.enabled =
            options.materializationEnabled === true &&
                (productionConfig || testConfig);
    }
    /** Read a dungeon by identity, without trusting a caller-supplied plot. */
    readDungeonRevision(reservationId) {
        for (const key of this.db.getIds("plotReservation_v1_")) {
            const decoded = decodePlotReservation(this.db.readData(key));
            if (decoded.ok &&
                decoded.value.kind === "dungeon" &&
                decoded.value.reservationId === reservationId)
                return decoded.value;
        }
        return undefined;
    }
    /**
     * Guarded synchronous replacement. The Bedrock script thread is the
     * no-yield critical section; this is not an asynchronous CAS claim.
     */
    saveDungeonRevision(expectedId, expectedRevision, next) {
        const current = this.readDungeonRevision(expectedId);
        if (!current ||
            current.revision !== expectedRevision ||
            next.reservationId !== expectedId ||
            next.revision !== expectedRevision + 1)
            return false;
        // Re-read at the write boundary. With the Bedrock script thread's no-yield
        // primitive this is the exact-current check; it is deliberately not sold as
        // an async CAS/transaction.
        const boundary = this.readDungeonRevision(expectedId);
        if (!boundary ||
            boundary.revision !== expectedRevision ||
            boundary.plot.plotX !== current.plot.plotX ||
            boundary.plot.plotZ !== current.plot.plotZ)
            return false;
        try {
            this.db.saveData(reservationKey(boundary.plot), next);
            const readback = this.readDungeonRevision(expectedId);
            return !!readback && JSON.stringify(readback) === JSON.stringify(next);
        }
        catch {
            return false;
        }
    }
    /** Tri-state read: absent initializes once; present malformed blocks fail-closed. */
    readSchema2DungeonProgressState(reservation, plan) {
        const live = this.readDungeonRevision(reservation.reservationId);
        if (!sameSchema2Identity(live, reservation))
            return { state: "malformed" };
        let raw;
        try {
            raw = this.db.readData(dungeonProgressKey(reservation.reservationId));
        }
        catch {
            return { state: "malformed" };
        }
        if (raw === undefined || raw === null)
            return { state: "absent" };
        const progress = normalizeDungeonProgress(raw, plan);
        return progress && sameProgressIdentity(progress, reservation)
            ? { state: "present", progress }
            : { state: "malformed" };
    }
    /** Read strict schema-2 operation progress for readiness consumers. */
    readSchema2DungeonProgress(reservation, plan) {
        const result = this.readSchema2DungeonProgressState(reservation, plan);
        return result.state === "present" ? result.progress : undefined;
    }
    /** CAS/readback guarded schema-2 append replacement; callers append only after mutation. */
    saveSchema2DungeonProgress(reservation, progress, plan) {
        const live = this.readDungeonRevision(reservation.reservationId);
        const effective = this.readEffective(reservation.plot);
        if (!sameSchema2Identity(live, reservation) ||
            effective.state !== "dungeon" ||
            effective.reservation.reservationId !== reservation.reservationId ||
            effective.reservation.revision !== reservation.revision ||
            !validateDungeonProgress(progress, plan) ||
            !sameProgressIdentity(progress, reservation))
            return false;
        try {
            this.db.saveData(dungeonProgressKey(reservation.reservationId), progress);
            const readback = this.db.readData(dungeonProgressKey(reservation.reservationId));
            return (validateDungeonProgress(readback, plan) &&
                sameProgressIdentity(readback, reservation) &&
                JSON.stringify(readback) === JSON.stringify(progress) &&
                sameSchema2Identity(this.readDungeonRevision(reservation.reservationId), reservation));
        }
        catch {
            return false;
        }
    }
    /** Complete schema-2 only after exhaustive progress, preserving its identity revision. */
    completeSchema2Generation(reservation) {
        const live = this.readDungeonRevision(reservation.reservationId);
        if (!sameSchema2Identity(live, reservation) ||
            reservation.generation.state === "complete")
            return false;
        const next = { ...reservation, generation: { state: "complete" } };
        try {
            this.db.saveData(reservationKey(reservation.plot), next);
            const readback = this.readDungeonRevision(reservation.reservationId);
            return (!!readback &&
                sameSchema2Identity(readback, reservation) &&
                readback.generation.state === "complete");
        }
        catch {
            return false;
        }
    }
    /** Guarded progress write; token metadata prevents replacement progress overwrite. */
    saveDungeonProgress(expectedId, expectedRevision, progress) {
        const current = this.readDungeonRevision(expectedId);
        if (!current || current.revision !== expectedRevision)
            return false;
        const boundary = this.readDungeonRevision(expectedId);
        if (!boundary || boundary.revision !== expectedRevision)
            return false;
        const value = {
            reservationId: expectedId,
            revision: expectedRevision,
            ocean: [...progress.ocean],
            leaves: [...progress.leaves],
        };
        try {
            this.db.saveData(dungeonProgressKey(expectedId), value);
            const after = this.readDungeonRevision(expectedId);
            const readback = this.db.readData(dungeonProgressKey(expectedId));
            return (!!after &&
                after.revision === expectedRevision &&
                !!readback &&
                JSON.stringify(readback) === JSON.stringify(value));
        }
        catch {
            return false;
        }
    }
    /** Exact identity/readiness snapshot; replacement or deletion returns undefined. */
    readDungeonReadiness(reservationId, expectedRevision) {
        const reservation = this.readDungeonRevision(reservationId);
        if (!reservation || reservation.revision !== expectedRevision)
            return undefined;
        const effective = this.readEffective(reservation.plot);
        if (effective.state !== "dungeon" ||
            effective.reservation.reservationId !== reservationId ||
            effective.reservation.revision !== expectedRevision ||
            reservation.schemaVersion !== 2)
            return undefined;
        const variant = DUNGEON_VARIANT_FACTORY.resolve(reservation.variant.id, reservation.variant.size, reservation.variant.finalTier, reservation.variant.configVersion);
        if (!variant)
            return undefined;
        const plan = {
            structureIndices: Array.from({ length: 81 }, (_, i) => i).filter((i) => DUNGEON_VARIANT_FACTORY.membership(variant, i).footprint),
            surroundingIndices: Array.from({ length: 81 }, (_, i) => i).filter((i) => !DUNGEON_VARIANT_FACTORY.membership(variant, i).footprint),
        };
        return {
            reservationId,
            revision: expectedRevision,
            plot: reservation.plot,
            state: "dungeon",
            canMutate: true,
            reservation,
            progress: this.readSchema2DungeonProgress(reservation, plan),
        };
    }
    /** Promote only an exact prior-token progress record after a guarded revision transition. */
    promoteDungeonProgress(reservationId, fromRevision, toRevision) {
        if (!Number.isInteger(fromRevision) ||
            fromRevision < 1 ||
            toRevision !== fromRevision + 1)
            return false;
        let raw;
        try {
            raw = this.db.readData(dungeonProgressKey(reservationId));
        }
        catch {
            return false;
        }
        if (!raw ||
            raw.reservationId !== reservationId ||
            raw.revision !== fromRevision ||
            !Array.isArray(raw.ocean) ||
            !Array.isArray(raw.leaves))
            return false;
        const current = this.readDungeonRevision(reservationId);
        if (!current || current.revision !== toRevision)
            return false;
        const value = {
            reservationId,
            revision: toRevision,
            ocean: [...raw.ocean],
            leaves: [...raw.leaves],
        };
        try {
            this.db.saveData(dungeonProgressKey(reservationId), value);
            const readback = this.db.readData(dungeonProgressKey(reservationId));
            const live = this.readDungeonRevision(reservationId);
            return (!!live &&
                live.revision === toRevision &&
                !!readback &&
                JSON.stringify(readback) === JSON.stringify(value));
        }
        catch {
            return false;
        }
    }
    readDungeonProgress(reservationId, expectedRevision) {
        const current = this.readDungeonRevision(reservationId);
        if (!current || current.revision !== expectedRevision)
            return undefined;
        const value = this.db.readData(dungeonProgressKey(reservationId));
        if (!value ||
            value.reservationId !== reservationId ||
            value.revision !== expectedRevision ||
            !Array.isArray(value.ocean) ||
            !Array.isArray(value.leaves))
            return undefined;
        return {
            ocean: [...value.ocean],
            leaves: [...value.leaves],
        };
    }
    capturePlayerDeletion(plot, ownerId) {
        const state = this.readEffective(plot);
        if (state.state !== "player" || state.reservation.ownerId !== ownerId)
            return undefined;
        return {
            plot,
            ownerId,
            reservationId: state.reservation.reservationId,
            revision: state.reservation.revision,
            operationId: state.reservation.operationId,
        };
    }
    findPlayerReservation(ownerId) {
        for (const id of this.db.getIds("plotReservation_v1_")) {
            const raw = this.read(id);
            if (raw.error)
                continue;
            const decoded = raw.present
                ? decodePlotReservation(raw.value)
                : undefined;
            if (decoded?.ok &&
                decoded.value.kind === "player" &&
                decoded.value.ownerId === ownerId) {
                const journal = this.readJournal(decoded.value.reservationId, decoded.value.operationId);
                if (journal.status === "present" && journal.valid) {
                    const effective = this.readEffective(decoded.value.plot);
                    if (effective.state === "player" &&
                        effective.reservation.reservationId ===
                            decoded.value.reservationId &&
                        effective.reservation.ownerId === ownerId &&
                        effective.reservation.operationId === decoded.value.operationId)
                        return {
                            ok: true,
                            plot: decoded.value.plot,
                            reservationId: decoded.value.reservationId,
                            revision: decoded.value.revision,
                            operationId: decoded.value.operationId,
                        };
                }
            }
        }
        return undefined;
    }
    claimPlayer(plot, request) {
        const current = this.readEffective(plot);
        if (current.state !== "free")
            return {
                ok: false,
                code: current.state === "blocked" ? current.code : "plot-occupied",
            };
        const operationId = request.operationId ??
            `player-op-${plot.plotX}-${plot.plotZ}-${this.nextOperationSuffix()}`;
        const reservationId = `${operationId}-${plot.plotX}-${plot.plotZ}`;
        const reservation = {
            schemaVersion: 1,
            kind: "player",
            reservationId,
            revision: 1,
            plot,
            ownerId: request.ownerId,
            operationId,
        };
        try {
            this.db.saveData(reservationKey(plot), reservation);
            this.db.saveData(operationKey(reservationId), {
                reservationId,
                operationId,
                state: "claimed",
            });
            const readback = this.readEffective(plot);
            if (readback.state !== "player" ||
                readback.reservation.reservationId !== reservationId) {
                this.compensatePlayerClaim({
                    plot,
                    reservationId,
                    revision: 1,
                    operationId,
                });
                return { ok: false, code: "claim-readback-failed" };
            }
            return { ok: true, plot, reservationId, revision: 1, operationId };
        }
        catch {
            // A failed journal or reservation write is removed only when its exact
            // identity is still present; uncertain state intentionally stays blocked.
            this.compensatePlayerClaim({
                plot,
                reservationId,
                revision: 1,
                operationId,
            });
            return { ok: false, code: "claim-write-failed" };
        }
    }
    advancePlayerJournal(token) {
        const read = this.read(operationKey(token.reservationId));
        if (read.error ||
            !read.present ||
            !validJournal(read.value, token.reservationId, token.operationId))
            return false;
        const prior = read.value.state;
        const expected = {
            "owner-written": "claimed",
            "index-written": "owner-written",
            complete: "index-written",
        };
        if (expected[token.state] !== prior)
            return false;
        try {
            this.db.saveData(operationKey(token.reservationId), {
                ...read.value,
                state: token.state,
            });
            const check = this.readJournal(token.reservationId, token.operationId);
            return (check.status === "present" &&
                check.valid &&
                check.value.state === token.state);
        }
        catch {
            return false;
        }
    }
    compensatePlayerClaim(token) {
        const current = this.readEffective(token.plot);
        if (current.state !== "player" ||
            current.reservation.reservationId !== token.reservationId ||
            current.reservation.revision !== token.revision ||
            current.reservation.operationId !== token.operationId)
            return false;
        const journal = this.readJournal(token.reservationId, token.operationId);
        if (journal.status === "read-failed" ||
            (journal.status === "present" && !journal.valid))
            return false;
        try {
            this.db.deleteData(reservationKey(token.plot));
            if (this.read(reservationKey(token.plot)).present)
                return false;
            if (journal.status === "present")
                this.db.deleteData(operationKey(token.reservationId));
            return true;
        }
        catch {
            return false;
        }
    }
    nextOperationSuffix() {
        return String(this.db.getIds("plotReservationOp_v1_").length + 1);
    }
    readEffective(plot) {
        const stored = this.read(reservationKey(plot));
        const ownerStored = this.read(legacyOwnerKey(plot));
        if (stored.error)
            return this.block(plot, "reservation-read-failed");
        if (ownerStored.error)
            return this.block(plot, "owner-read-failed");
        const raw = stored.value;
        // hasData distinguishes an absent key from a present null/corrupt/incomplete value.
        const decoded = stored.present ? decodePlotReservation(raw) : undefined;
        if (decoded && !decoded.ok)
            return this.block(plot, decoded.code, metadata(raw));
        if (decoded?.ok && !samePlot(decoded.value, plot))
            return this.block(plot, "partial", metadata(raw));
        if (decoded?.ok &&
            decoded.value.kind === "dungeon" &&
            decoded.value.seedDigest !== this.options.seedDigest)
            return this.block(plot, "seed-digest-mismatch", metadata(raw));
        const owner = ownerStored.value;
        if (ownerStored.present &&
            (typeof owner !== "string" || owner.length === 0))
            return this.block(plot, "malformed-owner", metadata(owner));
        if (decoded?.ok) {
            if (ownerStored.present &&
                decoded.value.kind === "player" &&
                decoded.value.ownerId !== owner)
                return this.block(plot, "owner-conflict", metadata(owner));
            if (ownerStored.present && decoded.value.kind === "dungeon")
                return this.block(plot, "dungeon-owner-conflict", metadata(owner));
            return decoded.value.kind === "player"
                ? { state: "player", reservation: decoded.value }
                : {
                    state: "dungeon",
                    reservation: decoded.value,
                };
        }
        return ownerStored.present
            ? { state: "legacy-player", ownerId: owner }
            : { state: "free" };
    }
    materializeDungeonCandidate(plot) {
        const current = this.readEffective(plot);
        if (current.state !== "free")
            return current;
        if (!this.enabled ||
            !validSeedGate(this.options.seed, this.options.seedDigest))
            return { state: "not-candidate" };
        let selection;
        try {
            selection = (this.options.selectDungeon ?? selectDungeon)(plot, this.options.seed, this.config);
        }
        catch {
            return this.block(plot, "dungeon-selection-failed");
        }
        if (!selection.candidate)
            return { state: "not-candidate" };
        const reread = this.readEffective(plot);
        if (reread.state !== "free")
            return reread;
        const variant = DUNGEON_VARIANT_FACTORY.select(this.options.seed, plot);
        if (!variant)
            return this.block(plot, "dungeon-variant-selection-failed");
        const reservation = {
            schemaVersion: 2,
            kind: "dungeon",
            reservationId: dungeonReservationIdentity({
                seedDigest: this.options.seedDigest,
                plot,
                algorithmVersion: this.config.algorithmVersion,
                configVersion: this.config.configVersion,
                variant: { id: variant.id, configVersion: this.config.configVersion },
            }),
            revision: 1,
            plot,
            algorithmVersion: this.config.algorithmVersion,
            configVersion: this.config.configVersion,
            seedDigest: this.options.seedDigest,
            definitionId: "launch-dungeon-square-v1",
            footprint: {
                width: variant.size,
                height: variant.size,
                anchor: { dx: variant.offset, dz: variant.offset },
            },
            variant: {
                id: variant.id,
                size: variant.size,
                finalTier: variant.finalTier,
                configVersion: this.config.configVersion,
            },
            generation: { state: "planned" },
        };
        try {
            this.db.saveData(reservationKey(plot), reservation);
        }
        catch {
            return this.block(plot, "claim-write-failed", metadata(reservation));
        }
        try {
            const committed = this.readEffective(plot);
            return committed.state === "dungeon" &&
                committed.reservation.reservationId === reservation.reservationId
                ? committed
                : this.block(plot, "claim-readback", metadata(reservation));
        }
        catch {
            return this.block(plot, "claim-readback-failed", metadata(reservation));
        }
    }
    diagnostics(plot) {
        try {
            const read = this.read(issueKey(plot));
            return read.present && Array.isArray(read.value)
                ? read.value.filter(isSafeDiagnostic).slice(-8)
                : [];
        }
        catch {
            return [];
        }
    }
    reconcile(budget, cursor = 0) {
        const ids = [
            ...this.db.getIds("plotReservation_v1_"),
            ...this.db.getIds("plotOwner_"),
        ].sort();
        const plots = [
            ...new Map(ids
                .map(parsePlotId)
                .filter((p) => !!p)
                .map((p) => [plotId(p), p])).values(),
        ].sort((a, b) => plotId(a).localeCompare(plotId(b)));
        let processed = 0, repaired = 0, blocked = 0;
        for (let i = Math.max(0, cursor); i < plots.length && processed < Math.max(0, budget); i++, processed++) {
            const plot = plots[i], state = this.readEffective(plot);
            if (state.state === "legacy-player") {
                const reservation = {
                    schemaVersion: 1,
                    kind: "player",
                    reservationId: `legacy-${state.ownerId}-${plot.plotX}-${plot.plotZ}`,
                    revision: 1,
                    plot,
                    ownerId: state.ownerId,
                    operationId: "legacy-migration",
                };
                try {
                    this.db.saveData(reservationKey(plot), reservation);
                    const check = this.readEffective(plot);
                    if (check.state === "player")
                        repaired++;
                    else
                        blocked++;
                }
                catch {
                    blocked++;
                }
            }
            else if (state.state === "player") {
                const journal = this.readJournal(state.reservation.reservationId, state.reservation.operationId);
                if (journal.status === "read-failed") {
                    this.block(plot, "journal-read-failed");
                    blocked++;
                    continue;
                }
                if (journal.status === "present" && !journal.valid) {
                    this.block(plot, "unsupported-journal", metadata(journal.value));
                    blocked++;
                    continue;
                }
                if (!this.repairOwnerAndIndex(state.reservation.ownerId, plot))
                    blocked++;
                else
                    repaired++;
            }
            else if (state.state === "blocked")
                blocked++;
        }
        const nextCursor = plots.length > 0 && cursor + processed >= plots.length
            ? 0
            : cursor + processed;
        return { processed, cursor: nextCursor, repaired, blocked };
    }
    readJournal(reservationId, operationId) {
        const read = this.read(operationKey(reservationId));
        if (read.error)
            return { status: "read-failed" };
        if (!read.present)
            return { status: "absent" };
        return {
            status: "present",
            value: read.value,
            valid: validJournal(read.value, reservationId, operationId),
        };
    }
    repairOwnerAndIndex(ownerId, plot) {
        try {
            const key = legacyOwnerKey(plot), owner = this.read(key);
            if (owner.error || (owner.present && owner.value !== ownerId))
                return false;
            if (!owner.present) {
                this.db.saveData(key, ownerId);
                const written = this.read(key);
                if (written.error || !written.present || written.value !== ownerId)
                    return false;
            }
            // Deliberately do not compensate an owner when index repair fails: the owner is occupied evidence.
            return this.repairIndex(ownerId, plot);
        }
        catch {
            return false;
        }
    }
    repairIndex(ownerId, plot) {
        try {
            const key = playerPlotsKey(ownerId), current = this.read(key);
            if (current.error)
                return false;
            const plots = current.present ? current.value : [];
            if (current.present &&
                (!Array.isArray(plots) || plots.some((p) => !isPlot(p))))
                return false;
            const existing = current.present ? plots : [];
            const dedup = [
                ...new Map([...existing, plot].map((p) => [plotId(p), p])).values(),
            ];
            if (!current.present ||
                JSON.stringify(dedup) !== JSON.stringify(existing)) {
                this.db.saveData(key, dedup);
                const written = this.read(key);
                if (written.error ||
                    !written.present ||
                    !Array.isArray(written.value) ||
                    JSON.stringify(written.value) !== JSON.stringify(dedup))
                    return false;
            }
            return true;
        }
        catch {
            return false;
        }
    }
    read(key) {
        try {
            // Presence is sampled on both sides of the value read. A mutation between hasData/readData is retryable/blocked, never absent.
            const before = this.db.hasData(key);
            const value = this.db.readData(key);
            const after = this.db.hasData(key);
            if (before !== after)
                return { present: true, error: true };
            return { present: before, value };
        }
        catch {
            return { present: true, error: true };
        }
    }
    block(plot, code, raw) {
        try {
            const prior = this.diagnostics(plot);
            if (!prior.some((x) => isSafeDiagnostic(x) && x.code === code))
                this.db.saveData(issueKey(plot), [
                    ...prior,
                    { code, plot: { plotX: plot.plotX, plotZ: plot.plotZ } },
                ].slice(-8));
        }
        catch {
            /* diagnostics are best effort */
        }
        return { state: "blocked", code, raw };
    }
}
function samePlot(value, plot) {
    return value.plot.plotX === plot.plotX && value.plot.plotZ === plot.plotZ;
}
function parsePlotId(id) {
    const m = /(?:_|^)(-?\d+)_(-?\d+)$/.exec(id);
    return m ? { plotX: Number(m[1]), plotZ: Number(m[2]) } : undefined;
}
function plotId(p) {
    return `${p.plotX},${p.plotZ}`;
}
function isPlot(v) {
    return (!!v &&
        typeof v === "object" &&
        Number.isInteger(v.plotX) &&
        Number.isInteger(v.plotZ));
}
function metadata(raw) {
    if (raw === null)
        return { rawType: "null" };
    if (Array.isArray(raw))
        return { rawType: "array", length: raw.length };
    if (typeof raw === "object")
        return { rawType: "object", keys: Object.keys(raw).slice(0, 16) };
    return { rawType: typeof raw };
}
function isSafeDiagnostic(v) {
    return (!!v &&
        typeof v === "object" &&
        typeof v.code === "string");
}
function validJournal(v, reservationId, operationId) {
    if (!v || typeof v !== "object" || Array.isArray(v))
        return false;
    const record = v;
    const fields = Object.keys(record).sort();
    return (fields.length === 3 &&
        fields.join(",") === "operationId,reservationId,state" &&
        record.reservationId === reservationId &&
        record.operationId === operationId &&
        typeof record.state === "string" &&
        ["claimed", "owner-written", "index-written", "complete"].includes(record.state));
}
function validSeedGate(seed, digest) {
    return (/^[A-Za-z0-9_-]{43}$/.test(seed) && digest === canonicalSeedDigest(seed));
}
