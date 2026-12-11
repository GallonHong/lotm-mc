import { getConsecutiveShots, processRecoilVector } from "../utils/guns/firing"
import { setProperty } from "../utils/guns/properties"
import { getGunConfig } from "../utils/guns/guns"
import { Particles } from "../utils/particles"
import { isGun } from "../utils/guns/checks"
import { system } from "@minecraft/server"
import { bulletTracers } from "./main"
import { Vector } from "../utils/math"


export function fireBullet(player, itemStack) {
    const gunConfig = getGunConfig(itemStack)
    const gunID = itemStack.getDynamicProperty("gun:id")

    //// Core ( firing the actual bullet )
    const headLoc = player.getHeadLocation()
    const firingVector = processRecoilVector(player, itemStack)
    const firingLoc = Vector.add(headLoc, Vector.scale(player.getViewDirection(), -0.5) )

    const bullet = player.dimension.spawnEntity("tacz:bullet", firingLoc)
    
    const projectileComp = bullet.getComponent("projectile")
    if (!projectileComp) return
    projectileComp.owner = player
    projectileComp.shoot(Vector.scale(firingVector, 100))
    ////

    
    //// Setup bullet data
    setProperty(bullet, "damage", gunConfig.damage ?? 10)
    setProperty(bullet, "playerSource", player)
    setProperty(bullet, "timeSpawned", Date.now())
    ////

    if (player.getItemCooldown("attachable_fire1") > 0) {
        player.startItemCooldown("attachable_fire1", 0)
        player.startItemCooldown("attachable_fire2", 10)
    } else {
        player.startItemCooldown("attachable_fire2", 0)
        player.startItemCooldown("attachable_fire1", 10)
    }
    

    //// Tracer
    const shotStreak = getConsecutiveShots(player, gunID)
    let tracerSpawnOffset
    if (!player.isSneaking) {
        const tracerRecoilConfig = { ...gunConfig.tracerRecoilConfig }
        const increment = { ...tracerRecoilConfig.increment }
        const max = { ...tracerRecoilConfig.max }
        for (const axis of Object.keys(increment)) {
            const scale = tracerRecoilConfig.scale * shotStreak
            const result = increment[axis] * Math.pow(scale, 1.1)
            increment[axis] = Math.min(max[axis], result)
        }
        tracerSpawnOffset = Vector.add(increment, gunConfig.tracerSpawnOffset)
    } else tracerSpawnOffset = { ...gunConfig.tracerSpawnOffsetCrouch }

    const tracerSpawnPos = Vector.add(headLoc, Vector.applyLocalVec(player.getViewDirection(), tracerSpawnOffset))
    bullet.setDynamicProperty("tracerSpawn", JSON.stringify(tracerSpawnPos))
    
    bulletTracers.push(bullet.id)
    system.runTimeout(() => {
        if (!bullet.isValid) return
        if (!bulletTracers.includes(bullet.id)) return         
        Particles.spawnTracer(bullet.dimension, tracerSpawnPos, bullet.location)
        for (let i = 0; i < bulletTracers.length; i++) {
            if (bulletTracers[i] === bullet.id) {bulletTracers.splice(i, 1); break}
        }
    }, 2)
    ////
}


export function gunShoot(player, itemStack) {
    if (!isGun(itemStack)) return
    const gunConfig = getGunConfig(itemStack)
    gunConfig.firingMethod.call(player, itemStack)
}