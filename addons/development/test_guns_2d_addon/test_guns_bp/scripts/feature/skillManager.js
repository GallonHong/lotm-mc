import { pvpCanAttack, isPvpParticipant } from './utils/pvpRules.js';
import { getMuzzle, clipSegment } from './utils/muzzleUtils.js';
import { GunVisuals } from './gunVisuals.js';
import { RecoilManager } from './recoilManager.js';
import { ShootManager } from './shoot.js';
import { updateActionBar } from './ui.js';
import { fireBullet } from './utils/shootUtils.js';
import { GrenadeEngine } from './grenadeEngine.js';
import { ArcEngine } from './arcEngine.js';
import { EntityDamageCause, system, world } from '@minecraft/server';
import { isProtectedTeammate } from './utils/teamRules.js';

export class SkillManager {
 static skillCooldowns = new Map();
 static activeOverdrive = new Map();
 static activeSmartAim = new Map();
 static activeMinigunBuff = new Map();
 static javelinLocks = new Map();

 static hasMinigunBuff(player, gun) {
  if (!player || gun?.id !== 'test_gun:m134') return false;
  const buff = this.activeMinigunBuff.get(player.id);
  if (!buff) return false;
  if (buff.remainingShots > 0) return true;
  if (buff.graceUntilTick && system.currentTick <= buff.graceUntilTick) return true;
  this.activeMinigunBuff.delete(player.id);
  return false;
 }

 static consumeMinigunShot(player, gun) {
  if (!player || gun?.id !== 'test_gun:m134') return;
  const buff = this.activeMinigunBuff.get(player.id);
  if (!buff || buff.remainingShots <= 0) return;
  buff.remainingShots--;
  if (buff.remainingShots <= 0) {
   buff.graceUntilTick = system.currentTick + 20;
   updateActionBar(player, '§7[火神过载] 50 发强化弹药已打完。§r');
  } else {
   updateActionBar(player, `§6【火神过载】§e强化弹药剩余: ${buff.remainingShots}/50 §c(100%暴击 | 10%吸血 | +20%伤害)§r`);
  }
 }

 static isJavelinJammed(target) {
  return target?.typeId === 'ab_ve:ka52' && target.getProperty('ab_ve:flares_active');
 }

 static getJavelinTarget(player) {
  const lock = player ? this.javelinLocks.get(player.id) : null;
  if (!lock || !lock.locked || !lock.targetId) return null;
  return this.isJavelinJammed(world.getEntity(lock.targetId)) ? null : lock.targetId;
 }

 static isOverdriveActive(player) {
  return this.activeOverdrive.has(player.id);
 }

 static isSmartAimActive(player, gun) {
  if (!player) return false;
  const item = this.activeSmartAim.get(player.id);
  if (!item) return false;
  if (gun && item.gun && gun.id !== item.gun.id) return false;
  return true;
 }

 static getRemainingCooldown(player) {
  const cd = this.skillCooldowns.get(player.id) || 0;
  return Math.max(0, Math.ceil(cd / 20));
 }

