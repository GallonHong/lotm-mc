import { previousMainhandItems } from "../variables/others"
import { world, system } from "@minecraft/server"
import { Inventory } from "../utils/inventory"
import { isGun } from "../utils/guns/checks"



const ANIM = {
    IDLE: "animation.rifle.idle",
    WALK: "animation.rifle.walk",
    RUN: "animation.rifle.run",
    CROUCH_IDLE: "animation.rifle.crouch_idle",
    CROUCH_WALK: "animation.rifle.crouch_walk",

    WALK_IN: "animation.rifle.walk_in",
    WALK_OUT: "animation.rifle.walk_out",
    WALK_IN2: "animation.rifle.walk_in2",
    WALK_OUT2: "animation.rifle.walk_out2",

    RUN_IN: "animation.rifle.run_in",
    RUN_OUT: "animation.rifle.run_out",
    RUN_IN2: "animation.rifle.run_in2",
    RUN_OUT2: "animation.rifle.run_out2",

    CROUCH_IN: "animation.rifle.crouch_in",
    CROUCH_OUT: "animation.rifle.crouch_out",

    RELOAD_IDLE: "animation.rifle.idle_reload",
    RELOAD_WALK: "animation.rifle.walk_reload",
    RELOAD_RUN: "animation.rifle.run_reload",
    RELOAD_CROUCH: "animation.rifle.crouch_reload",
    RELOAD_CROUCH_WALK: "animation.rifle.crouch_walk_reload",

    FIRE_IDLE: "animation.rifle.idle_fire",
    FIRE_CROUCH: "animation.rifle.crouch_fire",
    FIRE_WALK: "animation.rifle.walk_fire",
    FIRE_RUN: "animation.rifle.run_fire",
    FIRE_CROUCH_WALK: "animation.rifle.crouch_walk_fire",

    AIM: "animation.rifle.aim",
    AIM_FIRE: "animation.rifle.aim_fire",
}

// YOUR EXACT DURATIONS
const RELOAD_DURATION_TICKS_BASE = {
    IDLE_RELOAD: 64,
    WALK_RELOAD: 56,
    RUN_RELOAD: 48,
    CROUCH_RELOAD: 70,
    CROUCH_WALK_RELOAD: 60,
}

const TRANSITION_TICKS = 5
const CLEAR_AFTER_UNEQUIP_TICKS = 20
const playerState = new Map()

function playLoop(player, anim, blend = 0.1) {
    const st = playerState.get(player.id) || {}
    if (st.currentLoop === anim && !st.isTransitioning) return
    player.playAnimation(anim, { blendInTime: 0, blendOutTime: 0, stopExpression: "0" })
    playerState.set(player.id, { ...st, currentLoop: anim, pendingLoop: null, isTransitioning: false })
}

function playTransition(player, anim, next) {
    player.playAnimation(anim, { blendInTime: 0, blendOutTime: 0, stopExpression: "0" })
    if (next) {
        system.runTimeout(() => {
            const st = playerState.get(player.id)
            if (st?.pendingLoop === next) playLoop(player, next, 0)
        }, TRANSITION_TICKS)
    }
}

function startReload(player, anim) {
    const handItem = previousMainhandItems.get(player.id)
    
    const RELOAD_DURATION_TICKS = {...RELOAD_DURATION_TICKS_BASE}
    const duration = RELOAD_DURATION_TICKS[anim.split(".")[2].toUpperCase()] || 60
    player.playAnimation(anim, { blendInTime: 0, blendOutTime: 0, stopExpression: "0" })

    const st = playerState.get(player.id)
    st.currentReload = anim
    st.reloadEndTick = system.currentTick + duration
    st.isReloading = true
    st.justFinishedReload = false
    playerState.set(player.id, st)
}

function clearAll(player) {
    try { player.playAnimation("animation.tpanim.clear"); } catch {}
    playerState.delete(player.id)
}

