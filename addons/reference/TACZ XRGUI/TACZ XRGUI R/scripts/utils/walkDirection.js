import { AttachmentVariables } from "./visuals"


function getWalkDirection(player) {
    const vector = player.inputInfo.getMovementVector()
    if (vector.x === 0 && vector.y === 0) return 0

    if (Math.abs(vector.x) > Math.abs(vector.y)) return 2
    return vector.y > 0 ? 1 : 3
}

export function updateWalkDirection(player) {
    const walkDir = getWalkDirection(player)
    AttachmentVariables.setVariables(player, { "t.walk_direction": walkDir })
}