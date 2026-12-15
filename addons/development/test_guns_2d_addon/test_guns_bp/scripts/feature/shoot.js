import { playWeaponAudio, finishWeaponAudio } from './weaponAudio.js';
import { Heavy } from './heavySkills.js';
import { startUseSkillWeapons } from '../data/guns.js';
import { pvpCanAttack, pvpMatch, pvpWeaponAllowed } from './utils/pvpRules.js';
import { getMuzzleLocation } from './utils/muzzleUtils.js';
import { GunVisuals } from './gunVisuals.js';
import { FieldCare } from './fieldCare.js';
import { RocketEngine } from './rocketEngine.js';
import { RecoilManager } from './recoilManager.js';
import { Guts } from './guts.js';
import { Demon } from './possession.js';
import { BloodPact } from './bloodPact.js';
import { getCurrentAmmo, setCurrentAmmo, getHeldGun } from './utils/gunUtils.js';
import { fireBullet } from './utils/shootUtils.js';
import { GrenadeEngine } from './grenadeEngine.js';
import { ArcEngine } from './arcEngine.js';
import { showAmmoHUD, showOutOfAmmoHUD } from './ui.js';
import { ReloadManager } from './reload.js';
import { SkillManager } from './skillManager.js';
import { FireMode } from '../data/types.js';
import { EquipmentSlot, EntityDamageCause, system } from '@minecraft/server';

export class ShootManager {
 static overwatchCharges = new Map();

 static cancelOverwatch(player) {
  const id = typeof player === 'string' ? player : player.id;
  if (!this.overwatchCharges.delete(id) || typeof player === 'string') return;
  // A new Malorian action may already own the light after a slot change.
  try { if (player.getProperty('test_gun:cyber_light') !== 6) player.setProperty('test_gun:cyber_light',0); } catch {}
  try { player.runCommand('stopsound @s test_gun.cyber_charge_rise'); } catch {}
  try { player.runCommand('stopsound @s test_gun.cyber_charge_ready'); } catch {}
 }

 static toggleOverwatch(player,gun) {
  const active=this.overwatchCharges.get(player.id);
  if (!active) return this.beginOverwatch(player,gun,true);
  if (!active.toggle || system.currentTick-active.start<3) return;
  this.updateOverwatch(player,getHeldGun(player),true);
 }

 static beginOverwatch(player, gun, toggle=false) {
  if (!pvpCanAttack(player) || ReloadManager.isReloading(player) || SkillManager.isOverdriveActive(player) ||
      this.overwatchCharges.has(player.id) || this.playerCooldowns.get(player.id) > 0) return;
  const held = getHeldGun(player);
  if (held?.gun.id !== gun.id || !pvpWeaponAllowed(player, held.item)) return;
  GunVisuals.cancelInspect(player);
  this.setTriggerState(player, false);
  if (!player.isSneaking || getCurrentAmmo(player, gun) <= 0) return this.executeShot(player, gun);
  this.overwatchCharges.set(player.id, {
   start: system.currentTick, slot: player.selectedSlotIndex, dimension: player.dimension.id,
   match: pvpMatch(player), gun, toggle, percent: -1
  });
  try { player.playSound('test_gun.cyber_charge_rise',{volume:.64}); } catch {}
  this.updateOverwatch(player, held);
 }

