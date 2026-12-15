// One small controller per deployed drone. No timers, entity searches or path grids.
const RAD = Math.PI / 180;
const wrap = angle => angle - 360 * Math.floor((angle + 180) / 360);
const clamp = (v, limit) => Math.max(-limit, Math.min(limit, v));

// Horizontal response, cruise height, lateral spacing, combat lead, idle interval.
const style = (agility, height, span, lead, period) => ({ agility, height, span, lead, period });
const styles = {
 hummingbird: style(1.18, 2.16, 1.70, .45, 78),
 lifeline: style(.94, 1.92, 1.22, -.85, 132),
 guardian_angel: style(.97, 2.10, 1.34, -.60, 125),
 punisher: style(1.09, 2.18, 1.65, 1.10, 90),
 specter: style(.88, 2.65, 1.70, -.20, 145),
 destroyer: style(.76, 2.22, 1.75, .65, 138),
 aurora: style(.83, 2.85, 1.95, .30, 142),
 kamikaze: style(1.22, 2.14, 1.55, 1.35, 68),
 reaper: style(1.03, 2.32, 1.62, .95, 106),
 camel: style(.72, 1.80, 1.15, -1.20, 160),
 gale: style(1.28, 2.25, 1.95, .32, 72),
 abyssal: style(.89, 2.60, 1.88, -.35, 130)
};

function initial(drone, p, yaw, tick) {
 let seed = 0;
 for (const c of String(drone.entityId ?? drone.player?.id)) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
 return {
  style: styles[drone.droneId] ?? styles.hummingbird, phase: seed % 257,
  px: p.x, py: p.y, pz: p.z, vx: 0, vy: 0, vz: 0, yaw, pitch: 0, bearing: yaw,
  side: seed % 2 ? 1 : -1, mode: '', travelUntil: tick, nextChoice: tick,
  probeAt: tick + seed % 8, tightUntil: 0, aimAt: tick, aim: null, blocked: 0
 };
}

function chooseOffset(f, mode, tick) {
 const { span, height, lead, period } = f.style;
 const battle = mode === 'combat', idle = mode === 'idle';
 // Never cross the camera to switch shoulders in combat. Idle crossings pass behind the player.
 if (idle && f.mode === 'idle' && Math.random() < (period < 90 ? .56 : .25)) f.side *= -1;
 f.mode = mode;
 f.nextChoice = tick + Math.round((battle ? 40 : period) * (1 + Math.random() * (battle ? 1 : .38)));
 f.lateral = f.side * span * (battle ? 1.28 + Math.random() * .60 : .86 + Math.random() * .35);
 f.rear = battle ? -lead : idle ? .8 + Math.random() * 1.35 : 1.32;
 f.height = height + (battle ? .75 + Math.random() * .45 : idle ? Math.random() * .24 : 0);
 f.look = idle ? (Math.random() - .5) * 95 : 0;
 if (mode === 'support') {
  f.lateral = f.side * 1.18;
  f.rear = .55;
  f.height = 1.48;
 }
}

// A single staggered shoulder-to-goal probe also catches low ceilings. Always
// probe the full offset, so a compressed formation stays compact until clear.
function probe(f, entity, p, dx, dy, dz, tick) {
 const interval = f.mode === 'idle' ? 16 : 8;
 f.probeAt = tick + interval;
 const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
 try {
  const hit = entity.dimension.getBlockFromRay({ x: p.x, y: p.y + 1.2, z: p.z },
   { x: dx / length, y: dy / length, z: dz / length },
   { maxDistance: length + .24, includeLiquidBlocks: false, includePassableBlocks: false });
  if (hit) f.tightUntil = tick + interval + 6;
 } catch { f.tightUntil = tick + interval; }
}

