import { consecutiveShots } from "../../variables/guns"
import { gunShotDelays } from "../../variables/guns"
import { isGun, isMinigun } from "./checks"
import { getGunConfig } from "./guns"
import { Degrees } from "../math"


export function processRecoilVector(player, itemStack) {
    if (!isGun(itemStack)) return
    const gunID = itemStack.getDynamicProperty("gun:id")
    const recoilConfig = getGunConfig(itemStack).bulletRecoil
    if (player.isSneaking) {
        recoilConfig.pitch *= recoilConfig.sneakingScale
        recoilConfig.yaw *= recoilConfig.sneakingScale
    }
    const rotation = player.getRotation()
    const result = { ...rotation }
    
    // doing changes in degrees then converting to vectors cuz i lazy LMAO
    if (isMinigun(itemStack)) {
        result.x += ((Math.random()*2)-1) * recoilConfig.pitch
        result.y += ((Math.random()*2)-1) * recoilConfig.yaw
        return Degrees.toVector(result)
    } else {
        const shotStreak = getConsecutiveShots(player, gunID)
        result.x -= (recoilConfig.pitch||0) * shotStreak
        result.y += ((Math.random()*2)-1) * (recoilConfig.yaw||0)
        return Degrees.toVector(result)
    }
}

export function updateFireDelay(player) {
    if (!gunShotDelays.has(player)) return
    const byGun = gunShotDelays.get(player)
    let changed = false
    for (const gunID in byGun) {
        if (byGun[gunID] > 0) {
            byGun[gunID]--
            changed = true
        }
    }
    if (!changed) return

    for (const gunID in byGun) {
        if (byGun[gunID] <= 0) delete byGun[gunID]
    }
}

export function setGunShotDelay(player, gunID, delayTicks) {
    let byGun = gunShotDelays.get(player)
    if (!byGun) {
        byGun = {}
        gunShotDelays.set(player, byGun)
    }
    byGun[gunID] = delayTicks
}

export function getConsecutiveShots(player, gunID) {
    if (!consecutiveShots.has(player)) return 0
    const byGun = consecutiveShots.get(player)
    if (!byGun) return 0
    return byGun[gunID] || 0
}

export function incrementConsecutiveShots(player, gunID) {
    let byGun = consecutiveShots.get(player)
    if (!byGun) {
        byGun = {}
        consecutiveShots.set(player, byGun)
    }
    byGun[gunID] = (byGun[gunID] || 0) + 1
}

export function resetConsecutiveShots(player, gunID) {
    if (consecutiveShots.has(player)) {
        const byGun = consecutiveShots.get(player)
        if (byGun && byGun[gunID]) delete byGun[gunID]
    }
}