import { Demon } from './feature/possession.js';
import { BloodPact } from './feature/bloodPact.js';
import { observeExecutionDeath } from './feature/paintingExecution.js';
import { LoiterShow } from './feature/loiterShow.js';
import { Heavy } from './feature/heavySkills.js';
import { ArmorHealth } from './feature/armorHealth.js';
import './feature/fieldGuns.js';
import { tickOctoPlayer } from './feature/octoTentacles.js';
import { framePlayers } from './feature/utils/playerFrame.js';
import { FlamethrowerEngine } from './feature/flamethrowerEngine.js';
import { EpicGunPassives } from './feature/epicGunPassives.js';
import { BaizhanEngine } from './feature/baizhanEngine.js';
import { PkmBurn } from './feature/pkmBurn.js';
import { SurvivalMeleeEngine } from './feature/survivalMeleeEngine.js';
import { getHeldItem } from './feature/utils/inventoryUtils.js';
import { RailCannon } from './feature/railCannon.js';
import { initializePvpGuns, tickPvpGunGuard, stopPvpGunTasks } from './feature/pvpIntegration.js';
import { isCombatDowned, isPvpParticipant, pvpCanAttack, pvpWeaponAllowed } from './feature/utils/pvpRules.js';
import { LegendaryGunSkills } from './feature/legendaryGunSkills.js';
import { GunVisuals } from './feature/gunVisuals.js';
import { updateCameraMuzzlePose } from './feature/utils/muzzleUtils.js';
import { ItemStack, EquipmentSlot } from '@minecraft/server';
import { SURVIVAL_MELEE } from './data/survivalMelee.js';
import { ArtilleryEngine } from './feature/artilleryEngine.js';
import { ShieldEngine } from './feature/shieldEngine.js';
import { RocketEngine } from './feature/rocketEngine.js';
import { world, system } from '@minecraft/server';
import { getHeldGun, getCurrentAmmo, setCurrentAmmo } from './feature/utils/gunUtils.js';
import { showAmmoHUD, bindSkillCooldown, tickVitals, clearVitals } from './feature/ui.js';
import { ShootManager } from './feature/shoot.js';
import { FireMode } from './data/types.js';
import { ReloadManager } from './feature/reload.js';
import { FieldCare } from './feature/fieldCare.js';
import { SkillManager } from './feature/skillManager.js';
import { GrenadeEngine } from './feature/grenadeEngine.js';
import { isProtectedTeammate } from './feature/utils/teamRules.js';
import { NightOwl } from './feature/nightOwl.js';
import { Guts } from './feature/guts.js';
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
// Shared across copies and respawns.
const holoKey='test_gun:holo_ready';
function holoSeconds(p){
 return Math.max(0,Math.ceil(((Number(p.getDynamicProperty(holoKey))||0)-world.getAbsoluteTime())/20));
}
bindSkillCooldown((p,g)=>{
 if(g.underbarrel)return holoSeconds(p);
 if(g.id===COMMANDER)return Math.ceil((ArtilleryEngine.cooldowns.get(p.id)||0)/20);
 if(g.isRailCannon)return RailCannon.remainingSkillSeconds(p);
 return SkillManager.getRemainingCooldown(p);
});

function preparationCooldown(player, gun) {
 if (LegendaryGunSkills.supports(gun)) return LegendaryGunSkills.getRemainingCooldown(player, gun);
 return SkillManager.getRemainingCooldown(player);
}

function startWeaponReload(player, gun) {
 return gun?.isFlamethrower ? FlamethrowerEngine.startReload(player, gun) : ReloadManager.startReload(player, gun);
}

