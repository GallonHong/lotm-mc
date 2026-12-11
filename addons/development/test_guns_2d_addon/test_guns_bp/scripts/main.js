import { ArmorHealth } from './feature/armorHealth.js';
import './feature/fieldGuns.js';
import './feature/octoTentacles.js';
import { FlamethrowerEngine } from './feature/flamethrowerEngine.js';
import { EpicGunPassives } from './feature/epicGunPassives.js';
import { BaizhanEngine } from './feature/baizhanEngine.js';
import { PkmBurn } from './feature/pkmBurn.js';
import './feature/survivalMeleeEngine.js';
import { RailCannon } from './feature/railCannon.js';
import { initializePvpGuns, tickPvpGunGuard, stopPvpGunTasks } from './feature/pvpIntegration.js';
import { isCombatDowned, isPvpParticipant, pvpCanAttack } from './feature/utils/pvpRules.js';
import { LegendaryGunSkills } from './feature/legendaryGunSkills.js';
import { GunVisuals } from './feature/gunVisuals.js';
import { updateCameraMuzzlePose } from './feature/utils/muzzleUtils.js';
import { ItemStack } from '@minecraft/server';
import { MeleeEngine } from './feature/meleeEngine.js';
import { ArtilleryEngine } from './feature/artilleryEngine.js';
import { ShieldEngine } from './feature/shieldEngine.js';
import { RocketEngine } from './feature/rocketEngine.js';
import { world, system } from '@minecraft/server';
import { getHeldGun, getCurrentAmmo } from './feature/utils/gunUtils.js';
import { showAmmoHUD } from './feature/ui.js';
import { ShootManager } from './feature/shoot.js';
import { ReloadManager } from './feature/reload.js';
import { SkillManager } from './feature/skillManager.js';
import { GrenadeEngine } from './feature/grenadeEngine.js';
import { JetpackEngine } from './feature/jetpackEngine.js';
import { ArmorEngine } from './feature/armorEngine.js';
import { DamageHandler } from './feature/damageHandler.js';
import { DamageIndicator } from './feature/damageIndicator.js';
import { getGunById, preparedSkillWeapons, startUseSkillWeapons } from './data/guns.js';

console.warn('=== [Test Guns 2D Addon] Initializing (Left-Click Reload + Shift-Right-Click ADS/Skill) ===');

function subscribeAfter(eventsObj, eventName, handler) {
 try {
  const signal = eventsObj ? eventsObj[eventName] : undefined;
  if (signal && typeof signal.subscribe === 'function') {
   signal.subscribe(handler);
   return true;
  }
 } catch (err) {
  console.warn('Cannot subscribe to ' + eventName + ':', err);
 }
 return false;
}

function subscribeBefore(eventsObj, eventName, handler) {
 try {
  const signal = eventsObj ? eventsObj[eventName] : undefined;
  if (signal && typeof signal.subscribe === 'function') {
   signal.subscribe(handler);
   return true;
  }
 } catch (err) {
  console.warn('Cannot subscribe to beforeEvent ' + eventName + ':', err);
 }
 return false;
}

// Patrols use native ranged AI. Only the impact is resolved as a Test Guns hit.
const patrolRounds = {
 'apoc:imperial_round_rifle':   { skipScriptKnockback: true, category: 'rifle',   stats: { damage: 5, armorPenetration: 0.25 } },
 'apoc:imperial_round_smg':     { skipScriptKnockback: true, category: 'smg',     stats: { damage: 4, armorPenetration: 0.25 } },
 'apoc:imperial_round_shotgun': { skipScriptKnockback: true, category: 'shotgun', stats: { damage: 10, armorPenetration: 0.25 } },
 'apoc:imperial_round_marksman':{ skipScriptKnockback: true, category: 'sniper',  stats: { damage: 8, armorPenetration: 0.25 } }
};
const COMMANDER = 'test_gun:ak47_commander';

function preparationCooldown(player, gun) {
 if (LegendaryGunSkills.supports(gun)) return LegendaryGunSkills.getRemainingCooldown(player, gun);
 return SkillManager.getRemainingCooldown(player);
}

