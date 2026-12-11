import { updateAttachments } from "../utils/guns/attachments"
import { isGun, isMinigun } from "../utils/guns/checks"
import { getProperty } from "../utils/guns/properties"
import { triggerAttachmentsUI } from "../attachments"
import { getGunConfig } from "../utils/guns/guns"
import { triggerBulletEffects } from "./bulletFx"
import { targetBlockHit } from "../targetBlocks"
import { MiniGun, resolveAction } from "./main"
import { Inventory } from "../utils/inventory"
import { Particles } from "../utils/particles"
import { world } from "@minecraft/server"
import { gunRightClick } from "./reload"
import { FireModes } from "./fireModes"
import { unequipGun } from "./unequip"

import "./unequip"
import "./scopeZoom"



//// Core ( right clicks )
world.afterEvents.itemStartUse.subscribe(({ itemStack, source }) => {
    if (!isGun(itemStack)) return
    if (source?.typeId !== "minecraft:player") return

    if (source.getRotation().x < -88) { // trigger attachments UI
        triggerAttachmentsUI(source)
        return
    }

    source.firing = true
    if (getGunConfig(itemStack).firingMethod === FireModes.single) resolveAction(source, itemStack)
})

world.afterEvents.itemStopUse.subscribe(({ itemStack, source }) => {
    if (!isGun(itemStack)) return
    if (source?.typeId !== "minecraft:player") return
    if (!source.firing) return

    source.firing = false
    source.preFire = false

    if (isMinigun(itemStack)) MiniGun.stopFiring(itemStack)
})
////



//// Interaction ( right click, reload, etc )
world.afterEvents.entityHitBlock.subscribe(({ damagingEntity }) => {
    if (damagingEntity?.typeId !== "minecraft:player") return
    if (!isGun(Inventory.getMainHandItem(damagingEntity))) return
    if (damagingEntity.firing || damagingEntity.preFiring || damagingEntity.reloading) return

    gunRightClick(damagingEntity)
})

world.afterEvents.entityHitEntity.subscribe(({ damagingEntity }) => {
    if (damagingEntity?.typeId !== "minecraft:player") return
    const itemHeld = Inventory.getMainHandItem(damagingEntity)
    if (!isGun(itemHeld)) return

    if (damagingEntity.firing || damagingEntity.preFiring || damagingEntity.reloading) return

    gunRightClick(damagingEntity)
})
////



//// Bullet hit entity
world.afterEvents.projectileHitEntity.subscribe(event => {
    const { dimension, projectile } = event
    const entityHit = event.getEntityHit()?.entity
    if (!entityHit || !projectile) return

    const owner = event.source
    if (projectile?.typeId === "tacz:bullet" && owner?.id !== getProperty(projectile, "playerSource")?.id) return
    
    if (!getProperty(projectile, "damage")) return
    entityHit.applyDamage(getProperty(projectile, "damage"), {
        damagingEntity: owner,
        cause: "selfDestruct"
    })

    let startingPos
    try {
        startingPos = projectile.getDynamicProperty("tracerSpawn")
            ? JSON.parse(projectile.getDynamicProperty("tracerSpawn"))
            : owner?.getHeadLocation()
    } catch (e) {
        startingPos = owner?.getHeadLocation()
    }
    const endingPos = event.location
    Particles.spawnTracer(dimension, startingPos, endingPos)

    if (projectile.isValid) projectile.kill()
})
////


world.afterEvents.playerHotbarSelectedSlotChange.subscribe(({ itemStack, player, previousSlotSelected }) => {
    // gun unequip
    const container = player.getComponent("inventory")?.container
    const prevItem = container?.getItem(previousSlotSelected)
    if (!prevItem || !isGun(prevItem)) return
    if (prevItem.getDynamicProperty("isFake")) return
    
    unequipGun(player, prevItem)
})


world.afterEvents.projectileHitBlock.subscribe(event => {
    const { source, projectile, location, dimension } = event
    const block = event.getBlockHit()?.block
    if (event.projectile?.typeId !== "tacz:bullet") return

    const data = {
        block: block,
        source: source,
        projectile: projectile,
        location: location,
        dimension: dimension
    }
    triggerBulletEffects(data)
    try { event.projectile.remove() } catch (e) {}

    // Target Block thing
    if (block) targetBlockHit(block)
})



// the "explode" component in the bullet json doesnt seem to be doing a good job
// at actually removing unnecessary bullets thats unloaded
// so i added this :sob:
world.afterEvents.entityLoad.subscribe(({ entity }) => { 
	if (entity?.typeId !== "tacz:bullet") return
	const timeDiff = (getProperty(entity, "timeSpawned") ?? 0) - Date.now
	if (timeDiff > 3) entity.remove()
})



// world.afterEvents.itemReleaseUse.subscribe(({ source, itemStack }) => {
//     if (source?.typeId !== "minecraft:player") return
//     if (!isGun(itemStack)) return

//     const currentMainhand = Inventory.getMainHandItem(source)
//     if (!currentMainhand || currentMainhand.typeId !== itemStack.typeId) {
//         hideUI(source)
//     }
// })