import { playerById } from './utils/playerFrame.js';
import { ArmorEngine } from './armorEngine.js';
import {RIOT_REFLECT} from './utils/shieldRules.js';
import { EquipmentWear } from './equipmentWear.js';
import { pvpCanAttack, isPvpParticipant, isPvpDowned } from './utils/pvpRules.js';
import { world, system, EntityDamageCause, EquipmentSlot } from '@minecraft/server';
import { isProtectedTeammate } from './utils/teamRules.js';
import { resolveBlockRaycastHit } from './utils/raycastUtils.js';

import {placeFlashLight} from './utils/flashLight.js';

export class ShieldEngine {
 static triggerReflect(player) {
  if (!player?.isValid || !pvpCanAttack(player)) return;
  const remaining=player.getItemCooldown(RIOT_REFLECT.category);
  if (remaining > 0) {
   player.onScreenDisplay.setActionBar('反甲盾充能中 · '+Math.ceil(remaining/20)+' 秒');
   return;
  }
  player.startItemCooldown(RIOT_REFLECT.category,RIOT_REFLECT.cooldown);
  player.onScreenDisplay.setActionBar('§e动能反伤已开启 · 持续 5 秒');
  const head = player.getHeadLocation();
  const aim = player.getViewDirection();
  const shieldPos = { x: head.x + aim.x, y: head.y + aim.y - 0.25, z: head.z + aim.z };
  player.dimension.playSound('test_gun.liegui_charge_latch', shieldPos, { volume: 1, pitch: 0.85 });
  player.dimension.spawnParticle('test_gun:arc_spark', shieldPos);
 }

 static flashCooldowns = new Map(); // playerId -> remainingTicks
 static blindedMobs = new Map();

 static stunTarget(target, ticks) {
  const active = this.blindedMobs.get(target.id);
  if (active && active.remainingTicks >= ticks) return;
  try { target.addEffect('slowness', ticks, { amplifier: 255, showParticles: false }); } catch {}
  try { target.runCommand('event entity @s minecraft:stop_aggro'); } catch {}
  target.addTag('tg_flash_stunned');
  this.blindedMobs.set(target.id, { entity: target, remainingTicks: ticks });
 }

