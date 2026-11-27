function hash(input) {
    let value = 2166136261;
    for (let i = 0; i < input.length; i++) {
        value ^= input.charCodeAt(i);
        value = Math.imul(value, 16777619) >>> 0;
    }
    return value >>> 0;
}
export function stableDungeonFruitKey(reservation, revision, variantId, finalTier, seedDigest, marker, phase = "ordinary") {
    return `dungeon-fruit-v1|${reservation}|${revision}|${variantId}|${finalTier}|${seedDigest}|${marker.position.x},${marker.position.y},${marker.position.z}|${marker.markerType}|${phase}`;
}
export function mapUniformInclusive(sample, min, max) {
    if (!Number.isFinite(sample) || sample < 0 || sample >= 1)
        throw new Error("uniform sample must be in [0, 1)");
    if (!Number.isInteger(min) || !Number.isInteger(max) || min > max)
        throw new Error("invalid inclusive range");
    return min + Math.floor(sample * (max - min + 1));
}
export function deterministicDungeonFruitTarget(identity) {
    const input = [
        "dungeon-fruit-target-v1",
        identity.reservation,
        identity.revision,
        identity.variantId,
        identity.finalTier,
        identity.seedDigest,
        identity.reservationLocation.x,
        identity.reservationLocation.y,
        identity.reservationLocation.z,
    ].join("|");
    return mapUniformInclusive(hash(input) / 0x100000000, identity.quotaMin, identity.quotaMax);
}
export class DungeonFruitQuotaCoordinator {
    constructor(identity) {
        this.identity = identity;
        this.claimed = new Set();
        this.successful = new Set();
        this.failed = new Set();
        this.consumedPositions = new Set();
        this.activePositions = new Set();
        this.markers = new Map();
        if (!Number.isInteger(identity.quotaMin) ||
            !Number.isInteger(identity.quotaMax) ||
            identity.quotaMin < 0 ||
            identity.quotaMin > identity.quotaMax)
            throw new Error("invalid dungeon fruit target range");
        this.stats = {
            reservation: identity.reservation,
            variantId: identity.variantId,
            finalTier: identity.finalTier,
            quota: deterministicDungeonFruitTarget(identity),
            collected: 0,
            eligible: 0,
            claimed: 0,
            successful: 0,
            failed: 0,
            deferred: 0,
            duplicate: 0,
        };
    }
    register(markers) {
        for (const marker of markers) {
            const key = `${marker.position.x},${marker.position.y},${marker.position.z}`;
            if (this.markers.has(key)) {
                this.stats.duplicate++;
                continue;
            }
            this.markers.set(key, marker);
        }
        this.stats.collected = this.markers.size;
        this.stats.eligible = this.markers.size;
    }
    ordered(phase = "ordinary") {
        return [...this.markers.values()].sort((left, right) => {
            const lk = stableDungeonFruitKey(this.identity.reservation, this.identity.revision, this.identity.variantId, this.identity.finalTier, this.identity.seedDigest, left, phase);
            const rk = stableDungeonFruitKey(this.identity.reservation, this.identity.revision, this.identity.variantId, this.identity.finalTier, this.identity.seedDigest, right, phase);
            return hash(lk) - hash(rk) || lk.localeCompare(rk);
        });
    }
    positionKey(marker) {
        return `${marker.position.x},${marker.position.y},${marker.position.z}`;
    }
    claim(marker, phase = "ordinary") {
        const position = this.positionKey(marker);
        if (!this.markers.has(position))
            return undefined;
        const key = stableDungeonFruitKey(this.identity.reservation, this.identity.revision, this.identity.variantId, this.identity.finalTier, this.identity.seedDigest, marker, phase);
        if (this.claimed.has(key) ||
            this.consumedPositions.has(position) ||
            this.activePositions.has(position) ||
            this.successful.size + this.activePositions.size >= this.stats.quota)
            return undefined;
        this.claimed.add(key);
        this.activePositions.add(position);
        this.stats.claimed++;
        return key;
    }
    finalize(claim, success) {
        if (!this.claimed.has(claim))
            return;
        const position = claim.split("|")[6];
        this.activePositions.delete(position);
        this.consumedPositions.add(position);
        if (success) {
            this.successful.add(claim);
            this.stats.successful = this.successful.size;
        }
        else {
            this.failed.add(claim);
            this.stats.failed = this.failed.size;
        }
    }
    get instrumentation() {
        return { ...this.stats };
    }
}
