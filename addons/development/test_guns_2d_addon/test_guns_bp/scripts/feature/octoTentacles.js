import {
  world,
  system,
  EquipmentSlot,
  InputButton,
  ButtonState,
  EntityDamageCause,
} from "@minecraft/server";
import { RIG } from "./octoRig.js";
import { isProtectedTeammate } from "./utils/teamRules.js";
import { pvpCanAttack } from "./utils/pvpRules.js";

const NS = "octo";
const ITEM = `${NS}:arreio`;
const MUNDO = `${NS}:tentaculos_mundo`;

const CFG = {
  idle: [
    [0.7, 0, 0.4],
    [-0.7, 0, 0.4],
    [0.65, -0.9, 0.3],
    [-0.65, -0.9, 0.3],
  ],
  zones: [
    [1, 1, 1],
    [-1, 1, 1],
    [1, -1, -1],
    [-1, -1, -1],
  ],
  climbSpeed: 0.1,
  climbRange: 5,
  climbTolerance: 7,
  minAnchors: 2,
  reach: 8,
  jabSpeed: 2,
  jabDamage: 15,
  jabDropoff: 0.6,
  strikeCharge: 20,
  strikeDamage: 28,
  grabDistance: 0,
  noGrab: ["minecraft:ender_dragon", "minecraft:wither", "minecraft:warden"],
};

const EYE = 1.62;
const ANCHOR_OUT = 3 / 16;
const FALL_RESISTANCE = 2.5;
const PUNCH = 15;
const HOLD_STRIKE = 6;

const STATE = new Map();
const LAST_HIT = new Map();

const v3 = (x, y, z) => ({ x, y, z });
const add = (a, b) => v3(a.x + b.x, a.y + b.y, a.z + b.z);
const sub = (a, b) => v3(a.x - b.x, a.y - b.y, a.z - b.z);
const mul = (a, k) => v3(a.x * k, a.y * k, a.z * k);
const len = (a) => Math.hypot(a.x, a.y, a.z);
const dist = (a, b) => len(sub(a, b));
const norm = (a) => {
  const l = len(a) || 1;
  return mul(a, 1 / l);
};
const RAD = Math.PI / 180;

function rotYaw(x, z, yawDeg) {
  const y = yawDeg * RAD;
  const c = Math.cos(y);
  const s = Math.sin(y);
  return [x * c - z * s, z * c + x * s];
}

function yawOffset(player, x, y, z) {
  const L = player.location;
  const [rx, rz] = rotYaw(x, z, player.getRotation().y);
  return v3(L.x + rx, L.y + EYE + y, L.z + rz);
}

function offsetCoords(player, x, y, z) {
  const r = player.getRotation();
  const p = r.x * RAD;
  const cp = Math.cos(p);
  const sp = Math.sin(p);
  const y1 = y * cp - z * sp;
  const z1 = z * cp + y * sp;
  const [rx, rz] = rotYaw(x, z1, r.y);
  const L = player.location;
  return v3(L.x + rx, L.y + EYE + y1, L.z + rz);
}

function baseWorld(player, i) {
  const [bx, by, bz] = RIG.bases[i];
  const S = RIG.SCALE;
  const L = player.location;
  const [rx, rz] = rotYaw(bx * S, -bz * S, player.getRotation().y);
  return v3(L.x + rx, L.y + by * S, L.z + rz);
}

const centerOf = (e) => {
  try {
    const h = e.getHeadLocation();
    return v3(e.location.x, (e.location.y + h.y) / 2, e.location.z);
  } catch {
    return e.location;
  }
};

const FACES = ["Down", "Up", "North", "South", "West", "East"];
const NORMALS = [
  v3(0, -1, 0),
  v3(0, 1, 0),
  v3(0, 0, -1),
  v3(0, 0, 1),
  v3(-1, 0, 0),
  v3(1, 0, 0),
];