function startWeaponReload(player, gun) {
 return gun?.isFlamethrower ? FlamethrowerEngine.startReload(player, gun) : ReloadManager.startReload(player, gun);
}

class AddonController {
 constructor() {
  this.lastHeldItem = new Map();
  this.preparedSkills = new Map();
  this.auraTick = 0;
  this.registerEvents();
  this.startGameLoop();
  console.warn('=== [Test Guns 2D Addon] Loaded Successfully with ADS & Left-Click Reload ===');
 }

 leftClickGun(player, gun) {
  if (!GunVisuals.supportsInspect(gun.id)) return startWeaponReload(player, gun);
  const ammo = getCurrentAmmo(player, gun);
  if (!pvpCanAttack(player) || ReloadManager.isReloading(player) || SkillManager.isOverdriveActive(player)) return;
  ShootManager.setTriggerState(player, false);
  if (player.isSneaking && gun.id === COMMANDER) {
   this.preparedSkills.delete(player.id);
   ArtilleryEngine.openMenu(player);
   return;
  }
  if (player.isSneaking && preparedSkillWeapons.has(gun.id)) {
   GunVisuals.cancelInspect(player);
   const cooldown = preparationCooldown(player, gun);
   if (cooldown > 0) {
    this.preparedSkills.delete(player.id);
    showAmmoHUD(player, gun, ammo, `§c${gun.skillName}冷却中（剩余 ${cooldown} 秒）§r`);
    return;
   }
   this.preparedSkills.set(player.id, { gunId: gun.id, slot: player.selectedSlotIndex });
   showAmmoHUD(player, gun, ammo, `§6${gun.skillName}已准备，右键释放§r`);
   return;
  }
  this.preparedSkills.delete(player.id);
  if (ammo < gun.maxAmmo) return startWeaponReload(player, gun);
  GunVisuals.inspect(player, gun);
 }