// Chest interactions can consume the use input without emitting itemStartUse.
// A tap fires once. Repeated use events renew a short hold serviced by the normal tick.
function raidContainerInput(event){
 const p=event.player,b=event.block;
 if(!p?.hasTag?.('sapi_manor_raider')||!b||
    !['minecraft:chest','minecraft:trapped_chest','minecraft:barrel'].includes(b.typeId))return false;
 const id=event.itemStack?.typeId??getHeldGun(p)?.gun.id;
 const gun=getGunById(id);
 if(!gun||gun.isBaizhan||gun.isRailCannon||gun.isArcWeapon||gun.id==='test_gun:overwatch'||gun.isJavelin)return false;
 event.cancel=true;
 const repeat=event.isFirstEvent===false;
 if(repeat && gun.mode!==FireMode.AUTO && gun.mode!==FireMode.SHOTGUN && !gun.isFlamethrower && !gun.nightOwl)return true;
 const slot=p.selectedSlotIndex,at=b.location,type=b.typeId;
 const token={};raidPending.set(p.id,token);
 system.run(()=>{
  if(raidPending.get(p.id)!==token)return;
  raidPending.delete(p.id);
  try{
   if(!p.isValid||p.dimension.id!=='minecraft:overworld'||!p.hasTag('sapi_manor_raider')||
      p.selectedSlotIndex!==slot||!pvpCanAttack(p)||ReloadManager.isReloading(p))return;
   const held=getHeldGun(p);
   if(held?.gun.id!==id||!pvpWeaponAllowed(p,held.item)||p.dimension.getBlock(at)?.typeId!==type)return;
   const eye=p.getHeadLocation();
   if(Math.hypot(eye.x-at.x-.5,eye.y-at.y-.5,eye.z-at.z-.5)>7)return;
   const old=raidHolds.get(p.id);
   if(!old && (ShootManager.playerShooting.get(p.id) ||
    (gun.nightOwl && NightOwl.drawing(p)) || (gun.isFlamethrower && FlamethrowerEngine.players.get(p.id)?.trigger)))return;
   if(repeat || gun.isFlamethrower || gun.nightOwl){
    raidHolds.set(p.id,{id,slot,until:system.currentTick+5,type,at});
    if(gun.nightOwl)NightOwl.begin(p,held);
    else if(gun.isFlamethrower)FlamethrowerEngine.begin(p,gun);
    else if(!ShootManager.playerShooting.get(p.id))ShootManager.setTriggerState(p,true);
    return;
   }
   if(ShootManager.playerCooldowns.get(p.id)>0)return;
   ShootManager.setTriggerState(p,true);
   try{ShootManager.tick(p,held.gun);}finally{ShootManager.setTriggerState(p,false);}
  }catch(err){console.warn('[Manor] 容器射击 '+err);}
 });
 return true;
}
const raidHolds=new Map(),raidPending=new Map();
function clearRaidInput(id){raidHolds.delete(id);raidPending.delete(id);}
function tickRaidInput(p,held){
 const hold=raidHolds.get(p.id);
 if(!hold)return;
 const same=held?.gun.id===hold.id && p.selectedSlotIndex===hold.slot &&
  p.dimension.id==='minecraft:overworld' && p.hasTag('sapi_manor_raider') && pvpCanAttack(p) && !ReloadManager.isReloading(p);
 if(same && system.currentTick<hold.until){
  try{if(p.dimension.getBlock(hold.at)?.typeId===hold.type)return;}catch{}
 }
 raidHolds.delete(p.id);
 if(hold.id==='test_gun:night_owl'){
  if(same)NightOwl.release(p,held,DamageHandler,hold.id);
  else NightOwl.clear(p.id);
 }else if(hold.id==='test_gun:flamethrower')FlamethrowerEngine.stop(p);
 else ShootManager.setTriggerState(p,false);
}

class AddonController {
 constructor() {
  this.loiter = LoiterShow;
  this.lastHeldItem = new Map();
  this.preparedSkills = new Map();
  this.auraTick = 0;
  this.lastMelee = new Map();
  this.registerEvents();
  this.startGameLoop();
  console.warn('=== [Test Guns 2D Addon] Loaded Successfully with ADS & Left-Click Reload ===');
 }

