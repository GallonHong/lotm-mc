import { ordinaryMuzzleOffset } from './ordinaryMuzzle.js';
import { MUZZLES } from '../../data/muzzles.js';
import { resolveBlockRaycastHit } from './raycastUtils.js';

const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

const cameraAim = new Map();
const trioCamera = {
 'test_gun:kc17_creation': { hipScale: 1.09, adsScale: 0.88, hip: [3.65, 21.0, 9.3], ads: [-0.04, 23.55401, 8.8], pitch: 0, yaw: 0 },
 'test_gun:ak47_commander': { hipScale: 1.09, adsScale: 0.83, hip: [3.9, 21.4, 11.8], ads: [0, 24.62618, 10], pitch: 2, yaw: 5 },
 'test_gun:dualblade_saint': { hipScale: 1.29, adsScale: 0.91, hip: [4.0, 22.45, 10.6], ads: [0, 25.092685, 9.8], pitch: 2, yaw: 5 },
};

export function updateCameraMuzzlePose(player, gunId, canAim) {
 if (!trioCamera[gunId]) { cameraAim.delete(player.id); return; }
 const target = player.isSneaking && canAim ? 1 : 0;
 const last = cameraAim.get(player.id);
 const state = last?.gunId === gunId ? last : { gunId, from: 0, phase: 0, target: 0, elapsed: 0 };
 if (state.target !== target) {
  state.from = state.phase;
  state.elapsed = 0;
  state.target = target;
 }
 // Match the first-person camera's reversible Hermite ADS blend at simulation ticks.
 const duration = target ? 0.18 : 0.14;
 state.elapsed = Math.min(duration, state.elapsed + 0.05);
 const t = state.elapsed / duration;
 state.phase = state.from + (target - state.from) * t * t * (3 - 2 * t);
 cameraAim.set(player.id, state);
}

// Convert the model locator to a camera-relative offset, then to world space.
export function estimateMuzzle(player, gun) {
 const head = player.getHeadLocation();
 const v = player.getViewDirection();
 const len = Math.hypot(v.x, v.y, v.z) || 1;
 const forward = { x: v.x / len, y: v.y / len, z: v.z / len };
 const horizontal = Math.hypot(forward.x, forward.z);
 const yaw = (player.getRotation?.().y || 0) * Math.PI / 180;
 const right = horizontal > 1e-6
  ? { x: -forward.z / horizontal, y: 0, z: forward.x / horizontal }
  : { x: -Math.cos(yaw), y: 0, z: -Math.sin(yaw) };
 const up = {
  x: right.z * forward.y,
  y: right.x * forward.z - right.z * forward.x,
  z: -right.x * forward.y,
 };
 // right x forward points down for Bedrock's +Z south; invert to camera up.
 up.x *= -1; up.y *= -1; up.z *= -1;
 const model = MUZZLES[gun?.id] || [0, 2, -12];
 let lateral, vertical, reach;
 const pose = trioCamera[gun?.id];
 if (pose) {
  const aimState = cameraAim.get(player.id);
  const aim = aimState?.gunId === gun.id ? aimState.phase : 0;
  const hipWeight = 1 - aim;
  const units = 0.9375 / 16;
  const pitch = pose.pitch * hipWeight * Math.PI / 180;
  const yaw = (pose.yaw * hipWeight - 180) * Math.PI / 180;
  const scale = pose.hipScale * hipWeight + pose.adsScale * aim;
  const [mx, my, mz] = model;
  const tiltedY = my * Math.cos(pitch) - mz * Math.sin(pitch);
  const tiltedZ = my * Math.sin(pitch) + mz * Math.cos(pitch);
  lateral = (pose.hip[0] * hipWeight + pose.ads[0] * aim + scale * (mx * Math.cos(yaw) + tiltedZ * Math.sin(yaw))) * units;
  vertical = (pose.hip[1] * hipWeight + pose.ads[1] * aim - 27.41 + scale * tiltedY) * units;
  reach = (pose.hip[2] * hipWeight + pose.ads[2] * aim + scale * (tiltedZ * Math.cos(yaw) - mx * Math.sin(yaw))) * units;
 } else {
  const phase = player.getProperty?.('test_gun:ads_phase');
  const aim = Number.isFinite(phase) ? Math.max(0, Math.min(1, phase / 12)) : Number(!!player.isSneaking);
  const offset = ordinaryMuzzleOffset(gun?.id, aim);
  if (offset) {
   ({ lateral, vertical, reach } = offset);
  } else {
   lateral = 6 / 16 + model[0] * 0.85 / 16;
   vertical = (20.393715 - 27.41 + model[1] * 0.85) / 16;
   reach = (6.886207 - model[2] * 0.85) / 16;
  }
 }
 return {
  x: head.x + right.x * lateral + up.x * vertical + forward.x * reach,
  y: head.y + up.y * vertical + forward.y * reach,
  z: head.z + right.z * lateral + up.z * vertical + forward.z * reach,
 };
}

// Fail closed on unavailable chunks/raycast errors. Never move a muzzle through
// a wall simply because its desired origin is on the far side of that wall.
export function clipSegment(dimension, start, end) {
 const length = distance(start, end);
 if (length < 1e-6) return { location: start, blocked: false };
 const direction = { x: (end.x-start.x)/length, y: (end.y-start.y)/length, z: (end.z-start.z)/length };
 try {
  const hit = dimension.getBlockFromRay(start, direction, {
   maxDistance: length, includePassableBlocks: false, includeLiquidBlocks: false,
  });
  if (!hit) return { location: end, blocked: false };
  const resolved = resolveBlockRaycastHit(hit, direction);
  if (!resolved) return { location: start, blocked: true, reason: 'unavailable' };
  const travel = Math.max(0, Math.min(length, distance(start, resolved.surface) - 0.04));
  return { location: { x: start.x + direction.x*travel, y: start.y + direction.y*travel, z: start.z + direction.z*travel }, blocked: true, reason: 'collision', contact: resolved };
 } catch {
  return { location: start, blocked: true, reason: 'unavailable' };
 }
}

export function getMuzzle(player, gun) {
 return clipSegment(player.dimension, player.getHeadLocation(), estimateMuzzle(player, gun));
}

export function getMuzzleLocation(player, gun) { return getMuzzle(player, gun).location; }