function rayHit(dim, from, dir, max) {
  try {
    const hit = dim.getBlockFromRay(from, dir, {
      maxDistance: max * 1.75 + 4,
      includeLiquidBlocks: false,
      includePassableBlocks: false,
      excludeTypes: ["minecraft:barrier"],
    });
    if (!hit) return undefined;
    const b = hit.block.location;
    const fi = Math.max(0, FACES.indexOf(String(hit.face)));
    const ax = fi < 2 ? "y" : fi < 4 ? "z" : "x";
    const plane = b[ax] + (fi === 1 || fi === 3 || fi === 5 ? 1 : 0);
    let point;
    if (Math.abs(dir[ax]) > 1e-6) {
      point = add(from, mul(dir, (plane - from[ax]) / dir[ax]));
      point[ax] = plane;
    } else {
      point = v3(b.x + 0.5, b.y + 0.5, b.z + 0.5);
    }
    const d = dist(from, point);
    if (d > max) return undefined;
    return {
      point,
      fi,
      normal: NORMALS[fi],
      block: v3(b.x, b.y, b.z),
      typeId: hit.block.typeId,
      dist: d,
    };
  } catch {
    return undefined;
  }
}

function findAnchor(player, dim, center, zone, range) {
  const R = Math.floor(range);
  const cx = Math.floor(center.x);
  const cy = Math.floor(center.y);
  const cz = Math.floor(center.z);
  const hits = [];
  for (let x = -R; x <= R; x++) {
    for (let y = -R; y <= R; y++) {
      for (let z = -R; z <= R; z++) {
        let b;
        try {
          b = dim.getBlock(v3(cx + x, cy + y, cz + z));
        } catch {
          continue;
        }
        if (!b || b.isAir || b.isLiquid) continue;
        const to = v3(cx + x + 0.5, cy + y + 0.5, cz + z + 0.5);
        const d = sub(to, center);
        const dl = len(d);
        if (dl < 1e-3) continue;
        const h = rayHit(dim, center, mul(d, 1 / dl), dl + 0.5);
        if (h) hits.push(h);
      }
    }
  }
  if (!hits.length) return undefined;
  const [ix, iz] = rotYaw(zone[0] * range, zone[2] * range, player.getRotation().y);
  const ideal = v3(center.x + ix, center.y + zone[1] * range, center.z + iz);
  hits.sort((a, b) => dist(a.point, ideal) - dist(b.point, ideal));
  return hits[Math.floor(hits.length * Math.random() * Math.random() * Math.random())];
}

function aimPoint(player, reach) {
  const eye = player.getHeadLocation();
  const dir = player.getViewDirection();
  let pt = rayHit(player.dimension, eye, dir, reach)?.point;
  try {
    const es = player.dimension
      .getEntitiesFromRay(eye, dir, { maxDistance: reach })
      .find((h) => h.entity.id !== player.id && !h.entity.typeId.startsWith("octo:"));
    if (es && (!pt || es.distance < dist(eye, pt))) {
      pt = add(eye, mul(dir, es.distance));
    }
  } catch {}
  return pt ?? offsetCoords(player, 0, 0, reach);
}

function newTentacle(i) {
  return {
    i,
    pos: undefined,
    vel: v3(0, 0, 0),
    jab: 0,
    anchor: undefined,
    anchorFace: 1,
    anchorBlock: undefined,
    anchorCd: 0,
    anchorSet: false,
    anchorTimer: 0,
    grabTimer: 0,
    strikeTimer: 0,
    strikeCharge: 0,
    strikeFinished: false,
    hooked: undefined,
  };
}

function stateOf(player) {
  let st = STATE.get(player.id);
  if (!st) {
    st = {
      active: false,
      retracted: false,
      last: {},
      lift: false,
      lastJump: -100,
      prevJump: false,
      prevSneak: false,
      sneakStart: undefined,
      chargeReady: false,
      t: [0, 1, 2, 3].map(newTentacle),
    };
    STATE.set(player.id, st);
  }
  return st;
}

function wearing(player) {
  try {
    const eq = player.getComponent("minecraft:equippable");
    return eq?.getEquipment(EquipmentSlot.Chest)?.typeId === ITEM;
  } catch {
    return false;
  }
}

function heldId(player) {
  try {
    return player.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand)?.typeId;
  } catch {
    return undefined;
  }
}

