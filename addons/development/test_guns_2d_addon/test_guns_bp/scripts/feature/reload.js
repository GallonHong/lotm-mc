import { Guts } from './guts.js';
import { BloodPact } from './bloodPact.js';
import { EpicGunPassives } from './epicGunPassives.js';
import { isPvpParticipant, pvpCanOperate, pvpMatch } from './utils/pvpRules.js';
import { GunVisuals } from './gunVisuals.js';
import { EquipmentSlot } from '@minecraft/server';
import { hasValleyReserve, countAmmoInInventory, consumeAmmoFromInventory, isCreativePlayer, valleyLoanSlot } from './utils/inventoryUtils.js';
import { getCurrentAmmo, setCurrentAmmo } from './utils/gunUtils.js';
import { showReloadingHUD, showAmmoHUD, showAmmoActionBar } from './ui.js';

const stagedReloadGuns = new Set(['test_gun:ak47_commander', 'test_gun:dualblade_saint', 'test_gun:kc17_creation']);
const reloadCues = [
 [0.15, 'magoutempty_v2_01'],
 [0.64, 'maginempty_v2_01'],
 [0.82, 'slap_v2_01']
];

const qbz95ReloadCues = [
 [0.22, 'magoutempty_v2_01'],
 [0.63, 'maginempty_v2_01'],
 [0.855, 'slap_v2_01']
];

function sameReload(player, gun, info) {
 if (!info || !pvpCanOperate(player) || info.participant !== isPvpParticipant(player) ||
     info.matchId !== pvpMatch(player) || gun?.id !== info.gunId ||
     info.valley !== hasValleyReserve(player) || info.slot !== player.selectedSlotIndex) return false;
 const loan = valleyLoanSlot(player, gun.id);
 return loan !== null && !!loan === info.loan;
}

export class ReloadManager {
 static reloadingPlayers = new Map();

 static protectsPact(player, gun) {
  const info=this.reloadingPlayers.get(player.id);
  return info?.gunId==='test_gun:dbss' && info.currentTick<info.totalTicks && sameReload(player,gun,info);
 }

 static isReloading(player) {
  return this.reloadingPlayers.has(player.id);
 }

 static cancelReload(player) {
  if (this.reloadingPlayers.has(player.id)) {
   const info=this.reloadingPlayers.get(player.id);
   if(info.gunId==='test_gun:dbss') {
    try { player.runCommand('stopsound @s test_gun.dbss_'+(info.offering?.units?'prey':'vow')); } catch {}
   }
   if(this.reloadingPlayers.get(player.id)?.gunId==='test_gun:type19_scroll') {
    for(const cue of ['reload_tactical','reload_empty']) try { player.runCommand('stopsound @s test_gun.scroll_'+cue); } catch {}
   }
   this.reloadingPlayers.delete(player.id);
   GunVisuals.reset(player);
  }
 }

