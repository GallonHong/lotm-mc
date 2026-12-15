import { pvpCanAttack, canTargetPvpBot } from './utils/pvpRules.js';
import { GunVisuals } from './gunVisuals.js';
import { getCurrentAmmo } from './utils/gunUtils.js';
import { updateActionBar, showAmmoHUD } from './ui.js';
import { fireBullet } from './utils/shootUtils.js';
import { ArcEngine } from './arcEngine.js';
import { system, world } from '@minecraft/server';
import { isProtectedTeammate } from './utils/teamRules.js';

export class SkillManager {
 static skillCooldowns = new Map();
 static activeOverdrive = new Map();
 static javelinLocks = new Map();

 static isJavelinJammed(target) {
  return target?.typeId === 'ab_ve:ka52' && target.getProperty('ab_ve:flares_active');
 }

 static canTrackBot(player,target){
  return canTargetPvpBot(player,target);
 }

 static canSmartAim(player,ent) {
  if (!ent?.isValid || ent.id === player.id) return false;
  const id = ent.typeId;
  if (id === 'apoc:pvp_bot') return canTargetPvpBot(player,ent);
  return id !== 'minecraft:player' && id !== 'minecraft:item' && id !== 'minecraft:xp_orb' &&
   id !== 'sapi:secure_safe' && !isProtectedTeammate(player,ent);
 }

 static getJavelinTarget(player) {
  const lock = player ? this.javelinLocks.get(player.id) : null;
  if (!lock || !lock.locked || !lock.targetId) return null;
  const target=world.getEntity(lock.targetId);
  if(!target?.isValid||this.isJavelinJammed(target)||target.typeId==='apoc:pvp_bot'&&!this.canTrackBot(player,target))return null;
  return lock.targetId;
 }

 static isOverdriveActive(player) {
  return this.activeOverdrive.has(player.id);
 }

 static getRemainingCooldown(player) {
  const cd = this.skillCooldowns.get(player.id) || 0;
  return Math.max(0, Math.ceil(cd / 20));
 }

 static tryActivateSkill(player, gun) {
  if (!pvpCanAttack(player)) return;
  if (!gun || !gun.hasSkill || gun.bloodPact) return false;

  if (this.isOverdriveActive(player)) return false;

  const remainingTicks = this.skillCooldowns.get(player.id) || 0;
  if (remainingTicks > 0) {
   showAmmoHUD(player,gun,getCurrentAmmo(player,gun));
   try {
    player.dimension.playSound('random.click', player.location, { volume: 0.6, pitch: 0.8 });
   } catch {}
   return false;
  }

  const cooldownTicks = Math.floor((gun.skillCooldownSec || 25) * 20);
  this.skillCooldowns.set(player.id, cooldownTicks);

  // Keep the buff and healing budget local to this activation.
  if (gun.id === 'test_gun:vector') {
   const durationTicks = Math.floor((gun.skillDurationSec || 5.0) * 20);
   this.activeOverdrive.set(player.id, {
    remainingTicks: durationTicks,
    totalTicks: durationTicks,
    gun: {...gun, stats:{...gun.stats, damage:gun.stats.damage*1.25},
     overdrive:{critBonus:.15, drain:.03, remainingHeal:10}}
   });
   try {
    const pLoc = player.location;
    player.addEffect('speed', durationTicks, { amplifier: 1, showParticles: false });
    // 播放专属 Apex 战术过载激活音效组合
    player.dimension.playSound('test_gun.vector_skill', pLoc, { volume: 2.0, pitch: 1.0 });
    player.dimension.playSound('beacon.power', pLoc, { volume: 1.5, pitch: 1.3 });
    player.dimension.playSound('respawn_anchor.charge', pLoc, { volume: 1.5, pitch: 1.2 });
    player.dimension.spawnParticle('minecraft:sonic_explosion', {
     x: pLoc.x,
     y: pLoc.y + 1,
     z: pLoc.z
    });
   } catch {}
   updateActionBar(player, '§6【暴走狂潮】§f5秒无限弹药 §c攻击+25% §e暴击+15% §d吸血3%');
   return true;
  }

  return false;
 }