 static tryActivateSkill(player, gun) {
  if (!pvpCanAttack(player)) return;
  if (!gun || !gun.hasSkill) return false;

  if (this.isOverdriveActive(player)) return false;

  const remainingTicks = this.skillCooldowns.get(player.id) || 0;
  if (remainingTicks > 0) {
   const sec = Math.ceil(remainingTicks / 20);
   updateActionBar(player, `§c【${gun.skillName}】技能冷却中 (剩余 ${sec}s)!`);
   try {
    player.dimension.playSound('random.click', player.location, { volume: 0.6, pitch: 0.8 });
   } catch {}
   return false;
  }

  const cooldownTicks = Math.floor((gun.skillCooldownSec || 25) * 20);
  this.skillCooldowns.set(player.id, cooldownTicks);

  // Skill 1: MP7 Overdrive Fury (暴走狂潮 - Apex 极速过载音效与视觉)
  if (gun.id === 'test_gun:vector') {
   const durationTicks = Math.floor((gun.skillDurationSec || 5.0) * 20);
   this.activeOverdrive.set(player.id, {
    remainingTicks: durationTicks,
    totalTicks: durationTicks,
    gun: gun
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
   updateActionBar(player, '§4【暴走狂潮 OVERDRIVE】5秒无限子弹激光极速扫射开启!');
   return true;
  }

  // Skill: M134 Minigun Overload (强化后 50 发子弹: 100% 暴击 + 10% 吸血 + 20% 伤害)
  if (gun.id === 'test_gun:m134') {
   this.activeMinigunBuff.set(player.id, { remainingShots: 50, graceUntilTick: 0 });
   try {
    const pLoc = player.location;
    player.dimension.playSound('beacon.power', pLoc, { volume: 1.5, pitch: 1.2 });
    player.dimension.playSound('respawn_anchor.charge', pLoc, { volume: 1.4, pitch: 1.1 });
    player.dimension.spawnParticle('minecraft:lava_particle', { x: pLoc.x, y: pLoc.y + 1, z: pLoc.z });
   } catch {}
   updateActionBar(player, '§6【火神过载】§e后 50 发子弹获得 100%暴击 + 10%吸血 + 20%伤害加成！§r');
   return true;
  }

  // Skill 2: MGL Saturation Barrage
  if (gun.id === 'test_gun:mgl') {
   try {
    player.dimension.playSound('mob.ghast.fireball', player.location, { volume: 1.5, pitch: 1.2 });
    player.dimension.playSound('random.explode', player.location, { volume: 1.0, pitch: 1.4 });
    GrenadeEngine.launchGrenade(player, gun);
    GrenadeEngine.launchGrenade(player, gun);
    GrenadeEngine.launchGrenade(player, gun);
   } catch {}
   updateActionBar(player, '§6【饱和轰炸 SATURATION】三连发集束破片爆轰发射!§r');
   return true;
  }

  // Skill 3: Tesla EMP Storm
  if (gun.id === 'test_gun:arc_emitter') {
   try {
    const dim = player.dimension;
    const loc = player.location;
    dim.playSound('mob.lightning.thunder', loc, { volume: 1.5, pitch: 1.5 });
    dim.spawnParticle('minecraft:sonic_explosion', { x: loc.x, y: loc.y + 1, z: loc.z });
    dim.spawnParticle('test_gun:arc_spark', { x: loc.x, y: loc.y + 1, z: loc.z });

    const nearby = dim.getEntities({ location: loc, maxDistance: 10 });
    for (const ent of nearby) {
     if (!ent || !ent.isValid || ent.id === player.id) continue;
     if (ent.typeId === 'minecraft:item' || ent.typeId === 'minecraft:xp_orb') continue;
     if (isProtectedTeammate(player, ent)) continue;

     try {
      ent.addEffect('slowness', 60, { amplifier: 4, showParticles: true });
      ent.addEffect('weakness', 60, { amplifier: 2, showParticles: false });
      ent.setOnFire(gun.skillBurnDurationSec ?? 6, true);
     } catch {}
    }
   } catch {}
   updateActionBar(player, `§b【EMP过载风暴】360°电磁瘫痪脉冲已释放！燃烧 ${gun.skillBurnDurationSec ?? 6} 秒!§r`);
   return true;
  }

  // Skill 4: DBSS Inferno Dragon Breath & 100m Auto-Aim Lock
  if (gun.id === 'test_gun:dbss') {
   const durationTicks = Math.floor((gun.skillDurationSec || 30.0) * 20);
   this.activeSmartAim.set(player.id, {
    remainingTicks: durationTicks,
    totalTicks: durationTicks,
    gun: gun
   });

   try {
    const dim = player.dimension;
    const pLoc = player.location;
    const head = player.getHeadLocation();
    const view = player.getViewDirection();

    // 1. 原版音效：烈焰呼啸、烈火点燃、信标充能
    dim.playSound('mob.ghast.fireball', pLoc, { volume: 1.8, pitch: 0.9 });
    dim.playSound('fire.ignite', pLoc, { volume: 1.5, pitch: 1.1 });
    dim.playSound('beacon.power', pLoc, { volume: 1.2, pitch: 1.3 });

    // 2. 原版火焰粒子喷射（向前 10 格锥形烈焰流）
    for (let d = 1.0; d <= 10.0; d += 0.8) {
     const spread = (d / 10.0) * 1.6;
     const cx = head.x + view.x * d;
     const cy = head.y + view.y * d - 0.15;
     const cz = head.z + view.z * d;
     for (let p = 0; p < 4; p++) {
      const rx = (Math.random() - 0.5) * spread;
      const ry = (Math.random() - 0.5) * spread;
      const rz = (Math.random() - 0.5) * spread;
      dim.spawnParticle('minecraft:basic_flame_particle', { x: cx + rx, y: cy + ry, z: cz + rz });
     }
     dim.spawnParticle('minecraft:mobflame_single', { x: cx, y: cy, z: cz });
     if (d % 2 === 0) dim.spawnParticle('minecraft:lava_particle', { x: cx, y: cy, z: cz });
    }

    // 3. 前方锥形范围点燃敌人 5 秒并造成瞬发范围火焰灼烧真实伤害
    const frontal = dim.getEntities({ location: pLoc, maxDistance: 12 });
    for (const ent of frontal) {
     if (!ent || !ent.isValid || ent.id === player.id) continue;
     if (ent.typeId === 'minecraft:item' || ent.typeId === 'minecraft:xp_orb' || ent.typeId === 'sapi:secure_safe') continue;
     if (ent.typeId === 'minecraft:player') continue;
     const dx = ent.location.x - head.x;
     const dy = ent.location.y - head.y;
     const dz = ent.location.z - head.z;
     const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
     if (dist > 12) continue;
     const dot = (dx * view.x + dy * view.y + dz * view.z) / (dist || 1);
     if (dot >= 0.35) {
      if (isProtectedTeammate(player, ent)) continue;
      try { ent.setOnFire(5, true); } catch {}
      try { ent.applyDamage(gun.skillConeDamage ?? 52.5, { damagingEntity: player, cause: EntityDamageCause.fireTick }); } catch {}
      try { dim.spawnParticle('minecraft:lava_particle', ent.location); } catch {}
     }
    }

    // 4. 扫描周围 100 格内生物并标记 30s
    const scanned = dim.getEntities({ location: pLoc, maxDistance: 100 });
    let markCount = 0;
    for (const ent of scanned) {
     if (!ent || !ent.isValid || ent.id === player.id) continue;
     if (ent.typeId === 'minecraft:item' || ent.typeId === 'minecraft:xp_orb' || ent.typeId === 'sapi:secure_safe') continue;
     if (ent.typeId === 'minecraft:player') continue;
     markCount++;
     const el = ent.location;
     try {
      dim.spawnParticle('test_gun:enemy_mark', { x: el.x, y: el.y + 2.2, z: el.z });
      dim.spawnParticle('test_gun:enemy_mark_beacon', { x: el.x, y: el.y + 2.2, z: el.z });
      dim.spawnParticle('minecraft:totem_particle', { x: el.x, y: el.y + 1.2, z: el.z });
     } catch {}
    }
    try {
     dim.playSound('beacon.activate', pLoc, { volume: 2.0, pitch: 1.4 });
    } catch {}
    updateActionBar(player, `§6【红莲龙息】烈焰喷射！已扫描标记周围 ${markCount} 个目标！30s 自瞄锁定中！§r`);
   } catch (err) {
    console.warn('[DBSS Skill] error:', err);
   }
   return true;
  }

  return false;
 }

 static executeSmartAimShot(player, gun) {
  if (!player || !player.isValid) return;
  if (!pvpCanAttack(player)) return;
  const dim = player.dimension;
  const pLoc = player.location;
  const head = player.getHeadLocation();
  const view = player.getViewDirection();

  // 100 格内自瞄目标优选
  const nearby = dim.getEntities({ location: pLoc, maxDistance: 100 });
  let bestTarget = null;
  let bestScore = -Infinity;

  for (const ent of nearby) {
   if (!ent || !ent.isValid || ent.id === player.id) continue;
   if (ent.typeId === 'minecraft:item' || ent.typeId === 'minecraft:xp_orb' || ent.typeId === 'sapi:secure_safe') continue;
   if (ent.typeId === 'minecraft:player') continue;

   const dx = ent.location.x - head.x;
   const dy = ent.location.y - head.y;
   const dz = ent.location.z - head.z;
   const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
   if (dist < 0.2 || dist > 100) continue;

   const dot = (dx * view.x + dy * view.y + dz * view.z) / dist;
   const score = dot * 60 - dist * 0.4;
   if (score > bestScore) {
    bestScore = score;
    bestTarget = ent;
   }
  }

  if (!bestTarget) {
   fireBullet(player, gun);
   return;
  }

  const muzzle = getMuzzle(player, gun);
  const targetLoc = bestTarget.location;
  const targetPoint = { x: targetLoc.x, y: targetLoc.y + 1, z: targetLoc.z };
  if (muzzle.blocked || clipSegment(dim, head, targetPoint).blocked ||
    clipSegment(dim, muzzle.location, targetPoint).blocked) {
   fireBullet(player, gun);
   return;
  }

  // 瞬间直结全额霰弹伤害（无实体弹道）
  const pelletCount = 8;
  const totalDamage = Number(gun.stats?.damage || 12.0) * pelletCount;
  if (isProtectedTeammate(player, bestTarget)) return;
  try {
   bestTarget.applyDamage(totalDamage, { damagingEntity: player, cause: EntityDamageCause.entityAttack });
  } catch {}

  // 原版火焰与暴击粒子连线
  const tLoc = bestTarget.location;
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
   const ratio = i / steps;
   const px = muzzle.location.x + (tLoc.x - muzzle.location.x) * ratio;
   const py = muzzle.location.y + ((tLoc.y + 1.0) - muzzle.location.y) * ratio;
   const pz = muzzle.location.z + (tLoc.z - muzzle.location.z) * ratio;
   try {
    dim.spawnParticle('minecraft:basic_flame_particle', { x: px, y: py, z: pz });
    if (i % 3 === 0) dim.spawnParticle('minecraft:crit', { x: px, y: py, z: pz });
   } catch {}
  }

  // 目标命中原版粒子与音效反馈
  try {
   dim.spawnParticle('minecraft:lava_particle', { x: tLoc.x, y: tLoc.y + 1.0, z: tLoc.z });
   dim.spawnParticle('minecraft:large_explosion', { x: tLoc.x, y: tLoc.y + 1.0, z: tLoc.z });
   dim.playSound('random.explode', tLoc, { volume: 1.2, pitch: 1.8 });
   dim.playSound('fire.ignite', tLoc, { volume: 1.0, pitch: 1.2 });
  } catch {}
 }

 static tick(player, currentGun) {
  if (!pvpCanAttack(player)) return;
  const cd = this.skillCooldowns.get(player.id) || 0;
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
    updateActionBar(player, '§7【标枪瞄准】请将准星对准前方 90 格内目标并保持潜行...§r');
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

    updateActionBar(player, `§4【暴走狂潮 OVERDRIVE】(剩余 ${sec}s) §e无限子弹极速扫射!§r`);

    if (overdrive.remainingTicks <= 0) {
     this.activeOverdrive.delete(player.id);
     updateActionBar(player, '§7[暴走狂潮结束 - 枪管冷却中]§r');
    }
   }
  }