 registerEvents() {
  const hasSwing = subscribeAfter(world.afterEvents, 'playerSwingStart', ({player, heldItemStack, swingSource}) => {
   if (GunVisuals.supportsInspect(heldItemStack?.typeId) && ['Attack', 'Mine', 'None'].includes(swingSource)) {
    this.leftClickGun(player, getGunById(heldItemStack.typeId));
   }
  });
  const hitWithGun = (player, gun) => {
   if (GunVisuals.supportsInspect(gun.id) && (hasSwing || getHeldGun(player)?.gun.id !== gun.id)) return;
   this.leftClickGun(player, gun);
  };

  subscribeAfter(world.afterEvents, 'projectileHitEntity', event => {
   const shooter = event.source;
   if (shooter?.typeId !== 'apoc:imperial_patrol') return;
   const gun = patrolRounds[event.projectile.typeId];
   if (!gun) return;
   const target = event.getEntityHit()?.entity;
   if (!target || target.typeId === shooter.typeId) return;
   if (target.typeId === 'minecraft:player' &&
       (isPvpParticipant(target) || target.hasTag('pvp:admission') || isCombatDowned(target))) return;
   DamageHandler.handleHit(null, shooter, target, gun, event.location);
  });
    // 1. 【左键击打方块 (entityHitBlock) -> 立即触发手动换弹】
  subscribeAfter(world.afterEvents, 'entityHitBlock', (event) => {
   try {
    const player = event.damagingEntity;
    if (!player || player.typeId !== 'minecraft:player') return;

    const equ = player.getComponent('minecraft:equippable');
    const mainhand = equ?.getEquipment('Mainhand');
    if (mainhand) {
     const gun = getGunById(mainhand.typeId);
     if (gun) {
      hitWithGun(player, gun);
     }
    }
   } catch {}
  });

  // 1.2 【左键破坏方块拦截 -> 手动换弹】
  subscribeBefore(world.beforeEvents, 'playerBreakBlock', (event) => {
   try {
    const player = event.player;
    const item = event.itemStack;
    if (!player || !item) return;

    const gun = getGunById(item.typeId);
    if (gun) {
     event.cancel = true; // 阻止持枪破坏方块
     system.run(() => {
      hitWithGun(player, gun);
     });
    }
   } catch {}
  });

  // 2. 拦截 Shift + 右键点击方块 (防止放置或原版冲突)
  subscribeBefore(world.beforeEvents, 'playerInteractWithBlock', (event) => {
   try {
    const player = event.player;
    const item = event.itemStack;
    if (!player || !item) return;

    if (item.typeId === 'test_gun:baizhan') {
     event.cancel = true;
     system.run(() => BaizhanEngine.use(player, getGunById(item.typeId)));
     return;
    }
   } catch {}
  });

  // 3. 【右键单点 / 立即触发 (itemUse)】
  subscribeAfter(world.afterEvents, 'itemUse', (event) => {
   try {
    const player = event.source;
    const item = event.itemStack;
    if (!player || !item) return;

    // 近战武器技能
    if (item.typeId === 'test_gun:kukri_machete' || item.typeId === 'test_gun:katana') {
     MeleeEngine.handleSkillUse(player, item);
     return;
    }
    // 闪光防暴盾技能
    if (item.typeId === 'test_gun:flash_shield') {
     ShieldEngine.triggerFlash(player, item);
     return;
    }

    const gun = getGunById(item.typeId);
    // Pistols begin only on itemStartUse; completion must not re-arm a released hold.
    if (gun?.type === 'pistol' || startUseSkillWeapons.has(gun?.id)) return;
    // itemUse is not the start-of-hold event; never create a charge on completion.
    if (gun?.isFlamethrower) return; // itemUse may be the completion event, never latch a flame hold.
    if (gun?.isBaizhan) { BaizhanEngine.use(player, gun); return; }
    if (gun?.isRailCannon) { if(player.isSneaking) RailCannon.begin(player, gun); return; }
    if (gun) {
     if (player.isSneaking) {
      // Shift + 右键分支判定
      if (gun.hasSkill) {
       // 拥有专属主动技能的枪械 -> 释放战术技能
       SkillManager.tryActivateSkill(player, gun);
       ShootManager.setTriggerState(player, false);
      } else {
       // 无专属技能的常规枪械 -> 战术开镜射击 (ADS Aiming Precision Shot)
       ShootManager.setTriggerState(player, true);
       ShootManager.tick(player, gun);
      }
     } else {
      // 常规右键 -> 腰射击发
      ShootManager.setTriggerState(player, true);
      ShootManager.tick(player, gun);
     }
    }
   } catch (err) {
    console.warn('Error in itemUse:', err);
   }
  });

  // 4. 【右键长按连发 (itemStartUse)】
  subscribeAfter(world.afterEvents, 'itemStartUse', (event) => {
   try {
    const player = event.source;
    const item = event.itemStack;
    if (!player || !item) return;

    if (item.typeId === 'test_gun:riot_shield') { ShieldEngine.triggerReflect(player); return; }
    if (item.typeId === 'test_gun:kukri_machete' || item.typeId === 'test_gun:katana') {
     MeleeEngine.handleSkillUse(player, item);
     return;
    }

    const gun = getGunById(item.typeId);
    if (gun?.isFlamethrower) { FlamethrowerEngine.begin(player, gun); return; }
    if (gun?.isBaizhan) { BaizhanEngine.use(player, gun); return; }
    if (gun?.isRailCannon) { RailCannon.begin(player, gun); return; }
    if (startUseSkillWeapons.has(gun?.id)) {
     GunVisuals.cancelInspect(player);
     const prepared = this.preparedSkills.get(player.id);
     this.preparedSkills.delete(player.id);
     if (prepared?.gunId === gun.id && prepared.slot === player.selectedSlotIndex) {
      ShootManager.setTriggerState(player, false);
      if (LegendaryGunSkills.supports(gun)) LegendaryGunSkills.activate(player, gun);
      else SkillManager.tryActivateSkill(player, gun);
     } else {
      ShootManager.setTriggerState(player, true);
      ShootManager.tick(player, gun);
     }
     return;
    }
    if (gun?.type === 'pistol') {
     ShootManager.startPistolHold(player, gun);
     ShootManager.tick(player, gun);
     return;
    }
    if (gun) {
     if (player.isSneaking) {
      if (gun.hasSkill) {
       SkillManager.tryActivateSkill(player, gun);
       ShootManager.setTriggerState(player, false);
      } else {
       // 开镜连发射击
       ShootManager.setTriggerState(player, true);
       ShootManager.tick(player, gun);
      }
     } else {
      ShootManager.setTriggerState(player, true);
      ShootManager.tick(player, gun);
     }
    }
   } catch (err) {
    console.warn('Error in itemStartUse:', err);
   }
  });

  subscribeAfter(world.afterEvents, 'itemStartUseOn', (event) => {
   const gun = getGunById(event.itemStack?.typeId);
   if (gun?.isFlamethrower && event.source) FlamethrowerEngine.begin(event.source, gun);
  });

  const stopTrigger = (event) => {
   const player = event.source || event.player;
   if (player) {
    FlamethrowerEngine.stop(player);
    BaizhanEngine.stop(player);
    if (event.itemStack?.typeId === 'test_gun:liegui') RailCannon.release(player);
    else if (!event.itemStack) RailCannon.cancel(player);
    ShootManager.setTriggerState(player, false);
   }
  };

  subscribeAfter(world.afterEvents, 'itemStopUse', stopTrigger);
  subscribeAfter(world.afterEvents, 'itemReleaseUse', stopTrigger);
  // Leaving a targeted block is not releasing the use button.
  subscribeAfter(world.afterEvents, 'itemStopUseOn', (event) => {
   if (!['test_gun:liegui', 'test_gun:flamethrower'].includes(event.itemStack?.typeId)) stopTrigger(event);
  });

  subscribeAfter(world.afterEvents, 'entityHurt', (event) => {
   try {
    ArmorHealth.onHurt(event.hurtEntity, event.damage);
    DamageIndicator.handleEntityHurt(event);
    const hurtEntity = event.hurtEntity;
    if (hurtEntity && hurtEntity.typeId === 'minecraft:player') {
     ShieldEngine.handleDamageReduction(hurtEntity, event.damageSource, event.damage);
     ArmorEngine.handleHurt(hurtEntity, event.damageSource, event.damage);
    }
   } catch (err) {
    console.warn('Error in entityHurt:', err);
   }
  });

  // 5. 【左键攻击实体 -> 近战挥砍或手动换弹】
  subscribeAfter(world.afterEvents, 'entityHitEntity', (event) => {
   try {
    const player = event.damagingEntity;
    const hitEntity = event.hitEntity;
    if (player && player.typeId === 'minecraft:player') {
     const equ = player.getComponent('minecraft:equippable');
     const mainhand = equ?.getEquipment('Mainhand');

     if (mainhand) {
      const gun = getGunById(mainhand.typeId);
      if (gun) {
       // 持枪左键命中 -> 手动换弹
       hitWithGun(player, gun);
      } else {
       // 近战武器
       MeleeEngine.handleEntityHit(player, hitEntity);
      }
     }
    }
   } catch {}
  });

  subscribeAfter(world.afterEvents, 'playerSpawn', (event) => {
   updateCameraMuzzlePose(event.player, false);
   this.preparedSkills.delete(event.player.id);
   LegendaryGunSkills.clearEntity(event.player);
   GunVisuals.reset(event.player);
   ArmorHealth.onSpawn(event.player, event.initialSpawn);
   system.run(() => ArmorHealth.tick(event.player));
  });

  subscribeAfter(world.afterEvents, 'entityDie', (event) => {
   if (event.deadEntity?.typeId === 'minecraft:player') {
    this.preparedSkills.delete(event.deadEntity.id);
    GunVisuals.cancelInspect(event.deadEntity);
    ArmorHealth.clearPlayer(event.deadEntity);
   }
   if (event.deadEntity) {
    LegendaryGunSkills.clearEntity(event.deadEntity.id);
    ShootManager.clearPlayer(event.deadEntity);
   }
   EpicGunPassives.observeDeath(event);
   if (event.deadEntity) EpicGunPassives.clearEntity(event.deadEntity.id);
   if (event.deadEntity) { FlamethrowerEngine.clear(event.deadEntity.id); PkmBurn.clearEntity(event.deadEntity.id); BaizhanEngine.clear(event.deadEntity.id); }
  });

  subscribeAfter(world.afterEvents, 'playerLeave', (event) => {
   updateCameraMuzzlePose({id:event.playerId}, false);
   PkmBurn.clearEntity(event.playerId);
   EpicGunPassives.clearEntity(event.playerId);
   RailCannon.cancel(event.playerId);
   GunVisuals.clearPlayer(event.playerId);
   stopPvpGunTasks({ id: event.playerId });
   ShootManager.clearPlayer(event.playerId);
   ReloadManager.reloadingPlayers.delete(event.playerId);
   SkillManager.clearPlayer(event.playerId);
   JetpackEngine.playerJumpStates.delete(event.playerId);
   ArmorEngine.clearPlayer(event.playerId);
   ArmorHealth.clearPlayer(event.playerId);
   this.lastHeldItem.delete(event.playerId);
   this.preparedSkills.delete(event.playerId);
  });
 }