// One five-bit digit per arm. 0 idle, 1..6 planted faces, 7 grab, 8 strike.
// Bit 4 selects relative coordinates. All 20 bits are exact in Molang.
function armDigit(t, planted, fixed) {
  const pose = t.strikeTimer > 0.5 ? 8 : planted ? 1 + t.anchorFace : t.grabTimer > 0.5 ? 7 : 0;
  return (pose | (fixed ? 0 : 16)) << (5 * t.i);
}

let propWarned = false;
function setProp(player, st, key, val) {
  const old = st.last[key];
  if (old !== undefined && Math.abs(old - val) < 0.003) return;
  try {
    player.setProperty(`${NS}:${key}`, val);
  } catch (err) {
    if (!propWarned) {
      propWarned = true;
      console.warn(`[octo] setProperty(${NS}:${key}) failed: ${err}`);
    }
  }
  st.last[key] = val;
  if (st.mundo) {
    try {
      st.mundo.setProperty(`${NS}:${k_or(key)}`, val);
    } catch {}
  }
}

function k_or(k) {
  return k;
}

function mundoTick(player, st, want) {
  let e = st.mundo;
  if (e && !e.isValid) e = st.mundo = undefined;
  if (!want) {
    if (e) {
      try {
        e.remove();
      } catch {}
      st.mundo = undefined;
    }
    return;
  }
  const L = player.location;
  if (!e) {
    try {
      e = st.mundo = player.dimension.spawnEntity(MUNDO, L);
    } catch {
      return;
    }
    for (const [k, val] of Object.entries(st.last)) {
      try {
        e.setProperty(`${NS}:${k}`, val);
      } catch {}
    }
    return;
  }
  const P = e.location;
  if (e.dimension.id !== player.dimension.id) {
    try {
      e.teleport(L, { dimension: player.dimension });
    } catch {}
    return;
  }
  if (Math.abs(P.x - L.x) + Math.abs(P.y - L.y) + Math.abs(P.z - L.z) > 0.001) {
    try {
      e.teleport(L);
    } catch {}
  }
}

function varreMundo() {
  const vivas = new Set([...STATE.values()].map((s) => s.mundo?.id).filter(Boolean));
  for (const id of ["overworld", "nether", "the_end"]) {
    try {
      for (const e of world.getDimension(id).getEntities({ type: MUNDO })) {
        if (!vivas.has(e.id)) e.remove();
      }
    } catch {}
  }
}
// Seed pre-existing visuals once after a script reload. Native load/spawn
// callbacks may fire before mundoTick has stored its newly created handle.
function queueOrphanCheck({ entity }) {
  if (entity?.typeId !== MUNDO) return;
  system.run(() => {
    try {
      if (!entity.isValid) return;
      for (const state of STATE.values()) if (state.mundo?.id === entity.id) return;
      entity.remove();
    } catch {}
  });
}
try {
  world.afterEvents.entityLoad.subscribe(queueOrphanCheck, { entityTypes: [MUNDO] });
  world.afterEvents.entitySpawn.subscribe(queueOrphanCheck, { entityTypes: [MUNDO] });
  system.run(varreMundo);
} catch {
  // Older builds without both signals retain the compatibility sweep.
  system.runInterval(varreMundo, 40);
}

const sound = (dim, id, at, volume = 0.5, pitch = 1) => {
  try {
    dim.playSound(id, at, { volume, pitch });
  } catch {}
};
const particle = (dim, id, at) => {
  try {
    dim.spawnParticle(id, at);
  } catch {}
};

const isAvailable = (t) => t.anchorCd === 0 && t.jab === 0 && !t.hooked;
const isGrabbing = (t) => (t.jab & 12) === 4;
const isStriking = (t) => (t.jab & 12) === 8;

function startJab(player, st, type) {
  const free = st.t.filter(isAvailable);
  if (!free.length) return false;
  const t = free[Math.floor(Math.random() * free.length)];
  if (type === 8 && st.t.some(isStriking)) return false;
  t.jab = 1 | type;
  return true;
}

