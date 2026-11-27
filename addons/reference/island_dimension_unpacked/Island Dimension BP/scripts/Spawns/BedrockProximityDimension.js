import { BlockVolume } from "@minecraft/server";
import { Island } from "../IslandManager/Island";
import { CONTEXT_STATE_KEY, SENTINEL_BLOCK_ID } from "./SentinelContext";
const chunkOrigin = (chunk) => ({
    x: chunk.chunkX * 16,
    y: 0,
    z: chunk.chunkZ * 16,
});
export class BedrockProximityDimension {
    constructor(dimension) {
        this.dimension = dimension;
        this.heightRange = dimension.heightRange;
    }
    isChunkLoaded(chunk) {
        return this.dimension.isChunkLoaded(chunkOrigin(chunk));
    }
    isOwned(chunk) {
        try {
            return !!Island.atLocation(chunk.chunkX * 16 + 8, chunk.chunkZ * 16 + 8);
        }
        catch {
            return true;
        }
    }
    readSentinel(chunk) {
        const location = { ...chunkOrigin(chunk), y: -64 };
        try {
            const block = this.dimension.getBlock(location);
            return {
                block: block
                    ? { typeId: block.typeId, location: block.location }
                    : null,
                state: block?.typeId === SENTINEL_BLOCK_ID
                    ? block.permutation.getState(CONTEXT_STATE_KEY)
                    : undefined,
            };
        }
        catch {
            return { block: null, state: undefined };
        }
    }
    getVolumeLocations(volume) {
        const result = this.dimension.getBlocks(new BlockVolume(volume.from, volume.to), {}, false);
        return [...result.getBlockLocationIterator()];
    }
    getBlock(location) {
        const block = this.dimension.getBlock(location);
        return block
            ? {
                typeId: block.typeId,
                location: block.location,
                isAir: block.isAir,
                isLiquid: block.isLiquid,
            }
            : null;
    }
    getBlockFromRay(from, candidate) {
        const hit = this.dimension.getBlockFromRay({ x: candidate.x + 0.5, y: from.y, z: candidate.z + 0.5 }, { x: 0, y: -1, z: 0 }, {
            includeLiquidBlocks: false,
            includePassableBlocks: false,
            maxDistance: 4,
        });
        const location = hit?.block.location;
        return (!!location &&
            location.x === candidate.x &&
            location.y === candidate.y &&
            location.z === candidate.z);
    }
    getEntities(id, location, maxDistance) {
        return this.dimension.getEntities({ type: id, location, maxDistance });
    }
    spawnEntity(id, location) {
        this.dimension.spawnEntity(id, location);
    }
}