 static tick(player, currentGun) {
  const id = player.id;
  const cd = this.skillCooldowns.get(id) || 0;
  if (!cd && !currentGun?.isJavelin && !this.javelinLocks.has(id) &&
      !this.activeOverdrive.has(id)) return;
  if (!pvpCanAttack(player)) return;
  if (cd > 0) {
   this.skillCooldowns.set(player.id, cd - 1);
  }

  // Javelin 潜行瞄准与锁定进度（粘滞锁定 + 窄捕获/宽维持 + 脱靶宽限，锁定需 24 ticks = 1.2s）
  if (currentGun?.isJavelin && player.isSneaking) {
   const dim = player.dimension;
   const head = player.getHeadLocation();
   const view = player.getViewDirection();
   const isLockableTarget = (ent) => {
    if (!ent?.isValid || ent.id === player.id || this.isJavelinJammed(ent)) return false;
    const tid = String(ent.typeId || '');
    if(tid==='apoc:pvp_bot')return this.canTrackBot(player,ent);
    if (!tid || tid === 'minecraft:player' || tid === 'minecraft:item' || tid === 'minecraft:xp_orb' || tid === 'minecraft:armor_stand' || tid === 'minecraft:npc' || tid === 'minecraft:villager' || tid === 'minecraft:villager_v2' || tid === 'minecraft:wandering_trader') return false;
    if (tid.startsWith('daily:lore_npc_')) return false;
    try { if (ent.hasTag?.('sapi_npc') || ent.hasTag?.('vendor')) return false; } catch {}
    if (isProtectedTeammate(player, ent)) return false;
    const hp = ent.getComponent('minecraft:health');
    if (!hp || hp.currentValue <= 0) return false;
    // 允许锁定无人机、载具、以及各类敌对生物/Boss
    if (tid.startsWith('ab_dr:') || tid.startsWith('ab_ve:')) {
     return !tid.includes('vending') && !tid.includes('piano') && !tid.includes('medical_station');
    }
    if (tid.startsWith('apoc:') || tid.startsWith('apoc_boss:') || tid.startsWith('apoc_mobs:') || tid.startsWith('xp_backrooms:') || tid.startsWith('zombie:') || tid.startsWith('infected:') || tid.startsWith('gojidraw:')) return true;
    try {
     const fam = ent.getComponent('minecraft:type_family');
     if (fam?.hasTypeFamily?.('monster') || fam?.hasTypeFamily?.('boss') || fam?.hasTypeFamily?.('apoc_boss') || fam?.hasTypeFamily?.('undead')) return true;
    } catch {}
    return false;
   };

   let best = null;
   let lock = this.javelinLocks.get(player.id);
   // 1. 粘滞保持：已有目标时仅校验该目标，绝不因旁边的怪乱跳
   if (lock?.targetId) {
    let existing = null;
    try { existing = world.getEntity(lock.targetId); } catch {}
    if (existing && existing.dimension?.id === dim.id && isLockableTarget(existing)) {
     const dx = existing.location.x - head.x, dy = (existing.location.y + 0.9) - head.y, dz = existing.location.z - head.z;
     const dist = Math.hypot(dx, dy, dz);
     const dot = dist > 0.001 ? (dx * view.x + dy * view.y + dz * view.z) / dist : 0;
     if (dist >= 2 && dist <= 95 && dot >= 0.82) {
      lock.missTicks = 0;
      best = existing;
     } else if (dist >= 2 && dist <= 95 && (lock.missTicks || 0) < 8) {
      lock.missTicks = (lock.missTicks || 0) + 1;
      best = existing;
     } else {
      this.javelinLocks.delete(player.id);
      lock = null;
     }
    } else {
     this.javelinLocks.delete(player.id);
     lock = null;
    }
   }

   // 2. 无已锁目标时，用窄捕获角 (dot >= 0.94) 精准选准星中心最近目标
   if (!best) {
    let bestScore = -1;
    try {
     const candidates = dim.getEntities({ location: head, maxDistance: 90, excludeTypes: ['minecraft:player', 'minecraft:item', 'minecraft:xp_orb', 'minecraft:armor_stand'] });
     for (const ent of candidates) {
      if (!isLockableTarget(ent)) continue;
      const dx = ent.location.x - head.x, dy = (ent.location.y + 0.9) - head.y, dz = ent.location.z - head.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 2 || dist > 90) continue;
      const dot = (dx * view.x + dy * view.y + dz * view.z) / dist;
      if (dot < 0.94) continue;
      const score = dot * 1000 - dist * 0.05;
      if (score > bestScore) { bestScore = score; best = ent; }
     }
    } catch {}
    if (best) {
     lock = { targetId: best.id, ticks: 0, locked: false, missTicks: 0 };
     this.javelinLocks.set(player.id, lock);
    }
   }

   if (best && lock) {
    if (!lock.locked && (lock.missTicks || 0) === 0) {
     lock.ticks++;
     if (lock.ticks >= 24) {
      lock.locked = true;
      try { player.dimension.playSound('random.orb', player.location, { volume: 1.0, pitch: 1.6 }); } catch {}
     } else if (lock.ticks % 4 === 0) {
      try { player.dimension.playSound('random.click', player.location, { volume: 0.4, pitch: 1.2 + lock.ticks * 0.02 }); } catch {}
     }
    }
    if (system.currentTick % 4 === 0) {
     try {
      const el = best.location;
      dim.spawnParticle(lock.locked ? 'test_gun:enemy_locked_mark' : 'test_gun:enemy_mark', { x: el.x, y: el.y + 2.2, z: el.z });
      if (lock.locked && system.currentTick % 12 === 0) {
       dim.spawnParticle('test_gun:enemy_mark_beacon', { x: el.x, y: el.y + 2.4, z: el.z });
      }
     } catch {}
    }
    const pct = Math.min(100, Math.floor((lock.ticks / 24) * 100));
    const tName = best.nameTag || best.typeId?.split(':').pop() || '目标';
    updateActionBar(player, lock.locked ? `§a【标枪已锁定】§f${tName} §e- 右键发射自瞄追踪导弹！§r` : `§e【标枪锁定中 ${pct}%】§f${tName}§r`);
   } else {
    this.javelinLocks.delete(player.id);
    updateActionBar(player, '§7【标枪瞄准】保持潜行锁定目标 · §d潜行左键操控巡飞弹§r');
   }
  } else if (this.javelinLocks.has(player.id)) {
   this.javelinLocks.delete(player.id);
  }

