import {ShieldEngine} from './shieldEngine.js';
import {getGunById} from '../data/guns.js';
import {getCurrentAmmo} from './utils/gunUtils.js';
import {supplyReserve,stockSpec,pvpBlocksDamage,PVP_AMMO_PREFIX} from './utils/pvpRules.js';
import { LoiterShow } from './loiterShow.js';
import { playerById } from './utils/playerFrame.js';
import { LegendaryGunSkills } from './legendaryGunSkills.js';
import { BloodPact } from './bloodPact.js';
import { GunVisuals } from './gunVisuals.js';
import { FlamethrowerEngine } from './flamethrowerEngine.js';
import { EpicGunPassives } from './epicGunPassives.js';
import { BaizhanEngine } from './baizhanEngine.js';
import { RailCannon } from './railCannon.js';
import { world, system } from '@minecraft/server';
import { preparePvpAmmo, finishPvpAmmo, getPvpAmmoRecord } from './utils/pvpAmmoTransaction.js';
import { isPvpParticipant, isPvpDowned, pvpMatch, pvpCanAttack } from './utils/pvpRules.js';
import { ShootManager } from './shoot.js';
import { ReloadManager } from './reload.js';
import { SkillManager } from './skillManager.js';
import { RocketEngine } from './rocketEngine.js';
import { GrenadeEngine } from './grenadeEngine.js';
import { ArtilleryEngine } from './artilleryEngine.js';
import { MeleeEngine } from './meleeEngine.js';

/** Cancel delayed damage before restoring inventory or allowing another match. */
export function stopPvpGunTasks(player, { downed = false } = {}) {
 BloodPact.reset(player);
 LoiterShow.cancel(player);
 GunVisuals.resetScope(player,false,true);
 LegendaryGunSkills.clearEntity(player.id);
 GunVisuals.cancelInspect(player);
 FlamethrowerEngine.clear(player.id);
 EpicGunPassives.clearEntity(player.id);
 BaizhanEngine.clear(player.id);
 RailCannon.cancel(RailCannon.charges.has(player.id) ? player : player.id);
 ShootManager.clearPlayer(player);
 ShootManager.playerShotCounts.delete(player.id);
 ReloadManager.cancelReload(player);
 if (downed) {
  SkillManager.activeOverdrive.delete(player.id);
 } else SkillManager.clearPlayer(player.id);
 const id = player.id;
 RocketEngine.activeRockets = RocketEngine.activeRockets.filter(x => x.shooterId !== id);
 GrenadeEngine.activeGrenades = GrenadeEngine.activeGrenades.filter(x => x.shooterId !== id);
 ArtilleryEngine.cancel(id);
 for (const [targetId, info] of MeleeEngine.bleedingTargets) {
  if ((!downed && targetId === id) || info.attackerId === id) MeleeEngine.bleedingTargets.delete(targetId);
 }
}
export function tickPvpGunGuard(player) {
 if (isPvpParticipant(player) && !pvpCanAttack(player)) {
  // Downing is not death: keep inventory/ammo and incoming damage untouched.
  stopPvpGunTasks(player, { downed: isPvpDowned(player) });
 }
}