 static updateOverwatch(player, held, release = false) {
  const charge = this.overwatchCharges.get(player.id);
  if (!charge) return;
  const { gun, start, slot, dimension, match } = charge;
  const elapsed = system.currentTick - start;
  if (held?.gun.id !== gun.id || slot !== player.selectedSlotIndex || dimension !== player.dimension.id ||
      !player.isSneaking || !pvpCanAttack(player) || ReloadManager.isReloading(player) ||
      SkillManager.isOverdriveActive(player) || elapsed > 600 || match !== pvpMatch(player)) {
   this.cancelOverwatch(player);
   return;
  }
  const progress = Math.min(1, elapsed / (gun.chargeTicks || 30));
  if (release) {
   // Both itemStopUse and itemReleaseUse can arrive for a single release.
   this.cancelOverwatch(player);
   if (this.playerCooldowns.get(player.id) > 0 || !pvpWeaponAllowed(player, held.item) ||
       !(player.getComponent('minecraft:health')?.currentValue > 0)) return;
   this.executeShot(player, { ...gun, chargeProgress: progress });
   return;
  }
  const stage = Math.floor(progress * 5);
  if (stage !== charge.stage) {
   charge.stage = stage;
   try { player.setProperty('test_gun:cyber_light',stage); } catch {}
  }
  const percent = Math.floor(progress * 100);
  if (percent === charge.percent && elapsed % 10) return;
  if (percent === 100 && charge.percent !== 100) {
   try { player.playSound('test_gun.cyber_charge_ready',{volume:.78}); } catch {}
   try { player.spawnParticle('test_gun:cyber_charged',getMuzzleLocation(player,gun)); } catch {}
  } else if (progress < 1 && elapsed % 6 === 0 && percent !== charge.percent) {
   try { player.spawnParticle('test_gun:cyber_focus',getMuzzleLocation(player,gun)); } catch {}
  }
  charge.percent = percent;
  const releaseHint=charge.toggle ? '再按左键发射' : '松开右键发射';
  showAmmoHUD(player,gun,getCurrentAmmo(player,gun),
   (percent===100?'§6':'§b')+'蓄力 '+percent+'% · '+releaseHint);
 }

 static playerCooldowns = new Map();
 static playerShooting = new Map();
 static playerLastUseTick = new Map(); // playerId -> system.currentTick
 static lastFireUpdateTick = new Map(); // Event and interval must not advance cooldown twice in one tick.
 static pistolHolds = new Map(); // Explicit itemStartUse sessions, never refreshed by shots.

 // Food/use-duration items emit start and release events, not per-tick heartbeats.
 // Pistol hold-repeat is explicit; SEMI on snipers/launchers remains unchanged.
 static startPistolHold(player, gun) {
  if (!player || gun?.type !== 'pistol') return;
  if (!pvpCanAttack(player) || ReloadManager.isReloading(player)) { this.setTriggerState(player, false); return; }
  if (this.pistolHolds.has(player.id)) return; // Duplicate starts cannot extend the fuse.
  const ammo = getCurrentAmmo(player, gun);
  const cooldown = this.playerCooldowns.get(player.id) || 0;
  this.pistolHolds.set(player.id, {
   gunId: gun.id, slot: player.selectedSlotIndex,
   // Enough for the complete current magazine even on a slow revolver. A lost
   // release cannot sustain fire indefinitely through passive magazine refills.
   deadline: system.currentTick + cooldown + Math.max(1, ammo) * ((gun.fireRate || 4) + 1) + 20
  });
  this.setTriggerState(player, true);
 }

 static validPistolHold(player, gun) {
  const hold = this.pistolHolds.get(player.id);
  if (!hold) return false;
  let valid = false;
  try {
   const item = player.getComponent('minecraft:equippable')?.getEquipment(EquipmentSlot.Mainhand);
   const health = player.getComponent('minecraft:health');
   valid = player.isValid && (!health || health.currentValue > 0) &&
    item?.typeId === hold.gunId && gun?.id === hold.gunId &&
    player.selectedSlotIndex === hold.slot && system.currentTick <= hold.deadline;
  } catch {}
  if (!valid) this.setTriggerState(player, false);
  return valid;
 }

 static setTriggerState(player, isDown) {
  if (!player) return;
  if (isDown && !pvpCanAttack(player)) { this.clearPlayer(player); return; }
  this.playerShooting.set(player.id, isDown);
  if (isDown) {
   this.playerLastUseTick.set(player.id, system.currentTick);
  } else {
   finishWeaponAudio(player);
   this.stopBurstAudio(player);
   this.pistolHolds.delete(player.id);
   this.playerLastUseTick.delete(player.id);

  }
 }

