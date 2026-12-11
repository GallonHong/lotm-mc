import { world } from "@minecraft/server"

export function originIsPlayer(origin) {
    if (origin?.sourceEntity?.typeId !== "minecraft:player") return false
    return true
}

export function customCommandFeedback(origin, status, message, alt) {
    if (originIsPlayer(origin)) {
        if (world.gameRules.sendCommandFeedback) return { status: status, message: message }
        origin.sourceEntity.sendMessage(message)
        return
    }
    
    return { status: status, message: alt }
}