 static startReload(player, gun) {
  if(gun?.guts && Guts.diving(player))return false;
  if (gun?.bloodPact && BloodPact.casting(player)) return false;
  if (gun?.isBaizhan && player.isSneaking) { this.cancelReload(player); return false; }
  if (!pvpCanOperate(player) || this.isReloading(player)) return false;
  const loan = valleyLoanSlot(player, gun.id);
  if (loan === null) return false;

  const currentAmmo = getCurrentAmmo(player, gun);
  if (currentAmmo >= gun.maxAmmo) {
   showAmmoActionBar(player, `§a[弹夹已满 ${currentAmmo}/${gun.maxAmmo}]§r§6[${gun.name}]§r`);
   return false;
  }

  if (!gun.bloodPact && !loan && countAmmoInInventory(player, gun.ammoTypeId) <= 0) {
   showAmmoActionBar(player, `§e[枪膛余弹 ${currentAmmo}/${gun.maxAmmo}]§r§c${isPvpParticipant(player)?'备弹耗尽，请前往补给箱':'背包无备用弹药!'}§r(仍可击发 ${currentAmmo} 发)`);
   try {
    player.dimension.playSound('random.click', player.location, { volume: 0.6, pitch: 1.0 });
   } catch {}
   return false;
  }

  let totalTicks = currentAmmo === 0 && gun.emptyReloadTime ? gun.emptyReloadTime : gun.reloadTime || 45;
  // Tube tracks use entry + shell loops + exit. Cap the planned fill at the reserve on hand.
  let plannedFill;
  if (gun.tubeClock) {
   const available=(loan||hasValleyReserve(player)||isCreativePlayer(player))
    ? gun.maxAmmo : countAmmoInInventory(player,gun.ammoTypeId);
   plannedFill=Math.min(gun.maxAmmo-currentAmmo,available);
   if (plannedFill<=0) return false;
   // Both tube rigs share the active slot's 1..6 fill signal, including partial reserves.
   if (gun.id==='test_gun:m1897') player.setProperty('test_gun:guts_fill',plannedFill);
   const [partial,empty,loop]=gun.tubeClock;
   totalTicks=(currentAmmo===0 ? empty : partial)+loop*plannedFill;
  }
  const offering=gun.bloodPact ? BloodPact.plan(player,gun.maxAmmo-currentAmmo) : undefined;
  // Keep the original cue length for pitch sync. The veil's speed bonus
  // stacks multiplicatively with the carrier's duration reduction.
  const riteTicks=offering ? (offering.units ? 23 : 37) : 0;
  if (offering) totalTicks=Math.round(riteTicks/1.25);
  if(gun.guts){
   const available=(loan||hasValleyReserve(player)||isCreativePlayer(player))?gun.maxAmmo:countAmmoInInventory(player,gun.ammoTypeId);
   const fill=Math.max(1,Math.min(gun.maxAmmo-currentAmmo,available));
   player.setProperty('test_gun:guts_fill',fill);
   totalTicks=(currentAmmo===0?31+8*(fill-1):9+8*fill)+8;
  }
  const equ = player.getComponent?.('minecraft:equippable');
  const chest = equ?.getEquipment(EquipmentSlot.Chest);
  if (chest && chest.typeId.includes('armor_wasp_rig')) {
   totalTicks = Math.max(10, Math.round(totalTicks * 0.8)); // 携弹胸挂装填时间 -20%
  }

  EpicGunPassives.clearPlayer(player.id);
  this.reloadingPlayers.set(player.id, {
   matchId: pvpMatch(player),
   participant: isPvpParticipant(player),
   slot: player.selectedSlotIndex,
   valley: hasValleyReserve(player),
   loan: !!loan,
   gunId: gun.id,
   offering,
   currentTick: 0,
   plannedFill,
   totalTicks: totalTicks
  });

  if (offering) BloodPact.begin(player,offering);
  GunVisuals.reload(player, gun, totalTicks, currentAmmo);

  if (gun.bloodPact) {
   try {
    player.playSound(offering.units?'test_gun.dbss_prey':'test_gun.dbss_vow',
     {pitch:riteTicks/totalTicks});
   } catch {}
  } else if (gun.hxRig || gun.id === 'test_gun:rpk' || gun.id === 'test_gun:m79' || gun.id === 'test_gun:ump45' || gun.id === 'test_gun:scarh' || gun.id === 'test_gun:scarh_stripper' || gun.isFlamethrower) {
   // The matching handling cues are embedded in the first-person action.
  } else if (gun.id === 'test_gun:type19_scroll') {
   try {
    player.setProperty('test_gun:scroll_empty',currentAmmo===0);
    player.playSound(currentAmmo===0?'test_gun.scroll_reload_empty':'test_gun.scroll_reload_tactical',
     {pitch:(currentAmmo===0?58:47)/totalTicks});
   } catch {}
  } else if (!gun.cyberRig && gun.id !== "test_gun:qbz95"  && !stagedReloadGuns.has(gun.id)) try {
   player.dimension.playSound('random.door_open', player.location, { volume: 0.8, pitch: 1.0 });
  } catch {}

  return true;
 }

 static tick(player, currentGun) {
  const reloadInfo = this.reloadingPlayers.get(player.id);
  if (!reloadInfo) return;

  if (!sameReload(player, currentGun, reloadInfo)) {
   this.cancelReload(player);
   return;
  }

  reloadInfo.currentTick++;
  const progress = reloadInfo.currentTick / reloadInfo.totalTicks;
  const cues = currentGun.id === "test_gun:qbz95" ? qbz95ReloadCues : stagedReloadGuns.has(currentGun.id) ? reloadCues : [];
  if (cues.length) {
   for (const [phase, cue] of cues) {
    if (reloadInfo.currentTick === Math.ceil(phase * reloadInfo.totalTicks)) {
     try { player.dimension.playSound('test_gun.prism_m7_wpn_mcx_reload_' + cue, player.location, { volume: 0.75 }); } catch {}
    }
   }
  }
  showReloadingHUD(player, currentGun, progress, reloadInfo.offering);

  if (reloadInfo.currentTick >= reloadInfo.totalTicks) {
   this.completeReload(player, currentGun);
  }
 }

 static completeReload(player, gun) {
  const info = this.reloadingPlayers.get(player.id);
  if (!sameReload(player, gun, info)) {
   this.cancelReload(player);
   return;
  }
  this.reloadingPlayers.delete(player.id);
  GunVisuals.reset(player);

  const currentAmmo = getCurrentAmmo(player, gun);
  const needAmmo = Math.min(gun.maxAmmo - currentAmmo,info.plannedFill ?? gun.maxAmmo);
  const freeReserve = gun.bloodPact || info.loan || info.valley || isCreativePlayer(player);
  let newAmmo = currentAmmo;

  if (needAmmo > 0) {
   if (freeReserve) {
    newAmmo = gun.maxAmmo;
   } else if (!isPvpParticipant(player) && gun.ammoTypeId === 'test_gun:ammo_belt_100') {
    // 重机枪单链箱一箱即可直接补满整个重机枪弹匣
    const consumedBoxes = consumeAmmoFromInventory(player, gun.ammoTypeId, 1);
    if (consumedBoxes >= 1) newAmmo = gun.maxAmmo;
   } else {
    const consumed = consumeAmmoFromInventory(player, gun.ammoTypeId, needAmmo);
    newAmmo = Math.min(gun.maxAmmo, currentAmmo + consumed);
   }
   if (setCurrentAmmo(player, gun, newAmmo) !== newAmmo) return;
   if (info.offering) BloodPact.finish(player,info.offering,currentAmmo,newAmmo);
  }

  showAmmoHUD(player, gun, newAmmo);
  if (gun.bloodPact) return;
  showAmmoActionBar(player, `§a[换弹完成]§r§6[${gun.name}]§r(§e${newAmmo}/${gun.maxAmmo}§r)`);
 }
}
