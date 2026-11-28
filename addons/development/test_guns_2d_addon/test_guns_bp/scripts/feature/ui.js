import { hasInfinitePvpReserve } from './utils/pvpRules.js';
import { countAmmoForHUD, isCreativePlayer } from './utils/inventoryUtils.js';
import { EquipmentSlot } from '@minecraft/server';
import { DamageHandler } from './damageHandler.js';
import { BaizhanWear } from './baizhanWear.js';
import { FlamethrowerWear, FLAME_ITEM_KEY } from './flamethrowerWear.js';

export function updateActionBar(player, text) {
 try { player.onScreenDisplay.setActionBar(text); } catch {}
}

export function getWeaponDurability(player, gun) {
 if (!player || !player.isValid || !gun) return null;
 try {
  const equippable = player.getComponent('minecraft:equippable');
  if (!equippable) return null;

  const mainhand = equippable.getEquipment(EquipmentSlot.Mainhand);
  if (!mainhand || mainhand.typeId !== gun.id) return null;

  const durComp = mainhand.getComponent('minecraft:durability');
  if (!durComp) return null;

  const maxDur = durComp.maxDurability || 500;
  let damage = durComp.damage || 0;
  const tokenKey = gun.isBaizhan ? 'tg_baizhan_identity' : gun.isFlamethrower ? FLAME_ITEM_KEY : null;
  const token = tokenKey ? mainhand.getDynamicProperty(tokenKey) : null;
  if (token) {
   const pending = gun.isBaizhan ? BaizhanWear.pending(player, token) : FlamethrowerWear.pending(player, token);
   damage += Number.isFinite(pending) ? pending : maxDur;
  }
  const current = Math.max(0, maxDur - damage);
  return { current, max: maxDur, ratio: current / maxDur };
 } catch {
  return null;
 }
}

function formatDurabilityString(player, gun) {
 const dur = getWeaponDurability(player, gun);
 if (!dur) return '';

 let durColor = '§a';
 if (dur.ratio <= 0.25) durColor = '§c';
 else if (dur.ratio <= 0.55) durColor = '§e';

 return ` §f|§r§d耐久:§r${durColor}${dur.current}§r/§f${dur.max}§r`;
}

export function showAmmoHUD(player, gun, currentAmmo, status = '') {
 const isCreative = isCreativePlayer(player) || hasInfinitePvpReserve(player);
 const reserveCount = isCreative ? 9999 : countAmmoForHUD(player, gun.ammoTypeId);
 const reserveSuffix = gun.ammoTypeId === 'test_gun:ammo_belt_100' ? '箱' : '';
 const reserveStr = isCreative ? '§b∞§r' : ('§f' + reserveCount + reserveSuffix + '§r');
 const ammoRatio = currentAmmo / gun.maxAmmo;
 
 let ammoColor = '§a';
 if (ammoRatio <= 0.25) ammoColor = '§c';
 else if (ammoRatio <= 0.5) ammoColor = '§e';

 let passiveStr = '';
 if (gun && (gun.id === 'test_gun:m1014_ward' || gun.isArmorScaled)) {
  const armor = DamageHandler.estimateArmorPoints(player);
  const bonusPct = Math.round(Math.min(1.0, armor * 0.03) * 100);
  passiveStr = ` §f|§r§6重装:§r§e${armor}甲 §a+${bonusPct}%§r`;
 }

 const durStr = formatDurabilityString(player, gun);
 const isScoped = player?.isSneaking && (gun.id === 'test_gun:wa2000' || gun.id === 'test_gun:javelin' || gun.id === 'test_gun:m82');
 const scopeTag = isScoped ? ' §7[开镜]' : '';
 const text = `§6[${gun.name}]§r§e弹药:§r${ammoColor}${currentAmmo}§r/§f${gun.maxAmmo}§r§f(备弹: ${reserveStr})§r${passiveStr}${durStr}${scopeTag}${status ? ` §f|§r${status}` : ''}`;
 updateActionBar(player, text);
}

export function showReloadingHUD(player, gun, progressRatio) {
 const totalBars = 10;
 const filled = Math.min(totalBars, Math.floor(progressRatio * totalBars));
 const empty = totalBars - filled;
 const barStr = '§e' + '■'.repeat(filled) + '§f' + '□'.repeat(empty) + '§r';
 const durStr = formatDurabilityString(player, gun);
 updateActionBar(player, `§c[换弹中]§r${barStr} §f${gun.name}§r${durStr}`);
}

export function showOutOfAmmoHUD(player, gun) {
 const isCreative = isCreativePlayer(player) || hasInfinitePvpReserve(player);
 const reserveCount = isCreative ? 9999 : countAmmoForHUD(player, gun.ammoTypeId);
 const reserveSuffix = gun.ammoTypeId === 'test_gun:ammo_belt_100' ? '箱' : '';
 const reserveStr = isCreative ? '§b∞§r' : (reserveCount + reserveSuffix);
 const durStr = formatDurabilityString(player, gun);
 updateActionBar(player, `§c[弹夹打空 0/${gun.maxAmmo}]§r潜行+右键换弹 §f(备弹: ${reserveStr})§r${durStr}`);
}
