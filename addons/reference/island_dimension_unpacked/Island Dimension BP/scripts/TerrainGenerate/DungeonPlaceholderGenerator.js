import { chunkFromLocal, toPlotLocal, } from "../WorldGrid/PlotCoordinates";
export const PLACEHOLDER_LEAF_Y = 64;
export function claimDiagnosticKey(keys, key) {
    if (keys.has(key))
        return false;
    keys.add(key);
    return true;
}
const sameToken = (a, b) => a.reservationId === b.reservationId && a.revision === b.revision;
const unique = (xs) => [...new Set(xs)];
/** Bounded, ephemeral scheduling for exact caller requests. */
export class DungeonPlaceholderGenerator {
    constructor(reader, storage, world, options = {}) {
        this.reader = reader;
        this.storage = storage;
        this.world = world;
        this.jobs = new Map();
        this.completedCallbacks = new Set();
        this.confirmedLeafKeys = new Set();
        this.targetDiagnosticKeys = new Set();
        this.inFlight = new Set();
        this.schema2Locks = new Set();
        this.schema2Failures = new Map();
        this.progressCache = new Map();
        this.roundRobin = 0;
        this.cap = Math.min(32, Math.max(1, options.queueCap ?? 32));
        this.retryCap = Math.max(1, options.retryCap ?? 3);
        this.diagnostic = options.diagnostic;
        this.onComplete = options.onComplete;
        this.schema2Operation = options.schema2Operation;
    }
    request(request, currentPlayerChunks = []) {
        const job = request.job;
        if (job.schemaVersion === 2) {
            if (!this.schema2Operation)
                return false;
        }
        else if (!this.validRequest(request) || !this.live(job))
            return false;
        if (job.generation.state === "complete" &&
            job.schemaVersion === 1 &&
            !this.footprintIndices(job).includes(request.localIndex))
            return false;
        const key = this.key(request);
        if (job.schemaVersion === 2 &&
            (this.schema2Failures.get(key) ?? 0) >= this.retryCap)
            return false;
        if (job.schemaVersion === 2 && this.inFlight.has(key))
            return true;
        const old = this.jobs.get(key);
        if (old) {
            if (job.revision > old.job.revision)
                this.jobs.set(key, request);
            return true;
        }
        const admissionCap = job.schemaVersion === 2 ? 81 : this.cap;
        if (this.jobs.size >= admissionCap) {
            const newDistance = this.distanceToNearestPlayer(request, currentPlayerChunks);
            let farthest;
            for (const [queuedKey, queued] of this.jobs) {
                const distance = this.distanceToNearestPlayer(queued, currentPlayerChunks);
                // Map insertion order is the stable tie choice: older equal-distance
                // work yields first, while strict comparison preserves equal priorities.
                if (!farthest || distance > farthest.distance)
                    farthest = { key: queuedKey, distance };
            }
            if (!farthest || newDistance >= farthest.distance)
                return false;
            this.jobs.delete(farthest.key);
        }
        this.jobs.set(key, request);
        return true;
    }
    queued() {
        return this.jobs.size;
    }
    tick(playerChunks = [], mutationBudget = 1) {
        const budget = Math.max(0, Math.floor(mutationBudget));
        let mutations = 0;
        while (mutations < budget && this.jobs.size > 0) {
            const entries = [...this.jobs.entries()];
            const start = this.roundRobin % entries.length;
            const ranked = entries
                .map(([key, request], index) => ({
                key,
                request,
                index,
                distance: this.distanceToNearestPlayer(request, playerChunks),
                rank: (index - start + entries.length) % entries.length,
            }))
                .sort((a, b) => a.distance - b.distance || a.rank - b.rank);
            let progressed = false;
            for (const candidate of ranked) {
                const { key, request, index } = candidate;
                if (!this.live(request.job)) {
                    this.drop(key, "STALE_OPERATION_DROP");
                    progressed = true;
                    continue;
                }
                if (request.job.schemaVersion === 2 &&
                    this.schema2Locks.has(this.schema2ReservationKey(request.job))) {
                    this.roundRobin = (index + 1) % entries.length;
                    continue;
                }
                this.roundRobin = (index + 1) % entries.length;
                const result = this.process(key, request);
                mutations += result;
                progressed = true;
                break;
            }
            if (!progressed)
                break;
        }
        return mutations;
    }
    distanceToNearestPlayer(request, playerChunks) {
        if (!playerChunks.length)
            return Number.POSITIVE_INFINITY;
        return Math.min(...playerChunks.map((player) => {
            const dx = request.chunk.chunkX - player.chunkX;
            const dz = request.chunk.chunkZ - player.chunkZ;
            return dx * dx + dz * dz;
        }));
    }
    process(key, request) {
        let job = request.job;
        const schema2Operation = this.schema2Operation;
        if (job.schemaVersion === 2 && schema2Operation) {
            const reservationKey = this.schema2ReservationKey(job);
            this.jobs.delete(key);
            this.inFlight.add(key);
            this.schema2Locks.add(reservationKey);
            void (async () => {
                try {
                    let result;
                    try {
                        result = await schema2Operation(job, request.localIndex, request.chunk);
                    }
                    catch {
                        result = "failed";
                    }
                    if (result === "completed" || result === "skipped") {
                        this.schema2Failures.delete(key);
                        return;
                    }
                    if (result === "deferred") {
                        this.diagnostic?.(`SCHEMA2_DEFERRED_UNLOADED revision=${job.revision} local=${request.localIndex}`, job.reservationId);
                        return;
                    }
                    const failures = (this.schema2Failures.get(key) ?? 0) + 1;
                    this.schema2Failures.set(key, failures);
                    if (failures === this.retryCap) {
                        this.diagnostic?.(`SCHEMA2_RETRY_CAP revision=${job.revision} local=${request.localIndex}`, job.reservationId);
                        return;
                    }
                    if (failures < this.retryCap && this.live(job))
                        this.jobs.set(key, request);
                }
                finally {
                    this.inFlight.delete(key);
                    this.schema2Locks.delete(reservationKey);
                }
            })();
            return 1;
        }
        if (job.schemaVersion === 2) {
            this.drop(key, "SCHEMA2_ROUTING_UNWIRED");
            return 0;
        }
        if (job.generation.state === "failed" &&
            job.generation.retryable &&
            job.generation.attempt >= this.retryCap) {
            this.fail(job, "RETRY_CAP", false);
            this.drop(key);
            return 0;
        }
        const progress = this.validProgress(job);
        if (!progress) {
            if (job.generation.state === "complete") {
                this.jobs.set(key, request);
                return 1;
            }
            this.fail(job, "CORRUPT_PROGRESS", false);
            this.drop(key);
            return 0;
        }
        const i = request.localIndex;
        const footprint = this.footprintIndices(job).includes(i);
        const confirmed = this.confirmedLeafKeys.has(this.key(request));
        const phase = !progress.ocean.includes(i)
            ? "ocean"
            : footprint && !confirmed
                ? "leaf"
                : undefined;
        this.emitTargetDiagnostic(key, job, i, footprint, phase ?? "done");
        if (!phase) {
            // This exact target is already materialized, but the reservation may still
            // have other targets pending. It must not remain queued: tick() counts
            // mutation attempts, so a zero-result job would otherwise spin forever.
            const retained = this.finishIfComplete(key, job, progress);
            if (!retained)
                this.drop(key);
            return 1;
        }
        const repair = phase === "leaf" &&
            (job.generation.state === "complete" || progress.leaves.includes(i));
        const result = phase === "leaf"
            ? this.world.leaf(request.chunk, () => !!this.live(job), {
                job,
                localIndex: request.localIndex,
            })
            : this.world.ocean(request.chunk, () => !!this.live(job));
        if (result === "deferred") {
            // Availability is ephemeral: drop this exact target silently. A later
            // player-movement scan explicitly requests it again.
            this.drop(key);
            return 1;
        }
        if (result !== "ok" || !this.live(job)) {
            if (repair) {
                // A completed reservation cannot be reopened just because its repair
                // failed; report only the actual failed write while it is still live.
                if (result !== "ok" && this.live(job))
                    this.diagnostic?.("LEAF_FAILED", job.reservationId);
                this.drop(key);
                return 1;
            }
            const failed = this.fail(job, phase === "ocean" ? "OCEAN_FAILED" : "LEAF_FAILED", true);
            if (failed)
                this.jobs.set(key, { ...request, job: failed });
            return 1;
        }
        if (phase === "leaf") {
            this.confirmedLeafKeys.add(this.key(request));
            this.diagnostic?.(`LEAF_CONFIRMED local=${i}`, job.reservationId);
        }
        if (repair) {
            // A reload loses confirmedLeafKeys; successful repair still needs finalization.
            const retained = this.finishIfComplete(key, job, progress);
            if (!retained)
                this.drop(key);
            return 1;
        }
        job = this.ensureInProgress(job) ?? job;
        const next = phase === "ocean"
            ? { ocean: [...progress.ocean, i], leaves: progress.leaves }
            : { ocean: progress.ocean, leaves: [...progress.leaves, i] };
        if (job.generation.state !== "in-progress" ||
            !this.saveProgress(job, next)) {
            const failed = this.fail(job, "PROGRESS_SAVE_FAILED", true);
            if (failed)
                this.jobs.set(key, { ...request, job: failed });
            return 1;
        }
        const nextProgress = {
            ocean: unique(next.ocean),
            leaves: unique(next.leaves),
        };
        const retained = this.finishIfComplete(key, job, nextProgress);
        if (retained)
            return 1;
        if (this.jobs.has(key) && (phase === "leaf" || !footprint))
            this.drop(key);
        else if (this.jobs.has(key))
            this.jobs.set(key, { ...request, job });
        return 1;
    }
    finishIfComplete(key, job, p) {
        if (job.generation.state === "complete") {
            if (this.completeCallback(job))
                this.drop(key);
            else
                this.jobs.set(key, { ...this.jobs.get(key), job });
            return true;
        }
        if (p.ocean.length !== 81 ||
            p.leaves.length !== this.footprintIndices(job).length)
            return false;
        const completed = this.transition(job, { state: "complete" });
        if (!completed) {
            this.drop(key, "STALE_COMPLETION");
            return false;
        }
        if (this.storage.promoteProgress &&
            !this.storage.promoteProgress(job.reservationId, job.revision, completed.revision)) {
            this.jobs.set(key, { ...this.jobs.get(key), job: completed });
            return true;
        }
        if (this.completeCallback(completed))
            this.drop(key);
        else
            this.jobs.set(key, { ...this.jobs.get(key), job: completed });
        return true;
    }
    completeCallback(job) {
        const key = `${job.reservationId}:${job.revision}`;
        if (this.completedCallbacks.has(key))
            return true;
        if (!this.onComplete || this.onComplete(job)) {
            this.completedCallbacks.add(key);
            return true;
        }
        return false;
    }
    validRequest(request) {
        return (Number.isInteger(request.localIndex) &&
            request.localIndex >= 0 &&
            request.localIndex < 81 &&
            toPlotLocal(request.chunk).dx + toPlotLocal(request.chunk).dz * 9 ===
                request.localIndex &&
            toPlotLocal(request.chunk).dx >= 0 &&
            toPlotLocal(request.chunk).dz >= 0 &&
            this.samePlot(request.chunk, request.job.plot));
    }
    samePlot(chunk, plot) {
        const local = toPlotLocal(chunk);
        const expected = chunkFromLocal(plot, { dx: local.dx, dz: local.dz });
        return expected.chunkX === chunk.chunkX && expected.chunkZ === chunk.chunkZ;
    }
    key(request) {
        return request.job.schemaVersion === 2
            ? `${this.schema2ReservationKey(request.job)}:${request.localIndex}`
            : `${request.job.reservationId}:${request.localIndex}`;
    }
    schema2ReservationKey(job) {
        return `${job.reservationId}:${job.revision}`;
    }
    live(job) {
        const r = this.reader(job.plot);
        return r.state === "dungeon" && sameToken(r.reservation, job)
            ? r.reservation
            : undefined;
    }
    emitTargetDiagnostic(key, job, localIndex, footprint, phase) {
        if (!this.diagnostic || !claimDiagnosticKey(this.targetDiagnosticKeys, key))
            return;
        this.diagnostic(`TARGET local=${localIndex} footprint=${footprint} phase=${phase}`, job.reservationId);
    }
    drop(key, code) {
        const request = this.jobs.get(key);
        this.jobs.delete(key);
        if (code && request)
            this.diagnostic?.(code, request.job.reservationId);
    }
    footprintIndices(job) {
        const out = [];
        for (let z = 0; z < job.footprint.height; z++)
            for (let x = 0; x < job.footprint.width; x++)
                out.push((job.footprint.anchor.dz + z) * 9 + job.footprint.anchor.dx + x);
        return out;
    }
    validProgress(job) {
        const cacheKey = this.progressKey(job);
        const cached = this.progressCache.get(cacheKey);
        if (cached !== undefined)
            return cached === null ? undefined : cached;
        let p = this.storage.readProgress(job.reservationId, job.revision);
        if (p === undefined &&
            job.generation.state === "complete" &&
            this.storage.promoteProgress) {
            this.storage.promoteProgress(job.reservationId, job.revision - 1, job.revision);
            p = this.storage.readProgress(job.reservationId, job.revision);
        }
        if (p === undefined) {
            if (job.generation.state === "complete")
                return undefined;
            this.cacheProgress(cacheKey, { ocean: [], leaves: [] });
            return { ocean: [], leaves: [] };
        }
        if (!Array.isArray(p.ocean) || !Array.isArray(p.leaves)) {
            this.cacheProgress(cacheKey, null);
            return undefined;
        }
        const ocean = unique(p.ocean), leaves = unique(p.leaves), allowed = new Set(this.footprintIndices(job));
        if (ocean.some((i) => !Number.isInteger(i) || i < 0 || i > 80) ||
            leaves.some((i) => !Number.isInteger(i) || !allowed.has(i))) {
            this.cacheProgress(cacheKey, null);
            return undefined;
        }
        const progress = { ocean, leaves };
        this.cacheProgress(cacheKey, progress);
        return progress;
    }
    saveProgress(job, p) {
        if (!this.live(job))
            return false;
        const progress = { ocean: unique(p.ocean), leaves: unique(p.leaves) };
        if (!this.storage.saveProgress(job.reservationId, job.revision, progress))
            return false;
        this.cacheProgress(this.progressKey(job), progress);
        return true;
    }
    progressKey(job) {
        return `${job.reservationId}:${job.revision}`;
    }
    cacheProgress(key, progress) {
        this.progressCache.delete(key);
        this.progressCache.set(key, progress);
        while (this.progressCache.size > DungeonPlaceholderGenerator.progressCacheCap)
            this.progressCache.delete(this.progressCache.keys().next().value);
    }
    ensureInProgress(job) {
        if (job.generation.state === "in-progress")
            return job;
        const attempt = job.generation.state === "failed" ? job.generation.attempt + 1 : 1;
        return this.transition(job, { state: "in-progress", attempt });
    }
    transition(job, generation) {
        if (!this.live(job))
            return undefined;
        const next = { ...job, revision: job.revision + 1, generation };
        try {
            if (!this.storage.saveDungeonRevision(job.reservationId, job.revision, next))
                return undefined;
        }
        catch {
            return undefined;
        }
        const read = this.storage.read(job.reservationId);
        return read &&
            sameToken(read, next) &&
            read.generation.state === generation.state
            ? read
            : undefined;
    }
    fail(job, code, retryable) {
        const attempt = job.generation.state === "in-progress" ||
            job.generation.state === "failed"
            ? job.generation.attempt
            : 1;
        const next = this.transition(job, {
            state: "failed",
            attempt,
            code,
            retryable,
        });
        this.diagnostic?.(code, job.reservationId);
        return next;
    }
}
DungeonPlaceholderGenerator.progressCacheCap = 64;
