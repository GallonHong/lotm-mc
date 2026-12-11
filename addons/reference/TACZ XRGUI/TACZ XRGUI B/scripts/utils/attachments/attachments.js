import { getGunData, setGunData, getGunConfig } from "../../utils/guns/guns"
import { getMaxAmmo } from "../../utils/guns/reload"
import { Attachments } from "../../variables/attachments"
import { Inventory } from "../../utils/inventory"
import { isGun } from "../../utils/guns/checks"
import { ItemStack } from "@minecraft/server"
import { Items } from "../others"
import { updateAttachments } from "../guns/attachments"


export class AttachmentsUtils {
    static isValidAttachment(attachmentIndex, category=undefined) {
        const attachments = Attachments.attachments
        if (!attachments[category]) return -1

        function search(category) {
            if (attachmentIndex in attachments[category]) return true
            return false
        }

        if (category === undefined) {
            for (const category in attachments) {
                let result = search(category)
                if (result) return true
            }
        } else return search(category)
    }


    static isAttached(player, category, attachmentIndex) {
        const itemStack = Inventory.getMainHandItem(player)
        if (!isGun(itemStack)) return false

        const gunID = itemStack.getDynamicProperty("gun:id")
        const gunData = getGunData(gunID)
        const attachments = gunData.attachments

        return attachments[category] === attachmentIndex
    }


    static getAttachmentData(category, attachmentIndex) {
        return Attachments.attachments[category][attachmentIndex]
    }


    static returnAttachment(player, category) {
        const itemStack = Inventory.getMainHandItem(player)
        const gunID = itemStack.getDynamicProperty("gun:id")
        const gunData = getGunData(gunID)

        const attachments = gunData.attachments
        const attachmentIndex = attachments[category]

        if (attachmentIndex === -1) return

        const attachmentItemID = this.getAttachmentData(category, attachmentIndex).itemID
        Inventory.addItem(player, new ItemStack(attachmentItemID))
    }


    // the mag can get smaller ( extended mag removed ): give back any rounds that no longer fit
    static fitAmmoToMagazine(player, itemStack) {
        const gunID = itemStack.getDynamicProperty("gun:id")
        const gunData = getGunData(gunID)
        const limit = getMaxAmmo(itemStack) + 1 // +1 for a round in the chamber
        const excess = (gunData.ammo ?? 0) - limit
        if (excess <= 0) return

        gunData.ammo = limit
        setGunData(gunID, gunData)
        const ammoID = getGunConfig(itemStack).ammo
        const leftover = player.getComponent("inventory")?.container.addItem(new ItemStack(ammoID, excess))
        if (leftover) player.dimension.spawnItem(leftover, player.location)
        player.sendMessage(`§eReturned ${excess} round(s) that no longer fit in the magazine`)
    }


    static attach(player, category, attachmentIndex) {
        const itemStack = Inventory.getMainHandItem(player)
        if (!isGun(itemStack)) { player.sendMessage(`§cYour not holding a gun!`); return }

        if (this.isAttached(player, category, attachmentIndex)) {
            player.sendMessage(`§cYou already have this Attachment equipped`)
            player.playSound(Attachments.soundEffects.failAttach)
            return
        }
        
        const attachmentData = this.getAttachmentData(category, attachmentIndex)
        if (Inventory.searchInv(player, attachmentData.itemID) <= 0) {
            player.sendMessage({
                rawtext: [
                    { text: "§cYou dont have any §7" },
                    { translate: `${Items.getDisplayName(attachmentData.itemID)}`, with: ["EN_US"] },
                    { text: "(s) §cin your inventory!" }
                ]
            })
            player.playSound(Attachments.soundEffects.failAttach)
            return
        }
        
        const gunID = itemStack.getDynamicProperty("gun:id")
        const gunData = getGunData(gunID)
        const attachments = gunData.attachments

        if (attachments[category] !== -1) this.returnAttachment(player, category) // give item back
        attachments[category] = attachmentIndex

        setGunData(gunID, gunData)
        Inventory.clearItems(player, attachmentData.itemID, 1)
        updateAttachments(player, itemStack)
        this.fitAmmoToMagazine(player, itemStack)

        player.sendMessage({
            rawtext: [
                { text: "§aAttached §7" },
                { translate: `${Items.getDisplayName(this.getAttachmentData(category, attachmentIndex).itemID)}`, with: ["EN_US"] },
                { text: " §aAttachment" },
            ]
        })
        player.playSound(Attachments.soundEffects.successAttach)
    }


    static detach(player, category) {
        const itemStack = Inventory.getMainHandItem(player)
        if (!isGun(itemStack)) { player.sendMessage(`§cYour not holding a gun!`); return }

        const gunID = itemStack.getDynamicProperty("gun:id")
        const gunData = getGunData(gunID)
        const attachments = gunData.attachments
        const attachmentIndex = attachments[category]
        if (attachmentIndex === -1) { player.playSound(Attachments.soundEffects.failDetach); return }

        this.returnAttachment(player, category)
        attachments[category] = -1
        setGunData(gunID, gunData)
        updateAttachments(player, itemStack)
        this.fitAmmoToMagazine(player, itemStack)

        player.sendMessage({
            rawtext: [
                { text: "§cDetached §7" },
                { translate: `${Items.getDisplayName(this.getAttachmentData(category, attachmentIndex).itemID)}`, with: ["EN_US"] },
                { text: " §cAttachment" },
            ]
        })
        player.playSound(Attachments.soundEffects.successDetach)
    }
}