 leftClickGun(player, gun) {
  if(gun.underbarrel&&player.isSneaking){
   const held=getHeldGun(player);
   if(held?.gun.id!==gun.id||!pvpWeaponAllowed(player,held.item)||!pvpCanAttack(player)||
      ReloadManager.isReloading(player)||SkillManager.isOverdriveActive(player)||holoSeconds(player))return;
   const wear=held.item.getComponent('minecraft:durability');
   if(wear&&wear.damage>=wear.maxDurability-1)return;
   ShootManager.setTriggerState(player,false);
   GunVisuals.cancelInspect(player);
   const payload=getGunById('test_gun:m79');
   if(!GrenadeEngine.launchGrenade(player,payload))return;
   player.setDynamicProperty(holoKey,world.getAbsoluteTime()+20*gun.skillCooldownSec);
   GunVisuals.fire(player,gun);
   try{player.dimension.playSound(payload.shootSound,player.location);}catch{}
   showAmmoHUD(player,gun,getCurrentAmmo(player,gun));
   return;
  }
  if (gun.id==='test_gun:deagle' && player.isSneaking) {
   if (ReloadManager.isReloading(player) || SkillManager.isOverdriveActive(player)) return;
   ShootManager.setTriggerState(player,false);
   if (FieldCare.self(player,gun)) GunVisuals.care(player,gun);
   showAmmoHUD(player,gun,getCurrentAmmo(player,gun));
   return;
  }
  if (gun.nightOwl) {
   if (!SkillManager.isOverdriveActive(player)) NightOwl.left(player, getHeldGun(player));
   return;
  }
  if (gun.bloodPact && BloodPact.casting(player)) return;
  if (gun.isJavelin && this.loiter?.active(player)) return;
  if (gun.isJavelin && player.isSneaking) return this.loiter.begin(player, gun);
  if (gun.id === 'test_gun:overwatch') {
   if (player.isSneaking) return ShootManager.toggleOverwatch(player,gun);
   ShootManager.cancelOverwatch(player);
  }
  if (gun.guts && player.isSneaking) {
   const held=getHeldGun(player);
   if(held?.gun.id!==gun.id || !pvpWeaponAllowed(player,held.item)|| SkillManager.isOverdriveActive(player))return;
   ShootManager.setTriggerState(player,false);
   GunVisuals.cancelInspect(player);
   const status=Guts.cast(player);
   if(Guts.diving(player))ReloadManager.cancelReload(player);
   showAmmoHUD(player,gun,getCurrentAmmo(player,gun),status);
   return;
  }
  if (gun.isBaizhan && (player.isSneaking || BaizhanEngine.airActive(player))) {
   const held=getHeldGun(player);
   if(held?.gun.id!==gun.id || !pvpWeaponAllowed(player,held.item) || SkillManager.isOverdriveActive(player))return;
   return BaizhanEngine.airControl(player,gun);
  }
  if (player.isSneaking && Heavy.supports(gun)) {
   if (ReloadManager.isReloading(player) || SkillManager.isOverdriveActive(player) || !pvpCanAttack(player)) return;
   ShootManager.setTriggerState(player,false);
   Heavy.cast(player,gun,(p,g)=>GrenadeEngine.launchGrenade(p,g));
   showAmmoHUD(player,gun,getCurrentAmmo(player,gun));
   return;
  }
  if (!GunVisuals.supportsInspect(gun.id)) return startWeaponReload(player, gun);
  const ammo = getCurrentAmmo(player, gun);
  if (!pvpCanAttack(player) || ReloadManager.isReloading(player) || SkillManager.isOverdriveActive(player)) {
   if (player.isSneaking && LegendaryGunSkills.supports(gun)) {
    showAmmoHUD(player,gun,ammo,ReloadManager.isReloading(player)?'§e换弹中，暂不能释放':'§c当前状态无法释放');
   }
   return;
  }
  ShootManager.setTriggerState(player, false);
  if (gun.bloodPact && (player.isSneaking || Demon.live(player))) {
   const held=getHeldGun(player);
   if(held?.gun.id!==gun.id || !pvpWeaponAllowed(player,held.item))return;
   this.preparedSkills.delete(player.id);
   GunVisuals.cancelInspect(player);
   const error=BloodPact.beginCast(player);
   if(!error)GunVisuals.plantDbss(player,gun,BloodPact.casting(player).ticks);
   showAmmoHUD(player,gun,ammo,error);
   return;
  }
  if (player.isSneaking && gun.id === COMMANDER) {
   this.preparedSkills.delete(player.id);
   if(ArtilleryEngine.cooldowns.get(player.id))showAmmoHUD(player,gun,ammo);
   else ArtilleryEngine.openMenu(player);
   return;
  }
  if (player.isSneaking && LegendaryGunSkills.supports(gun)) {
   this.preparedSkills.delete(player.id);
   GunVisuals.cancelInspect(player);
   const finale=gun.id==='test_gun:malorian_3516';
   if(finale) {
    const held=getHeldGun(player);
    if(held?.gun.id!==gun.id || !pvpWeaponAllowed(player,held.item)) return;
   }
   const ok=LegendaryGunSkills.activate(player,gun);
   if(ok && finale && ammo<6) setCurrentAmmo(player,gun,6);
   const cd=LegendaryGunSkills.getRemainingCooldown(player,gun);
   showAmmoHUD(player,gun,ok && finale ? getCurrentAmmo(player,gun) : ammo,ok?LegendaryGunSkills.status(player,gun):
    cd?'§e'+gun.skillName+' 冷却 '+cd+'s':'§c当前状态无法释放');
   if (!ok && cd) try { player.playSound('random.click',{volume:.35,pitch:.7}); } catch {}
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
  if (ammo < gun.maxAmmo) {
   const started = startWeaponReload(player, gun);
   if (started || ammo !== 0 || (!gun.cyberRig && !gun.hxRig && gun.id !== 'test_gun:rpk' && gun.id !== 'test_gun:m79' && gun.id !== 'test_gun:ump45' && gun.id !== 'test_gun:deagle' && gun.id !== 'test_gun:scarh' && gun.id !== 'test_gun:scarh_stripper' && !gun.isFlamethrower)) return started;
  }
  if (gun.bloodPact) {
   if (!GunVisuals.isInspecting(player)) {
    const rite=BloodPact.inspect(player);
    GunVisuals.inspect(player,gun,ammo,rite);
    if (GunVisuals.isInspecting(player)) showAmmoHUD(player,gun,ammo,rite===2?'§4检视 · 债主':BloodPact.level(player)===12?'§4检视 · 神罚失效':'§7检视 · 圣物');
   }
  } else GunVisuals.inspect(player, gun, ammo);
 }

 registerEvents() {
  const swings=new WeakMap();
  const hasSwing = subscribeAfter(world.afterEvents, 'playerSwingStart', ({player, heldItemStack, swingSource}) => {
   const id=heldItemStack?.typeId ?? getHeldGun(player)?.gun.id;
   if (!['Attack', 'Mine', 'None'].includes(swingSource)) return;
   if (GunVisuals.melee(player,id)) return;
   const gun = getGunById(id);
   if (gun) {
    if (ShootManager.playerShooting.get(player.id)) return;
    if (heldItemStack && getHeldGun(player)?.gun.id !== id) return;
    swings.set(player,{id:gun.id,tick:system.currentTick});
    this.leftClickGun(player, gun);
   }
  });
  const hitWithGun = (player, gun) => {
   if (ShootManager.playerShooting.get(player.id)) return;
   // Some touch clients report only a hit; avoid replaying the matching swing.
   const last=swings.get(player);
   if(last?.id===gun.id && system.currentTick-last.tick<=1)return;
   if(getHeldGun(player)?.gun.id!==gun.id)return;
   if(hasSwing){
    const tick=system.currentTick;
    system.run(()=>{
     if(!player.isValid || ShootManager.playerShooting.get(player.id))return;
     const seen=swings.get(player);
     if(seen?.id===gun.id && seen.tick>=tick-1)return;
     if(getHeldGun(player)?.gun.id!==gun.id)return;
     swings.set(player,{id:gun.id,tick:system.currentTick});
     this.leftClickGun(player,gun);
    });
   }else this.leftClickGun(player,gun);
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
   if(target.typeId==='ab_ve:truck' && target.hasTag('daily_convoy_cargo')){
    const slot=shooter.getTags().find(t=>t.startsWith('daily_dng_'));
    if(!slot || !target.hasTag(slot) || !shooter.hasTag('daily_dungeon_enemy'))return;
    const hp=target.getComponent('minecraft:health');
    if(!hp || hp.currentValue<=1)return;
    hp.setCurrentValue(Math.max(1,hp.currentValue-Math.min(6,gun.stats.damage)));
    try{target.dimension.spawnParticle('daily:gate_dust',event.location);}catch{}
    return;
   }
   const tutorial=target.typeId==='minecraft:player' && target.hasTag('daily_in_dungeon') &&
    shooter.hasTag('daily_valley_patrol') && shooter.hasTag('daily_dungeon_enemy');
   const patrol = shooter.hasTag('apoc_director') && shooter.dimension.id === 'minecraft:overworld' &&
    !shooter.hasTag('daily_dungeon_enemy') && !shooter.hasTag('daily_event_entity');
   if (patrol && target.hasTag('apoc_patrol_armor')) return;
   const hitGun=tutorial ? {...gun,disableCritical:true,disableHeadshot:true,
    stats:{...gun.stats,damage:1,damageDropOff:0}} : patrol
    ? {...gun,stats:{...gun.stats,damage:gun.stats.damage * 1.2}} : gun;
   DamageHandler.handleHit(null, shooter, target, hitGun, event.location);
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
    const item = event.itemStack ?? player?.getComponent("minecraft:inventory")?.container?.getItem(player.selectedSlotIndex);
    if (!player || !item) return;

    // Normal mining never consumes scenery while a melee item is in hand.
    // Raid and arena hits are dispatched by the combat script, independently.
    if (SURVIVAL_MELEE[item.typeId] && player.dimension?.id === 'minecraft:overworld') {
     event.cancel = true;
     return;
    }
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
    if(raidContainerInput(event))return;
    const player = event.player;
    const item = event.itemStack;
    if (!player || !item) return;

    if (item.typeId === 'test_gun:javelin' && this.loiter.active(player)) {
     event.cancel = true;
     system.run(() => this.loiter.use(player));
     return;
    }
    if (item.typeId === 'test_gun:baizhan') {
     event.cancel = true;
     system.run(() => BaizhanEngine.use(player, getGunById(item.typeId)));
     return;
    }
   } catch {}
  });

