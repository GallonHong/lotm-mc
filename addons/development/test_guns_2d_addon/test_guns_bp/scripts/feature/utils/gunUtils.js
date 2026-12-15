import { ammoKey, isPvpParticipant, isPvpDowned, hasTag } from './pvpRules.js';
import { getGunById } from '../../data/guns.js';
import { getHeldItem, valleyLoanSlot, valleyLoanState } from './inventoryUtils.js';

const loanAmmo = 'test_gun:valley_magazine';

export function getHeldGun(player,item=getHeldItem(player)) {
 if (!item) return null;
 const gun = getGunById(item.typeId);
 return gun && valleyLoanState(player, item) !== 'blocked' ? { gun, item } : null;
}

export function getGunDynamicKey(gunId) {
 // Both weapons shipped with empty magazines. Start their new ammo records full once.
 const resetMagazine = gunId === 'test_gun:baizhan' || gunId === 'test_gun:flamethrower';
 return 'tg_ammo_' + gunId.replace(':', '_') + (resetMagazine ? '_v2' : '');
}

export function getCurrentAmmo(player, gun) {
 if (isPvpParticipant(player) && (!hasTag(player, 'pvp:guns_ready') || hasTag(player, 'pvp:guns_finished'))) return 0;
 const loan = valleyLoanSlot(player, gun.id);
 if (loan === null) return 0;
 try {
  if (loan) {
   const rounds = loan.getDynamicProperty(loanAmmo);
   if (rounds === undefined) return gun.maxAmmo;
   return Number.isFinite(rounds) ? Math.max(0, Math.min(gun.maxAmmo, Math.floor(rounds))) : 0;
  }
  const key = ammoKey(player, getGunDynamicKey(gun.id));
  const ammo = player.getDynamicProperty(key);
  if (typeof ammo === 'number') {
   return Math.max(0, Math.min(gun.maxAmmo, ammo));
  }
  if (isPvpDowned(player)) return 0;
  player.setDynamicProperty(key, gun.maxAmmo);
  return gun.maxAmmo;
 } catch {
  if (loan || isPvpDowned(player)) return 0;
  return (gun.isBaizhan || gun.isFlamethrower || gun.isRailCannon || gun.id==='test_gun:deagle') ? 0 : gun.maxAmmo;
 }
}

export function setCurrentAmmo(player, gun, amount) {
 if (isPvpDowned(player)) return getCurrentAmmo(player, gun);
 if (isPvpParticipant(player) && (!hasTag(player, 'pvp:guns_ready') || hasTag(player, 'pvp:guns_finished'))) return 0;
 const loan = valleyLoanSlot(player, gun.id);
 if (loan === null) return undefined;
 try {
  const clamped = Math.max(0, Math.min(gun.maxAmmo, Math.floor(amount)));
  if (loan) {
   loan.setDynamicProperty(loanAmmo, clamped);
   return loan.getDynamicProperty(loanAmmo) === clamped ? clamped : undefined;
  }
  const key = ammoKey(player, getGunDynamicKey(gun.id));
  player.setDynamicProperty(key, clamped);
  if ((gun.isFlamethrower || gun.isRailCannon || gun.bloodPact || gun.id==='test_gun:deagle') && player.getDynamicProperty(key) !== clamped) return undefined;
  return clamped;
 } catch {
  return (loan || gun.isBaizhan || gun.isFlamethrower || gun.isRailCannon || gun.bloodPact || gun.id==='test_gun:deagle') ? undefined : amount;
 }
}