 static refreshTriggerHeartbeat(player) {
  if (!player) return;
  if (!pvpCanAttack(player)) { this.clearPlayer(player); return; }
  this.playerShooting.set(player.id, true);
  this.playerLastUseTick.set(player.id, system.currentTick);
 }

 static isTriggerDown(player, gun) {
  if (!player || !this.playerShooting.get(player.id)) return false;

  if (this.pistolHolds.has(player.id)) return this.validPistolHold(player, gun);

  // Legacy non-pistol heartbeat watchdog. Explicit pistol holds use the bounded session above.
  // 心跳看门狗超时检测 (Watchdog Timeout)
  // 超过 8 个 ticks (0.4秒) 未收到基岩版长按更新事件，判定为松开或事件丢失，强制熔断停火
  const lastTick = this.playerLastUseTick.get(player.id) || 0;
  const currentTick = system.currentTick;
  const timeoutThreshold = (gun?.fireRate ? Math.max(gun.fireRate + 4, 8) : 8);

  if (currentTick - lastTick > timeoutThreshold) {
   this.setTriggerState(player, false);
   return false;
  }
  return true;
 }

 static clearPlayer(player) {
  if (!player) return;
  const pId = typeof player === 'string' ? player : player.id;
  finishWeaponAudio(player,false);
  this.stopBurstAudio(player);
  this.lastFireUpdateTick.delete(pId);
  this.pistolHolds.delete(pId);
  this.cancelOverwatch(player);
  this.playerShotCounts.delete(pId);
  this.playerShooting.delete(pId);
  this.playerCooldowns.delete(pId);
  this.playerLastUseTick.delete(pId);
  RecoilManager.clearPlayer(pId);
 }

 static playerShotCounts = new Map();
 static burstAudio = new Map();

 static stopBurstAudio(player) {
  const id = typeof player === 'string' ? player : player.id;
  const burst = this.burstAudio.get(id);
  if (!burst) return;
  this.burstAudio.delete(id);
  if (burst.count < 4 || typeof player === 'string') return;
  try {
   player.runCommand('stopsound @s ' + burst.gun.shootLoop);
   player.playSound(burst.gun.shootEnd);
  } catch {}
 }

 static playBurstAudio(player, gun) {
  let burst = this.burstAudio.get(player.id);
  if (!burst) {
   burst = { gun, count: 0 };
   this.burstAudio.set(player.id, burst);
  }
  burst.count++;
  if (burst.count <= 3) player.playSound(gun.shootSound);
  if (burst.count === 4) player.playSound(gun.shootLoop);
  const others = '@a[r=128,name=!' + JSON.stringify(player.name) + ']';
  player.runCommand('playsound ' + gun.shootSound + ' ' + others + ' ~ ~ ~ 8 1');
 }

 static deductDurability(player, gun) {
  if (!player || !player.isValid || !gun) return;
  try {
   const equippable = player.getComponent('minecraft:equippable');
   if (!equippable) return;

   const mainhand = equippable.getEquipment(EquipmentSlot.Mainhand);
   if (!mainhand || mainhand.typeId !== gun.id) return;

   const durComp = mainhand.getComponent('minecraft:durability');
   if (!durComp) return;

   const immediate = gun.id==='test_gun:rpg';
   const count = immediate ? 1 : (this.playerShotCounts.get(player.id) || 0) + 1;
   if(!immediate)this.playerShotCounts.set(player.id, count);

   const currentDamage = durComp.damage || 0;
   const maxDur = durComp.maxDurability || 500;

   // 仅在累计射击 6 发子弹，或即将损坏时才触发 setEquipment，避免频繁重置右键长按动画
   if (immediate || count >= 6 || (currentDamage + count >= maxDur)) {
    if(!immediate)this.playerShotCounts.set(player.id, 0);
    const nextDamage = currentDamage + count;

    if (nextDamage >= maxDur) {
     equippable.setEquipment(EquipmentSlot.Mainhand, undefined);
     player.dimension.playSound('random.break', player.location, { volume: 1.2, pitch: 0.85 });
     player.onScreenDisplay?.setActionBar?.(`§c你的【${gun.name}】已磨损报废!§r`);
    } else {
     durComp.damage = nextDamage;
     equippable.setEquipment(EquipmentSlot.Mainhand, mainhand);
    }
   }
  } catch (err) {
   console.warn('deductDurability error:', err);
  }
 }

