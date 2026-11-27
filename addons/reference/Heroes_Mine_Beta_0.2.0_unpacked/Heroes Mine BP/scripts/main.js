// Tentáculos Mecânicos (Doutor Octopus) - cópia do FiskHeroes 1.7.10-2.4.0 (docs/octopus_fisk_spec.md):
// EntityTentacle (ponta de cada tentáculo), ModifierTentacles (modo suspenso e agarrão) e as teclas do mod.
// O cliente desenha o corpo como Bézier da base até a ponta (EffectTentacles, ver tools/gen.mjs).
import { world, system, EquipmentSlot, InputButton, ButtonState, EntityDamageCause } from "@minecraft/server";
import { RIG } from "./rig.js";
import "./aranha.js"; // Homem-Aranha (refeito do zero, cópia do Fisk)

const NS = "octo";
const ITEM = `${NS}:arreio`;

// mechanical_smart_arms.json (índices do Fisk: 0 cima/esquerda, 1 cima/direita, 2 baixo/esquerda, 3 baixo/direita)
const CFG = {
  // idleOffset (x = esquerda do jogador, y a partir dos olhos, z = frente), girado pelo yaw
  idle: [[0.7, 0, 0.4], [-0.7, 0, 0.4], [0.65, -0.9, 0.3], [-0.65, -0.9, 0.3]],
  // anchorPointZones: TOP/BOTTOM = y, RIGHT(+x)/LEFT(-x) = x, FRONT/BACK = z (mesmo referencial do idleOffset)
  zones: [[1, 1, 1], [-1, 1, 1], [1, -1, -1], [-1, -1, -1]],
  climbSpeed: 0.1, climbRange: 5, climbTolerance: 7, minAnchors: 2,
  reach: 8,            // range
  jabSpeed: 2,         // EntityTentacle.setJabbing
  jabDamage: 8, jabDropoff: 0.6,
  strikeCharge: 20, strikeDamage: 17,
  grabDistance: 0,     // Vars.GRAB_DISTANCE (padrão 0) -> segura a lerp(2, range, 0) = 2 blocos à frente dos olhos
  noGrab: ["minecraft:ender_dragon", "minecraft:wither", "minecraft:warden"],
};
const EYE = 1.62;
const ANCHOR_OUT = 3 / 16; // EffectTentacles: a ponta ancorada fica 3 px para fora da superfície

const STATE = new Map();
const debugPlayers = new Set();

// ---------------- vetores ----------------
const v3 = (x, y, z) => ({ x, y, z });
const add = (a, b) => v3(a.x + b.x, a.y + b.y, a.z + b.z);
const sub = (a, b) => v3(a.x - b.x, a.y - b.y, a.z - b.z);
const mul = (a, k) => v3(a.x * k, a.y * k, a.z * k);
const len = (a) => Math.hypot(a.x, a.y, a.z);
const dist = (a, b) => len(sub(a, b));
const norm = (a) => { const l = len(a) || 1; return mul(a, 1 / l); };
const RAD = Math.PI / 180;

// Vec3.rotateAroundY(-yaw) do Java: x' = x cos - z sin, z' = z cos + x sin (yaw 0 olha para +Z; +X = esquerda)
function rotYaw(x, z, yawDeg) { const y = yawDeg * RAD, c = Math.cos(y), s = Math.sin(y); return [x * c - z * s, z * c + x * s]; }
// Vectors.getYawOffset: olhos + offset girado pelo yaw
function yawOffset(player, x, y, z) {
  const L = player.location, [rx, rz] = rotYaw(x, z, player.getRotation().y);
  return v3(L.x + rx, L.y + EYE + y, L.z + rz);
}
// Vectors.getOffsetCoords: olhos + offset girado pelo pitch e pelo yaw (z = direção do olhar)
function offsetCoords(player, x, y, z) {
  const r = player.getRotation(), p = r.x * RAD, cp = Math.cos(p), sp = Math.sin(p);
  const y1 = y * cp - z * sp, z1 = z * cp + y * sp; // rotateAroundX(-pitch)
  const [rx, rz] = rotYaw(x, z1, r.y);
  const L = player.location;
  return v3(L.x + rx, L.y + EYE + y1, L.z + rz);
}
// base do tentáculo nas costas (RIG.bases em px Bedrock: +X = esquerda, +Z = costas)
function baseWorld(player, i) {
  const [bx, by, bz] = RIG.bases[i], S = RIG.SCALE;
  const L = player.location, [rx, rz] = rotYaw(bx * S, -bz * S, player.getRotation().y);
  return v3(L.x + rx, L.y + by * S, L.z + rz);
}
const centerOf = (e) => { try { const h = e.getHeadLocation(); return v3(e.location.x, (e.location.y + h.y) / 2, e.location.z); } catch { return e.location; } };

