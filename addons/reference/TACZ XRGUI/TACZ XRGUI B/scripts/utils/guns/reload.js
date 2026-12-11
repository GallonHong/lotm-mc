import { getGunConfig, getGunData, setGunData } from "./guns"
import { isGun, isMinigun } from "./checks"
import { system } from "@minecraft/server"
import { Inventory } from "../inventory"


const reloadTimeouts = new WeakMap(); // player => timeoutID

export function getMaxAmmo(itemStack) {
    if (isMinigun(itemStack)) return 0
	if (!isGun(itemStack)) return 0
	const gunConfig = getGunConfig(itemStack)
	return gunConfig.magazine.maxAmmo??0
}


export function getReloadTime(itemStack, isTactical=false) {
    if (!isGun(itemStack)) return 0
    const gunConfig = getGunConfig(itemStack)
    if (isTactical) return gunConfig.magazine.tacReloadTime
    return gunConfig.magazine.reloadTime
}


function handleReload(player, itemStack, isTactical=false) {
    const gunID = itemStack.getDynamicProperty("gun:id")
    const gunData = getGunData(gunID)
    const gunDef = getGunConfig(itemStack)
    
    const ammoID = gunDef.ammo
    const currentAmmo = gunData.ammo ?? 0
    
    const targetCapacity = isTactical ? (getMaxAmmo(itemStack)+1) : getMaxAmmo(itemStack)
    if ((targetCapacity - currentAmmo) <= 0) { return }

    if (Inventory.searchInv(player, ammoID) <= 0) { return }
    player.reloading = true
    
    const cooldownType = isTactical ? "attachable_tacreload" : "attachable_reload"
    player.startItemCooldown(cooldownType, 4)

    const reloadTime = getReloadTime(itemStack, isTactical)

    const existingTimeout = reloadTimeouts.get(player)
    if (existingTimeout !== undefined) system.clearRun(existingTimeout)

    const timeoutID = system.runTimeout(() => {
        reloadTimeouts.delete(player)

        let totalAmmo = Inventory.searchInv(player, ammoID)
        const ammoToFill = Math.min(targetCapacity - (gunData.ammo ?? 0), totalAmmo)

        if (ammoToFill > 0 && Inventory.clearItems(player, ammoID, ammoToFill)) {
            gunData.ammo = (gunData.ammo ?? 0) + ammoToFill
        }

        setGunData(gunID, gunData)
        player.reloading = false
    }, reloadTime)

    reloadTimeouts.set(player, timeoutID)
}

export function gunReload(player, itemStack) {
    handleReload(player, itemStack, false)
}

export function tacticalReload(player, itemStack) {
    handleReload(player, itemStack, true)
}


export function cancelReload(player) {
    const timeoutID = reloadTimeouts.get(player)
    if (timeoutID !== undefined) {
        system.clearRun(timeoutID)
        reloadTimeouts.delete(player)
    }
    player.reloading = false
}