 static tick(player, gun) {
  if (gun?.isFlamethrower) return;
  if (gun?.isBaizhan) return; // Dedicated posture/ammo/guard state machine.
  if (!pvpCanAttack(player)) { this.clearPlayer(player); ReloadManager.cancelReload(player); return; }
  const currentCd = this.playerCooldowns.get(player.id) || 0;
  if (gun?.isArcWeapon || gun?.type === 'pistol' || gun?.shootLoop || startUseSkillWeapons.has(gun?.id)) {
   if (this.lastFireUpdateTick.get(player.id) === system.currentTick) return;
   // An idle, ready interval consumes no firing/cooldown work. Leave this tick
   // available for itemStartUse, including a tap released before the next tick.
   if (currentCd > 0 || this.playerShooting.get(player.id)) {
    this.lastFireUpdateTick.set(player.id, system.currentTick);
   }
  }
  if (currentCd > 0) {
   this.playerCooldowns.set(player.id, currentCd - 1);
  }

  if (SkillManager.isOverdriveActive(player)) {
   return;
  }

  if (ReloadManager.isReloading(player)) {
   if (this.pistolHolds.has(player.id)) this.setTriggerState(player, false);
   finishWeaponAudio(player);
   if (gun?.shootLoop) this.stopBurstAudio(player);
   ReloadManager.tick(player, gun);
   return;
  }

  if (gun?.id === 'test_gun:overwatch') return;
  if (gun?.isRailCannon) return; // Explicit hold/release state belongs to RailCannon.

  if (!this.isTriggerDown(player, gun)) {
   return;
  }

  if (currentCd <= 0 && gun) {
   this.executeShot(player, gun);
  }
 }

 static tryCare(player,gun,targetId) {
  if (gun.id!=='test_gun:deagle' || player.isSneaking || !pvpCanAttack(player) ||
      ReloadManager.isReloading(player) || SkillManager.isOverdriveActive(player)) return false;
  const result=FieldCare.ally(player,gun,targetId);
  if (result===null) return false;
  this.setTriggerState(player,false);
  if (result) GunVisuals.care(player,gun);
  showAmmoHUD(player,gun,getCurrentAmmo(player,gun));
  return true;
 }