function launch(player, t) {
  const type = t.jab & 12;
  let speed = CFG.jabSpeed;
  if (type === 8) {
    const c = Math.min(t.strikeCharge / CFG.strikeCharge, 1) ** 2;
    if (c <= 0.3) {
      t.jab = 0;
      return;
    }
    speed = 1.5 + c * 2;
  }
  const aim = aimPoint(player, CFG.reach);
  t.vel = mul(norm(sub(aim, t.pos)), speed);
  t.jab = 2 | type;
  const dim = player.dimension;
  if (type === 8) sound(dim, "mob.irongolem.throw", t.pos, 0.9, 0.9 + Math.random() * 0.2);
  else if (type === 4) sound(dim, "tile.piston.in", t.pos, 1, 0.9 + Math.random() * 0.2);
  else sound(dim, "tile.piston.out", t.pos, 1, 0.9 + Math.random() * 0.2);
}

function tentacleDamage(e, player, dmg, dropoff) {
  if (!pvpCanAttack(player) || isProtectedTeammate(player, e)) return;
  const now = system.currentTick;
  const last = LAST_HIT.get(e.id);
  const resist = last === undefined ? 0 : Math.max(0, 20 - (now - last));
  dmg *= 1 - dropoff * (resist / 20);
  // 神话单件暴击联动（28% 暴击率，1.95x 爆伤）
  if (Math.random() < 0.28) {
    dmg *= 1.95;
    particle(player.dimension, "minecraft:critical_hit_emitter", centerOf(e));
  }
  LAST_HIT.set(e.id, now);
  if (LAST_HIT.size > 200) LAST_HIT.clear();
  let ok = false;
  try {
    ok = e.applyDamage(dmg, { cause: EntityDamageCause.entityAttack, damagingEntity: player });
  } catch {}
  if (!ok) {
    try {
      const h = e.getComponent("minecraft:health");
      if (h && h.currentValue > 0) {
        const left = h.currentValue - dmg;
        if (left <= 0) e.kill();
        else h.setCurrentValue(left);
      }
    } catch {}
  }
}

function onImpact(player, t, hit) {
  const dim = player.dimension;
  const type = t.jab & 12;
  if (hit.block) {
    if (type !== 4 && /glass/.test(hit.typeId ?? "")) {
      try {
        dim.runCommand(`setblock ${hit.block.x} ${hit.block.y} ${hit.block.z} air destroy`);
      } catch {}
    }
  } else if (hit.entity) {
    const e = hit.entity;
    if (!isProtectedTeammate(player, e) && pvpCanAttack(player)) {
      if (type === 4) {
        if (!CFG.noGrab.includes(e.typeId) && e.typeId !== "minecraft:player" && !e.hasTag?.("daily:boss_steady")) {
          t.hooked = e;
        }
      } else {
        let k = 1;
        let dmg = CFG.jabDamage;
        let drop = CFG.jabDropoff;
        if (type === 8) {
          k = Math.min(t.strikeCharge / CFG.strikeCharge, 1) ** 2;
          dmg = CFG.strikeDamage;
          drop = 0;
        }
        tentacleDamage(e, player, dmg * k, drop);
        particle(dim, "minecraft:critical_hit_emitter", centerOf(e));
      }
    }
  }
  t.jab = 0;
}

function release(player, st) {
  for (const t of st.t) {
    if (t.hooked) t.hooked = undefined;
  }
}

function toggleRetract(player, st) {
  st.retracted = !st.retracted;
  release(player, st);
  stopLift(player, st);
  st.t.forEach((t) => {
    t.jab = 0;
    t.strikeCharge = 0;
  });
  st.sneakStart = undefined;
  st.chargeReady = false;
  sound(player.dimension, st.retracted ? "tile.piston.in" : "tile.piston.out", player.location, 1, 1);
  player.onScreenDisplay?.setActionBar?.(st.retracted ? "§7机械触手已收纳" : "§a机械触手已展开");
}

function setGravity(player, st, on) {
  if (st.grav === on) return;
  try {
    player.triggerEvent(on ? `${NS}:gravidade_on` : `${NS}:gravidade_off`);
    st.grav = on;
  } catch {}
}

const setVel = (p, v) => {
  try {
    p.applyKnockback({ x: v.x, z: v.z }, v.y);
  } catch {}
};

function setVelExact(p, d, v) {
  const cy = 0.5 * v.y + 0.2 * d.y >= 0 ? d.y : (d.y - 0.5 * v.y) / 1.2;
  setVel(p, v3((d.x - 0.455 * v.x) / 0.4, cy, (d.z - 0.455 * v.z) / 0.4));
}

