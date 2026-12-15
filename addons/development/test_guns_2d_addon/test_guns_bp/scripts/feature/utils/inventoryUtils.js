import { reserveRounds, takeReserve, hasTag, isPvpParticipant } from './pvpRules.js';
import { getGunById } from '../../data/guns.js';
import { EquipmentSlot } from '@minecraft/server';

export function isCreativePlayer(player) {
 if (!player || !player.isValid || isPvpParticipant(player)) return false;
 try {
  if (typeof player.getGameMode === 'function') {
   return String(player.getGameMode()).toLowerCase() === 'creative';
  }
 } catch {}
 try {
  return player.matches({ gameMode: 'creative' });
 } catch {
  return false;
 }
}

export function getHeldItem(player) {
 try {
  const equippable = player.getComponent('minecraft:equippable');
  if (!equippable) return undefined;
  return equippable.getEquipment(EquipmentSlot.Mainhand);
 } catch {
  return undefined;
 }
}

const valleyGuns = new Set(['test_gun:ak74u','test_gun:vector','test_gun:kc17_creation','test_gun:malorian_3516']);
const loanMarker = '§8曙光谷试用·撤离回收';

// Only the locked tutorial copy may use a temporary magazine. A revoked copy
// must never fall through to a player's ordinary magazine or PvP reserve.
export function valleyLoanState(player, item) {
 if (!valleyGuns.has(item?.typeId)) return 'normal';
 try {
  if (item.lockMode !== 'slot' && !hasTag(player, 'daily_valley_loan')) return 'normal';
  if (!item.getLore().includes(loanMarker)) return 'normal';
  return item.lockMode === 'slot' && item.keepOnDeath && hasTag(player, 'daily_valley_loan') &&
   !isPvpParticipant(player) ? 'loan' : 'blocked';
 } catch { return 'blocked'; }
}

// undefined = normal, null = invalid/stale, ContainerSlot = live loan.
// Use a live slot to update just one property without replacing the held item.
export function valleyLoanSlot(player, gunId) {
 if (!valleyGuns.has(gunId)) return undefined;
 try {
  const slot = player.getComponent('minecraft:equippable').getEquipmentSlot(EquipmentSlot.Mainhand);
  if (slot.typeId !== gunId) return null;
  const state = valleyLoanState(player, slot);
  return state === 'loan' ? slot : state === 'blocked' ? null : undefined;
 } catch { return null; }
}

// Dynamic properties are pack-local. Both public tags are required.
export function hasValleyReserve(player) {
 return hasTag(player,'daily_valley_reserve') && hasTag(player,'daily_in_dungeon') && !isPvpParticipant(player);
}

export function countAmmoInInventory(player, ammoTypeId) {
 if(isPvpParticipant(player))return reserveRounds(player,getGunById(getHeldItem(player)?.typeId));
 if (hasValleyReserve(player) || isCreativePlayer(player)) {
  return 9999;
 }
 try {
  const inv = player.getComponent('minecraft:inventory');
  if (!inv || !inv.container) return 0;
  const container = inv.container;
  let total = 0;
  for (let i = 0; i < container.size; i++) {
   const item = container.getItem(i);
   if (item && item.typeId === ammoTypeId) {
    total += item.amount;
   }
  }
  return total;
 } catch {
  return 0;
 }
}

export function consumeAmmoFromInventory(player, ammoTypeId, amountNeeded) {
 if(isPvpParticipant(player))return takeReserve(player,getGunById(getHeldItem(player)?.typeId),amountNeeded);
 if (hasValleyReserve(player) || isCreativePlayer(player)) {
  return amountNeeded;
 }
 try {
  const inv = player.getComponent('minecraft:inventory');
  if (!inv || !inv.container) return 0;
  const container = inv.container;
  let remaining = amountNeeded;

  for (let i = 0; i < container.size; i++) {
   const item = container.getItem(i);
   if (item && item.typeId === ammoTypeId) {
    if (item.amount <= remaining) {
     remaining -= item.amount;
     container.setItem(i, undefined);
    } else {
     item.amount -= remaining;
     container.setItem(i, item);
     remaining = 0;
    }
    if (remaining <= 0) break;
   }
  }
  const spent=amountNeeded-remaining;
  // Shared player tags bridge the separate script packs only on inventory debits.
  if(spent>0 && ammoTypeId.startsWith('test_gun:ammo_'))try{
   if(player.hasTag('daily_archive') && player.hasTag('daily_in_dungeon')){
    const key='case_spent:'+ammoTypeId.slice('test_gun:ammo_'.length)+':';
    const prior=player.getTags().find(t=>t.startsWith(key));
    const total=(prior?Number(prior.slice(key.length)):0)+spent;
    if(player.addTag(key+total) && prior)player.removeTag(prior);
   }
  }catch{}
  return spent;
 } catch {
  return 0;
 }
}