 startGameLoop() {
  system.runInterval(() => {
   this.auraTick++;
   FlamethrowerEngine.tick();
   RailCannon.tick();
   BaizhanEngine.tick();
   PkmBurn.tick();
   const players = world.getAllPlayers();
   for (const player of players) tickPvpGunGuard(player);
   GrenadeEngine.onTick();
   RocketEngine.onTick();
   ShieldEngine.tick();
   ArtilleryEngine.tick();
   JetpackEngine.onTick();

   for (const player of players) {
    if (this.auraTick % 10 === 0) {
     ArmorHealth.tick(player);
     ArmorEngine.tick(player);
    }

    const held = getHeldGun(player);
    if (held?.gun.isRailCannon && !RailCannon.sessions.has(player.id)) RailCannon.ensureSession(player);
    LegendaryGunSkills.tick(player, held?.gun);
    EpicGunPassives.tickPlayer(player, held?.gun);
    const lastItemId = this.lastHeldItem.get(player.id);
    const currentItemId = held ? held.item.typeId : null;

    GunVisuals.updateInspect(player, currentItemId);
    updateCameraMuzzlePose(player, currentItemId, !!held && !ReloadManager.isReloading(player) && !GunVisuals.isInspecting(player));
    const prepared = this.preparedSkills.get(player.id);
    if (prepared && (prepared.gunId !== currentItemId || prepared.slot !== player.selectedSlotIndex || !pvpCanAttack(player))) this.preparedSkills.delete(player.id);
    if (lastItemId !== currentItemId) {
     EpicGunPassives.clearPlayer(player.id);
     this.lastHeldItem.set(player.id, currentItemId);
     ShootManager.setTriggerState(player, false);
     ReloadManager.cancelReload(player);

     if (held) {
      const ammo = getCurrentAmmo(player, held.gun);
      if (!SkillManager.isOverdriveActive(player)) {
       showAmmoHUD(player, held.gun, ammo);
      }
     }
    }

    const aimRequested = !!held && player.isSneaking;
    GunVisuals.updateAim(player, aimRequested, currentItemId);
    FlamethrowerEngine.tickPlayer(player, held?.gun);
    BaizhanEngine.tickPlayer(player, held?.gun);
    if (held && !held.gun.isBaizhan && !held.gun.isFlamethrower) {
     ShootManager.tick(player, held.gun);
    }

    if (held?.gun.id === 'test_gun:kc17_creation') {
     // Read the authoritative magazine after both firing and reload completion.
     const rounds = Math.floor(getCurrentAmmo(player, held.gun));
     const displayed = player.getProperty('test_gun:kc17_ammo');
     if (typeof displayed === 'number' && displayed !== rounds) player.setProperty('test_gun:kc17_ammo', rounds);
    }
    SkillManager.tick(player, held ? held.gun : null);
    // Keep ammo/durability alive while merely holding a weapon. Specialized
    // charge/reload/overdrive writers own their states and must not be overwritten.
    if (held && this.auraTick % 10 === 0 && !held.gun.isBaizhan && !held.gun.isFlamethrower &&
        pvpCanAttack(player) && !ReloadManager.isReloading(player) &&
        !RailCannon.charges.has(player.id) && !ShootManager.arcChargeTicks.has(player.id) &&
        !SkillManager.isOverdriveActive(player) && !SkillManager.isSmartAimActive(player, held.gun)) {
     const status = this.preparedSkills.has(player.id) ? `§6${held.gun.skillName}已准备，右键释放§r` : '';
     showAmmoHUD(player, held.gun, getCurrentAmmo(player, held.gun), status);
    }

   }
  }, 1);
 }
}