 /**
  * 处理闪盾右键触发强光闪光技能
  * @param {Player} player 
  * @param {ItemStack} item 
  */
 static applyFlash(target,arenaFlash){
      // 检查目标是否佩戴【堡垒重装防暴面罩】(免疫闪光致盲与定身)
      const targetEqu = target.typeId==='apoc:pvp_bot' ? undefined : target.getComponent?.('minecraft:equippable');
      const targetHead = targetEqu?.getEquipment(EquipmentSlot.Head);
      if (targetHead && targetHead.typeId.includes('armor_mob_mask')) {
       if (target.typeId === 'minecraft:player') {
        target.onScreenDisplay?.setActionBar?.('§6【堡垒防暴面罩】遮光滤镜完全阻断强光致盲！§r');
       }
       return false;
      }

      // 1. 原版视觉效果 (对玩家有效)
      if(arenaFlash){
       this.stunTarget(target,10);
       if(target.typeId==='minecraft:player'){
        try{target.camera.fade({fadeColor:{red:1,green:1,blue:1},fadeTime:{fadeInTime:.05,holdTime:.16,fadeOutTime:.54}});}catch{}
       }
      }else if (target.typeId === 'apoc:pvp_bot') this.stunTarget(target, 70);
      target.addEffect('blindness', arenaFlash?30:70, { amplifier: 0, showParticles: false });
      target.addEffect('darkness', arenaFlash?30:70, { amplifier: 0, showParticles: false });

      if (!arenaFlash && target.typeId !== 'apoc:pvp_bot') this.stunTarget(target, 70);
      target.addEffect('weakness', arenaFlash?10:80, { amplifier: 255, showParticles: false });
      try { if (target.typeId === 'xp_backrooms:smiler') target.triggerEvent('xp_backrooms:fade'); } catch {}
  return true;
 }
 static triggerFlash(player, item) {
  if (!pvpCanAttack(player)) return;
  if (!player || !player.isValid) return false;
  if (!item || item.typeId !== 'test_gun:flash_shield') return false;

  const cd = this.flashCooldowns.get(player.id) || 0;
  if (cd > 0) {
   const remainingSec = (cd / 20).toFixed(1);
   player.onScreenDisplay?.setActionBar?.(`§7[G52 战术闪光充能中... 剩余 ${remainingSec}s]§r`);
   return false;
  }

  // 设置 14 秒冷却
  this.flashCooldowns.set(player.id, 280);

  const dim = player.dimension;
  const pLoc = player.location;
  const viewDir = player.getViewDirection();
  const headLoc = player.getHeadLocation();

  const flashPos = {
   x: headLoc.x + viewDir.x * 0.8,
   y: headLoc.y + viewDir.y * 0.8,
   z: headLoc.z + viewDir.z * 0.8
  };

  try {
   const reach = 2.5;
   const hit = dim.getBlockFromRay(headLoc, viewDir, {maxDistance: reach, includeLiquidBlocks: true, includePassableBlocks: true});
   const pos = resolveBlockRaycastHit(hit, viewDir)?.visual ?? {
    x: headLoc.x + viewDir.x * reach,
    y: headLoc.y + viewDir.y * reach,
    z: headLoc.z + viewDir.z * reach
   };
   placeFlashLight(dim,pos);
  } catch (error) {
   console.warn('[G52] Flash light placement:', error);
  }

  // 1. 播放高压闪光与高频耳鸣音效
  try {
   dim.playSound('test_gun.flashbang', flashPos, { volume: 2.5, pitch: 1.0 });
  } catch {}

  // 2. 强光粒子爆发与屏幕剧烈震颤
  try {
   if(dim.id!=='apoc_backrooms:liminal') dim.spawnParticle('test_gun:flash_particle_white', flashPos);
   dim.spawnParticle('minecraft:sonic_explosion', flashPos);
   dim.spawnParticle('minecraft:basic_flame_particle', flashPos);
   if(player.typeId==='minecraft:player')player.runCommand('camerashake add @s 0.20 0.25 rotational');
  } catch {}

  player.onScreenDisplay?.setActionBar?.('§5【G52 战术超能闪光】§e强光致盲已释放!§r');

  // 3. 前方 7.0 格 110° 扇形范围真致盲与 AI 瘫痪
  const radius = 7.0;
  try {
   const nearby = dim.getEntities({
    location: pLoc,
    maxDistance: radius
   });

   for (const target of nearby) {
    if (!target || !target.isValid || target.id === player.id) continue;
    if (target.hasTag?.('tg:dbss_possessed') || isProtectedTeammate(player, target)) continue;
    if (target.typeId === 'minecraft:item' || target.typeId === 'minecraft:xp_orb') continue;

    const tLoc = target.location;
    const dx = tLoc.x - pLoc.x;
    const dy = (tLoc.y + 1.0) - (pLoc.y + 1.6);
    const dz = tLoc.z - pLoc.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.1 || dist > radius) continue;

    // 视线夹角 (Dot product)
    const toTargetX = dx / dist;
    const toTargetY = dy / dist;
    const toTargetZ = dz / dist;
    const dot = toTargetX * viewDir.x + toTargetY * viewDir.y + toTargetZ * viewDir.z;

    const arenaFlash=isPvpParticipant(player);
    if(arenaFlash){
     if(dot<.574 || isPvpDowned(target))continue;
     const eye=target.getHeadLocation(),len=Math.hypot(eye.x-headLoc.x,eye.y-headLoc.y,eye.z-headLoc.z);
     if(len>.05&&dim.getBlockFromRay(headLoc,{x:(eye.x-headLoc.x)/len,y:(eye.y-headLoc.y)/len,z:(eye.z-headLoc.z)/len},
       {maxDistance:len,includeLiquidBlocks:false,includePassableBlocks:false}))continue;
    }
    if (dot >= 0.25) {
     // 命中正面扇形！
     try {
      if(!this.applyFlash(target,arenaFlash))continue;
     } catch {}

     // 物理击退与致盲火花
     try {
      dim.spawnParticle('minecraft:critical_hit_emitter', tLoc);
      const kl = Math.hypot(toTargetX, toTargetZ);
      const factor = target.hasTag('pvp:active') ? 0.1 : 1;
      if (kl > 1e-6 && !ArmorEngine.hasRegionalKnockbackImmunity(target)) target.applyKnockback({ x: (toTargetX / kl) * 0.5 * factor, z: (toTargetZ / kl) * 0.5 * factor }, 0.1 * factor);
     } catch {}

     // 如果是玩家目标，给予震屏与提示
     try {
      if (target.typeId === 'minecraft:player') {
       target.runCommand('camerashake add @s 0.25 0.30 rotational');
       target.onScreenDisplay?.setActionBar?.('§c你被 G52 战术闪盾致盲! 视野与行动力丧失!§r');
      }
     } catch {}
    }
   }
  } catch (e) {
   console.warn('ShieldEngine flash hit error:', e);
  }