function moveFlying(v, strafe, forward, k, yawDeg) {
  let d = strafe * strafe + forward * forward;
  if (d < 1e-4) return v;
  d = Math.max(Math.sqrt(d), 1);
  const s = (strafe * k) / d;
  const f = (forward * k) / d;
  const y = yawDeg * RAD;
  const sy = Math.sin(y);
  const cy = Math.cos(y);
  return v3(v.x + s * cy - f * sy, v.y, v.z + f * cy + s * sy);
}

function stopLift(player, st) {
  st.liftM = undefined;
  if (st.lifting) {
    st.lifting = false;
    setGravity(player, st, true);
  }
}

function liftTick(player, st, v, jump, sneak) {
  st.lifting = true;
  setGravity(player, st, false);
  let inp = { x: 0, y: 0 };
  try {
    inp = player.inputInfo.getMovementVector();
  } catch {}
  const yaw = player.getRotation().y;
  const water = player.isInWater;
  let m = st.liftM ?? v;
  m = moveFlying(m, inp.x * 0.98, inp.y * 0.98, player.isSprinting ? 0.026 : 0.02, yaw);
  const disp = m;
  m = v3(m.x * 0.91, (m.y - 0.08) * 0.98, m.z * 0.91);
  m.y += water ? 0.02 : 0.078;
  m = mul(m, 0.9);
  let speed = CFG.climbSpeed * (water ? 0.7 : 1);
  if (jump) m.y += speed;
  if (sneak) m.y -= speed;
  if (player.isSprinting) speed *= 1.2;
  m = moveFlying(m, inp.x, inp.y, speed, yaw);
  st.liftM = m;
  setVelExact(player, disp, v);
}

function setAnchor(dim, t, h) {
  const point = h?.point;
  const same = point && t.anchor && dist(point, t.anchor) < 1e-6 && h.fi === t.anchorFace;
  if (same || (!point && !t.anchor)) return;
  if (t.anchor) t.anchorCd = Math.max(t.anchorCd, 3);
  t.anchor = point;
  t.anchorFace = h?.fi ?? 1;
  t.anchorBlock = h?.block;
  t.anchorSet = !!point;
  if (!point) sound(dim, "tile.piston.out", t.pos, 0.5, 0.85 + Math.random() * 0.3);
}

function cancelPendingStrike(st) {
  for (const t of st.t) {
    if (isStriking(t) && (t.jab & 3) === 1) {
      t.jab = 0;
      t.strikeCharge = 0;
    }
  }
  st.sneakStart = undefined;
  st.chargeReady = false;
}

