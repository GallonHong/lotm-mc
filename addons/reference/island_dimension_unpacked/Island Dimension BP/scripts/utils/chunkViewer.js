const CHUNK_SIZE = 16;
const PARTICLE = "minecraft:villager_happy";
export function showChunkBorders(player, radius = 1) {
    const pos = player.location;
    const y = -50;
    const chunkOriginX = Math.floor(pos.x / CHUNK_SIZE) * CHUNK_SIZE;
    const chunkOriginZ = Math.floor(pos.z / CHUNK_SIZE) * CHUNK_SIZE;
    const gridMin = -radius;
    const gridMax = radius + 1;
    const lineStart = gridMin * CHUNK_SIZE;
    const lineEnd = gridMax * CHUNK_SIZE;
    const dim = player.dimension;
    for (let n = gridMin; n <= gridMax; n++) {
        const lineX = chunkOriginX + n * CHUNK_SIZE;
        const lineZ = chunkOriginZ + n * CHUNK_SIZE;
        // Vertical line at lineX (spans Z axis)
        for (let i = lineStart; i <= lineEnd; i++) {
            dim.spawnParticle(PARTICLE, { x: lineX, y, z: chunkOriginZ + i });
        }
        // Horizontal line at lineZ (spans X axis)
        for (let i = lineStart; i <= lineEnd; i++) {
            dim.spawnParticle(PARTICLE, { x: chunkOriginX + i, y, z: lineZ });
        }
    }
}