  const smartAim = this.activeSmartAim.get(player.id);
  if (smartAim) {
   if (!currentGun || currentGun.id !== smartAim.gun.id) {
    this.activeSmartAim.delete(player.id);
    updateActionBar(player, '§7[锁敌自瞄已取消 / Auto-Aim Cancelled]§r');
   } else {
    smartAim.remainingTicks--;
    const sec = Math.ceil(smartAim.remainingTicks / 20);
    if (smartAim.remainingTicks % 20 === 0) {
     updateActionBar(player, `§6【红莲龙息·自瞄打击中】(剩余 ${sec}s) · 100格锁定中§r`);
    }

    // 每 5 ticks (0.25秒) 持续渲染周围标记敌人的发光战术标识
    if (smartAim.remainingTicks % 5 === 0) {
     try {
      const dim = player.dimension;
      const pLoc = player.location;
      const head = player.getHeadLocation();
      const view = player.getViewDirection();
      const targets = dim.getEntities({ location: pLoc, maxDistance: 100 });

      let bestTarget = null;
      let bestScore = -Infinity;

      for (const ent of targets) {
       if (!ent || !ent.isValid || ent.id === player.id) continue;
       if (isProtectedTeammate(player, ent)) continue;
       if (ent.typeId === 'minecraft:item' || ent.typeId === 'minecraft:xp_orb' || ent.typeId === 'sapi:secure_safe') continue;
       if (ent.typeId === 'minecraft:player') continue;

       const el = ent.location;
       const dx = el.x - head.x;
       const dy = el.y - head.y;
       const dz = el.z - head.z;
       const dist = Math.hypot(dx, dy, dz);
       if (dist < 0.2 || dist > 100) continue;

       const dot = (dx * view.x + dy * view.y + dz * view.z) / dist;
       const score = dot * 60 - dist * 0.4;
       if (score > bestScore) {
        bestScore = score;
        bestTarget = ent;
       }

       // 在所有被锁定的敌人头顶持续生成发光红色菱形标记
       dim.spawnParticle('test_gun:enemy_mark', {
        x: el.x,
        y: el.y + 2.2,
        z: el.z
       });

       if (smartAim.remainingTicks % 15 === 0) {
        dim.spawnParticle('test_gun:enemy_mark_beacon', {
         x: el.x,
         y: el.y + 2.4,
         z: el.z
        });
       }
      }

      // 对当前第一优先级的锁定目标渲染醒目的金色锁定准星
      if (bestTarget && bestTarget.isValid) {
       const bLoc = bestTarget.location;
       dim.spawnParticle('test_gun:enemy_locked_mark', {
        x: bLoc.x,
        y: bLoc.y + 2.2,
        z: bLoc.z
       });
      }
     } catch {}
    }

    if (smartAim.remainingTicks <= 0) {
     this.activeSmartAim.delete(player.id);
     updateActionBar(player, '§7[红莲锁敌自瞄结束 - 枪管冷却中]§r');
    }
   }
  }
 }

 static clearPlayer(playerId) {
  this.skillCooldowns.delete(playerId);
  this.activeOverdrive.delete(playerId);
  this.activeSmartAim.delete(playerId);
 }
}
