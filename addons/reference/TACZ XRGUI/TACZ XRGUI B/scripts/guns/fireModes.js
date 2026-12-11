import { incrementConsecutiveShots, setGunShotDelay } from "../utils/guns/firing"
import { getGunConfig, getGunData, setGunData } from "../utils/guns/guns"
import { canShootGun, isGun } from "../utils/guns/checks"
import { Inventory } from "../utils/inventory"
import { stopSound } from "../utils/others"
import { fireBullet } from "./shoot"


export class FireModes {
    static isValid(type) {
        if (type !== FireModes[type]) return false
        return true
    }

    static auto = {
        icon: "textures/hud/fire_mode_auto",
        call: (player, itemStack) => {
            if (!isGun(itemStack)) return

            const gunID = itemStack.getDynamicProperty("gun:id")
            const gunConfig = getGunConfig(itemStack)
            const gunData = getGunData(gunID)
            
            if (!canShootGun(player, gunID)) return
            
            gunData.ammo--
            setGunData(gunID, gunData)

            incrementConsecutiveShots(player, gunID)
            fireBullet(player, itemStack)
            if (gunConfig.delay > 0) setGunShotDelay(player, gunID, gunConfig.delay)
            
            stopSound(player, `${itemStack.typeId.split(":")[1]}.inspect`)
            player.dimension.playSound(gunConfig.shootSound, player.getHeadLocation())
        }
    }

    static burst = {
        icon: "textures/hud/fire_mode_auto",
        call: () => {}
    }
    
    static single = {
        icon: "textures/hud/fire_mode_auto",
        call: (player, itemStack) => {
            if (player.preFire) return
            if (!isGun(itemStack)) return
            player.preFire = true

            const gunID = itemStack.getDynamicProperty("gun:id")
            const gunConfig = getGunConfig(itemStack)
            const gunData = getGunData(gunID)
            
            if (!canShootGun(player, gunID)) return
            
            gunData.ammo--
            setGunData(gunID, gunData)

            incrementConsecutiveShots(player, gunID)
            fireBullet(player, itemStack)
            if (gunConfig.delay > 0) setGunShotDelay(player, gunID, gunConfig.delay)
            
            stopSound(player, `${itemStack.typeId.split(":")[1]}.inspect`)
            player.dimension.playSound(gunConfig.shootSound, player.getHeadLocation())
        }
    }
    

    // Specials
    static minigun = {
        icon: this.auto.icon,
        call: (player, itemStack) => {
            if (!isGun(itemStack)) return

            const gunID = itemStack.getDynamicProperty("gun:id")
            const gunData = getGunData(gunID)
            const gunConfig = getGunConfig(itemStack)
            const delayTicks = gunConfig?.delay??0
            if (!canShootGun(player, gunID)) return
            
            if (gunData.cooling) return
            if (gunData.temp >= gunConfig?.maxTemp) {
                gunData.cooling = true
                setGunData(gunID, gunData)

                player.startItemCooldown("attachable_overheat", 5)
                return
            }

            if (delayTicks > 0) setGunShotDelay(player, gunID, delayTicks)

            gunData.temp++
            setGunData(gunID, gunData)

            incrementConsecutiveShots(player, gunID)
            fireBullet(player, itemStack)
            Inventory.clearItems(player, gunConfig.ammo, 1)
            
            const inspectSoundID = `${itemStack?.typeId.split(":")[1]}.inspect`
            stopSound(player, inspectSoundID)

            player.dimension.playSound(gunConfig.shootSound, player.getHeadLocation())
        }
    }

    static rocketLauncher = {
        icon: "textures/hud/fire_mode_auto",
        call: () => {}
    }
    
    static shotgun = {
        icon: "textures/hud/fire_mode_auto",
        call: () => {}
    }
}