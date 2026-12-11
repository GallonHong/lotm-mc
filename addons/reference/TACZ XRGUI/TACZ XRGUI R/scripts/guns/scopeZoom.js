import { system, world } from "@minecraft/server"
import { isGun } from "../utils/guns/checks"
import { Inventory } from "../utils/inventory"
import { getGunData } from "../utils/guns/guns"
import { Attachments } from "../variables/attachments"


// scope zoom ( magnification ) while aiming down sights with a zooming scope attached
const ZOOM = {
    "tacz:scope_mkhd": 10,
    "tacz:scope_pu": 3.5
}
const BASE_FOV = 70   // set this to your own FOV setting if it differs

const zoomed = new Map()   // player.id => zoom factor currently applied

function currentScopeZoom(player) {
    const item = Inventory.getMainHandItem(player)
    if (!isGun(item)) return 1
    const gunData = getGunData(item.getDynamicProperty("gun:id"))
    const index = gunData?.attachments?.scope
    if (index === undefined || index < 0) return 1
    return ZOOM[Attachments.attachments.scope[index]?.itemID] ?? 1
}

system.runInterval(() => {
    for (const player of world.getAllPlayers()) {
        const want = player.isSneaking ? currentScopeZoom(player) : 1
        const have = zoomed.get(player.id) ?? 1
        if (want === have) continue
        try {
            if (want > 1) player.camera.setFov({ fov: BASE_FOV / want, easeOptions: { easeTime: 0.15 } })
            else player.camera.clear()
            zoomed.set(player.id, want)
        } catch (e) { zoomed.set(player.id, want) }   // camera FOV API not available: no zoom, no crash
    }
}, 2)
