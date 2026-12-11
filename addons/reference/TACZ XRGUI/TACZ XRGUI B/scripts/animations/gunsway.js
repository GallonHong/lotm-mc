import { AttachmentVariables } from "../utils/visuals"
import { Inventory } from "../utils/inventory"
import { isGun } from "../utils/guns/checks"


export function updateGunSway(player) {
    if (!isGun(Inventory.getMainHandItem(player))) return

    const rot = player.getRotation()
    const yaw = rot.y
    const pitch = rot.x

    if (player.preSwayYaw === undefined) player.preSwayYaw = yaw
    if (player.preSwayPitch === undefined) player.preSwayPitch = pitch

    const preYaw = player.preSwayYaw
    const yawDiff = ((((preYaw - yaw + 180) % 360) + 360) % 360) - 180
    const normYaw = yawDiff / (7.5 * 0.8)
    const magYaw = Math.min(4, Math.max(0, Math.abs(normYaw)))
    const swayX = Math.round(magYaw) * (normYaw >= 0 ? 1 : -1)

    const prePitch = player.preSwayPitch
    const pitchDiff = prePitch - pitch

    const normPitch = pitchDiff / (7.5 * 0.8)
    const magPitch = Math.min(4, Math.max(0, Math.abs(normPitch)))
    const swayY = Math.round(magPitch) * (normPitch >= 0 ? 1 : -1)

    player.preSwayYaw = yaw
    player.preSwayPitch = pitch

    AttachmentVariables.setVariables(player, { "t.gunsway_x": swayX, "t.gunsway_y": swayY })
}