  const overdrive = this.activeOverdrive.get(player.id);
  if (overdrive) {
   if (!currentGun || currentGun.id !== overdrive.gun.id) {
    this.activeOverdrive.delete(player.id);
    updateActionBar(player, '§7[暴走狂潮已取消 / Overdrive Cancelled]§r');
   } else {
    overdrive.remainingTicks--;
    const sec = (overdrive.remainingTicks / 20).toFixed(1);

    fireBullet(player, overdrive.gun);
    GunVisuals.fire(player, overdrive.gun);

    if (overdrive.gun.shootSound) {
     try {
      player.dimension.playSound(overdrive.gun.shootSound, player.location, {
       volume: 1.0,
       pitch: 1.1 + (Math.random() - 0.5) * 0.2
      });
     } catch {}
    }

    if(overdrive.remainingTicks%4===0)showAmmoHUD(player,currentGun,getCurrentAmmo(player,currentGun),`§6无限弹药 ${sec}s §c攻击↑ §e暴击↑ §d吸血§r`);

    if (overdrive.remainingTicks <= 0) {
     this.activeOverdrive.delete(player.id);
     updateActionBar(player, '§7[暴走狂潮结束 - 枪管冷却中]§r');
    }
   }
  }

 }

 static clearPlayer(playerId) {
  this.javelinLocks.delete(playerId);
  this.skillCooldowns.delete(playerId);
  this.activeOverdrive.delete(playerId);
 }
}