// ---------------- raycasts ----------------
// faces na mesma ordem que o cliente decodifica (gen.mjs): 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste
const FACES = ["Down", "Up", "North", "South", "West", "East"];
const NORMALS = [v3(0, -1, 0), v3(0, 1, 0), v3(0, 0, -1), v3(0, 0, 1), v3(-1, 0, 0), v3(1, 0, 0)];
// primeiro bloco no segmento [from, from + dir*max]. O maxDistance do getBlockFromRay não é a distância ao longo do
// raio (medido): pede com folga e corta pela distância real do ponto de impacto.
function rayHit(dim, from, dir, max) {
  try {
    const hit = dim.getBlockFromRay(from, dir, { maxDistance: max * 1.75 + 4, includeLiquidBlocks: false, includePassableBlocks: false, excludeTypes: ["minecraft:barrier"] });
    if (!hit) return undefined;
    const b = hit.block.location;
    const fi = Math.max(0, FACES.indexOf(String(hit.face)));
    // NÃO confiar em faceLocation (medido no jogo): interseção do raio com o plano da face
    const ax = fi < 2 ? "y" : fi < 4 ? "z" : "x";
    const plane = b[ax] + (fi === 1 || fi === 3 || fi === 5 ? 1 : 0);
    let point;
    if (Math.abs(dir[ax]) > 1e-6) { point = add(from, mul(dir, (plane - from[ax]) / dir[ax])); point[ax] = plane; }
    else point = v3(b.x + 0.5, b.y + 0.5, b.z + 0.5);
    const d = dist(from, point);
    if (d > max) return undefined;
    return { point, fi, normal: NORMALS[fi], block: v3(b.x, b.y, b.z), typeId: hit.block.typeId, dist: d };
  } catch { return undefined; }
}
// EntityTentacle.collect + findAnchorPoint: todo bloco não-ar num cubo de ±range em volta do centro previsto; um raio do
// centro até o meio do bloco dá o ponto visível. Ordena pela distância ao ideal (zona*range girada pelo yaw) e sorteia
// com viés para os melhores: índice = n * r * r * r.
function findAnchor(player, dim, center, zone, range) {
  const R = Math.floor(range), cx = Math.floor(center.x), cy = Math.floor(center.y), cz = Math.floor(center.z);
  const hits = [];
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
    let b; try { b = dim.getBlock(v3(cx + x, cy + y, cz + z)); } catch { continue; }
    if (!b || b.isAir || b.isLiquid) continue;
    const to = v3(cx + x + 0.5, cy + y + 0.5, cz + z + 0.5), d = sub(to, center), dl = len(d);
    if (dl < 1e-3) continue;
    const h = rayHit(dim, center, mul(d, 1 / dl), dl + 0.5);
    if (h) hits.push(h);
  }
  if (!hits.length) return undefined;
  const [ix, iz] = rotYaw(zone[0] * range, zone[2] * range, player.getRotation().y);
  const ideal = v3(center.x + ix, center.y + zone[1] * range, center.z + iz);
  hits.sort((a, b) => dist(a.point, ideal) - dist(b.point, ideal));
  return hits[Math.floor(hits.length * Math.random() * Math.random() * Math.random())];
}
// Raytrace.rayTrace do jogador: bloco ou entidade, até `reach` a partir dos olhos
function aimPoint(player, reach) {
  const eye = player.getHeadLocation(), dir = player.getViewDirection();
  let pt = rayHit(player.dimension, eye, dir, reach)?.point;
  try {
    const es = player.dimension.getEntitiesFromRay(eye, dir, { maxDistance: reach }).find((h) => h.entity.id !== player.id && !h.entity.typeId.startsWith("octo:"));
    if (es && (!pt || es.distance < dist(eye, pt))) pt = add(eye, mul(dir, es.distance));
  } catch { }
  return pt ?? offsetCoords(player, 0, 0, reach);
}

