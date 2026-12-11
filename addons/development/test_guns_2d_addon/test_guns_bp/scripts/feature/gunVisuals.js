import { system } from '@minecraft/server';
import { GUNS } from '../data/guns.js';

const ADS = 'test_gun:ads_active';
const ADS_PHASE = 'test_gun:ads_phase';
const ADS_STEPS = 12;
const slowAimItems = new Set(['test_gun:ak47_commander', 'test_gun:dualblade_saint']);
const ACTION = 'test_gun:visual_action';
const GUN_KEYS = new Map(GUNS.map((gun, index) => [gun.id, gun.visualIndex ?? index + 1]));
const sequence = new Map();
const inspections = new Map();
const nextInspection = new Map();
const inspectionTicks = new Map([
 ['test_gun:vector', [503]],
 ['test_gun:ak47_commander', [328]],
 ['test_gun:kc17_creation', [304]],
 ['test_gun:dualblade_saint', [202, 192, 236]],
]);
let warned = false;

function setAction(player, gun, kind, ticks) {
 try {
  if (!kind) {
   player.setProperty(ACTION, 0);
   return;
  }
  const key = GUN_KEYS.get(gun?.id);
  if (!key || key > 63) return;
  const serial = ((sequence.get(player.id) ?? 0) + 1) % 128;
  // Inspection spans up to 510 ticks. Other actions keep one tick per unit.
  const duration = Math.max(1, Math.min(255, Math.ceil(ticks / (kind === 5 ? 2 : 1))));
  // 6 bits of gun, 3 of action, 8 of duration, and 7 of sequence.
  // The full packet remains exactly representable by a Molang float.
  player.setProperty(ACTION, key + kind * 64 + duration * 512 + serial * 131072);
  sequence.set(player.id, serial);
 } catch (error) {
  if (!warned) {
   warned = true;
   console.warn(`[TG3D visuals] player action property unavailable: ${String(error)}`);
  }
 }
}

export const GunVisuals = {
 clearPlayer(playerId) {
  sequence.delete(playerId);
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
 inspect(player, gun) {
  const clips = inspectionTicks.get(gun?.id);
  if (!clips) return;
  this.updateInspect(player, gun.id);
  if (inspections.has(player.id)) return;
  const index = clips.length > 1 ? nextInspection.get(player.id) ?? 0 : 0;
  const ticks = clips[index];
  if (clips.length > 1) nextInspection.set(player.id, (index + 1) % clips.length);
  inspections.set(player.id, { gunId: gun.id, slot: player.selectedSlotIndex, end: system.currentTick + ticks });
  setAction(player, gun, 5, ticks);
 },
 isInspecting(player) {
  return (inspections.get(player.id)?.end ?? 0) > system.currentTick;
 },
 updateInspect(player, heldId) {
  const active = inspections.get(player.id);
  if (!active) return;
  if (active.end <= system.currentTick) inspections.delete(player.id);
  else if (active.gunId !== heldId || active.slot !== player.selectedSlotIndex) this.cancelInspect(player);
 },
 cancelInspect(player) {
  const active = inspections.get(player.id);
  if (!active) return;
  inspections.delete(player.id);
  if (active.end <= system.currentTick) return;
  if (active.gunId === 'test_gun:vector') {
   try { player.runCommand('stopsound @s test_gun.prism_m7_wpn_foley_inspect_tranattack_ni_v3'); } catch {}
  }
  setAction(player, undefined, 0, 0);
 },
 fire(player, gun) {
  this.cancelInspect(player);
  const ticks = gun?.id === 'test_gun:shotgun' ? 8 : gun?.isFlamethrower ? 5 : 4;
  setAction(player, gun, 1, ticks);
 },
 charge(player, gun, totalTicks, holdTicks = totalTicks) {
  setAction(player, gun, 3, holdTicks);
 },
 vent(player, gun) {
  setAction(player, gun, 4, 24);
 },
 reload(player, gun, totalTicks) {
  if (!Number.isFinite(totalTicks) || totalTicks <= 0) return;
  this.cancelInspect(player);
  setAction(player, gun, 2, totalTicks);
 },
 reset(player) {
  this.cancelInspect(player);
  setAction(player, undefined, 0, 0);
 },
};
