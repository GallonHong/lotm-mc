import { ItemStack, ItemTypes, system } from "@minecraft/server"


export function newID() { return String(Date.now()) }

export function stopSound(player, soundId) {
    system.run(() => { player.runCommand(`stopsound @s ${soundId}`) })
}

export class Items {
    static getDisplayName(item) {
        if (item instanceof ItemStack) { return item.localizationKey }
        
        if (typeof item === "string") {
            if (!ItemTypes.get(item)) return item
            const itemStack = new ItemStack(item)
            return itemStack.localizationKey
        }
    }
}

export function fullCopy(obj) {
    if (typeof obj === "function") return obj
    if (typeof obj !== "object") return obj
    
    if (Array.isArray(obj)) {
        const copy = []
        for (const value of obj) { copy.push(value) }
        return copy
    }

    const copy = {}
    for (const key in obj) {
        if (key === "firingMethod") { copy[key] = obj[key]; continue }
        copy[key] = fullCopy(obj[key])
    }

    return copy
}