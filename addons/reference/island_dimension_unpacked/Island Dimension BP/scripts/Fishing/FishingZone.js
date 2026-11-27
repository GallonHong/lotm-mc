import { chunkSentinelLocation, zoneForSentinelState, } from "./FishingRarity";
const SENTINEL_ID = "finearts_island_dimension:chunk_sentinel";
const STATE_ID = "finearts_island_dimension:spawn_context";
export function readFishingZone(reader, caughtLocation) {
    try {
        const block = reader.getBlock(chunkSentinelLocation(caughtLocation));
        if (!block || block.typeId !== SENTINEL_ID || !block.permutation?.getState)
            return "ocean";
        return zoneForSentinelState(block.permutation.getState(STATE_ID));
    }
    catch {
        return "ocean";
    }
}