function tickPlayer(player, equipped) {
  const st = stateOf(player);
  if (!equipped && st.gravInit && !st.active && !st.mundo && !st.lifting) return;
  if (!st.gravInit) {
    st.gravInit = true;
    st.grav = undefined;
    setGravity(player, st, true);
  }
  if (!equipped) {
    stopLift(player, st);
    mundoTick(player, st, false);
    if (st.active) {
      release(player, st);
      st.active = false;
      st.retracted = false;
      st.lift = false;
      cancelPendingStrike(st);
      setProp(player, st, "on", 0);
      st.t.forEach((t) => {
        t.pos = undefined;
        t.anchor = undefined;
        t.jab = 0;
      });
    }
    return;
  }

  const dim = player.dimension;
  const now = system.currentTick;
  if (!st.active) {
    // 穿戴外骨骼后默认直接开启机械触手
    st.active = true;
    st.retracted = false;
    st.lift = false;
    sound(dim, "tile.piston.out", player.location, 1, 1);
    const tip = "§6深渊机械外骨骼§7: 触手已展开 | §f空手左键§7快刺 §f右键生物/潜行左键§7抓取 §f长按潜行+左键§7重击 §f双击跳跃§7悬空";
    player.sendMessage?.(tip);
    player.onScreenDisplay?.setActionBar?.(tip);
  }

  const center = centerOf(player);
  const L = player.location;
  const v = player.getVelocity();
  let jump = false;
  let sneak = player.isSneaking;
  try {
    jump = player.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed;
  } catch {}
  try {
    sneak = sneak || player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed;
  } catch {}

  if (jump && !st.prevJump) {
    if (now - st.lastJump <= 7) {
      st.lastJump = -100;
      if (sneak) toggleRetract(player, st);
      else if (!st.retracted) {
        st.lift = !st.lift;
        if (st.lift && player.isFlying) {
          try {
            player.runCommand("ability @s mayfly false");
          } catch {}
        }
      }
    } else {
      st.lastJump = now;
    }
  }
  st.prevJump = jump;

  // 空手长按潜行蓄力重击（非悬空模式下）：松开潜行或左键均可释放
  const bareHand = heldId(player) === undefined;
  if (!st.retracted && !st.lift && bareHand && sneak) {
    if (!st.prevSneak) st.sneakStart = now;
    if (st.sneakStart !== undefined && now - st.sneakStart >= HOLD_STRIKE && !st.t.some(isStriking)) {
      startJab(player, st, 8);
    }
  } else {
    if (st.chargeReady && !sneak && bareHand && !st.retracted) {
      for (const t of st.t) {
        if (isStriking(t) && (t.jab & 3) === 1) {
          t.strikeFinished = true;
          break;
        }
      }
      st.chargeReady = false;
      st.sneakStart = undefined;
    } else if (st.sneakStart !== undefined || st.chargeReady) {
      cancelPendingStrike(st);
    }
  }
  st.prevSneak = sneak;

  if (st.retracted) {
    stopLift(player, st);
    setProp(player, st, "on", 0);
    mundoTick(player, st, false);
    st.t.forEach((t) => {
      t.pos = undefined;
      t.anchor = undefined;
      t.jab = 0;
      t.hooked = undefined;
    });
    st.prevLoc = L;
    return;
  }

  const prev = st.prevLoc ?? L;
  const pred = v3(
    center.x + (L.x - prev.x) * 6,
    center.y + (L.y - prev.y) * 3,
    center.z + (L.z - prev.z) * 6
  );
  const tol2 = CFG.climbTolerance * CFG.climbTolerance;

  for (const t of st.t) {
    if (!t.pos) {
      t.pos = baseWorld(player, t.i);
      t.vel = v3(0, 0, 0);
    }
    if (t.hooked && (!t.hooked.isValid || dist(t.hooked.location, t.pos) > CFG.reach + 32)) {
      t.hooked = undefined;
    }
    if (t.anchorCd > 0 && --t.anchorCd === 0 && t.anchorSet) {
      sound(dim, "tile.piston.in", t.anchor ?? t.pos, 0.3, 0.85 + Math.random() * 0.3);
      t.anchorSet = false;
    }
    const o = CFG.idle[t.i];
    let target = yawOffset(player, o[0], o[1], o[2]);
    const state = t.jab & 3;
    const avail = isAvailable(t);
    t.grabTimer = Math.max(
      0,
      Math.min(1, t.grabTimer + ((st.lift && avail) || t.hooked || (t.jab & 12) ? 1 / 3 : -1 / 3))
    );
    t.strikeTimer = Math.max(
      0,
      Math.min(1, t.strikeTimer + (t.strikeCharge >= CFG.strikeCharge ? 1 / 3 : -1 / 3))
    );
    t.anchorTimer = Math.max(
      0,
      Math.min(1, t.anchorTimer + (st.lift && t.anchor && avail ? 0.2 : -0.2))
    );
    if (!isStriking(t)) {
      t.strikeCharge = 0;
    } else if (state === 1 && ++t.strikeCharge === CFG.strikeCharge) {
      sound(dim, "random.anvil_land", center, 0.6, 1 + Math.random() * 0.2);
      st.chargeReady = true;
      player.onScreenDisplay?.setActionBar?.("§e[触手重击蓄力完成] §7空手左键释放！");
    }

    if (t.hooked && t.jab === 0) {
      t.anchorCd = 15;
      setAnchor(dim, t, undefined);
      target = centerOf(t.hooked);
    } else if (t.jab === 0 && st.lift) {
      if (t.anchor && t.anchorBlock && (now + t.i) % 4 === 0) {
        try {
          const b = dim.getBlock(t.anchorBlock);
          if (!b || b.isAir) setAnchor(dim, t, undefined);
        } catch {}
      }
      const isAnchored = t.anchor && t.anchorCd === 0;
      const far = (a) =>
        (a.x - pred.x) ** 2 + (a.y - pred.y) ** 2 + (a.z - pred.z) ** 2 > tol2 &&
        (a.x - center.x) ** 2 + (a.y - center.y) ** 2 + (a.z - center.z) ** 2 > tol2;
      if (!t.anchor || (isAnchored && far(t.anchor))) {
        setAnchor(dim, t, findAnchor(player, dim, pred, CFG.zones[t.i], CFG.climbRange));
      }
      if (t.anchor && t.anchorCd === 0) {
        target = add(t.anchor, mul(NORMALS[t.anchorFace], ANCHOR_OUT));
      }
    } else if (t.jab !== 0) {
      t.anchorCd = 15;
      if (t.hooked) target = centerOf(t.hooked);
      else if (isStriking(t)) target = offsetCoords(player, 0.5 * (o[0] > 0 ? 1 : -1), 0, 0.5);
      setAnchor(dim, t, undefined);
      if (state === 2) {
        if (dist(center, t.pos) > CFG.reach) t.jab = 0;
      } else if (!isStriking(t) && dist(target, t.pos) < 1) {
        launch(player, t);
      }
    }

    if ((t.jab & 3) !== 2) t.vel = add(mul(t.vel, 0.4), mul(sub(target, t.pos), 0.2));
    if (t.strikeFinished) {
      launch(player, t);
      t.strikeFinished = false;
    }

    if ((t.jab & 3) === 2) {
      const step = len(t.vel);
      const dir = norm(t.vel);
      const blk = rayHit(dim, t.pos, dir, step);
      let hit = blk ? { block: blk.block, typeId: blk.typeId, point: blk.point, d: blk.dist } : undefined;
      try {
        const r = isGrabbing(t) ? 0.6 : 0.3;
        for (const h of dim.getEntitiesFromRay(t.pos, dir, { maxDistance: (hit?.d ?? step) + r })) {
          const e = h.entity;
          if (
            !e?.isValid ||
            e.id === player.id ||
            e.typeId.startsWith("octo:") ||
            e.typeId === "minecraft:item" ||
            e.typeId === "minecraft:xp_orb"
          ) {
            continue;
          }
          hit = { entity: e, point: add(t.pos, mul(dir, h.distance)) };
          break;
        }
      } catch {}
      if (hit) onImpact(player, t, hit);
    }

    t.pos = add(t.pos, t.vel);
    t.vel = mul(t.vel, 0.99);
    if (dist(t.pos, center) > 24) {
      t.pos = target;
      t.vel = v3(0, 0, 0);
    }
  }

  const held = st.t.find((t) => t.hooked)?.hooked;
  if (held?.isValid) {
    const goal = offsetCoords(player, 0, 0, 2 + (CFG.reach - 2) * CFG.grabDistance);
    const c = centerOf(held);
    let hv = v3(0, 0, 0);
    try {
      hv = held.getVelocity();
    } catch {}
    const nv = sub(mul(hv, 0.2), mul(sub(c, goal), 0.2));
    try {
      held.clearVelocity();
      held.applyImpulse(nv);
    } catch {
      try {
        held.teleport(v3(goal.x, goal.y - 0.5, goal.z));
      } catch {}
    }
  }

  const anchored = st.t.filter((t) => t.anchor && t.anchorCd === 0).length;
  const canLift = anchored >= CFG.minAnchors && !player.isFlying;
  if (st.lift && canLift && !(player.isOnGround && !jump)) liftTick(player, st, v, jump, sneak);
  else stopLift(player, st);
  st.noFall = st.lift && canLift;
  st.prevLoc = L;

  setProp(player, st, "on", st.lift ? 2 : 1);
  mundoTick(player, st, st.lift);
  try {
    setProp(player, st, "yaw", Math.round(player.getRotation().y * 10) / 10);
  } catch {}
  let modes = 0;
  for (const t of st.t) {
    const planted = st.lift && t.anchor && t.anchorCd === 0 && isAvailable(t);
    const fixed = planted || t.hooked || (t.jab & 3) === 2;
    modes |= armDigit(t, planted, fixed);
    if (fixed) {
      setProp(player, st, `x${t.i}`, t.pos.x);
      setProp(player, st, `y${t.i}`, t.pos.y);
      setProp(player, st, `z${t.i}`, t.pos.z);
    } else {
      setProp(player, st, `x${t.i}`, t.pos.x - L.x);
      setProp(player, st, `y${t.i}`, t.pos.y - L.y);
      setProp(player, st, `z${t.i}`, t.pos.z - L.z);
    }
  }
  setProp(player, st, "arm_modes", modes);
}

