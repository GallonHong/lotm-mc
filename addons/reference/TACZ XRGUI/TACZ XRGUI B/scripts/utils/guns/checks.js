import { fireArms, drawCooldownItems, animationState, gunShotDelays } from "../../variables/guns"
import { setGunData, getGunData, getGunConfig } from "./guns"
import { Attachments } from "../../variables/attachments"
import { FireModes } from "../../guns/fireModes"
import { Inventory } from "../inventory"
import { world } from "@minecraft/server"


export function isGun(itemStack) { return (itemStack?.typeId in fireArms) }


export function isMinigun(itemStack) {
    if (!isGun(itemStack)) return false
    return getGunConfig(itemStack).firingMethod === FireModes.minigun
}

export function isRocketLauncher(itemStack) {
    if (!isGun(itemStack)) return false
    return getGunConfig(itemStack).firingMethod === FireModes.rocketLauncher
}


export function canShootGun(player, gunID) {
    if (!gunShotDelays.has(player)) return true
    const byGun = gunShotDelays.get(player)
    if (!byGun) return true
    return !byGun[gunID] || byGun[gunID] <= 0
}


export function checkDefaults(itemStack) {
    if (!isGun(itemStack)) return
    const gunID = itemStack.getDynamicProperty("gun:id")
    const gunData = getGunData(gunID)
    if (Object.keys(gunData.attachments).length !== 0) return

    for (const attachmentCategory of Object.keys(Attachments.attachments)) { gunData.attachments[attachmentCategory] = -1 }
    setGunData(gunID, gunData)
}


export function syncGunVisiblity(player) {
    const mainhandItem = Inventory.getMainHandItem(player)
    const itemId = mainhandItem?.typeId ?? null
    const playerKey = player.id
    const prevState = animationState.get(playerKey)

    if (drawCooldownItems.includes(itemId)) {
        if (!prevState || prevState !== itemId) player.startItemCooldown("attachable_draw", 2) // 0.1 seconds
        animationState.set(playerKey, itemId)
    } else animationState.set(playerKey, null)
}