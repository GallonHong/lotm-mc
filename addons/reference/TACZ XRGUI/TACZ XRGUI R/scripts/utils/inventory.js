import { getGunConfig, getGunData } from "./guns/guns"
import { addonWatermark } from "../variables/others"


const UNIVERSAL_AMMO_ID = "tacz:universal_ammo"
const AMMO_IDS = ["tacz:50bmg", "tacz:762x54r", "tacz:308", "tacz:308lapua", "tacz:45acp", "tacz:50ae", "tacz:545x39", "tacz:556x45", "tacz:762x39", "tacz:9mm", "tacz:9x18", "tacz:9x39"]
// ammo items that can also be paid for with universal ammo
const acceptedIds = (targetID) => AMMO_IDS.includes(targetID) ? [targetID, UNIVERSAL_AMMO_ID] : [targetID]

export class Inventory {
    static addItem(player, itemStack) { player.getComponent("inventory")?.container.addItem(itemStack) }

    static getItems(player, itemId) {
        const container = player?.getComponent("minecraft:inventory")?.container
        if (!container) return []
        
        const stacks = []
        for (let i = 0; i < container.size; i++) {
            const item = container.getItem(i)
            if (item && item.typeId === itemId) {
                stacks.push({ item, slot: i, amount: item.amount })
            }
        }
        return stacks
    }

    static searchInv(player, targetID) {
        if (targetID === undefined) return 0
        
        let itemCount = 0
        const ids = acceptedIds(targetID)
        const container = player.getComponent("inventory")?.container
        for (let slotIndex = 0; slotIndex < container.size; slotIndex++) {
            const item = container.getItem(slotIndex)
            if (!item || !ids.includes(item.typeId)) continue
            
            itemCount += item.amount
        }
        
        return itemCount
    }
    
    static clearItems(player, targetID, count) {
        if (!targetID || count <= 0) return 0
        
        let remaining = count
        const container = player.getComponent("inventory")?.container
        if (!container) return 0

        // exact ammo type first, universal ammo for whatever is left
        for (const id of acceptedIds(targetID)) {
            for (let slot = 0; slot < container.size; slot++) {
                if (remaining <= 0) break
                const item = container.getItem(slot)
                if (item?.typeId !== id) continue

                const stackQuantity = item.amount
                const take = Math.min(stackQuantity, remaining)
                remaining -= take

                if (stackQuantity <= take) container.setItem(slot, undefined)
                else {
                    item.amount = stackQuantity - take
                    container.setItem(slot, item)
                }
            }
        }
        return count - remaining
    }

    static getMainHandItem(player) { return player?.getComponent("equippable")?.getEquipment("Mainhand") }

    static setMainHandItem(player, itemStack) {
        player.getComponent("equippable")?.setEquipment("Mainhand", itemStack)
    }

    static setMainhandItemProperty(player, itemStack, dataSet={}) {
        for (const key of Object.keys(dataSet)) {
            itemStack.setDynamicProperty(key, dataSet[key])
        }
        
        player.getComponent("equippable")?.setEquipment("Mainhand", itemStack)
    }
}


function buildGunLore(item, gunConfig) {
    const baseLore = []
    const { ammoCount, maxDisplay } = resolveAmmoDisplay(item, gunConfig)
    let ammoLineInjected = false

    for (const line of gunConfig.lore ?? []) {
        if (typeof line !== "string") continue
        if (line === addonWatermark) continue

        if (line.includes("ammo/maxammo")) {
            baseLore.push(line.replace("ammo/maxammo", `${ammoCount}/${maxDisplay}`))
            ammoLineInjected = true
            continue
        }

        baseLore.push(line)
    }

    if (!baseLore.includes(addonWatermark)) baseLore.push(addonWatermark)
    return baseLore
}

function isLoresEqual(oldLores=[], newLores=[]) {
    if (oldLores.length !== newLores.length) return false
    
    for (let i = 0; i < oldLores.length; i++) {
        if (oldLores[i] !== newLores[i]) return false
    }
    
    return true
}


function resolveAmmoDisplay(item, gunConfig) {
    const gunID = item.getDynamicProperty("gun:id")
    const baseMax = gunConfig.magazine?.maxAmmo ?? 0
    if (!gunID) return { ammoCount: 0, maxDisplay: baseMax }

    const gunData = getGunData(gunID)
    const ammoCount = gunData?.ammo ?? 0
    const hasChamberRound = ammoCount > baseMax
    const maxDisplay = Math.max(baseMax + (hasChamberRound ? 1 : 0), ammoCount)
    return { ammoCount, maxDisplay }
}

export function ensureGunLore(player) {
    const container = player.getComponent("inventory")?.container
    if (!container) return

    const item = Inventory.getMainHandItem(player)
    if (!item) return

    const gunConfig = getGunConfig(item)
    if (!gunConfig) return
    
    const desiredLore = buildGunLore(item, gunConfig)
    const currentLore = item.getLore() ?? []
    if (isLoresEqual(currentLore, desiredLore)) return

    item.setLore(desiredLore)
    Inventory.setMainHandItem(player, item)
}