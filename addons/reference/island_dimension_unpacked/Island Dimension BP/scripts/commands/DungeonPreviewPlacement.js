const CHUNK_SIZE = 16;
/** Horizontal ties deliberately prefer Z, making diagonal views deterministic. */
export function dominantFacing(view) {
    if (Math.abs(view.z) >= Math.abs(view.x))
        return view.z < 0 ? "north" : "south";
    return view.x < 0 ? "west" : "east";
}
export function calculatePreviewOrigin(player, size) {
    if (!Number.isInteger(size) || size < 2)
        return undefined;
    const facing = dominantFacing(player.getViewDirection());
    const cx = Math.floor(player.location.x / CHUNK_SIZE);
    const cz = Math.floor(player.location.z / CHUNK_SIZE);
    const half = Math.floor(size / 2);
    let chunkX;
    let chunkZ;
    switch (facing) {
        case "north":
            chunkX = cx - half;
            chunkZ = cz - size;
            break;
        case "south":
            chunkX = cx - half;
            chunkZ = cz + 1;
            break;
        case "east":
            chunkX = cx + 1;
            chunkZ = cz - half;
            break;
        case "west":
            chunkX = cx - size;
            chunkZ = cz - half;
            break;
    }
    return {
        x: chunkX * CHUNK_SIZE,
        y: Math.floor(player.location.y),
        z: chunkZ * CHUNK_SIZE,
        facing,
    };
}
export function buildPreviewPieces(origin, size, structureIds = [], selectionToken = "preview") {
    return Array.from({ length: size * size }, (_, pieceIndex) => {
        const dx = pieceIndex % size;
        const dz = Math.floor(pieceIndex / size);
        return {
            structureId: structureIds[pieceIndex] ?? "",
            location: {
                x: origin.x + dx * CHUNK_SIZE,
                y: origin.y,
                z: origin.z + dz * CHUNK_SIZE,
            },
            selectionKey: {
                seedDigest: selectionToken,
                reservationId: selectionToken,
                revision: 1,
                localIndex: pieceIndex,
            },
        };
    });
}
export function createPreviewCompletion(pieceCount, onTerminal) {
    const settledPieces = new Set();
    let registered = false;
    let terminal = false;
    const finish = (result) => {
        if (terminal)
            return;
        terminal = true;
        onTerminal(result);
    };
    return {
        settle(pieceIndex, result) {
            if (terminal || settledPieces.has(pieceIndex))
                return;
            settledPieces.add(pieceIndex);
            if (result !== "ok") {
                finish("failed");
                return;
            }
            if (registered && settledPieces.size === pieceCount)
                finish("ok");
        },
        registrationComplete() {
            if (terminal)
                return;
            registered = true;
            if (settledPieces.size === pieceCount)
                finish("ok");
        },
        fail() {
            finish("failed");
        },
        canMutate() {
            return !terminal;
        },
    };
}
export function createPreviewLock() {
    let activeToken;
    return {
        tryAcquire(token) {
            if (activeToken !== undefined)
                return false;
            activeToken = token;
            return true;
        },
        isActive(token) {
            return activeToken === token;
        },
        release(token) {
            if (activeToken === token)
                activeToken = undefined;
        },
    };
}
