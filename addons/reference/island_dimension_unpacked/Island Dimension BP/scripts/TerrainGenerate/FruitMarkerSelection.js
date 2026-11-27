export class FruitMarkerSelection {
    static markerHash(structureId, x, y, z, salt) {
        const input = `${structureId}|${x},${y},${z}|${salt}`;
        let hash = 2166136261;
        for (let i = 0; i < input.length; i++) {
            hash ^= input.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return hash >>> 0;
    }
    static normalizedMarkerProbability(targetIslandProbability, markerCount) {
        if (markerCount <= 0)
            throw new Error("Marker count must be positive");
        return 1 - (1 - targetIslandProbability) ** (1 / markerCount);
    }
    static shouldActivateMarker(structureId, x, y, z, markerType, probability) {
        const sample = FruitMarkerSelection.markerHash(structureId, x, y, z, `spawn:${markerType}`) / 0x100000000;
        return sample < probability;
    }
    static selectWallSupportIndex(structureId, x, y, z, candidateCount) {
        if (candidateCount <= 0)
            throw new Error("Candidate count must be positive");
        return (FruitMarkerSelection.markerHash(structureId, x, y, z, "wall-support") %
            candidateCount);
    }
    static selectWeightedFruit(structureId, x, y, z, markerType, fruits) {
        if (fruits.length === 0)
            throw new Error("Fruit family has no entries");
        const sample = (FruitMarkerSelection.markerHash(structureId, x, y, z, `fruit:${markerType}`) /
            0x100000000) *
            1;
        let cumulative = 0;
        for (const fruit of fruits) {
            cumulative += fruit.probability;
            if (sample < cumulative)
                return fruit;
        }
        return fruits[fruits.length - 1];
    }
}