function onPvpEvent(event) {
 if(event.id==='pvp:field_flash'&&!event.sourceEntity){
  try{
   const t=world.getEntity(JSON.parse(event.message).id);
   if(t?.isValid&&/^(apoc:infected_|apoc:raider_|apoc:imperial_patrol$|daily:archive_deserter$)/.test(t.typeId))ShieldEngine.applyFlash(t,false);
  }catch{}
  return;
 }
 if (!['pvp:stock','pvp:refill','pvp:flash','pvp:probe', 'pvp:prepare', 'pvp:finish', 'pvp:death', 'pvp:downed'].includes(event.id)) return;
 let player;
 try {
  const payload = JSON.parse(event.message);
  if (typeof payload.playerId !== 'string' || typeof payload.matchId !== 'string') return;
  player = event.id==='pvp:flash'&&payload.bot ? world.getEntity(payload.playerId) : playerById(payload.playerId);
  if(payload.bot && (player?.typeId!=='apoc:pvp_bot'||!player.hasTag('pvp:bot')))return;
  if (!player || (event.sourceEntity && event.sourceEntity.id !== player.id)) return;
  if(event.id==='pvp:probe'){
   if(!event.sourceEntity&&/^[a-z0-9]{1,32}$/.test(payload.matchId))player.addTag('pvp:probe_guns:'+payload.matchId);
   return;
  }
  if (!isPvpParticipant(player) || pvpMatch(player) !== payload.matchId) return;
  if(['pvp:stock','pvp:refill','pvp:flash'].includes(event.id)){
   if(event.sourceEntity||!player.hasTag('pvp:active')||!player.hasTag('pvp:guns_ready'))return;
   if(event.id==='pvp:stock'){
    for(const k of player.getDynamicPropertyIds())if(k.startsWith(PVP_AMMO_PREFIX))player.setDynamicProperty(k,undefined);
    return;
   }
   if(event.id==='pvp:flash'){
    const at=payload.at,d=player.dimension;
    if(!at||![at.x,at.y,at.z].every(Number.isFinite)||!pvpCanAttack(player))return;
    try{d.spawnParticle('test_gun:arc_spark',at);}catch{}
    for(const t of d.getEntities({location:at,maxDistance:7,tags:['pvp:active']})){
     if(!['minecraft:player','apoc:pvp_bot'].includes(t.typeId)||pvpBlocksDamage(player,t)!==false||isPvpDowned(t))continue;
     const h=t.getHeadLocation(),x=h.x-at.x,y=h.y-at.y,z=h.z-at.z,n=Math.hypot(x,y,z);
     if(n>.05&&d.getBlockFromRay(at,{x:x/n,y:y/n,z:z/n},{maxDistance:n,includePassableBlocks:false}))continue;
     try{if(ShieldEngine.applyFlash(t,true))t.onScreenDisplay?.setActionBar('§e闪光弹 · 短暂失明');}catch{}
    }
    return;
   }
   const inv=player.getComponent('minecraft:inventory')?.container,seen=new Set();
   for(let i=0;inv&&i<inv.size;i++){
    const item=inv.getItem(i),g=item&&getGunById(item.typeId);
    if(!g||g.bloodPact||seen.has(g.id)||!(stockSpec(g).special?payload.special:payload.normal))continue;
    seen.add(g.id);supplyReserve(player,g,getCurrentAmmo(player,g));
   }
   return;
  }
  if (event.id === 'pvp:downed') {
   if (isPvpDowned(player)) stopPvpGunTasks(player, { downed: true });
   return;
  }
  stopPvpGunTasks(player);
  if (event.id === 'pvp:death') return;
  if (event.id === 'pvp:prepare') {
   player.removeTag('pvp:guns_finished');
   player.removeTag('pvp:guns_rejected');
   preparePvpAmmo(player, payload.matchId);
   player.triggerEvent?.('test_gun:arena_enter');
   player.addTag('pvp:guns_ready');
   player.addTag('pvp:rescue_guns_ready');
  } else {
   // A preparation which never reached Guns is safe to acknowledge, but never
   // silently discard a conflicting existing transaction.
   player.triggerEvent?.('test_gun:arena_leave');
   finishPvpAmmo(player, payload.matchId);
   player.removeTag('pvp:guns_ready');
   player.removeTag('pvp:rescue_guns_ready');
   player.removeTag('pvp:guns_rejected');
   player.addTag('pvp:guns_finished');
  }
 } catch (error) {
  if(['pvp:stock','pvp:refill','pvp:flash'].includes(event.id)){console.warn('[PVP] '+event.id+': '+error);return;}
  try { player?.removeTag('pvp:guns_ready'); player?.removeTag('pvp:rescue_guns_ready'); player?.addTag('pvp:guns_rejected'); } catch {}
  console.warn(`[PVP Guns] ${event.id} rejected: ${error}`);
 }
}
export function initializePvpGuns() {
 system.afterEvents?.scriptEventReceive?.subscribe(onPvpEvent);
 // Do not restore an active player's ammo just because of a respawn. SAPI owns
 // restart/leave decisions and reissues finish with the persisted match identity.
 world.afterEvents?.playerSpawn?.subscribe(({ player, initialSpawn }) => {
  system.run(()=>{try{player.triggerEvent?.(isPvpParticipant(player)&&player.hasTag('pvp:guns_ready')?'test_gun:arena_enter':'test_gun:arena_leave');}catch{}});
  if (!initialSpawn) return;
  system.run(() => {
   try {
    const record = getPvpAmmoRecord(player);
    if (record && record.phase !== 'restored') {
     stopPvpGunTasks(player);
     if (!isPvpParticipant(player)) {
      finishPvpAmmo(player, record.matchId);
      player.removeTag('pvp:guns_ready');
      player.removeTag('pvp:rescue_guns_ready');
      player.addTag('pvp:guns_finished');
     }
    }
   } catch (error) {
    try { player.removeTag('pvp:rescue_guns_ready'); } catch {}
    console.warn(`[PVP Guns] Recovery blocked: ${error}`);
   }
  });
 });
}
