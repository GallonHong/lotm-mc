import { system, EasingType } from '@minecraft/server';
import { GUNS } from '../data/guns.js';

// Bedrock accepts 30–110 degrees. Preserve separate zoom steps within that range.
// Clear only our FOV override; never force the player's preferred FOV or preset.
const ZOOM_TAG = 'test_gun:scope_zoom';
const zoomed = new Map();
const zoomPaused = new Set();
const zoomRetry = new Map();
const scopeFov = new Map([[1.5,50],[2,38.59],[3,33],[4,30]]);
function changeFov(player, fov) {
 const easeOptions={easeTime:fov ? .18 : .14, easeType:EasingType.InOutSine};
 try {
  player.camera.setFov(fov ? {fov,easeOptions} : {easeOptions});
  return true;
 } catch {
  try {
   if (!fov) { player.camera.setFov(); return true; }
   player.camera.setFov({fov});
   return true;
  } catch {
   try { return player.runCommand(fov ? 'camera @s fov_set '+fov : 'camera @s fov_clear').successCount>0; }
   catch { return false; }
  }
 }
}

const ADS = 'test_gun:ads_active';
const ADS_PHASE = 'test_gun:ads_phase';
const ADS_STEPS = 12;
const slowAimItems = new Set(['test_gun:ak47_commander', 'test_gun:dualblade_saint']);
const ACTION = 'test_gun:visual_action';
const GUN_KEYS = new Map(GUNS.map((gun, index) => [gun.id, gun.poseIndex ?? gun.visualIndex ?? index + 1]));
const sequence = new Map();
// Reserve visual keys 45..50 for the six animated melee items, without adding player properties.
const meleeSlots = new Map(['salvage_cleaver','breach_hammer','pulse_spear','tactical_axe','katana','kukri_machete','','','','tactical_shovel','combat_knife','chainsaw']
 .map((name,i)=>['test_gun:'+name,i+1]));
const swings = new Map();
const inspections = new Map();
const dbssActionTick = new Map();
// One-shot cues use the inspection clock, so cancelling never leaves a delayed sound.
const relicCues = new Map([
 [28,['note.bell',1.38,.48]],[37,['fire.ignite',.76,.52]],
 [83,['random.click',.78,.35]],[89,['random.click',1.08,.38]],
 [93,['random.click',.85,.45]],[96,['random.click',1.3,.42]],
 [108,['beacon.activate',1.7,.62]],[114,['random.fizz',.75,.5]]
]);
const nextInspection = new Map();
const inspectionTicks = new Map([
 ['test_gun:m4a1_holo', [54]],
 ['test_gun:m1897', [143,143]],
 ['test_gun:scarh', [81,81]],
 ['test_gun:rpk', [123,120]],
 ['test_gun:ump45', [103,103]],
 ['test_gun:m79', [90,90]],
 ['test_gun:scarh_stripper', [129,129]],
 ['test_gun:flamethrower', [137]],
 ['test_gun:night_owl', [40]],
 ['test_gun:python_finale', [82]],
 ['test_gun:dbss', [144,120,160]],
 ['test_gun:deagle', [100,100]],
 ['test_gun:shotgun', [142,133]],
 ['test_gun:m1014', [213,213]],
 ['test_gun:scrap_single', [115,115]],
 ['test_gun:echo_single', [168,168]],
 ['test_gun:malorian_3516', [115,75]],
 ['test_gun:yinglong', [92,92]],
 ['test_gun:overwatch', [50,50]],
 ['test_gun:guts', [86,86]],
 ['test_gun:baizhan', [102]],
 ['test_gun:arc_emitter', [105,105]],
 ['test_gun:vector', [503]],
 ['test_gun:ak47_commander', [328]],
 ['test_gun:kc17_creation', [304]],
 ['test_gun:type19_scroll', [132,204]],
 ['test_gun:dualblade_saint', [144]],
]);
let warned = false;

// The held item's reload/inspect packet selects the rig. Share the
// empty-magazine bit with Scroll to stay within 32 actor properties.
function usesMagazineVariant(gun) {
 return gun?.id === 'test_gun:rpk' || gun?.id === 'test_gun:ump45' || gun?.id === 'test_gun:m79' || gun?.id === 'test_gun:scarh' || gun?.id === 'test_gun:scarh_stripper' ||
  gun?.hxRig || gun?.cyberRig || gun?.id === 'test_gun:deagle' || gun?.id === 'test_gun:dbss';
}
function syncCyberMagazine(player, gun, ammo) {
 if (!usesMagazineVariant(gun)) return;
 try { player.setProperty('test_gun:scroll_empty', ammo === 0); } catch {}
}

