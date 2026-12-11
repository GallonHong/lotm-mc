import { AttachmentsUtils } from "./utils/attachments/attachments"
import { Attachments } from "./variables/attachments"
import { getGunConfig } from "./utils/guns/guns"
import { Inventory } from "./utils/inventory"
import { isGun } from "./utils/guns/checks"
import { system } from "@minecraft/server"


function openDialogue(player, npc, dialogue) {
    system.runTimeout(() => {
        if (dialogue === undefined) dialogue = `tacz:attachments_ui:category`

        const tag = `tacz:attachments-ui${npc.id}`
        npc.addTag(tag)

        // npc.target = player
        const prevGm = player.getGameMode()
        player.setGameMode("Survival")
        player.runCommand(`dialogue open @e[type=npc,tag="${tag}"] @s ${dialogue}`)
        player.setGameMode(prevGm)
        try { player.setRotation({ x: 0, y: player.getRotation().y }) } catch (e) {} // level the view for the side-on preview
    }, 1)
}

// the gun model reads this cooldown to know the menu is open ( side-on preview pose )
function keepMenuFlag(player) {
    if (player.attachmentsFlagRun !== undefined) system.clearRun(player.attachmentsFlagRun)
    player.attachmentsFlagRun = system.runInterval(() => {
        if (!player.isValid || !player.attachmentsUI?.isValid) {
            system.clearRun(player.attachmentsFlagRun)
            player.attachmentsFlagRun = undefined
            return
        }
        player.startItemCooldown("attachable_menu", 4)
    }, 2)
}

export function triggerAttachmentsUI(player) {
	if (player.attachmentsUI) {
		if (player.attachmentsUI.isValid) player.attachmentsUI?.remove()
		player.attachmentsUI = undefined
	}

	const NPC = player.dimension.spawnEntity("minecraft:npc", {...player.location, y:-63})
	NPC.nameTag = ""
	player.attachmentsUI = NPC

    const mainHandItem = Inventory.getMainHandItem(player)
    if (!isGun(mainHandItem)) return
    
    keepMenuFlag(player)
    let dialogue = "tacz:attachments_ui:category"
    if (getGunConfig(mainHandItem).customAttachmentUI) dialogue += `.${mainHandItem?.typeId.split(":")[1]}`
    openDialogue(player, NPC, dialogue)
}


function updateAttachmentPreview(player, NPC) {
    const attachments = Attachments.attachments
    if (NPC.attachment >= attachments[NPC.category].length) {
        player.startItemCooldown(`tacz:hide:attachments.${attachments[NPC.category]}`, 4)
        return
    }
    player.startItemCooldown(`tacz:attachments.${attachments[NPC.category][NPC.attachment].itemID}`, 4)
}

const actions = {
    exit(player, NPC) {
        if ((system.currentTick - actionsReceived[NPC.id].currentTick) < 5) return
        player.attachmentsUI = undefined
        NPC.remove()
    },

    "attachments": {
        default(player, NPC) {
            if ((system.currentTick - actionsReceived[NPC.id].currentTick) < 5) return
            NPC.attachment = 0
            updateAttachmentPreview(player, NPC)
        },

        next(player, NPC) {
            const targetIndex = ((NPC.attachment??0)+1)
            const attachments = Attachments.attachments

            NPC.attachment = targetIndex % (attachments[NPC.category].length+1)
            updateAttachmentPreview(player, NPC)
            player.playSound(Attachments.soundEffects.categoryNext)
        },

        back(player, NPC) {
            const attachments = Attachments.attachments
 
            NPC.attachment = (((NPC.attachment??0)-1) + (attachments[NPC.category].length+1)) % (attachments[NPC.category].length+1)
            updateAttachmentPreview(player, NPC)
            player.playSound(Attachments.soundEffects.categoryBack)
        },

        confirm(player, NPC) {
            const attachments = Attachments.attachments
            const attachmentIndex = ((NPC.attachment)??0)

            if (attachmentIndex >= attachments[NPC.category].length) AttachmentsUtils.detach(player, NPC.category)
            else AttachmentsUtils.attach(player, NPC.category, attachmentIndex)
        }
    },
}


function resolveCategories(player, NPC, actionCategory, action) {
    if (actionCategory !== "category") return
    const attachments = Attachments.attachments
    const flag = `tacz:attachments_ui:category.selected`

    if (action === "home") {
        player.startItemCooldown(`${flag}:${Object.keys(attachments)[0]}`, 4)
        return
    }

    NPC.category = Object.keys(attachments)[action]
    player.startItemCooldown(`${flag}:${NPC.category}`, 4)
}

function resolveDirectActions(player, NPC, message) {
    if (!(message in actions)) return
    actions[message](player, NPC)
}

function resolveAttachments(player, NPC, actionCategory, action) {
    if (!actions[actionCategory]) return
    if (!actions[actionCategory][action]) return
    actions[actionCategory][action](player, NPC)
}


const actionsReceived = {} // "NPC-ID": { "currentTick": currentTick, "actionID": actionID }

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
    if (sourceEntity?.typeId !== "minecraft:player") return
    if (id.split(":")[1] !== "attachments_ui") return

    const actionCategory = message.split(":")[0]
    const action = message.split(":")[1]
    const NPC = sourceEntity.attachmentsUI
    if (actionsReceived[NPC.id] === undefined) { actionsReceived[NPC.id] = { currentTick: 0, actionID: message } }

    resolveCategories(sourceEntity, NPC, actionCategory, action)
    resolveDirectActions(sourceEntity, NPC, message)
    resolveAttachments(sourceEntity, NPC, actionCategory, action)

    actionsReceived[NPC.id].currentTick = system.currentTick
    actionsReceived[NPC.id].actionID = system.action

}, { namespaces: ["tacz"] })