// ---------------- estado ----------------
// jab (EntityTentacle.getJabbing): bits 0-1 = estado (1 armando, 2 voando), bits 2-3 = tipo (4 agarrar, 8 golpe carregado)
function newTentacle(i) {
  return { i, pos: undefined, vel: v3(0, 0, 0), jab: 0, anchor: undefined, anchorFace: 1, anchorBlock: undefined, anchorCd: 0, anchorSet: false,
    anchorTimer: 0, grabTimer: 0, strikeTimer: 0, strikeCharge: 0, strikeFinished: false, hooked: undefined };
}
function stateOf(player) {
  let st = STATE.get(player.id);
  if (!st) { st = { active: false, last: {}, lift: false, lastJump: -100, prevJump: false, t: [0, 1, 2, 3].map(newTentacle) }; STATE.set(player.id, st); }
  return st;
}
// traje do Doutor Octopus (Fisk doctor_octopus.js): os poderes só funcionam com as 4 peças.
// O sobretudo (octo:arreio) é a peça que carrega os tentáculos.
const SUIT = { Head: `${NS}:oculos`, Chest: ITEM, Legs: `${NS}:calca`, Feet: `${NS}:sapatos` };
function wearing(player) {
  try {
    const eq = player.getComponent("minecraft:equippable");
    for (const [slot, id] of Object.entries(SUIT)) if (eq?.getEquipment(EquipmentSlot[slot])?.typeId !== id) return false;
    return true;
  } catch { return false; }
}
// atributos do Fisk: FALL_RESISTANCE 2.5, PUNCH_DAMAGE 3.5
const FALL_RESISTANCE = 2.5, PUNCH = 3.5;
function setProp(player, st, key, val) {
  const old = st.last[key];
  if (old !== undefined && Math.abs(old - val) < 0.003) return;
  player.setProperty(`${NS}:${key}`, val);
  st.last[key] = val;
  if (st.mundo) { try { st.mundo.setProperty(`${NS}:${key}`, val); } catch { } }
}
// 1ª pessoa no modo suspenso (2026-11-14): entidade octo:tentaculos_mundo desenha os tentáculos no espaço do mundo
// (como o EffectTentacles do Fisk), então as garras apoiadas não escorregam ao girar a câmera. Ela anda junto com o
// jogador por velocidade (o cliente interpola) e recebe as mesmas propriedades. Só o dono em 1ª pessoa a vê.
const MUNDO = `${NS}:tentaculos_mundo`;
function mundoTick(player, st, want) {
  let e = st.mundo;
  if (e && !e.isValid) e = st.mundo = undefined;
  if (!want) { if (e) { try { e.remove(); } catch { } st.mundo = undefined; } return; }
  const L = player.location;
  let v = v3(0, 0, 0); try { v = player.getVelocity(); } catch { }
  const goal = v3(L.x + v.x, L.y + v.y, L.z + v.z);
  if (!e) {
    try { e = st.mundo = player.dimension.spawnEntity(MUNDO, L); } catch { return; }
    for (const [k, val] of Object.entries(st.last)) { try { e.setProperty(`${NS}:${k}`, val); } catch { } }
    return;
  }
  // 2026-11-14 (tentáculos extras esticados): o impulso não movia a entidade de forma confiável e ela ficava para trás,
  // esticando os tentáculos e aparecendo gigante quando a câmera passava por ela -> teleporta todo tick para os pés do
  // jogador (a ponta é calculada no mundo em relação à própria entidade, então o teleporte não move as garras)
  const P = e.location;
  if (e.dimension.id !== player.dimension.id) { try { e.teleport(L, { dimension: player.dimension }); } catch { } return; }
  if (Math.abs(P.x - L.x) + Math.abs(P.y - L.y) + Math.abs(P.z - L.z) > 0.001) { try { e.teleport(L); } catch { } }
}
// entidades sem dono (sobras de /reload, de sessão anterior ou de chunk descarregado): removidas
function varreMundo() {
  const vivas = new Set([...STATE.values()].map((s) => s.mundo?.id).filter(Boolean));
  for (const id of ["overworld", "nether", "the_end"]) {
    try { for (const e of world.getDimension(id).getEntities({ type: MUNDO })) if (!vivas.has(e.id)) e.remove(); } catch { }
  }
}
system.runInterval(varreMundo, 40);
const sound = (dim, id, at, volume = 0.5, pitch = 1) => { try { dim.playSound(id, at, { volume, pitch }); } catch { } };
const particle = (dim, id, at) => { try { dim.spawnParticle(id, at); } catch { } };