 static executeShot(player, gun) {
  if (!pvpCanAttack(player)) return;
  if (gun.id==='test_gun:deagle' && this.tryCare(player,gun)) return;
  const currentAmmo = getCurrentAmmo(player, gun);
  if (gun.bloodPact && BloodPact.casting(player)) return;
  if(gun.guts && Guts.diving(player))return;
  const possessed=gun.bloodPact && Demon.live(player);

  if (!possessed && currentAmmo <= 0) {
   if (gun.type === 'pistol') this.setTriggerState(player, false);
   showOutOfAmmoHUD(player, gun);
   try {
    player.dimension.playSound('random.click', player.location, { volume: 0.5, pitch: 1.2 });
   } catch {}
   this.playerCooldowns.set(player.id, 10);
   ReloadManager.startReload(player, gun);
   return;
  }

  if (gun.bloodPact && !BloodPact.ready(player)) return;
  const newAmmo = possessed ? gun.maxAmmo : currentAmmo - 1;
  if (!possessed && setCurrentAmmo(player, gun, newAmmo) !== newAmmo && gun.bloodPact) return;

  // 0. 炸膛检测 (Misfire Malfunction)
  if (gun.misfireChance && Math.random() < gun.misfireChance) {
   this.deductDurability(player, gun);
   const pLoc = player.location;
   try {
    player.dimension.spawnParticle('minecraft:explosion_manual', {
     x: pLoc.x,
     y: pLoc.y + 1.2,
     z: pLoc.z
    });
    player.dimension.spawnParticle('minecraft:basic_flame_particle', {
     x: pLoc.x,
     y: pLoc.y + 1.2,
     z: pLoc.z
    });
    player.dimension.playSound('random.explode', pLoc, { volume: 1.5, pitch: 1.8 });
    player.applyDamage(6, { cause: EntityDamageCause.override });
    player.onScreenDisplay?.setActionBar?.('§c危险! 【' + gun.name + '】发生炸膛反噬!§r');
   } catch {}
   this.playerCooldowns.set(player.id, 25);
   ReloadManager.startReload(player, gun);
   return;
  }

  this.deductDurability(player, gun);

  if (gun.isArcWeapon) {
   ArcEngine.fireArc(player,gun);
  } else if (gun.dualAuto) {
   // Use the exact serial sent to the two animation tracks, including after reload or inspection.
   const serial = GunVisuals.fire(player, gun);
   fireBullet(player, {...Heavy.shot(player, gun), dualSide: serial % 2 === 0 ? -1 : 1});
  } else if (gun.isRocketLauncher) {
   RocketEngine.launchRocket(player, gun);
  } else if (gun.isGrenadeLauncher) {
   GrenadeEngine.launchGrenade(player, gun);
  } else if (gun.bloodPact) {
   BloodPact.fire(player,gun,shot=>fireBullet(player,shot));
   if (!BloodPact.ready(player)) return;
  } else {
   if (gun.id === 'test_gun:overwatch' && gun.chargeProgress > 0) {
    const power=gun.chargeProgress;
    try { player.dimension.playSound('test_gun.cyber_charge_release',player.location,
     {volume:.2+.85*power*power,pitch:1.22-.32*power}); } catch {}
   }
   fireBullet(player, gun.guts ? Guts.shot(player,gun) : Heavy.shot(player,gun));
  }

  if (!gun.dualAuto) GunVisuals.fire(player, gun);

  if (gun.shootSound) {
   try {
    if (gun.shootLoop) this.playBurstAudio(player, gun);
    else if (!playWeaponAudio(player, gun, system.currentTick)) player.dimension.playSound(gun.shootSound, player.location, {
     volume: 1.3,
     pitch: 0.95 + Math.random() * 0.1
    });
   } catch {}
  }

  if (newAmmo === 0) finishWeaponAudio(player);
  if (gun.shootLoop && newAmmo === 0) this.stopBurstAudio(player);

  // 持续长按连发时，每次击发成功均自动延续看门狗心跳（避免长按被误熔断）
  if (gun.type !== 'pistol') this.refreshTriggerHeartbeat(player);

  showAmmoHUD(player, gun, getCurrentAmmo(player, gun)); // Direct-kill refills may change the magazine.
  // Normal prism fire uses repeating 3, 3, 2 tick intervals through the magazine.
  const quickPrismShot = gun.id === 'test_gun:vector' && (gun.maxAmmo - newAmmo) % 3 === 0;
  const quickIntervalShot = gun.quickInterval && (gun.maxAmmo - newAmmo) % gun.quickInterval === 0;
  this.playerCooldowns.set(player.id, (gun.fireRate ?? 4) - (quickPrismShot || quickIntervalShot ? 1 : 0));

  if ((gun.mode === FireMode.SEMI && !this.pistolHolds.has(player.id)) ||
      (gun.type === 'pistol' && getCurrentAmmo(player, gun) <= 0)) {
   this.setTriggerState(player, false);
  }
 }
}
