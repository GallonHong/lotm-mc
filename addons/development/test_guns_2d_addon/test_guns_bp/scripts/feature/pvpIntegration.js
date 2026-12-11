import { LegendaryGunSkills } from './legendaryGunSkills.js';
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
  SkillManager.activeSmartAim.delete(player.id);
 } else SkillManager.clearPlayer(player.id);
 const id = player.id;
 RocketEngine.activeRockets = RocketEngine.activeRockets.filter(x => x.shooterId !== id);
 GrenadeEngine.activeGrenades = GrenadeEngine.activeGrenades.filter(x => x.shooterId !== id);
 ArtilleryEngine.activeBarrages = ArtilleryEngine.activeBarrages.filter(x => x.shooterId !== id);
 ArtilleryEngine.fallingShells = ArtilleryEngine.fallingShells.filter(x => x.shooterId !== id);
 ArtilleryEngine.isMenuOpen.delete(id);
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
 if (!['pvp:prepare', 'pvp:finish', 'pvp:death', 'pvp:downed'].includes(event.id)) return;
 let player;
 try {
  const payload = JSON.parse(event.message);
  if (typeof payload.playerId !== 'string' || typeof payload.matchId !== 'string') return;
  player = world.getAllPlayers().find(p => p.id === payload.playerId);
  if (!player || (event.sourceEntity && event.sourceEntity.id !== player.id)) return;
  if (!isPvpParticipant(player) || pvpMatch(player) !== payload.matchId) return;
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
   player.addTag('pvp:guns_ready');
   player.addTag('pvp:rescue_guns_ready');
  } else {
   // A preparation which never reached Guns is safe to acknowledge, but never
   // silently discard a conflicting existing transaction.
   finishPvpAmmo(player, payload.matchId);
   player.removeTag('pvp:guns_ready');
   player.removeTag('pvp:rescue_guns_ready');
   player.removeTag('pvp:guns_rejected');
   player.addTag('pvp:guns_finished');
  }
 } catch (error) {
  try { player?.removeTag('pvp:guns_ready'); player?.removeTag('pvp:rescue_guns_ready'); player?.addTag('pvp:guns_rejected'); } catch {}
  console.warn(`[PVP Guns] ${event.id} rejected: ${error}`);
 }
}
export function initializePvpGuns() {
 system.afterEvents?.scriptEventReceive?.subscribe(onPvpEvent);
 // Do not restore an active player's ammo just because of a respawn. SAPI owns
 // restart/leave decisions and reissues finish with the persisted match identity.
 world.afterEvents?.playerSpawn?.subscribe(({ player, initialSpawn }) => {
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