// ---------------- golpes (EntityTentacle.startJab / setJabbing / onImpact) ----------------
const isAvailable = (t) => t.anchorCd === 0 && t.jab === 0 && !t.hooked; // o que segura alguém não ancora nem golpeia
const isGrabbing = (t) => (t.jab & 12) === 4;
const isStriking = (t) => (t.jab & 12) === 8;
// KeyPressTentacleJab / Grab: um tentáculo livre sorteado
function startJab(player, st, type) {
  const free = st.t.filter(isAvailable);
  if (!free.length) return false;
  const t = free[Math.floor(Math.random() * free.length)];
  if (type === 8 && st.t.some(isStriking)) return false; // só um golpe carregado por vez
  t.jab = 1 | type;
  return true;
}
// setJabbing(2|tipo): lança a ponta na direção da mira
function launch(player, t) {
  const type = t.jab & 12;
  let speed = CFG.jabSpeed;
  if (type === 8) {
    const c = Math.min(t.strikeCharge / CFG.strikeCharge, 1) ** 2;
    if (c <= 0.3) { t.jab = 0; return; }
    speed = 1.5 + c * 2;
  }
  const aim = aimPoint(player, CFG.reach);
  t.vel = mul(norm(sub(aim, t.pos)), speed);
  t.jab = 2 | type;
  const dim = player.dimension;
  if (type === 8) sound(dim, "mob.irongolem.throw", t.pos, 0.9, 0.9 + Math.random() * 0.2);      // ock_strike
  else if (type === 4) sound(dim, "tile.piston.in", t.pos, 1, 0.9 + Math.random() * 0.2);       // ock_grab
  else sound(dim, "tile.piston.out", t.pos, 1, 0.9 + Math.random() * 0.2);                     // ock_jab
}
// HIT_COOLDOWN 0 e DAMAGE_DROPOFF: dano *= 1 - dropoff * resistência/20
const LAST_HIT = new Map();
function tentacleDamage(e, player, dmg, dropoff) {
  const now = system.currentTick, last = LAST_HIT.get(e.id);
  const resist = last === undefined ? 0 : Math.max(0, 20 - (now - last));
  dmg *= 1 - dropoff * (resist / 20);
  LAST_HIT.set(e.id, now); if (LAST_HIT.size > 200) LAST_HIT.clear();
  let ok = false;
  try { ok = e.applyDamage(dmg, { cause: EntityDamageCause.entityAttack, damagingEntity: player }); } catch { }
  if (!ok) try { const h = e.getComponent("minecraft:health"); if (h && h.currentValue > 0) { const left = h.currentValue - dmg; if (left <= 0) e.kill(); else h.setCurrentValue(left); } } catch { }
}
function onImpact(player, t, hit) {
  const dim = player.dimension, type = t.jab & 12;
  if (hit.block) {
    // jab quebra vidro (canBreakGlass); agarrar num bloco só para
    if (type !== 4 && /glass/.test(hit.typeId ?? "")) { try { dim.runCommand(`setblock ${hit.block.x} ${hit.block.y} ${hit.block.z} air destroy`); } catch { } }
 } else if (hit.entity) {
    const e = hit.entity;
    if (type === 4) {
      if (!CFG.noGrab.includes(e.typeId) && e.typeId !== "minecraft:player") { t.hooked = e; }
    } else {
      let k = 1, dmg = CFG.jabDamage, drop = CFG.jabDropoff;
      if (type === 8) { k = Math.min(t.strikeCharge / CFG.strikeCharge, 1) ** 2; dmg = CFG.strikeDamage; drop = 0; }
      tentacleDamage(e, player, dmg * k, drop);
     particle(dim, "minecraft:critical_hit_emitter", centerOf(e));
    }
  }
  t.jab = 0;
}
// agarrar de novo com algo preso: solta (KeyPressTentacleGrab -> hookWithNotify(null)); o Fisk não arremessa
function release(player, st) {
  for (const t of st.t) if (t.hooked) { t.hooked = undefined; }
}

// ---------------- recolher / estender (tecla TENTACLES do Fisk) ----------------
function toggleRetract(player, st) {
  st.retracted = !st.retracted;
  release(player, st); stopLift(player, st);
  st.t.forEach((t) => { t.jab = 0; t.strikeCharge = 0; });
  sound(player.dimension, st.retracted ? "tile.piston.in" : "tile.piston.out", player.location, 1, 1); // ock_disable / ock_enable
  player.onScreenDisplay?.setActionBar?.(st.retracted ? "§7Tentáculos recolhidos" : "§aTentáculos ativados");
}