function setAction(player, gun, kind, ticks) {
 try {
  if (!kind) {
   player.setProperty(ACTION, 0);
   return;
  }
  const key = gun?.meleeKey ?? GUN_KEYS.get(gun?.id);
  if (!key || key > 63) return;
  const serial = ((sequence.get(player.id) ?? 0) + 1) % 128;
  // Inspection spans up to 510 ticks. Other actions keep one tick per unit.
  const duration = Math.max(1, Math.min(255, Math.ceil(ticks / (kind === 5 ? 2 : 1))));
  // 6 bits of gun, 3 of action, 8 of duration, and 7 of sequence.
  // The full packet remains exactly representable by a Molang float.
  player.setProperty(ACTION, key + kind * 64 + duration * 512 + serial * 131072);
  if (gun.id === 'test_gun:dbss') dbssActionTick.set(player.id, system.currentTick);
  sequence.set(player.id, serial);
  return serial;
 } catch (error) {
  if (!warned) {
   warned = true;
   console.warn(`[TG3D visuals] player action property unavailable: ${String(error)}`);
  }
 }
}

export const GunVisuals = {
 melee(player,id) {return meleeSlots.has(id);},
 meleeStrike(player,id,index,heavy,duration){
  const slot=meleeSlots.get(id);if(!slot)return;
  setAction(player,{meleeKey:44+slot},heavy?4:index===3?6:index+1,duration);
 },
 resetScope(player, recover=false, pause=false) {
  const id=player.id;
  if (pause && player.isSneaking) zoomPaused.add(id);
  zoomRetry.delete(id);
  if (!zoomed.has(id) && !(recover && player.hasTag(ZOOM_TAG))) return;
  if (!changeFov(player,0)) {
   zoomed.set(id,-1);
   zoomRetry.set(id,system.currentTick+10);
   return;
  }
  zoomed.delete(id);
  try { player.removeTag(ZOOM_TAG); } catch {}
 },
 updateScope(player, gun, aiming) {
  if (!gun?.scopeZoom && !zoomed.size && !zoomPaused.size && !zoomRetry.size) return;
  const id=player.id;
  if (!player.isSneaking) zoomPaused.delete(id);
  const requested=aiming && !zoomPaused.has(id) && scopeFov.get(gun?.scopeZoom);
  if (zoomRetry.has(id) && system.currentTick<zoomRetry.get(id)) return;
  if (!requested) {
   if (zoomed.has(id) || zoomRetry.has(id)) this.resetScope(player);
   return;
  }
  if (zoomed.get(id)===requested) return;
  if (!changeFov(player,requested)) {
   zoomRetry.set(id,system.currentTick+40);
   return;
  }
  zoomRetry.delete(id);
  if (!zoomed.has(id)) try { player.addTag(ZOOM_TAG); } catch {}
  zoomed.set(id,requested);
 },
 clearPlayer(playerId) {
  zoomed.delete(playerId);
  zoomPaused.delete(playerId);
  zoomRetry.delete(playerId);
  sequence.delete(playerId);
  swings.delete(playerId);
  dbssActionTick.delete(playerId);
  nextInspection.delete(playerId);
  inspections.delete(playerId);
 },
 updateAim(player, requested, heldId) {
  if (requested) this.cancelInspect(player);
  // Another behavior pack can supply the player definition without our property.
  const synced = player.getProperty(ADS);
  if (typeof synced === 'boolean' && synced !== requested) player.setProperty(ADS, requested);
  // Advance once per simulation tick, independent of camera and paper-doll passes.
  const phase = player.getProperty(ADS_PHASE);
  if (typeof phase !== 'number') return;
  const step = slowAimItems.has(heldId) ? 1 : 3;
  const next = heldId ? Math.max(0, Math.min(ADS_STEPS, phase + (requested ? step : -step))) : 0;
  if (next !== phase) player.setProperty(ADS_PHASE, next);
 },
 supportsInspect(gunId) {
  return inspectionTicks.has(gunId);
 },
 plantDbss(player,gun,ticks) {
  setAction(player,gun,6,ticks);
 },
 drawDbss(player, gun) {
  // Gameplay packets win even when the hotbar change is detected later this tick.
  if (gun?.id !== 'test_gun:dbss' || dbssActionTick.get(player.id) === system.currentTick) return;
  setAction(player,gun,7,9);
 },
 inspect(player, gun, ammo, rite = 0) {
  const clips = inspectionTicks.get(gun?.id);
  if (!clips) return;
  this.updateInspect(player, gun.id);
  if (inspections.has(player.id)) return;
  syncCyberMagazine(player, gun, ammo);
  const index = usesMagazineVariant(gun) ? Number(ammo === 0) : clips.length > 1 ? (nextInspection.get(player.id) ?? 0) % clips.length : 0;
  const dbss = gun.id === 'test_gun:dbss';
  // Snapshot the edition: stack decay must not switch tracks mid-animation.
  const judgement=dbss && rite!==2 && player.getProperty?.('test_gun:blood_pact')===12;
  const ticks = dbss ? clips[rite===2 ? 1 : judgement ? 2 : 0] : clips[index];
  if (clips.length > 1) nextInspection.set(player.id, (index + 1) % clips.length);
  inspections.set(player.id, { gunId: gun.id, slot: player.selectedSlotIndex, end: system.currentTick + ticks, judgement, relic:dbss && ticks===144 });
  setAction(player, gun, 5, ticks);
  if (dbss) try {
   if(judgement)player.playSound('test_gun.dbss_judgement',{pitch:1,volume:1});
   else player.playSound(index || rite === 2 ? 'test_gun.dbss_inspect_empty' : 'test_gun.dbss_inspect', {pitch: 160 / ticks});
  } catch {}
  
  if (gun.id==='test_gun:type19_scroll') try { player.playSound(index?'test_gun.scroll_inspect_empty':'test_gun.scroll_inspect'); } catch {}
 },
 isInspecting(player) {
  return (inspections.get(player.id)?.end ?? 0) > system.currentTick;
 },
 updateInspect(player, heldId) {
  const active = inspections.get(player.id);
  if (!active) return;
  if (active.end <= system.currentTick) {
   inspections.delete(player.id);
   if(active.judgement && active.gunId===heldId && active.slot===player.selectedSlotIndex){
    try {
     if(player.getProperty('test_gun:blood_pact')===12)player.setProperty('test_gun:dbss_awakened',true);
    } catch {}
   }
  }
  else if (active.gunId !== heldId || active.slot !== player.selectedSlotIndex) this.cancelInspect(player);
  else if(active.relic) {
   const cue=relicCues.get(system.currentTick+144-active.end);
   if(cue)try{player.playSound(cue[0],{pitch:cue[1],volume:cue[2]});}catch{}
  }
 },
 cancelInspect(player) {
  const active = inspections.get(player.id);
  if (!active) return;
  inspections.delete(player.id);
  if (active.end <= system.currentTick) return;
  if (active.gunId==='test_gun:dbss') {
   for(const cue of (active.judgement?['judgement']:['inspect','inspect_empty'])) try { player.runCommand('stopsound @s test_gun.dbss_'+cue); } catch {}
  }
  if (active.gunId==='test_gun:type19_scroll') {
   for(const cue of ['inspect','inspect_empty']) try { player.runCommand('stopsound @s test_gun.scroll_'+cue); } catch {}
  }
  if (active.gunId === 'test_gun:vector') {
   try { player.runCommand('stopsound @s test_gun.prism_m7_wpn_foley_inspect_tranattack_ni_v3'); } catch {}
  }
  setAction(player, undefined, 0, 0);
 },
 starWind(player) {
  this.cancelInspect(player);
  setAction(player,{id:'test_gun:ak47_commander'},6,16);
 },
 care(player,gun) {
  this.cancelInspect(player);
  setAction(player,gun,1,gun.fireAnimTicks);
 },
 fire(player, gun) {
  // One transient flag per burst window. Travel and event logic belong to Backrooms.
  if (player.dimension?.id === "apoc_backrooms:liminal" && !player.hasTag("apoc_backrooms:shot"))
   player.addTag("apoc_backrooms:shot");
  this.cancelInspect(player);
  const ticks = gun?.fireAnimTicks ?? (gun?.id === 'test_gun:shotgun' ? 8 : gun?.isFlamethrower ? 5 : 4);
  return setAction(player, gun, 1, ticks);
 },
 charge(player, gun, totalTicks, holdTicks = totalTicks) {
  setAction(player, gun, 3, holdTicks);
 },
 vent(player, gun) {
  setAction(player, gun, 4, 24);
 },
 reload(player, gun, totalTicks, ammo) {
  if (!Number.isFinite(totalTicks) || totalTicks <= 0) return;
  this.cancelInspect(player);
  syncCyberMagazine(player, gun, ammo);
  setAction(player, gun, 2, totalTicks);
 },
 reset(player) {
  this.cancelInspect(player);
  setAction(player, undefined, 0, 0);
 },
};
