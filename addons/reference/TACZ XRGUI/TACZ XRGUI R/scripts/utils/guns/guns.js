import { gunDataPrefix, gunDefaults } from "../../variables/guns"
import { applyAttachmentStats } from "./attachments"
import { world } from "@minecraft/server"
import { isGun } from "./checks"


export function getGunData(gunID) {
    const dataIDFlag = `${gunDataPrefix}${gunID}`
    if (world.getDynamicProperty(dataIDFlag) === undefined) world.setDynamicProperty(dataIDFlag, JSON.stringify(gunDefaults))
    let result = JSON.parse(world.getDynamicProperty(dataIDFlag))
    if (typeof result["attachments"] === "string") result["attachments"] = JSON.parse(result["attachments"])
    
    return result
}

export function setGunData(gunID, gunData) {
    const dataIDFlag = `${gunDataPrefix}${gunID}`
    world.setDynamicProperty(dataIDFlag, JSON.stringify(gunData))
}

export function getGunConfig(itemStack) {
    if (!isGun(itemStack)) return undefined
    const gunConfig = applyAttachmentStats(itemStack)
    return gunConfig
}