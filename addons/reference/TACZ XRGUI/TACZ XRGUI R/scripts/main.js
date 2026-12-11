// generic ( others/utils )
import { ensureGunLore, Inventory } from "./utils/inventory"
import { updateWalkDirection } from "./utils/walkDirection"
import { AttachmentVariables } from "./utils/visuals"
import { updateLoreDelay } from "./variables/others"
//

// guns
import { syncGunVisiblity } from "./utils/guns/checks"
import { updateFireDelay } from "./utils/guns/firing"
import { checkItemDrop } from "./guns/unequip"
import { gunMain } from "./guns/main"
//

// blocks
import { targetDestroy } from "./targetBlocks"
import "./targetBlocks"
import "./marlboro"
//

// animations/visuals
import { updateAnimations } from "./animations/tpanims"
import { updateGunSway } from "./animations/gunsway"
import "./animations/tpanims"
//

// minecraft API imports
import { updateAttachments } from "./utils/guns/attachments"
import { system, world } from "@minecraft/server"
import { getGunData } from "./utils/guns/guns"
import { newID } from "./utils/others"
//


const regularTasks = {
	"guns": {
		maxTime: 0,
		func: () => {
			for (const player of world.getAllPlayers()) {
				syncGunVisiblity(player)
				updateFireDelay(player)
				checkItemDrop(player)
				gunMain(player)

				updateWalkDirection(player)
				updateAnimations(player)
				updateGunSway(player)
			}
		}
	},
	"updateLore": {
		maxTime: updateLoreDelay,
		func: () => { for (const player of world.getAllPlayers()) ensureGunLore(player) }
	},
	"applyVariables": { // applies all variable changes
		maxTime: 5,
		func: () => { AttachmentVariables.applyVariables() }
	},
	// "test": {
	// 	maxTime: 0,
	// 	func: () => {
	// 		for (const player of world.getAllPlayers()) {
	// 			const mainhandItem = Inventory.getMainHandItem(player)
	// 			if (!isGun(mainhandItem)) continue
	// 			const gunID = mainhandItem.getDynamicProperty("gun:id")
	// 			const gunData = getGunData(gunID)
	// 			player.onScreenDisplay.setActionBar(`${JSON.stringify(gunData.attachments, null, 2)}`)
	// 		}
	// 	}
	// }
}
system.runInterval(() => {
	for (const timer in regularTasks) {
		const timerData = regularTasks[timer]
		timerData.timer = ((timerData?.timer||0)+1) % timerData.maxTime
		if (!timerData.timer) timerData.func()
	}
}, 1)



//// fix for "t.tp=1 sometimes not registering on client side" ( i have no idea if this is the actual cause )
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
	if (!initialSpawn) return

	const taskID = `${player.id}${newID()}`
	regularTasks[taskID] = {
		maxTime: 10,
		func: () => {
			AttachmentVariables.clearBeforeVars(player)
			updateAttachments(player, Inventory.getMainHandItem(player))
			AttachmentVariables.setVariables(player, { "t.tp": 1 })
		}
	}
	system.runTimeout(() => { delete regularTasks[taskID] }, 200) // delete task 10s later
})
////



world.afterEvents.playerBreakBlock.subscribe(event => {
	const { block, brokenBlockPermutation } = event
	if (brokenBlockPermutation?.type?.id !== "tacz:target_block") return
	targetDestroy(block, brokenBlockPermutation)
})