import { previousMainhandItems, playerHotbarSaves } from "../variables/others"
import { AttachmentVariables, hideUI } from "../utils/visuals"
import { updateAttachments } from "../utils/guns/attachments"
import { cancelReload } from "../utils/guns/reload"
import { getGunConfig } from "../utils/guns/guns"
import { prevHeldGun } from "../variables/guns"
import { Inventory } from "../utils/inventory"
import { isGun } from "../utils/guns/checks"
import { system } from "@minecraft/server"



export function unequipGun(player, prevItem) {
    if (!isGun(prevItem)) return

    const prevGunID = prevItem.getDynamicProperty("gun:id")
    updateUnequipTracking(player.id, prevGunID)
    cancelReload(player)
    player.unequipping = true
    player.startItemCooldown("attachable_unequip", 4)

    const gunConfig = getGunConfig(prevItem)
    const unequipTime = (gunConfig?.unequipTime ?? 1) * 20

    fakeUnequipAnim(player, prevItem, unequipTime)
}


function fakeUnequipAnim(player, gunItem, unequipTime) {
    const container = player.getComponent("inventory")?.container
    if (!container) return

    if (!playerHotbarSaves[player.id]) playerHotbarSaves[player.id] = {}
    const gunID = gunItem.getDynamicProperty("gun:id")

    for (let slot = 0; slot < 9; slot++) {
        if (playerHotbarSaves[player.id][slot]) continue

        const originalItem = container.getItem(slot)
        playerHotbarSaves[player.id][slot] = originalItem

        const fakeGun = gunItem.clone()
        fakeGun.lockMode = "slot"
        fakeGun.keepOnDeath = true
        fakeGun.setDynamicProperty("isFake", true)
        container.setItem(slot, fakeGun)

    }
    system.runTimeout(() => {
        if (!isGun(playerHotbarSaves[player.id][player.selectedSlotIndex])) hideUI(player)

        for (let slot = 0; slot < 9; slot++) {
            const originalItem = playerHotbarSaves[player.id][slot]
            container.setItem(slot, originalItem)
            delete playerHotbarSaves[player.id][slot]

            player.unequipping = false
            if (isGun(originalItem)) AttachmentVariables.setVariables(player, { "t.tp": 1 })

            const prevGun = prevHeldGun.get(player.id)
            if (prevGun?.gunID === gunID) prevHeldGun.delete(player.id)
        }

        updateAttachments(player, Inventory.getMainHandItem(player))
    }, unequipTime)
}

function updateUnequipTracking(playerId, gunId) {
    const prevGun = prevHeldGun.get(playerId)
    const currentTime = system.currentTick

    if (!prevGun || prevGun.gunID !== gunId) {
        prevHeldGun.set(playerId, { gunID: gunId, timestamp: currentTime })
        return true
    }
    return false
}




export function checkItemDrop(player) {
    const currentItem = Inventory.getMainHandItem(player)
    const prevItem = previousMainhandItems.get(player.id)

    previousMainhandItems.set(player.id, currentItem ? currentItem.clone() : null)

    // player unequip gun
    if (!isGun(prevItem) || isGun(currentItem)) return
    if (prevItem?.getDynamicProperty("isFake")) return
    const container = player.getComponent("inventory")?.container
    if (!container) return

    const prevGunID = prevItem.getDynamicProperty("gun:id")
    let foundInInventory = false
    for (let slot = 0; slot < container.size; slot++) {
        const slotItem = container.getItem(slot)
        
        if (slotItem?.getDynamicProperty("gun:id") !== prevGunID) continue
        if (slotItem?.typeId !== prevItem?.typeId) continue
        if (!slotItem) continue

        foundInInventory = true
        break
    }

    if (!foundInInventory) unequipGun(player, prevItem)
}