export function tickOctoPlayer(player, chestId) {
  try { tickPlayer(player, chestId === ITEM); }
  catch (error) { console.warn(`[octo] ${error}`); }
}

// 空手左键：蓄力完成->重击；潜行->抓取/释放；普通->快刺
world.afterEvents.playerSwingStart?.subscribe((ev) => {
  const p = ev.player;
  if (!wearing(p) || heldId(p) !== undefined) return;
  const st = stateOf(p);
  if (st.retracted) return;
  if (st.chargeReady) {
    for (const t of st.t) {
      if (isStriking(t) && (t.jab & 3) === 1) {
        t.strikeFinished = true;
        break;
      }
    }
    st.chargeReady = false;
    st.sneakStart = undefined;
    return;
  }
  if (p.isSneaking) {
    if (st.t.some((t) => t.hooked)) release(p, st);
    else startJab(p, st, 4);
    return;
  }
  startJab(p, st, 0);
});

// 空手右键生物：抓取 / 释放
world.afterEvents.playerInteractWithEntity?.subscribe((ev) => {
  const p = ev.player;
  if (!wearing(p) || heldId(p) !== undefined) return;
  const st = stateOf(p);
  if (st.retracted) return;
  if (st.t.some((t) => t.hooked)) release(p, st);
  else startJab(p, st, 4);
});

