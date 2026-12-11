import { ammoKey, isPvpParticipant, isPvpDowned, hasTag } from './pvpRules.js';
import { getGunById } from '../../data/guns.js';
import { getHeldItem } from './inventoryUtils.js';

export function getHeldGun(player) {
 const item = getHeldItem(player);
 if (!item) return null;
 const gun = getGunById(item.typeId);
 return gun ? { gun, item } : null;
}

export function getGunDynamicKey(gunId) {
 // Both weapons shipped with empty magazines. Start their new ammo records full once.
 const resetMagazine = gunId === 'test_gun:baizhan' || gunId === 'test_gun:flamethrower';
 return 'tg_ammo_' + gunId.replace(':', '_') + (resetMagazine ? '_v2' : '');
}

export function getCurrentAmmo(player, gun) {
 if (isPvpParticipant(player) && (!hasTag(player, 'pvp:guns_ready') || hasTag(player, 'pvp:guns_finished'))) return 0;
 try {
  const key = ammoKey(player, getGunDynamicKey(gun.id));
  const ammo = player.getDynamicProperty(key);
  if (typeof ammo === 'number') {
   return Math.max(0, Math.min(gun.maxAmmo, ammo));
  }
  if (isPvpDowned(player)) return 0;
  player.setDynamicProperty(key, gun.maxAmmo);
  return gun.maxAmmo;
 } catch {
  if (isPvpDowned(player)) return 0;
  return (gun.isBaizhan || gun.isFlamethrower || gun.isRailCannon) ? 0 : gun.maxAmmo;
 }
}

export function setCurrentAmmo(player, gun, amount) {
 if (isPvpDowned(player)) return getCurrentAmmo(player, gun);
 if (isPvpParticipant(player) && (!hasTag(player, 'pvp:guns_ready') || hasTag(player, 'pvp:guns_finished'))) return 0;
 try {
  const key = ammoKey(player, getGunDynamicKey(gun.id));
  const clamped = Math.max(0, Math.min(gun.maxAmmo, Math.floor(amount)));
  player.setDynamicProperty(key, clamped);
  if ((gun.isFlamethrower || gun.isRailCannon) && player.getDynamicProperty(key) !== clamped) return undefined;
  return clamped;
 } catch {
  return (gun.isBaizhan || gun.isFlamethrower || gun.isRailCannon) ? undefined : amount;
 }
}