// ---------------- modo suspenso (ModifierTentacles) ----------------
// gravidade do cliente desligada (eventos do player.json) e o script impõe o deslocamento de cada tick
function setGravity(player, st, on) {
  if (st.grav === on) return;
  try { player.triggerEvent(on ? `${NS}:gravidade_on` : `${NS}:gravidade_off`); st.grav = on; } catch { }
}
const setVel = (p, v) => { try { p.applyKnockback({ x: v.x, z: v.z }, v.y); } catch { } };
// applyKnockback no jogador (medido): horizontal nova = 0.455*v + 0.4*c; vertical nova = min(0.5*v + 1.2*c, c)
function setVelExact(p, d, v) {
  const cy = 0.5 * v.y + 0.2 * d.y >= 0 ? d.y : (d.y - 0.5 * v.y) / 1.2;
  setVel(p, v3((d.x - 0.455 * v.x) / 0.4, cy, (d.z - 0.455 * v.z) / 0.4));
}
// EntityLivingBase.moveFlying
function moveFlying(v, strafe, forward, k, yawDeg) {
  let d = strafe * strafe + forward * forward;
  if (d < 1e-4) return v;
  d = Math.max(Math.sqrt(d), 1);
  const s = strafe * k / d, f = forward * k / d, y = yawDeg * RAD, sy = Math.sin(y), cy = Math.cos(y);
  return v3(v.x + s * cy - f * sy, v.y, v.z + f * cy + s * sy);
}
function stopLift(player, st) {
  st.liftM = undefined;
  if (st.lifting) { st.lifting = false; setGravity(player, st, true); }
}
// um tick do jogador suspenso: tick vanilla no ar (moveFlying 0.02, anda, gravidade 0.08, arrasto 0.98/0.91) seguido do
// ModifierTentacles (motY += 0.078, motion *= 0.9, pulo +0.1, agachar -0.1, moveFlying(0.1 | 0.12 correndo))
function liftTick(player, st, v, jump, sneak) {
  st.lifting = true;
  setGravity(player, st, false);
  let inp = { x: 0, y: 0 }; try { inp = player.inputInfo.getMovementVector(); } catch { }
  const yaw = player.getRotation().y, water = player.isInWater;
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

// ---------------- tick ----------------
function tickPlayer(player) {
  const st = stateOf(player);
  if (!st.gravInit) { st.gravInit = true; st.grav = undefined; setGravity(player, st, true); } // nunca fica sem gravidade após recarregar
  if (!wearing(player)) {
    stopLift(player, st);
    mundoTick(player, st, false);
    if (st.active) { release(player, st); st.active = false; st.lift = false; setProp(player, st, "on", 0); st.t.forEach((t) => { t.pos = undefined; t.anchor = undefined; t.jab = 0; }); }
    return;
  }
  const dim = player.dimension;
  const now = system.currentTick;
  if (!st.active) {
    // acabou de equipar: os tentáculos começam recolhidos
    st.active = true; st.retracted = true; st.lift = false;
    player.onScreenDisplay?.setActionBar?.("§6Doutor Octopus§7: traje completo - §fclique direito com o Controle Neural§7 para ativar os tentáculos");
  }
  const center = centerOf(player);
  const L = player.location, v = player.getVelocity();
  let jump = false, sneak = player.isSneaking;
  try { jump = player.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed; } catch { }
  try { sneak = sneak || player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed; } catch { }

  // modo suspenso: dois toques no pulo em até 7 ticks (ModifierTentacles.liftToggleTimer)
  if (jump && !st.prevJump) {
    if (now - st.lastJump <= 7) {
      st.lastJump = -100;
      if (sneak) toggleRetract(player, st); // atalho do addon: Shift + toque duplo recolhe
      else if (!st.retracted) {
        st.lift = !st.lift;
        if (st.lift && player.isFlying) { try { player.runCommand("ability @s mayfly false"); } catch { } } // o Fisk desliga o voo do criativo
      }
    } else st.lastJump = now;
  }
  st.prevJump = jump;
  if (st.retracted) {
    stopLift(player, st);
    setProp(player, st, "on", 0);
    mundoTick(player, st, false);
    st.t.forEach((t) => { t.pos = undefined; t.anchor = undefined; t.jab = 0; t.hooked = undefined; });
    st.prevLoc = L;
    return;
  }

  const prev = st.prevLoc ?? L;
  // centro previsto (EntityTentacle): centro + deslocamento do jogador * 6 (y * 3)
  const pred = v3(center.x + (L.x - prev.x) * 6, center.y + (L.y - prev.y) * 3, center.z + (L.z - prev.z) * 6);
  const tol2 = CFG.climbTolerance * CFG.climbTolerance;

  for (const t of st.t) {
    if (!t.pos) { t.pos = baseWorld(player, t.i); t.vel = v3(0, 0, 0); }
    // ---- onEntityUpdate ----
    if (t.hooked && (!t.hooked.isValid || dist(t.hooked.location, t.pos) > CFG.reach + 32)) t.hooked = undefined;
    if (t.anchorCd > 0 && --t.anchorCd === 0 && t.anchorSet) { sound(dim, "tile.piston.in", t.anchor ?? t.pos, 0.3, 0.85 + Math.random() * 0.3); t.anchorSet = false; } // ANCHOR
    const o = CFG.idle[t.i];
    let target = yawOffset(player, o[0], o[1], o[2]);
    const state = t.jab & 3;
    const avail = isAvailable(t);
    t.grabTimer = Math.max(0, Math.min(1, t.grabTimer + ((st.lift && avail) || t.hooked || (t.jab & 12) ? 1 / 3 : -1 / 3)));
    t.strikeTimer = Math.max(0, Math.min(1, t.strikeTimer + (t.strikeCharge >= CFG.strikeCharge ? 1 / 3 : -1 / 3)));
    t.anchorTimer = Math.max(0, Math.min(1, t.anchorTimer + (st.lift && t.anchor && avail ? 0.2 : -0.2)));
    if (!isStriking(t)) t.strikeCharge = 0;
    else if (state === 1 && ++t.strikeCharge === CFG.strikeCharge) sound(dim, "random.anvil_land", center, 0.6, 1 + Math.random() * 0.2); // STRIKE_CHARGED

    if (t.hooked && t.jab === 0) {
      // segurando (Fisk: hookedEntity != null): a ponta fica no centro da criatura agarrada, com a garra aberta nela
      t.anchorCd = 15;
      setAnchor(dim, t, undefined);
      target = centerOf(t.hooked);
    } else if (t.jab === 0 && st.lift) {
      if (t.anchor && t.anchorBlock && (now + t.i) % 4 === 0) {
        try { const b = dim.getBlock(t.anchorBlock); if (!b || b.isAir) setAnchor(dim, t, undefined); } catch { }
      }
      const isAnchored = t.anchor && t.anchorCd === 0;
      const far = (a) => (a.x - pred.x) ** 2 + (a.y - pred.y) ** 2 + (a.z - pred.z) ** 2 > tol2 && (a.x - center.x) ** 2 + (a.y - center.y) ** 2 + (a.z - center.z) ** 2 > tol2;
      if (!t.anchor || (isAnchored && far(t.anchor))) setAnchor(dim, t, findAnchor(player, dim, pred, CFG.zones[t.i], CFG.climbRange));
      if (t.anchor && t.anchorCd === 0) target = add(t.anchor, mul(NORMALS[t.anchorFace], ANCHOR_OUT));
    } else if (t.jab !== 0) {
      t.anchorCd = 15;
      if (t.hooked) target = centerOf(t.hooked);
      else if (isStriking(t)) target = offsetCoords(player, 0.5 * (o[0] > 0 ? 1 : -1), 0, 0.5);
      setAnchor(dim, t, undefined);
      if (state === 2) { if (dist(center, t.pos) > CFG.reach) t.jab = 0; }
      else if (!isStriking(t) && dist(target, t.pos) < 1) launch(player, t);
    }
    if ((t.jab & 3) !== 2) t.vel = add(mul(t.vel, 0.4), mul(sub(target, t.pos), 0.2));
    if (t.strikeFinished) { launch(player, t); t.strikeFinished = false; }
    // ---- onUpdate: voando, colisão no segmento do tick ----
    if ((t.jab & 3) === 2) {
      const step = len(t.vel), dir = norm(t.vel);
      const blk = rayHit(dim, t.pos, dir, step);
      let hit = blk ? { block: blk.block, typeId: blk.typeId, point: blk.point, d: blk.dist } : undefined;
      try {
        const r = isGrabbing(t) ? 0.6 : 0.3;
        for (const h of dim.getEntitiesFromRay(t.pos, dir, { maxDistance: (hit?.d ?? step) + r })) {
          const e = h.entity;
          if (!e?.isValid || e.id === player.id || e.typeId.startsWith("octo:") || e.typeId === "minecraft:item" || e.typeId === "minecraft:xp_orb") continue;
          hit = { entity: e, point: add(t.pos, mul(dir, h.distance)) };
          break;
        }
      } catch { }
      if (hit) onImpact(player, t, hit);
    }
    t.pos = add(t.pos, t.vel);
    t.vel = mul(t.vel, 0.99);
    if (dist(t.pos, center) > 24) { t.pos = target; t.vel = v3(0, 0, 0); } // teleporte/dimensão
  }

  // agarrão (ModifierTentacles): o agarrado vai para olhos + olhar * lerp(2, range, grabDistance)
  const held = st.t.find((t) => t.hooked)?.hooked;
  if (held?.isValid) {
    const goal = offsetCoords(player, 0, 0, 2 + (CFG.reach - 2) * CFG.grabDistance);
    const c = centerOf(held);
    let hv = v3(0, 0, 0); try { hv = held.getVelocity(); } catch { }
    const nv = sub(mul(hv, 0.2), mul(sub(c, goal), 0.2));
    try { held.clearVelocity(); held.applyImpulse(nv); } catch { try { held.teleport(v3(goal.x, goal.y - 0.5, goal.z)); } catch { } }
  }

  // corpo suspenso: precisa de pelo menos 2 tentáculos ancorados e fora do voo do criativo
  const anchored = st.t.filter((t) => t.anchor && t.anchorCd === 0).length;
  const canLift = anchored >= CFG.minAnchors && !player.isFlying;
  if (st.lift && canLift && !(player.isOnGround && !jump)) liftTick(player, st, v, jump, sneak);
  else stopLift(player, st);
  st.noFall = st.lift && canLift;
  st.prevLoc = L;

  // envio ao cliente
  setProp(player, st, "on", st.lift ? 2 : 1);
  mundoTick(player, st, st.lift);
  try { setProp(player, st, "yaw", Math.round(player.getRotation().y * 10) / 10); } catch { } // 1ª pessoa
  for (const t of st.t) {
    // w: 0 garra fechada; 2 aberta (grabTimer); 3 lâmina (strikeTimer); 0.10 + face*0.05 = ancorada (anchorTimer: abre e
    // aponta para a superfície)
    const planted = st.lift && t.anchor && t.anchorCd === 0 && isAvailable(t);
    const w = t.strikeTimer > 0.5 ? 3 : planted ? 0.1 + t.anchorFace * 0.05 : t.grabTimer > 0.5 ? 2 : 0;
    setProp(player, st, `w${t.i}`, w);
    // 2026-11-14 (tremendo ao andar): ponta livre vai RELATIVA aos pés (r=1) - o cliente soma a posição suave do
    // jogador a cada quadro, sem prever em 20/s; presa no mundo (apoio, agarrado, golpe voando) vai no mundo (r=0)
    const fixed = planted || t.hooked || (t.jab & 3) === 2;
    setProp(player, st, `r${t.i}`, fixed ? 0 : 1);
    if (fixed) { setProp(player, st, `x${t.i}`, t.pos.x); setProp(player, st, `y${t.i}`, t.pos.y); setProp(player, st, `z${t.i}`, t.pos.z); }
    else { setProp(player, st, `x${t.i}`, t.pos.x - L.x); setProp(player, st, `y${t.i}`, t.pos.y - L.y); setProp(player, st, `z${t.i}`, t.pos.z - L.z); }
    if (debugPlayers.has(player.id)) { particle(dim, "minecraft:villager_happy", t.pos); particle(dim, "minecraft:basic_flame_particle", baseWorld(player, t.i)); }
  }
  // depuração: apoio de cada tentáculo no referencial do jogador (E = esquerda, F = frente, C = cima), 1x por segundo
  if (debugPlayers.has(player.id) && now % 20 === 0) {
    const yaw = player.getRotation().y;
    const txt = st.t.map((t) => {
      if (!t.anchor) return `${t.i}:-`;
      const d = sub(t.anchor, center), [lx, lz] = rotYaw(d.x, d.z, -yaw);
      return `${t.i}:E${lx.toFixed(1)} F${lz.toFixed(1)} C${d.y.toFixed(1)}`;
    }).join(" | ");
    player.onScreenDisplay?.setActionBar?.(`§e${txt}`);
  }
}
// EntityTentacle.setAnchorPoint: trocar de âncora dá 3 ticks de espera; o som toca quando a espera acaba
function setAnchor(dim, t, h) {
  const point = h?.point, same = point && t.anchor && dist(point, t.anchor) < 1e-6 && h.fi === t.anchorFace;
  if (same || (!point && !t.anchor)) return;
  if (t.anchor) t.anchorCd = Math.max(t.anchorCd, 3);
  t.anchor = point; t.anchorFace = h?.fi ?? 1; t.anchorBlock = h?.block;
  t.anchorSet = !!point;
  if (!point) sound(dim, "tile.piston.out", t.pos, 0.5, 0.85 + Math.random() * 0.3); // UNANCHOR
}

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    try { tickPlayer(player); } catch (e) { console.warn(`[octo] ${e}`); }
  }
}, 1);