// 空手长按/右键方块：快刺或潜行抓取（跳过箱子/门等交互方块）
const BLOCK_INTERACT_SKIP = /chest|barrel|shulker|door|trapdoor|gate|button|lever|furnace|crafting_table|anvil|bed|hopper|dispenser|dropper|enchanting|brewing|beacon|lectern|vending|piano|safe/;
world.afterEvents.playerInteractWithBlock?.subscribe((ev) => {
  const p = ev.player;
  if (!wearing(p) || heldId(p) !== undefined) return;
  const blkId = String(ev.block?.typeId || "");
  if (blkId && BLOCK_INTERACT_SKIP.test(blkId)) return;
  const st = stateOf(p);
  if (st.retracted) return;
  const now = system.currentTick;
  if (st.lastBlockTapTick !== undefined && now - st.lastBlockTapTick < 6) return;
  st.lastBlockTapTick = now;
  if (p.isSneaking) {
    if (st.t.some((t) => t.hooked)) release(p, st);
    else startJab(p, st, 4);
  } else {
    startJab(p, st, 0);
  }
});

world.beforeEvents.entityHurt?.subscribe((ev) => {
  const e = ev.hurtEntity;
  const src = ev.damageSource;
  if (e.typeId === "minecraft:player" && src.cause === EntityDamageCause.fall && wearing(e)) {
    const st = STATE.get(e.id);
    if (st?.noFall || ev.damage <= FALL_RESISTANCE) {
      ev.cancel = true;
      return;
    }
    try {
      ev.damage = ev.damage - FALL_RESISTANCE;
    } catch {}
    return;
  }
  const atk = src.damagingEntity;
  if (
    atk?.typeId === "minecraft:player" &&
    src.cause === EntityDamageCause.entityAttack &&
    !src.damagingProjectile &&
    wearing(atk)
  ) {
    if (heldId(atk) === undefined) {
      try {
        ev.damage = PUNCH;
      } catch {}
    }
  }
});

world.afterEvents.playerLeave?.subscribe((ev) => {
  try {
    STATE.get(ev.playerId)?.mundo?.remove();
  } catch {}
  STATE.delete(ev.playerId);
});
