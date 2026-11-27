export const CHUNK_SIZE = 16;
export const PLOT_SIZE_CHUNKS = 9;
export function chunkFromBlock(block) {
    assertInteger(block, "block");
    return Math.floor(block / CHUNK_SIZE);
}
export function plotFromChunk(chunk) {
    assertInteger(chunk, "chunk");
    return Math.floor(chunk / PLOT_SIZE_CHUNKS);
}
export function plotFromBlock(block) {
    return {
        plotX: plotFromChunk(chunkFromBlock(block.x)),
        plotZ: plotFromChunk(chunkFromBlock(block.z)),
    };
}
export function plotFromChunkCoord(chunk) {
    return {
        plotX: plotFromChunk(chunk.chunkX),
        plotZ: plotFromChunk(chunk.chunkZ),
    };
}
export function plotOriginChunk(plot) {
    return {
        chunkX: plot.plotX * PLOT_SIZE_CHUNKS,
        chunkZ: plot.plotZ * PLOT_SIZE_CHUNKS,
    };
}
export function plotCenterChunk(plot) {
    const origin = plotOriginChunk(plot);
    return { chunkX: origin.chunkX + 4, chunkZ: origin.chunkZ + 4 };
}
export function toPlotLocal(chunk) {
    const plot = plotFromChunkCoord(chunk);
    return {
        dx: chunk.chunkX - plot.plotX * PLOT_SIZE_CHUNKS,
        dz: chunk.chunkZ - plot.plotZ * PLOT_SIZE_CHUNKS,
    };
}
export function chunkFromLocal(plot, local) {
    assertLocal(local);
    return {
        chunkX: plot.plotX * PLOT_SIZE_CHUNKS + local.dx,
        chunkZ: plot.plotZ * PLOT_SIZE_CHUNKS + local.dz,
    };
}
export function isChunkInPlot(chunk, plot) {
    return (plotFromChunkCoord(chunk).plotX === plot.plotX &&
        plotFromChunkCoord(chunk).plotZ === plot.plotZ);
}
export function chunksInPlot(plot) {
    const origin = plotOriginChunk(plot);
    const chunks = [];
    for (let dz = 0; dz < PLOT_SIZE_CHUNKS; dz++) {
        for (let dx = 0; dx < PLOT_SIZE_CHUNKS; dx++)
            chunks.push({ chunkX: origin.chunkX + dx, chunkZ: origin.chunkZ + dz });
    }
    return chunks;
}
export function chebyshevDistance(a, b) {
    return Math.max(Math.abs(a.plotX - b.plotX), Math.abs(a.plotZ - b.plotZ));
}
function assertLocal(local) {
    if (!Number.isInteger(local.dx) ||
        !Number.isInteger(local.dz) ||
        local.dx < 0 ||
        local.dz < 0 ||
        local.dx >= PLOT_SIZE_CHUNKS ||
        local.dz >= PLOT_SIZE_CHUNKS) {
        throw new RangeError("plot local coordinate must be an integer in 0..8");
    }
}
function assertInteger(value, name) {
    if (!Number.isInteger(value))
        throw new TypeError(`${name} must be an integer`);
}