// ---------------- entradas ----------------
// Controle Neural: clique direito = tecla TENTACLES (ativa / recolhe)
// Garra: clique esquerdo = jab (tecla 1); clique direito curto = agarrar / soltar (tecla 2); SEGURAR o clique
// direito = golpe carregado (tecla 3: segura para carregar, solta para disparar).
const CONTROLE = `${NS}:controle_neural`;
const GARRA = `${NS}:garra_tentaculo`;
function heldId(p) {
  try { return p.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand)?.typeId; } catch { return undefined; }
}
function isSneak(p) { try { return p.isSneaking || p.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed; } catch { return p.isSneaking; } }
function needActive(p, st) {
  if (!st.retracted) return true;
  p.onScreenDisplay?.setActionBar?.("§cTentáculos recolhidos §7- ative com o §fControle Neural§7 (clique direito)");
  return false;
}
// 2026-11-15: segurar o botão esquerdo não é detectável pelo script (no ar o Bedrock não repete o balanço; só dava
// para armar com cliques rápidos e a lâmina não saía). O golpe carregado passou para SEGURAR o botão direito
// (itemStartUse/itemStopUse são exatos: a Garra tem use_modifiers). Clique direito curto = agarrar/soltar.
const HOLD_STRIKE = 6; // ticks segurando o direito para virar golpe carregado
world.afterEvents.playerSwingStart.subscribe((ev) => {
  const p = ev.player;
  if (!wearing(p) || heldId(p) !== GARRA) return;
  const st = stateOf(p);
  if (!needActive(p, st)) return;
  startJab(p, st, 0); // clique esquerdo: jab
});
// segurando o direito: depois de HOLD_STRIKE ticks arma o golpe carregado (KeyPressTentacleStrike)
system.runInterval(() => {
  const now = system.currentTick;
  for (const [id, st] of STATE) {
    if (!st.rmb || st.rmb.strike || now - st.rmb.start < HOLD_STRIKE) continue;
    const p = st.rmb.player;
    if (!p?.isValid) { st.rmb = undefined; continue; }
    st.rmb.strike = startJab(p, st, 8);
    if (st.rmb.strike) p.onScreenDisplay?.setActionBar?.("§eCarregando golpe... §7solte para disparar");
    else st.rmb.strike = "falhou";
  }
}, 1);
world.afterEvents.itemStartUse.subscribe((ev) => {
  const p = ev.source, id = ev.itemStack?.typeId;
  if (id !== CONTROLE && id !== GARRA) return;
  if (!wearing(p)) { p.onScreenDisplay?.setActionBar?.("§cVista o traje completo do Doutor Octopus (óculos, sobretudo, calça e sapatos)"); return; }
  const st = stateOf(p);
  if (id === CONTROLE) {
    toggleRetract(p, st); return;
  }
  if (!needActive(p, st)) return;
  st.rmb = { start: system.currentTick, player: p, strike: false };
});
// soltar o direito: curto = agarrar/soltar; longo = dispara o golpe carregado (KeyReleaseTentacleStrike)
world.afterEvents.itemStopUse.subscribe((ev) => {
  const p = ev.source;
  if (ev.itemStack?.typeId !== GARRA) return;
  const st = STATE.get(p.id);
  if (!st?.rmb) return;
  const r = st.rmb; st.rmb = undefined;
  if (r.strike === true) { for (const t of st.t) if (isStriking(t) && (t.jab & 3) === 1) t.strikeFinished = true; return; }
  if (r.strike) return;
  if (st.t.some((t) => t.hooked)) release(p, st);
  else startJab(p, st, 4);
});
// queda: resistência do traje 2.5; suspenso sobre os tentáculos não toma dano (ModifierTentacles zera a queda)
// soco com o traje: 3.5 (PUNCH_DAMAGE)
world.beforeEvents.entityHurt.subscribe((ev) => {
  const e = ev.hurtEntity, src = ev.damageSource;
  if (e.typeId === "minecraft:player" && src.cause === EntityDamageCause.fall && wearing(e)) {
    const st = STATE.get(e.id);
    if (st?.noFall || ev.damage <= FALL_RESISTANCE) { ev.cancel = true; return; }
    try { ev.damage = ev.damage - FALL_RESISTANCE; } catch { }
    return;
  }
  const atk = src.damagingEntity;
  if (atk?.typeId === "minecraft:player" && src.cause === EntityDamageCause.entityAttack && !src.damagingProjectile && wearing(atk)) {
    const held = heldId(atk);
    if (held === undefined || held === CONTROLE) { try { ev.damage = PUNCH; } catch { } }
  }
});
world.afterEvents.playerLeave.subscribe((ev) => { try { STATE.get(ev.playerId)?.mundo?.remove(); } catch { } STATE.delete(ev.playerId); debugPlayers.delete(ev.playerId); });

system.afterEvents.scriptEventReceive.subscribe((ev) => {
  const p = /** @type {import("@minecraft/server").Player} */ (ev.sourceEntity);
  if (p?.typeId !== "minecraft:player") return;
  if (ev.id === `${NS}:debug`) {
    if (debugPlayers.has(p.id)) debugPlayers.delete(p.id); else debugPlayers.add(p.id);
    p.sendMessage(`§7[octo] debug ${debugPlayers.has(p.id) ? "ligado" : "desligado"}`);
  } else if (ev.id === `${NS}:lift`) {
    const st = stateOf(p); st.lift = !st.lift; p.sendMessage(`§7[octo] modo suspenso ${st.lift ? "ligado" : "desligado"}`);
  }
});