  return true;
 }

 static tick() {
  // 1. 冷却倒计时
  for (const [pId, cd] of this.flashCooldowns.entries()) {
   if (cd <= 1) {
    this.flashCooldowns.delete(pId);
    try {
     const p = playerById(pId);
     if (p && p.isValid) {
      p.onScreenDisplay?.setActionBar?.('§a【G52 战术闪盾】高压电容充能完毕!§r');
     }
    } catch {}
   } else {
    this.flashCooldowns.set(pId, cd - 1);
   }
  }

  // 2. 维持怪物致盲混乱、打乱朝向与失能眩晕特效
  if (this.blindedMobs.size > 0) {
   for (const [mId, info] of this.blindedMobs.entries()) {
    try {
     const mob = info.entity;
     if (!mob || !mob.isValid) {
      this.blindedMobs.delete(mId);
      continue;
     }

     info.remainingTicks--;

     // 每 2 刻强制打乱怪物视角方向 (模拟双目失明乱转与无法瞄准)
     if (info.remainingTicks % 2 === 0) {
      try {
       mob.setRotation({
        x: (Math.random() - 0.5) * 110, // 向上/向下乱望
        y: Math.random() * 360 - 180  // 360° 随机乱转
       });
      } catch {}
     }
     if (mob.typeId?.startsWith('xp_backrooms:')) {
      try { mob.clearVelocity?.(); } catch {}
     }

     // 头部持续产生眩晕失能粒子 (Dazed / Stunned Stars)
     if (info.remainingTicks % 5 === 0) {
      try {
       const mLoc = mob.location;
       mob.dimension.spawnParticle('minecraft:camera_shoot_explosion', {
        x: mLoc.x,
        y: mLoc.y + 1.8,
        z: mLoc.z
       });
       mob.dimension.spawnParticle('minecraft:critical_hit_emitter', {
        x: mLoc.x + (Math.random() - 0.5) * 0.4,
        y: mLoc.y + 1.9,
        z: mLoc.z + (Math.random() - 0.5) * 0.4
       });
      } catch {}
     }

     if (info.remainingTicks <= 0) {
      try { mob.removeTag('tg_flash_stunned'); } catch {}
      this.blindedMobs.delete(mId);
     }
    } catch (err) {
     this.blindedMobs.delete(mId);
    }
   }
  }
 }

 /**
  * 原生受伤事件仅保留兼容入口；受管盾牌抵扣/减伤在 DamageHandler 前置结算
  * @param {Player} player 
  * @param {Object} damageSource 
  * @param {number} damage 
  */
 static handleDamageReduction() {
  // API 1.15 afterEvents.entityHurt is too late to block a native hit.
  // No health refund, reflection or duplicate wear here. Scripted bullets are
  // mitigated before applyDamage in DamageHandler; vanilla shields stay native.
 }
}