export function updateAnimations(player) {
    const item = Inventory.getMainHandItem(player)
    const holdingGun = isGun(item)
    const tick = system.currentTick
    let st = playerState.get(player.id) || {}

    // === Unequip ===
    if (st.wasHoldingGun && !holdingGun) {
        system.runTimeout(() => !isGun(Inventory.getMainHandItem(player)) && clearAll(player), CLEAR_AFTER_UNEQUIP_TICKS)
        playerState.set(player.id, { ...st, wasHoldingGun: false })
        return
    }
    if (!holdingGun) return void (playerState.has(player.id) && clearAll(player)); // middy note: next lvl compression, chatgpt. LMAOAO

    // Init state
    if (!playerState.has(player.id)) {
        playerState.set(player.id, {
            currentLoop: null, pendingLoop: null, isTransitioning: false,
            isReloading: false, currentReload: null, reloadEndTick: null, justFinishedReload: false,
            wasHoldingGun: true, lastGunId: item.typeId
        })
        st = playerState.get(player.id)
    }

    const vel = player.getVelocity()
    const speed = Math.hypot(vel.x, vel.z)
    const sneaking = player.isSneaking
    const sprinting = player.isSprinting
    const firing = player.firing === true
    const aiming = player.aiming === true

    // === RELOAD LOGIC ===
    if (player.reloading === true) {
        let reloadAnim = ANIM.RELOAD_IDLE
        if (sneaking) reloadAnim = speed > 0.02 ? ANIM.RELOAD_CROUCH_WALK : ANIM.RELOAD_CROUCH
        else if (sprinting && speed > 0.22) reloadAnim = ANIM.RELOAD_RUN
        else if (speed > 0.028) reloadAnim = ANIM.RELOAD_WALK

        if (st.currentReload !== reloadAnim) startReload(player, reloadAnim)
    }

    // Reload just finished this tick?
    if (st.isReloading && st.reloadEndTick && tick >= st.reloadEndTick) {
        st.isReloading = false
        st.currentReload = null
        st.reloadEndTick = null
        st.justFinishedReload = true;  // Force instant correct loop next frame
        playerState.set(player.id, st)
    }

    // === AIMING OVERRIDE ===
    if (aiming) {
        const target = firing ? ANIM.AIM_FIRE : ANIM.AIM
        if (st.currentLoop !== target) {
            player.playAnimation(target, { blendInTime: 0, blendOutTime: 0, stopExpression: "0" })
            st.currentLoop = target
        }
        playerState.set(player.id, st)
        return
    }

    // === BLOCK MOVEMENT WHILE RELOADING ===
    if (st.isReloading) {
        playerState.set(player.id, st)
        return
    }

    // === DETERMINE DESIRED BASE LOOP ===
    let desiredBase = ANIM.IDLE
    if (player.isOnGround) {
        if (sneaking) desiredBase = speed > 0.02 ? ANIM.CROUCH_WALK : ANIM.CROUCH_IDLE
        else if (sprinting && speed > 0.22) desiredBase = ANIM.RUN
        else if (speed > 0.028) desiredBase = ANIM.WALK
    }

    // === FIRING + MOVING = LOOPING FIRE ANIMATIONS ===
    if (firing && !st.isReloading) {
        let fireAnim = ANIM.FIRE_IDLE
        if (sneaking) fireAnim = speed > 0.02 ? ANIM.FIRE_CROUCH_WALK : ANIM.FIRE_CROUCH
        else if (sprinting && speed > 0.22) fireAnim = ANIM.FIRE_RUN
        else if (speed > 0.028) fireAnim = ANIM.FIRE_WALK
        else fireAnim = ANIM.FIRE_IDLE

        // Always loop moving fire anims
        if (fireAnim !== ANIM.FIRE_IDLE && fireAnim !== ANIM.FIRE_CROUCH) {
            playLoop(player, fireAnim, 0)
            return
        }

        // Idle/crouch fire = one-shot
        if (fireAnim === ANIM.FIRE_IDLE || fireAnim === ANIM.FIRE_CROUCH) {
            player.playAnimation(fireAnim, { blendInTime: 0, blendOutTime: 0, stopExpression: "0" })
        }
    }

    // === NORMAL MOVEMENT (with smart transitions) ===
    if (st.isTransitioning && st.pendingLoop) return

    const current = st.currentLoop || ANIM.IDLE

    // Force refresh right after reload ends (your main fix)
    const forceUpdate = st.justFinishedReload || desiredBase !== current

    if (!forceUpdate && !st.isTransitioning) {
        playLoop(player, desiredBase, 0)
        return
    }

    if (st.justFinishedReload) st.justFinishedReload = false

    // === TRANSITIONS (only when NOT coming from reload) ===
    if (!st.isReloading && st.currentLoop) {
        st.pendingLoop = desiredBase
        st.isTransitioning = true
        playerState.set(player.id, st)

        // From run → proper out
        if (current === ANIM.RUN) {
            const out = (desiredBase === ANIM.CROUCH_IDLE || desiredBase === ANIM.CROUCH_WALK) ? ANIM.RUN_OUT2 : ANIM.RUN_OUT
            playTransition(player, out, desiredBase)
            return
        }

        // Normal transitions
        if (current === ANIM.IDLE && desiredBase === ANIM.CROUCH_IDLE) { playTransition(player, ANIM.CROUCH_IN, desiredBase); return; }
        if (current === ANIM.CROUCH_IDLE && desiredBase === ANIM.IDLE) { playTransition(player, ANIM.CROUCH_OUT, desiredBase); return; }
        if (current === ANIM.CROUCH_IDLE && desiredBase === ANIM.CROUCH_WALK) { playTransition(player, ANIM.WALK_IN2, desiredBase); return; }
        if (current === ANIM.CROUCH_WALK && desiredBase === ANIM.CROUCH_IDLE) { playTransition(player, ANIM.WALK_OUT2, desiredBase); return; }
        if (current === ANIM.IDLE && desiredBase === ANIM.WALK) { playTransition(player, ANIM.WALK_IN, desiredBase); return; }
        if (current === ANIM.WALK && desiredBase === ANIM.IDLE) { playTransition(player, ANIM.WALK_OUT, desiredBase); return; }
        if ((current === ANIM.IDLE || current === ANIM.WALK || current === ANIM.CROUCH_IDLE || current === ANIM.CROUCH_WALK) && desiredBase === ANIM.RUN) {
            playTransition(player, (current === ANIM.CROUCH_IDLE || current === ANIM.CROUCH_WALK) ? ANIM.RUN_IN2 : ANIM.RUN_IN, desiredBase)
            return
        }
    }

    // Direct switch — this is used right after reload OR fallback
    playLoop(player, desiredBase, 0)
}

world.afterEvents.playerLeave.subscribe(d => playerState.delete(d.playerId))