FlamethrowerEngine.initialize();
BaizhanEngine.initialize();
PkmBurn.initialize();
RailCannon.initialize();
initializePvpGuns();
new AddonController();

// 聊天快捷指令系统 (!usas / !pkm / !rpk / !m1014)
let lastTgChatTick = new Map();
function handleTgCommand(player, rawText) {
 if (!player || !player.isValid) return;
 if (isPvpParticipant(player)) { player.sendMessage('§c比赛期间不能领取调试装备。'); return; }
 const text = (rawText || '').trim().toLowerCase();

 const key = `${player.id}_${text}`;
 const now = system.currentTick;
 if (lastTgChatTick.has(key) && (now - lastTgChatTick.get(key) < 2)) return;
 lastTgChatTick.set(key, now);

 const inv = player.getComponent('minecraft:inventory');

 if (text === '!usas' || text === '!aa12') {
  try {
   inv?.container?.addItem(new ItemStack('test_gun:usas12', 1));
   inv?.container?.addItem(new ItemStack('test_gun:ammo_shotgun', 64));
   player.sendMessage('§d已获得 1 把【AA-12 嗜血狂潮】与 64 发霰弹！§r');
  } catch (e) {
   player.sendMessage('§c获取失败: ' + e);
  }
 } else if (text === '!pkm' || text === '!mg') {
  try {
   inv?.container?.addItem(new ItemStack('test_gun:pkm', 1));
   inv?.container?.addItem(new ItemStack('test_gun:ammo_belt_100', 4));
   player.sendMessage('§5已获得 1 把【Mk 48 烈焰重机枪】与 400 发弹链箱！§r');
  } catch (e) {
   player.sendMessage('§c获取失败: ' + e);
  }
 } else if (text === '!rpk') {
  try {
   inv?.container?.addItem(new ItemStack('test_gun:rpk', 1));
   inv?.container?.addItem(new ItemStack('test_gun:ammo_rifle', 64));
   player.sendMessage('§9已获得 1 把【RPK 班用轻机枪】与 64 发步枪弹！§r');
  } catch (e) {
   player.sendMessage('§c获取失败: ' + e);
  }
 } else if (text === '!m1014' || text === '!ward') {
  try {
   inv?.container?.addItem(new ItemStack('test_gun:m1014_ward', 1));
   inv?.container?.addItem(new ItemStack('test_gun:ammo_shotgun', 64));
   player.sendMessage('§5已获得 1 把【M1014 泰坦壁垒】(护甲增伤喷) 与 64 发霰弹！§r');
  } catch (e) {
   player.sendMessage('§c获取失败: ' + e);
  }
 }
}

