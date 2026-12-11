import { getGunConfig, getGunData, setGunData } from "../utils/guns/guns"
import { isGun, checkDefaults, isMinigun } from "../utils/guns/checks"
import { AttachmentVariables, displayUI } from "../utils/visuals"
import { resetConsecutiveShots } from "../utils/guns/firing"
import { gunReload } from "../utils/guns/reload"
import { Inventory } from "../utils/inventory"
import { newID } from "../utils/others"
import { gunShoot } from "./shoot"

import { currentHeldGun, prevHeldGun } from "../variables/guns"
import { system } from "@minecraft/server"
import "./events"


export class MiniGun {
    static cooling(player, itemStack) {
        const gunConfig = getGunConfig(itemStack)
        const gunID = itemStack.getDynamicProperty("gun:id")
        const gunData = getGunData(gunID)
        
        if (player.firing && !gunData.cooling) return
        if (gunData.temp === 0) return
        if (
            ((Date.now() - gunData.releaseFireTime)/1000) < gunConfig.startCoolingDelay &&
            !gunData.cooling
        ) return

        gunData.temp = Math.max(0, gunData.temp-(gunData.cooling ? gunConfig.coolingRate.overheat : gunConfig.coolingRate.normal))
        if (gunData.temp === 0) { gunData.cooling = false }
        setGunData(gunID, gunData)
    }

    static stopFiring(itemStack) {
        const gunID = itemStack?.getDynamicProperty("gun:id")
        const gunData = getGunData(gunID)
        
        gunData.releaseFireTime = Date.now()
        setGunData(gunID, gunData)
    }
}


export function applyMovementSpeed(player, itemStack, forceScale) {
    const movementCompo = player.getComponent("minecraft:movement")
    if (!isGun(itemStack)) { movementCompo.resetToDefaultValue(); return }

    const baseSpeed = movementCompo.defaultValue

    let speedScalar = getGunConfig(itemStack)?.movementSpeed||1
    if (forceScale !== undefined) speedScalar = forceScale
    if (player.isSprinting) speedScalar *= 1.3

    // player.onScreenDisplay.setActionBar(`${baseSpeed*speedScalar}`)

    movementCompo.setCurrentValue(baseSpeed*speedScalar)
}


export function resolveAction(player, itemHeld) {
    const gunID = itemHeld?.getDynamicProperty("gun:id")
    const gunData = getGunData(gunID)
    const gunConfig = getGunConfig(itemHeld)
    const ammoInInv = Inventory.searchInv(player, gunConfig.ammo)

    if (player.unequipping) player.firing = false
    if (player.firing && !player.reloading) {
        
        if (isMinigun(itemHeld)) {  // MiniGun
            if (ammoInInv === 0) {
                MiniGun.stopFiring(itemHeld)
                return
            }
            gunShoot(player, itemHeld)
            
        } else {                    // Normal gun
            if (gunData.ammo <= 0) gunReload(player, itemHeld)
            else gunShoot(player, itemHeld)
        }

    } else { resetConsecutiveShots(player, gunID) }
}

function handleUI(player, itemHeld, gunData) {
    const gunConfig = getGunConfig(itemHeld)
    const ammoInInv = Inventory.searchInv(player, gunConfig.ammo)

    const data = {
        icons: {
            gun: `textures/hud/${itemHeld.typeId.split(":")[1]}`,
            bullet: gunConfig.firingMethod.icon ?? "textures/hud/fire_mode_auto"
        },
        ammo: {
            count: gunData.ammo,
            max: ammoInInv
        },
        minigun: {
            state: -1,
            percentage: 0
        }
    }

    if (isMinigun(itemHeld)) {
        let state = 1
        if (gunData.cooling) state = player.firing ? 4 : 3
        else if (player.firing && !player.unequipping) state = 2

        MiniGun.cooling(player, itemHeld)

        data.ammo.max = -1
        data.ammo.count = ammoInInv

        data.minigun.state = state
        data.minigun.percentage = (gunData.temp/gunConfig.maxTemp)*100
    }

    if (!player.unequipping) displayUI(player, data, itemHeld?.typeId)
}

export function slideLock(player, itemStack) {
    const gunID = itemStack.getDynamicProperty("gun:id")
    const gunData = getGunData(gunID)
    const prevValue = AttachmentVariables.getPlayerVariables(player)["t.empty_gun"]
    let currentValue = gunData.ammo === 0 ? 1 : 0
    if (player.reloading) currentValue = 0
    if (prevValue !== currentValue) {
        AttachmentVariables.setVariables(player, { "t.empty_gun": currentValue })
        AttachmentVariables.applyVariables(player) // force update immediately
    }
}

export const bulletTracers = []
export function gunMain(player) {
    const itemHeld = Inventory.getMainHandItem(player)
    if (!isGun(itemHeld)) {
        resetConsecutiveShots(player, "all")
        return
    }
    checkDefaults(itemHeld)

    const gunID = itemHeld.getDynamicProperty("gun:id")
    if (currentHeldGun.get(player.id) !== gunID) { system.runTimeout(() => currentHeldGun.set(player.id, gunID) ); return }

    AttachmentVariables.setVariables(player, { "t.tp": 1 })
    if (itemHeld.getDynamicProperty("gun:id") === undefined) Inventory.setMainhandItemProperty(player, itemHeld, {"gun:id": newID()})

    const gunData = getGunData(gunID)

    const gunConfig = getGunConfig(itemHeld)
    if (gunConfig.delay >= 0) resolveAction(player, itemHeld)
    else for (let i = 0; i < -gunConfig.delay; i++) resolveAction(player, itemHeld)

    handleUI(player, itemHeld, gunData)
    applyMovementSpeed(player, itemHeld)
    slideLock(player, itemHeld)
}