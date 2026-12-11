import { Particles } from "../utils/particles"
import { bulletTracers } from "./main"


function processBulletTracer(data) {
    const { projectile, source, dimension, location } = data
    if (!bulletTracers.includes(projectile.id)) return
    
    let startingPos
    try {
        startingPos = projectile.getDynamicProperty("tracerSpawn")
        if (startingPos) startingPos = JSON.parse(projectile.getDynamicProperty("tracerSpawn"))
        else startingPos = source?.getHeadLocation()
    } catch (e) {
        startingPos = source?.getHeadLocation()
    }

    Particles.spawnTracer(dimension, startingPos, location)

    for (let i = 0; i < bulletTracers.length; i++) {
        if (bulletTracers[i] !== projectile.id) continue
        bulletTracers.splice(i, 1); break
    }
}

export function triggerBulletEffects(data) {
    const { projectile, source, dimension, location, block } = data
    if (!dimension.isChunkLoaded(location)) return
    if (block?.typeId === "tacz:target_block") {
        processBulletTracer(data); return
    }
    if (projectile?.typeId !== "tacz:bullet") return
    if (source === undefined) return

    Particles.spawnBulletHole(dimension, location, block.location)
    processBulletTracer(data)
}