const beforeTgChat = world.beforeEvents ? world.beforeEvents.chatSend : undefined;
if (beforeTgChat && typeof beforeTgChat.subscribe === 'function') {
 beforeTgChat.subscribe((event) => {
  try {
   const msg = (event.message || '').trim().toLowerCase();
   if (['!usas', '!aa12', '!pkm', '!mg', '!rpk', '!m1014', '!ward'].some(k => msg.startsWith(k))) {
    event.cancel = true;
    const player = event.sender;
    system.run(() => handleTgCommand(player, msg));
   }
  } catch {}
 });
}

// 原版 /scriptevent 指令系统 (/scriptevent gun:pkm, /scriptevent gun:rpk, /scriptevent gun:m1014, /scriptevent gun:usas)
if (system.afterEvents?.scriptEventReceive) {
 system.afterEvents.scriptEventReceive.subscribe((event) => {
  try {
   const id = String(event.id || '').toLowerCase();
   const player = event.sourceEntity;
   if (id === 'tg:vehicle_impact' && ['ab_ve:btr4e','ab_ve:tigr_m','ab_ve:ka52'].includes(player?.typeId)) {
    const {loc, shooter, targets, direct, damage, penetration} = JSON.parse(event.message);
    const owner = world.getEntity(shooter);
    if (owner?.typeId !== 'minecraft:player' || owner.dimension.id !== player.dimension.id) return;
    const target = direct && world.getEntity(direct);
    if (target?.isValid && target.dimension.id === player.dimension.id) {
     const amount = DamageHandler.calculateArmorReduction(damage,DamageHandler.estimateArmorPoints(target),penetration);
     target.applyDamage(amount,{cause:'override',damagingEntity:owner});
    }
    if (Array.isArray(targets)) {
     const gun = getGunById('test_gun:m79');
     GrenadeEngine.explode(player.dimension,loc,shooter,{...gun,stats:{...gun.stats,armorPenetration:penetration}},null,null,
      {owner, targets:targets.map(id => world.getEntity(id)).filter(entity => entity?.isValid && entity.dimension.id === player.dimension.id)});
    }
    return;
   }
   if (!player || player.typeId !== 'minecraft:player') return;

   // Opt-in, one delayed read only: no polling, animations, tags or gameplay mutation.
   if (id === 'tg:ads_debug') {
    player.sendMessage('[ADS 3.16.23] 3秒后读取服务端状态，请关闭聊天并持枪切换潜行。');
    system.runTimeout(() => {
     try {
      const held = getHeldGun(player);
      player.sendMessage(`[ADS 3.16.23] gun=${held?.gun?.id ?? 'none'} sneak=${player.isSneaking ? 1 : 0}。这里只验证服务端输入，不能读取客户端资源包/动画状态。`);
     } catch {}
    }, 60);
    return;
   }

   if (id === 'gun:pkm' || id === 'gun:mg') {
    system.run(() => handleTgCommand(player, '!pkm'));
   } else if (id === 'gun:rpk') {
    system.run(() => handleTgCommand(player, '!rpk'));
   } else if (id === 'gun:m1014' || id === 'gun:ward') {
    system.run(() => handleTgCommand(player, '!m1014'));
   } else if (id === 'gun:usas' || id === 'gun:aa12') {
    system.run(() => handleTgCommand(player, '!usas'));
   }
  } catch {}
 });
}

// Epic Diving Suit passives: water breathing, underwater night vision & full-set swim speed
system.runInterval(() => {
 for (const player of world.getAllPlayers()) {
  if (!player?.isValid) continue;
  try {
   const eq = player.getComponent("minecraft:equippable");
   const h = eq?.getEquipment("Head")?.typeId === "test_gun:diving_helmet";
   const c = eq?.getEquipment("Chest")?.typeId === "test_gun:diving_chestplate";
   const l = eq?.getEquipment("Legs")?.typeId === "test_gun:diving_leggings";
   const b = eq?.getEquipment("Feet")?.typeId === "test_gun:diving_boots";
   if (h) {
    player.addEffect("water_breathing", 120, { amplifier: 0, showParticles: false });
    if (player.isInWater) player.addEffect("night_vision", 240, { amplifier: 0, showParticles: false });
   }
   if (h && c && l && b && player.isInWater) {
    player.addEffect("speed", 60, { amplifier: 0, showParticles: false });
   }
  } catch {}
 }
}, 40);
