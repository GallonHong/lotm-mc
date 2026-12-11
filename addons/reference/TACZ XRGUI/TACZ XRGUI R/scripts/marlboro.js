import { world, system } from "@minecraft/server"

// Marlboro: holding the use button smokes it and gives a short regeneration (like the original RW pack)
const lastPuff = new Map()
world.afterEvents.itemStartUse.subscribe(({ source, itemStack }) => {
    if (itemStack?.typeId !== "tacz:marlboro") return
    const player = source
    const tick = system.currentTick
    if (tick - (lastPuff.get(player.id) ?? -1000) < 60) return
    lastPuff.set(player.id, tick)
    system.runTimeout(() => {
        try { player.addEffect("regeneration", 60, { amplifier: 0, showParticles: false }) } catch (e) {}
    }, 52)
})
