import { AttachmentsUtils } from "../attachments/attachments"
import { Attachments } from "../../variables/attachments"
import { AttachmentVariables } from "../visuals"
import { fireArms } from "../../variables/guns"
import { fullCopy } from "../others"
import { getGunData } from "./guns"
import { isGun } from "./checks"
import { world } from "@minecraft/server"


export function triggerAttachmentVariables(player, gunData) {
	const transferData = {}
	for (const category of Object.keys(Attachments.attachments)) {
		const categoryVal = gunData.attachments?.[category]
		transferData[`t.${category}`] = categoryVal
	}

	AttachmentVariables.setVariables(player, transferData)
}

export function updateAttachments(player, itemStack) {
	if (!isGun(itemStack)) return
	const gunID = itemStack.getDynamicProperty("gun:id")
	const gunData = getGunData(gunID)
	triggerAttachmentVariables(player, gunData)
}

export function applyAttachmentStats(itemStack) {
	function recursiveChange(obj, modifiers={}) {
		function recursiveOperation(obj, modifiers, operation) {
			for (const key in obj) {
				if (modifiers[key] === undefined) continue
				if (typeof obj[key] === "object") { recursiveOperation(obj[key], modifiers[key], operation); continue }

				if (operation === ":adders") obj[key] += modifiers[key]
				else if (operation === ":scalars") obj[key] *= modifiers[key]
				else if (operation === ":setters") obj[key] = modifiers[key]
			}
		}

		for (const modifierOp in modifiers) recursiveOperation(obj, modifiers[modifierOp], modifierOp)
	}


	if (!isGun(itemStack)) return {}

	const gunID = itemStack.getDynamicProperty("gun:id")
	const gunAttachments = getGunData(gunID).attachments
	const gunConfig = fullCopy(fireArms[itemStack?.typeId])

	for (const category in gunAttachments) {
		const attachmentData = AttachmentsUtils.getAttachmentData(category, gunAttachments[category])
		if (gunAttachments[category] === -1) continue
		recursiveChange(gunConfig, attachmentData.modifiers)
	}

	return gunConfig
}