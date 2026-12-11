import { transitionMaps } from "../variables/animations/tpp/transitionMaps"
import { gunTypes } from "../variables/animations/tpp/gunTypes"
import { ANIMs } from "../variables/animations/tpp/animations"
import { Inventory } from "../utils/inventory"
import { isGun } from "../utils/guns/checks"
import { system, world } from "@minecraft/server"
import { Vector } from "../utils/math"



function playAnimation(player, anim, options={ stopExpression: "0" }) {
    const mainhandItem = Inventory.getMainHandItem(player)
    if (mainhandItem?.typeId in gunTypes) anim = anim.replace(/(?<=animation\.)\w+(?=\.\w+)/g, gunTypes[mainhandItem?.typeId].name)
    if (player?.currentState?.prevAnim === anim) return

    player.playAnimation(anim, options)
}


function animLoop(player, anim) {
    playAnimation(player, anim)
    player.currentState = {...player.currentState, prevAnim: anim }
}


function animTransition(player, transitionAnim, nextAnim) {
    player.currentState = { ...player.currentState, transitioning: true }
    playAnimation(player, transitionAnim)

    system.runTimeout(() => {
        player.currentState = { ...player.currentState, transitioning: false }
        animLoop(player, nextAnim)
    }, 5)
}


export function updateAnimations(player) {
    const mainhandItem = Inventory.getMainHandItem(player)
    if (!isGun(mainhandItem)) { // Clear anim and tracking if player unequips gun
        if (player.currentState === undefined) return
        playAnimation(player, "animation.tpanim.clear", { stopExpression: "1" })
        player.currentState = undefined
        return
    }
    
    if (player.currentState === undefined) { // Start anim IDLE if player equips gun
        player.currentState = { prevAnim: undefined }
        animLoop(player, ANIMs.IDLE)
    }
    
    const currentState = player.currentState
    if (currentState?.transitioning) return

    let targetAnim = ANIMs.IDLE
    let isMoving = Vector.getDist({x:0,y:0}, player?.inputInfo?.getMovementVector()) !== 0

    if (player.isSneaking) {
        if (isMoving) targetAnim = ANIMs.CROUCH_WALK
        else targetAnim = ANIMs.CROUCH_IDLE
    }
    if (isMoving && !player.isSneaking) { targetAnim = player.isSprinting ? ANIMs.RUN : ANIMs.WALK }
    if (player.reloading) {
        if (!isMoving && !player.isSneaking && !player.isSprinting) targetAnim = ANIMs.RELOAD_IDLE
        if (isMoving && !player.isSneaking && !player.isSprinting) targetAnim = ANIMs.RELOAD_WALK
        if (!isMoving && player.isSneaking && !player.isSprinting) targetAnim = ANIMs.RELOAD_CROUCH
        if (isMoving && player.isSneaking && !player.isSprinting) targetAnim = ANIMs.RELOAD_CROUCH_WALK
        if (isMoving && player.isSprinting) targetAnim = ANIMs.RELOAD_RUN
    }
    if (player.firing) {
        if (!isMoving && !player.isSneaking && !player.isSprinting) targetAnim = ANIMs.FIRE_IDLE
        if (isMoving && !player.isSneaking && !player.isSprinting) targetAnim = ANIMs.FIRE_WALK
        if (!isMoving && player.isSneaking && !player.isSprinting) targetAnim = ANIMs.FIRE_CROUCH
        if (isMoving && player.isSneaking && !player.isSprinting) targetAnim = ANIMs.FIRE_CROUCH_WALK
        if (isMoving && !player.isSneaking && player.isSprinting) targetAnim = ANIMs.FIRE_RUN
    }

    const transitions = transitionMaps[targetAnim]
    if (!transitions) return

    const transition = transitions[currentState?.prevAnim] || transitions["default"]
    if (!transition || currentState.prevAnim === targetAnim) return
    if (targetAnim === transition) animLoop(player, targetAnim)
    else animTransition(player, transition, targetAnim)
}