  subscribeBefore(world.beforeEvents, 'playerInteractWithEntity', (event) => {
   const player = event.player;
   // Nearby entity interactions can consume use before itemStartUse.
   if (!player.isSneaking && event.itemStack?.typeId==='test_gun:deagle' && FieldCare.friendly(player,event.target)) {
    event.cancel=true;
    const slot=player.selectedSlotIndex, targetId=event.target.id;
    system.run(()=>{
     if (!player.isValid || player.selectedSlotIndex!==slot || player.isSneaking) return;
     const held=getHeldGun(player);
     if (held?.gun.id==='test_gun:deagle') ShootManager.tryCare(player,held.gun,targetId);
    });
    return;
   }
   if (!this.loiter.active(player)) return;
   event.cancel = true;
   system.run(() => this.loiter.use(player));
  });

  // 3. 【右键单点 / 立即触发 (itemUse)】
  subscribeAfter(world.afterEvents, 'itemUse', (event) => {
   try {
    const player = event.source;
    const item = event.itemStack;
    if (!player || !item) return;
    if (SURVIVAL_MELEE[item.typeId]) return;
    if (item.typeId === 'test_gun:flash_shield') {
     ShieldEngine.triggerFlash(player, item);
     return;
    }

    const gun = getGunById(item.typeId);
    if (gun?.isJavelin && this.loiter.use(player)) return;
    if (!gun?.isJavelin && this.loiter.active(player)) this.loiter.cancel(player);
    // Pistols begin only on itemStartUse; completion must not re-arm a released hold.
    if (gun?.isArcWeapon || gun?.nightOwl || gun?.type === 'pistol' || gun?.cyberRig || startUseSkillWeapons.has(gun?.id)) return;
    // itemUse is not the start-of-hold event; never create a charge on completion.
    if (gun?.isFlamethrower) return; // itemUse may be the completion event, never latch a flame hold.
    if (gun?.isBaizhan) { BaizhanEngine.use(player, gun); return; }
    if (gun?.isRailCannon) { if(player.isSneaking) RailCannon.begin(player, gun); return; }
    if (gun) {
     if (player.isSneaking) {
      // Shift + 右键分支判定
      if (gun.hasSkill && !gun.bloodPact && !gun.guts) {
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
   if(event.source)clearRaidInput(event.source.id);
   try {
    const player = event.source;
    const item = event.itemStack;
    if (!player || !item) return;

    if (SURVIVAL_MELEE[item.typeId]) return;
    if (item.typeId === 'test_gun:riot_shield') { ShieldEngine.triggerReflect(player); return; }

    const gun = getGunById(item.typeId);
    if (gun?.isJavelin && this.loiter.use(player)) return;
    if (!gun?.isJavelin && this.loiter.active(player)) this.loiter.cancel(player);
    if (gun?.isFlamethrower) { FlamethrowerEngine.begin(player, gun); return; }
    if (gun?.isBaizhan) { BaizhanEngine.use(player, gun); return; }
    if (gun?.isRailCannon) { RailCannon.begin(player, gun); return; }
    if (gun?.nightOwl) {
     if (!SkillManager.isOverdriveActive(player)) NightOwl.begin(player,getHeldGun(player));
     return;
    }
    if (gun?.id === 'test_gun:overwatch') { ShootManager.beginOverwatch(player, gun); return; }
    if (startUseSkillWeapons.has(gun?.id)) {
     GunVisuals.cancelInspect(player);
     const prepared = this.preparedSkills.get(player.id);
     this.preparedSkills.delete(player.id);
     if (prepared?.gunId === gun.id && prepared.slot === player.selectedSlotIndex) {
      ShootManager.setTriggerState(player, false);
      SkillManager.tryActivateSkill(player, gun);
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
      if (gun.hasSkill && !gun.bloodPact && !gun.guts) {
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
    clearRaidInput(player.id);
    if (NightOwl.drawing(player)) {
     try { NightOwl.release(player,getHeldGun(player),DamageHandler,event.itemStack?.typeId); }
     catch (error) { console.warn('[NightOwl] release: '+error); }
    }
    FlamethrowerEngine.stop(player);
    BaizhanEngine.stop(player);
    if (ShootManager.overwatchCharges.has(player.id) && !ShootManager.overwatchCharges.get(player.id).toggle) {
     if (event.itemStack?.typeId === 'test_gun:overwatch') ShootManager.updateOverwatch(player, getHeldGun(player), true);
     else if (!event.itemStack) ShootManager.cancelOverwatch(player);
    }
    if (event.itemStack?.typeId === 'test_gun:liegui') RailCannon.release(player);
    else if (!event.itemStack) RailCannon.cancel(player);
    ShootManager.setTriggerState(player, false);
   }
  };

  subscribeAfter(world.afterEvents, 'itemStopUse', stopTrigger);
  subscribeAfter(world.afterEvents, 'itemReleaseUse', stopTrigger);
  // Leaving a targeted block is not releasing the use button.
  subscribeAfter(world.afterEvents, 'itemStopUseOn', (event) => {
   const id = event.itemStack?.typeId;
   if (id==='test_gun:night_owl' || NightOwl.drawing(event.source)) return;
   if(getGunById(id) || (!id && event.source && getHeldGun(event.source)?.gun))return;
   if (id !== 'test_gun:liegui' && id !== 'test_gun:flamethrower' && !getGunById(id)?.cyberRig) stopTrigger(event);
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
       GunVisuals.melee(player,mainhand.typeId);

      }
     }
    }
   } catch {}
  });

  subscribeAfter(world.afterEvents, 'playerDimensionChange', ({player}) => { Guts.clear(player.id); this.loiter.cancel(player); GunVisuals.resetScope(player,false,true); });
  subscribeAfter(world.afterEvents, 'playerSpawn', (event) => {
   Guts.clear(event.player.id);
   BloodPact.spawn(event.player);
   this.loiter.recover(event.player);
   GunVisuals.resetScope(event.player,true);
   try {
    event.player.setProperty('test_gun:cyber_light',0);
   } catch {}
   updateCameraMuzzlePose(event.player, false);
   this.preparedSkills.delete(event.player.id);
   Heavy.reset(event.player);
   LegendaryGunSkills.clearEntity(event.player);
   GunVisuals.reset(event.player);
   clearVitals(event.player.id);
   ArmorHealth.onSpawn(event.player, event.initialSpawn);
   system.run(() => ArmorHealth.tick(event.player));
  });

  subscribeAfter(world.afterEvents, 'entityDie', (event) => {
   BloodPact.observeDeath(event);
   observeExecutionDeath(event);
   if (event.deadEntity?.typeId === 'minecraft:player') {
    Demon.clear(event.deadEntity);
    NightOwl.clear(event.deadEntity.id);
    Guts.clear(event.deadEntity.id); BloodPact.clear(event.deadEntity.id);
    ReloadManager.cancelReload(event.deadEntity);
    this.loiter.cancel(event.deadEntity);
    GunVisuals.resetScope(event.deadEntity);
    this.preparedSkills.delete(event.deadEntity.id);
    GunVisuals.cancelInspect(event.deadEntity);
    ArmorHealth.clearPlayer(event.deadEntity);
   }
   if (event.deadEntity) {
    if(event.deadEntity.typeId==='minecraft:player') Heavy.clear(event.deadEntity.id);
    else try { Heavy.died(event.deadEntity); } catch(err){console.warn('[Heavy] death '+err);}
    LegendaryGunSkills.clearEntity(event.deadEntity.id);
    ShootManager.clearPlayer(event.deadEntity);
   }
   EpicGunPassives.observeDeath(event);
   if (event.deadEntity) EpicGunPassives.clearEntity(event.deadEntity.id);
   if (event.deadEntity) { FlamethrowerEngine.clear(event.deadEntity.id); PkmBurn.clearEntity(event.deadEntity.id); BaizhanEngine.clear(event.deadEntity.id); }
  });

  subscribeAfter(world.afterEvents, 'playerLeave', (event) => {
   clearRaidInput(event.playerId);
   NightOwl.clear(event.playerId);
   Guts.clear(event.playerId); BloodPact.clear(event.playerId);
   this.loiter.leave(event.playerId);
   updateCameraMuzzlePose({id:event.playerId}, false);
   Heavy.clear(event.playerId);
   LegendaryGunSkills.clearEntity(event.playerId);
   PkmBurn.clearEntity(event.playerId);
   EpicGunPassives.clearEntity(event.playerId);
   RailCannon.cancel(event.playerId);
   FieldCare.clear(event.playerId);
   GunVisuals.clearPlayer(event.playerId);
   stopPvpGunTasks({ id: event.playerId });
   ShootManager.clearPlayer(event.playerId);
   ReloadManager.reloadingPlayers.delete(event.playerId);
   SkillManager.clearPlayer(event.playerId);
   JetpackEngine.playerJumpStates.delete(event.playerId);
   ArmorEngine.clearPlayer(event.playerId);
   clearVitals(event.playerId);
   ArmorHealth.clearPlayer(event.playerId);
   this.lastHeldItem.delete(event.playerId);
   this.lastMelee.delete(event.playerId);
   this.preparedSkills.delete(event.playerId);
  });
 }

 startGameLoop() {
  system.runInterval(() => {
   this.auraTick++;
   const players = framePlayers();
   FlamethrowerEngine.tick(players);
   RailCannon.tick();
   BaizhanEngine.tick();
   PkmBurn.tick();
   for (const player of players) {
    if (!player?.isValid) continue;
    let chestId;
    try { chestId = player.getComponent('minecraft:equippable')?.getEquipment(EquipmentSlot.Chest)?.typeId; } catch {}
    tickOctoPlayer(player, chestId);
    tickPvpGunGuard(player);
    if(!Guts.diving(player)) JetpackEngine.tickPlayer(player, chestId);
   }
   Heavy.maintain();
   GrenadeEngine.onTick();
   RocketEngine.onTick();
   ShieldEngine.tick();
   ArtilleryEngine.tick();

   for (const player of players) {
    if (!player?.isValid) continue;
    if (this.auraTick % 10 === 0) {
     ArmorHealth.tick(player);
     ArmorEngine.tick(player);
     if (this.auraTick % 40 === 0) applyDivingEffects(player);
    }

    const mainHand = getHeldItem(player)??null;
    const held = getHeldGun(player,mainHand);
    const melee = SURVIVAL_MELEE[mainHand?.typeId];
    tickVitals(player,held||melee,this.auraTick);
    if(melee && !isCombatDowned(player) && !player.hasTag('pvp:dead') &&
        (this.auraTick%5===0 || this.lastMelee.get(player.id)!==mainHand.typeId)){
     try{
      SurvivalMeleeEngine.display(player,mainHand,melee);
      this.lastMelee.set(player.id,mainHand.typeId);
     }catch(error){
      if(!this.meleeWarning){this.meleeWarning=true;console.warn('[Melee HUD] '+error);}
     }
    }else if(!melee)this.lastMelee.delete(player.id);
    if (held?.gun.isRailCannon && !RailCannon.sessions.has(player.id)) RailCannon.ensureSession(player);
    try { Heavy.tick(player,held?.gun); } catch(err){Heavy.clear(player.id);console.warn('[Heavy] tick '+err);}
    try { LegendaryGunSkills.tick(player, held?.gun); }
    catch (error) {
     LegendaryGunSkills.clearEntity(player);
     console.warn('[Legendary] interrupted skill: '+error);
    }
    try { Guts.tick(player,held?.gun,DamageHandler); }
    catch(error){ Guts.clear(player.id); console.warn('[Guts] interrupted skill: '+error); }
    const casting=BloodPact.casting(player);
    if (BloodPact.tick(player,held?.gun)) ShootManager.setTriggerState(player,false);
    if (casting && !BloodPact.casting(player)) GunVisuals.reset(player);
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
     if(currentItemId==='test_gun:type19_scroll') try { player.playSound('test_gun.scroll_draw'); } catch {}
     ShootManager.setTriggerState(player, false);
     ReloadManager.cancelReload(player);
     if (held?.gun.bloodPact && !casting) GunVisuals.drawDbss(player,held.gun);

     if (held && !held.gun.nightOwl) {
      const ammo = getCurrentAmmo(player, held.gun);
      if (!SkillManager.isOverdriveActive(player)) {
       showAmmoHUD(player, held.gun, ammo);
      }
     }
    }

    const touring = this.loiter?.tick(player,held);
    const aimRequested = !!held && player.isSneaking;
    GunVisuals.updateAim(player, aimRequested && !touring && !casting, currentItemId);
    GunVisuals.updateScope(player, held?.gun, aimRequested && !casting && !!held?.gun.scopeZoom &&
     !touring && !ReloadManager.isReloading(player) && !GunVisuals.isInspecting(player) &&
     !isCombatDowned(player) && !player.hasTag('pvp:dead') && !player.hasTag('pvp:guns_finished'));
    if (ShootManager.overwatchCharges.size) ShootManager.updateOverwatch(player, held);
    if(raidHolds.size)tickRaidInput(player,held);
    FlamethrowerEngine.tickPlayer(player, held?.gun);
    BaizhanEngine.tickPlayer(player, held?.gun);
    if (held?.gun.nightOwl || lastItemId==='test_gun:night_owl') {
     try { NightOwl.tick(player, held, currentItemId !== lastItemId); }
     catch (error) { NightOwl.clear(player.id); console.warn('[NightOwl] tick: '+error); }
    }
    if (held && !held.gun.nightOwl && !held.gun.isBaizhan && !held.gun.isFlamethrower) {
     ShootManager.tick(player, held.gun);
    }

    if (held?.gun.id === 'test_gun:kc17_creation') {
     // Read the authoritative magazine after both firing and reload completion.
     const rounds = Math.floor(getCurrentAmmo(player, held.gun));
     const displayed = player.getProperty('test_gun:kc17_ammo');
     if (typeof displayed === 'number' && displayed !== rounds) player.setProperty('test_gun:kc17_ammo', rounds);
    }
    SkillManager.tick(player, held && !touring ? held.gun : null);
    // Keep ammo/durability alive while merely holding a weapon. Specialized
    // charge/reload/overdrive writers own their states and must not be overwritten.
    if (!touring && held && !held.gun.nightOwl && this.auraTick % 10 === 0 && !held.gun.isBaizhan && !held.gun.isFlamethrower &&
        pvpCanAttack(player) && !ReloadManager.isReloading(player) &&
        !ShootManager.overwatchCharges.has(player.id) && !RailCannon.charges.has(player.id) &&
        !SkillManager.isOverdriveActive(player)) {
     const status = this.preparedSkills.has(player.id) ? `§6${held.gun.skillName}已准备，右键释放§r` : '';
     showAmmoHUD(player, held.gun, getCurrentAmmo(player, held.gun), status);
    }

   }
  }, 1);
 }
}

Demon.init(world);
Guts.install(world);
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
   player.sendMessage('§5已获得 1 把【RS1-MA「铁幕」】(护甲增伤喷) 与 64 发霰弹！§r');
  } catch (e) {
   player.sendMessage('§c获取失败: ' + e);
  }
 }
}