export function updateFlight(drone, player, entity, pLoc, eLoc, currentTick) {
 const tick = currentTick, p = pLoc, e = eLoc;
 const yaw = player.getRotation().y;
 const f = drone.flight ?? (drone.flight = initial(drone, p, yaw, tick));
 const mx = p.x - f.px, my = p.y - f.py, mz = p.z - f.pz;
 f.px = p.x; f.py = p.y; f.pz = p.z;
 const stride = mx * mx + mz * mz;
 if (stride + my * my > .0025) f.travelUntil = tick + 12;
 const gap = (e.x - p.x) ** 2 + (e.z - p.z) ** 2 + (e.y - p.y - 2) ** 2;
 const chase = gap > 25 || stride > .115;
 const support = drone.supportUntil > tick;
 if (!drone.flightTarget || support || chase) f.aim = null;
 else if (tick >= f.aimAt || f.focus !== drone.flightTarget) {
  f.focus = drone.flightTarget;
  f.aimAt = tick + 3;
  try { f.aim = f.focus.location; } catch { f.aim = null; }
 }
 const mode = chase ? 'chase' : support ? 'support' : f.aim ? 'combat' : tick < f.travelUntil ? 'travel' : 'idle';
 if (mode !== f.mode || tick >= f.nextChoice) chooseOffset(f, mode, tick);

 // Rate-limit the shoulder frame separately from the nose. Camera snaps do not spin the drone.
 f.bearing += clamp(wrap(yaw - f.bearing), mode === 'idle' ? 3 : 7);
 const sin = Math.sin(f.bearing * RAD), cos = Math.cos(f.bearing * RAD);
 let dx = sin * f.rear - cos * f.lateral, dz = -cos * f.rear - sin * f.lateral;
 // The resource pack animates idle bobbing, without moving the hitbox every tick.
 let height = f.height;
 if (tick >= f.probeAt) probe(f, entity, p, dx, height - .72, dz, tick);
 if (tick < f.tightUntil) {
  dx = sin * .83 - cos * f.side * .32;
  dz = -cos * .83 - sin * f.side * .32;
  height = 1.17;
 }

 // Damped acceleration with a bounded speed. Carry momentum briefly through stops.
 const gain = f.style.agility * (chase ? .105 : .064);
 const drag = chase ? .53 : .64;
 const ex = p.x + dx - e.x, ey = p.y + height - e.y, ez = p.z + dz - e.z;
 const vx = f.vx * drag + ex * gain;
 const vy = f.vy * drag + ey * gain;
 const vz = f.vz * drag + ez * gain;
 const speedSq = vx * vx + vy * vy + vz * vz;
 // Keep even a chase step shorter than one full block.
 const limit = chase ? .87 : .46 * f.style.agility;
 const scale = speedSq > limit * limit ? limit / Math.sqrt(speedSq) : 1;
 f.vx = vx * scale; f.vy = vy * scale; f.vz = vz * scale;
 let heading = f.bearing + f.look, pitch = 0;
 const focus = support && !chase ? p : f.aim;
 if (focus) {
  const x = focus.x - e.x, z = focus.z - e.z;
  heading = Math.atan2(-x, z) / RAD;
  pitch = Math.atan2(e.y - focus.y - .8, Math.sqrt(x * x + z * z)) / RAD;
 } else if (stride > .01) heading = Math.atan2(-mx, mz) / RAD;
 const turn = wrap(heading - f.yaw);
 if (mode === 'idle' && f.moving === false && !f.blocked && speedSq < .0004 &&
     ex * ex + ey * ey + ez * ez < .0049 && Math.abs(turn) < 1 && Math.abs(f.pitch) < 1 &&
     (tick + f.phase) % 3 !== 0) return f;
 f.yaw = wrap(f.yaw + clamp(turn, focus ? 20 : 8));
 f.pitch += clamp(pitch - f.pitch, 8);
 const next = { x: e.x + f.vx, y: e.y + f.vy, z: e.z + f.vz };
 const options = { rotation: { x: f.pitch, y: f.yaw }, checkForBlocks: true };
 try {
  // After sustained obstruction, recover near the owner with a collision-checked destination.
  if (f.blocked >= 12) {
   // A grounded or wedged drone may be stuck less than one block from its owner.
   next.x = p.x; next.y = p.y + 1.12; next.z = p.z;
   f.vx = f.vy = f.vz = 0;
   f.blocked = 0;
  } else if (f.blocked) {
   // Slide down under a lintel or around its edge, rather than retrying the same diagonal.
   if (f.blocked % 3 === 1 && Math.abs(ey) > .06) {
    next.x = e.x; next.z = e.z;
   } else if (f.blocked % 3 === 2 && Math.abs(ex) > .06) {
    next.y = e.y; next.z = e.z;
   }
  }
  if (entity.tryTeleport(next, options)) f.blocked = 0;
  else {
   f.vx = f.vy = f.vz = 0;
   f.tightUntil = tick + 16;
   if (++f.blocked === 4) { f.side *= -1; f.lateral *= -1; }
  }
  const moving = !f.blocked && speedSq > (f.moving ? .0012 : .004);
  if (f.moving !== moving) {
   entity.setProperty('makercamp_dr:state', moving ? 'active' : 'passive');
   f.moving = moving;
  }
 } catch { /* Unloaded entity or destination. Retry on the existing flight tick. */ }
 return f;
}