const beforeTgChat = world.beforeEvents ? world.beforeEvents.chatSend : undefined;
if (beforeTgChat && typeof beforeTgChat.subscribe === 'function') {
 beforeTgChat.subscribe((event) => {
  try {
   const sender = event.sender;
   const msg = (event.message || '').trim().toLowerCase();
   if (msg === '!视角' || msg === '!camera') {
    event.cancel = true;
    system.run(() => {
     GunVisuals.resetScope(sender,true,true);
     LoiterShow.recover(sender,true);
    });
    return;
   }
   if (LoiterShow.active(sender)) system.run(() => LoiterShow.cancel(sender));
   if (['!usas', '!aa12', '!pkm', '!mg', '!rpk', '!m1014', '!ward'].some(k => msg.startsWith(k))) {
    event.cancel = true;
    const player = event.sender;
    system.run(() => handleTgCommand(player, msg));
   }
  } catch {}
 });
}

// 原版 /scriptevent 指令系统 (/scriptevent gun:pkm, /scriptevent gun:rpk, /scriptevent gun:m1014, /scriptevent gun:usas)
const botOverdrives=new Map();
if (system.afterEvents?.scriptEventReceive) {
 system.afterEvents.scriptEventReceive.subscribe((event) => {
  try {
   const id = String(event.id || '').toLowerCase();
   const player = event.sourceEntity;
   if(id==='tg:bot_m79'||id==='tg:bot_skill'){
    if(player?.typeId!=='apoc:pvp_bot'||!player.hasTag('pvp:bot')||!isPvpParticipant(player)||
       !pvpCanAttack(player)||player.hasTag('tg_flash_stunned'))return;
    if(id==='tg:bot_m79'){
     const botMatch=player.getTags().find(t=>t.startsWith('pvp:match:'));
     if(!botMatch||!player.hasTag('pvp:secondary:test_gun:m79')||player.hasTag('pvp:m79_empty')||player.hasTag('pvp:m79_cd'))return;
     const gun=getGunById('test_gun:m79');
     if(GrenadeEngine.launchGrenade(player,{...gun,botMatch})){
      player.addTag(player.hasTag('pvp:m79_used')?'pvp:m79_empty':'pvp:m79_used');
      player.addTag('pvp:m79_cd');
      system.runTimeout(()=>{if(player.isValid)player.removeTag('pvp:m79_cd');},140);
      player.dimension.playSound(gun.shootSound,player.location);
     }
     return;
    }
    const target=world.getEntity(event.message);
    if(!target?.isValid||target.dimension.id!==player.dimension.id||!isPvpParticipant(target)||
       isProtectedTeammate(player,target)||isCombatDowned(target)||!pvpCanAttack(target))return;
    const a=player.location,b=target.location;
    if(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>40)return;
    if(player.hasTag('pvp:gun:test_gun:ak47_commander')){
     ArtilleryEngine.startBarrage(player,{...b},'据点');
    }else if(player.hasTag('pvp:gun:test_gun:vector')&&!player.hasTag('pvp:vector_cd')){
     player.addTag('pvp:vector_cd');player.addTag('pvp:vector_active');
     const botId=player.id;
     botOverdrives.set(botId,{critBonus:.15,drain:.03,remainingHeal:10});
     system.runTimeout(()=>{
      botOverdrives.delete(botId);
      if(player.isValid)player.removeTag('pvp:vector_active');
     },100);
     system.runTimeout(()=>{if(player.isValid)player.removeTag('pvp:vector_cd');},500);
     player.addEffect('speed',100,{amplifier:1,showParticles:false});
     player.dimension.playSound('test_gun.vector_skill',a);
     player.dimension.spawnParticle('minecraft:sonic_explosion',a);
    }
    return;
   }
   if (id === 'tg:bot_shield') {
    if(player?.typeId!=='apoc:pvp_bot'||!player.hasTag('pvp:bot')||!player.hasTag('pvp:active')||
       player.hasTag('pvp:protected')||player.hasTag('pvp:downed')||player.hasTag('tg_flash_stunned')||player.hasTag('tg:rail_stunned'))return;
    if(player.hasTag('pvp:shield:test_gun:flash_shield')) ShieldEngine.triggerFlash(player,{typeId:'test_gun:flash_shield'});
    else if(player.hasTag('pvp:shield:test_gun:riot_shield')&&!player.hasTag('pvp:reflect_cd')){
     player.addTag('pvp:reflect_cd'); player.addTag('pvp:reflecting');
     system.runTimeout(()=>{if(player.isValid)player.removeTag('pvp:reflecting');},100);
     system.runTimeout(()=>{if(player.isValid)player.removeTag('pvp:reflect_cd');},280);
     player.dimension.playSound('test_gun.liegui_charge_latch',player.location,{volume:1,pitch:0.85});
     player.dimension.spawnParticle('test_gun:arc_spark',player.getHeadLocation());
    }
    return;
   }
   if (id === 'tg:bot_hit') {
    if (player?.typeId !== 'apoc:pvp_bot' || !player.hasTag('pvp:bot') || !player.hasTag('pvp:participant') ||
        player.hasTag('tg_flash_stunned') || player.hasTag('tg:rail_stunned')) return;
    const [victim,x,y,z]=event.message.split(' ');
    const target = world.getEntity(victim);
    if (!target?.isValid || !['minecraft:player','apoc:pvp_bot'].includes(target.typeId) ||
        target.dimension.id !== player.dimension.id || !target.hasTag('pvp:participant')) return;
    const gun = getGunById(player.getTags().find(t=>t.startsWith('pvp:gun:'))?.slice(8));
    if (!gun || !['common','uncommon','rare','epic','legendary'].includes(gun.tier)) return;
    const a=player.location,b=target.location;
    // Allow the same two-block tolerance for a moving target as the 38-block seats.
    const range=player.hasTag('pvp:role:anchor')?48:38;
    if(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>Math.min(range,gun.stats.maxRange)+2)return;
    const hit={x:+x,y:+y,z:+z};
    if(!(Math.hypot(hit.x-b.x,hit.y-b.y,hit.z-b.z)<3))return;
    if(!pvpCanAttack(player))return;
    const active=gun.id==='test_gun:vector'&&player.hasTag('pvp:vector_active')&&botOverdrives.get(player.id);
    const boosted=active?{...gun,stats:{...gun.stats,damage:gun.stats.damage*1.25},
      overdrive:active}:gun;
    DamageHandler.handleHit(null,player,target,boosted,hit);
    return;
   }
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
     // Vehicle effects reuse this template but keep their own previous damage.
     GrenadeEngine.explode(player.dimension,loc,shooter,{...gun,stats:{...gun.stats,heSplashDamage:50,armorPenetration:penetration}},null,null,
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
function applyDivingEffects(player) {
 try {
  const eq = player.getComponent("minecraft:equippable");
  if (eq?.getEquipment("Head")?.typeId !== "test_gun:diving_helmet") return;
  player.addEffect("water_breathing", 120, { amplifier: 0, showParticles: false });
  if (!player.isInWater) return;
  player.addEffect("night_vision", 240, { amplifier: 0, showParticles: false });
  if (eq.getEquipment("Chest")?.typeId === "test_gun:diving_chestplate" &&
      eq.getEquipment("Legs")?.typeId === "test_gun:diving_leggings" &&
      eq.getEquipment("Feet")?.typeId === "test_gun:diving_boots") {
   player.addEffect("speed", 60, { amplifier: 0, showParticles: false });
  }
 } catch {}
}
