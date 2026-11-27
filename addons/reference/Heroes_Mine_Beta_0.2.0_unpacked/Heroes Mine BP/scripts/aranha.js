// Homem-Aranha refeito do zero (2026-11-13), copiando o FiskHeroes 1.7.10-2.4.0 (bytecode lido com javap.mjs).
// Parte 1: traje e atributos (data/heroes/spider_man.js):
//   FALL_RESISTANCE 12 (op 0), JUMP_HEIGHT 2.5 (op 0), PUNCH_DAMAGE 8.5 (op 0), SPRINT_SPEED 0.45 (op 1),
//   STEP_HEIGHT 0.5 (op 0), IMPACT_DAMAGE 0.5 (op 1).
// Unidades iguais ao Java: velocidade em blocos/tick, gravidade 0.08, arrasto 0.98.
import { world, system, EquipmentSlot, EntityDamageCause, InputButton, ButtonState } from "@minecraft/server";
import { ANIM } from "./aranha_ids.js";

const NS = "aranha";
const SUIT = [`${NS}:mascara`, `${NS}:traje`, `${NS}:calca`, `${NS}:botas`];
const ATTR = {
  // CommonSuitHandler.onLivingFall: distance = FALL_RESISTANCE.get(distance). O atributo não é aditivo
  // (SHAttributes.getModifier: 2*d - (d + 12)) -> a queda conta 12 blocos a menos.
  fallResistance: 12,
  // SHHelper.calculateItemDamage: PUNCH_DAMAGE.get(dano) com op 0 -> mão vazia (1) + 8.5 = 9.5
  punch: 8.5,
  // CommonSuitHandler.onLivingJump: motionY += 0.15 * (JUMP_HEIGHT.get(1) - 1) = 0.15 * 2.5
  jumpExtra: 0.15 * 2.5,
  // SHAttributes.applyModifiers: SPRINT_SPEED só enquanto corre, op 1 na velocidade base (antes do +30% da corrida)
  sprint: 1 + 0.45,
};

// ---------------- utilidades ----------------
const v3 = (x, y, z) => ({ x, y, z });
const setVel = (p, v) => { try { p.applyKnockback({ x: v.x, z: v.z }, v.y); } catch { } };
const STATE = new Map();
function stateOf(p) {
  let st = STATE.get(p.id);
  if (!st) { st = { prevGround: true, sprintSet: false, jumpFix: [], last: {} }; STATE.set(p.id, st); }
  return st;
}
function suited(p) {
  try {
    const eq = p.getComponent("minecraft:equippable");
    return eq.getEquipment(EquipmentSlot.Head)?.typeId === SUIT[0] && eq.getEquipment(EquipmentSlot.Chest)?.typeId === SUIT[1]
      && eq.getEquipment(EquipmentSlot.Legs)?.typeId === SUIT[2] && eq.getEquipment(EquipmentSlot.Feet)?.typeId === SUIT[3];
  } catch { return false; }
}
const heldId = (p) => { try { return p.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand)?.typeId; } catch { return undefined; } };

// ---------------- vetores e física ----------------
const add = (a, b) => v3(a.x + b.x, a.y + b.y, a.z + b.z);
const sub = (a, b) => v3(a.x - b.x, a.y - b.y, a.z - b.z);
const mul = (a, k) => v3(a.x * k, a.y * k, a.z * k);
const len = (a) => Math.hypot(a.x, a.y, a.z);
const dist = (a, b) => len(sub(a, b));
const norm = (a) => { const l = len(a) || 1; return mul(a, 1 / l); };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const yawOf = (p) => p.getRotation().y * Math.PI / 180;
const ATIRADOR = `${NS}:atiradores`;
function setGravity(p, st, on) {
  if (st.grav === on) return;
  try { p.triggerEvent(on ? "octo:gravidade_on" : "octo:gravidade_off"); st.grav = on; } catch { }
}
// Java EntityLivingBase.moveFlying(strafe, forward, friction)
function moveFlying(v, strafe, forward, k, yaw) {
  let d = strafe * strafe + forward * forward;
  if (d < 1e-4) return v;
  d = Math.max(Math.sqrt(d), 1);
  const s = strafe * k / d, fw = forward * k / d, sy = Math.sin(yaw), cy = Math.cos(yaw);
  return v3(v.x + s * cy - fw * sy, v.y, v.z + fw * cy + s * sy);
}
function moveInput(p) { try { const m = p.inputInfo.getMovementVector(); return { strafe: m.x, forward: m.y }; } catch { return { strafe: 0, forward: 0 }; } }
// Bedrock (medido 2026-11-13): applyKnockback NÃO troca a velocidade. horizontal: nova = 0.455*v + 0.4*c;
// vertical: nova = min(0.5*v + 1.2*c, c). Inversa para o jogador andar exatamente d neste tick (gravidade do cliente desligada).
function setVelExact(p, d, v) {
  const cy = 0.5 * v.y + 0.2 * d.y >= 0 ? d.y : (d.y - 0.5 * v.y) / 1.2;
  setVel(p, v3((d.x - 0.455 * v.x) / 0.4, cy, (d.z - 0.455 * v.z) / 0.4));
}
// rayTraceBlocks: primeiro bloco no segmento [from, from + dir*max]. O maxDistance do getBlockFromRay não é a distância ao
// longo do raio (medido), então pede com folga e corta pela distância real do ponto de impacto.
const FACES = ["Down", "Up", "North", "South", "West", "East"];
const NORMALS = [v3(0, -1, 0), v3(0, 1, 0), v3(0, 0, -1), v3(0, 0, 1), v3(-1, 0, 0), v3(1, 0, 0)];
function rayBlock(dim, from, dir, max) {
  try {
    const hit = dim.getBlockFromRay(from, dir, { maxDistance: max * 1.75 + 4, includeLiquidBlocks: false, includePassableBlocks: false });
    if (!hit) return undefined;
    const b = hit.block.location, fi = Math.max(0, FACES.indexOf(String(hit.face)));
    const ax = fi < 2 ? "y" : fi < 4 ? "z" : "x";
    const plane = b[ax] + (fi === 1 || fi === 3 || fi === 5 ? 1 : 0);
    let point = v3(b.x + 0.5, b.y + 0.5, b.z + 0.5);
    if (Math.abs(dir[ax]) > 1e-6) { point = add(from, mul(dir, (plane - from[ax]) / dir[ax])); point[ax] = plane; }
    const d = dist(from, point);
    return d <= max ? { point, fi, normal: NORMALS[fi], block: v3(b.x, b.y, b.z), dist: d } : undefined;
  } catch { return undefined; }
}
function present(dim, b) { try { const k = dim.getBlock(b); return !k || (!k.isAir && !k.isLiquid); } catch { return true; } }
const sound = (dim, id, at, volume = 0.5, pitch = 1) => { try { dim.playSound(id, at, { volume, pitch }); } catch { } };
function setProp(p, st, key, val) {
  if (st.last[key] !== undefined && Math.abs(st.last[key] - val) < 0.003) return;
  try { p.setProperty(key, val); st.last[key] = val; } catch { }
}

// ---------------- teia de balanço (EntityWebRope, InteractionWebSwing, ModifierWebSwinging) ----------------
const ROPE = { speed: 12, gravity: 0.01, drag: 0.99, life: 6000, cooldown: 5, releaseMin: 10, k: 0.2 };
// InteractionWebSwing: recarga WEB_SWING de 5 ticks; uma corda nova desconecta a anterior.
// shootFrom: sai dos olhos na direção da mira, 12 b/t (getVelocityFactor), gravidade 0.01, arrasto 0.99.
function shootRope(p, st) {
  const now = system.currentTick;
  if ((st.swingCd ?? 0) > now) return;
  st.swingCd = now + ROPE.cooldown;
  dropRope(p, st);
  const eye = p.getHeadLocation();
  st.rope = { phase: "fly", pos: eye, vel: mul(p.getViewDirection(), ROPE.speed), ticks: 0, L: -1, target: -1, rappel: 0, tension: 1, attached: 0 };
  setProp(p, st, `${NS}:corda`, 1);
  sound(p.dimension, "random.bow", eye, 0.5, 1.7 + Math.random() * 0.3);
}
function dropRope(p, st) {
  if (!st.rope) return;
  st.rope = undefined;
  setProp(p, st, `${NS}:corda`, 0);
  if (st.swingGrav) { st.swingGrav = false; setGravity(p, st, true); }
}
// restrictMotion: L' = max(L - rappelTimer*altura, targetLength != -1 ? 0 : 1); se |d| > L', r = d/|d| * (|d| - L') * 0.2
function restrict(anchor, at, L) {
  const d = sub(anchor, at), dl = len(d);
  return dl > L ? mul(d, (dl - L) / dl * ROPE.k) : undefined;
}
function ropeTick(p, st, v, inp, sneak, onGround) {
  const r = st.rope, dim = p.dimension;
  r.ticks++;
  if (r.phase === "fly") {
    const step = len(r.vel), dir = norm(r.vel), hb = rayBlock(dim, r.pos, dir, step);
    if (hb) {
      r.phase = "attached"; r.anchor = add(hb.point, mul(hb.normal, 0.05)); r.block = hb.block;
      // comprimento até o TOPO da hitbox do jogador (minY + height)
      r.L = dist(r.anchor, add(p.location, v3(0, 1.8, 0)));
      sound(dim, "mob.slime.small", r.anchor, 0.6, 1.5);
    } else {
      r.pos = add(r.pos, r.vel); r.vel = mul(r.vel, ROPE.drag); r.vel.y -= ROPE.gravity;
      if (r.ticks > ROPE.life || !p.dimension.isChunkLoaded?.(r.pos)) { dropRope(p, st); return undefined; }
    }
    r.anchor = r.anchor ?? r.pos;
    return undefined;
  }
  r.attached++;
  if (r.ticks % 10 === 0 && r.block && !present(dim, r.block)) { dropRope(p, st); return undefined; }
  // rapel (ModifierWebSwinging): agachado, no ar, com a corda presa e (timer > 0 ou parado < 0.05) -> timer +1/8 por tick
  const speed = st.prevPos ? dist(st.prevPos, p.location) : 0;
  r.rappel = clamp(r.rappel + (sneak && !onGround && (r.rappel > 0 || speed < 0.05) ? 1 / 8 : -1 / 8), 0, 1);
  if (r.rappel >= 1) {
    // Fisk: roda do mouse muda targetLength 0.1/tick (mínimo 0.5). Aqui W sobe, S desce
    if (r.target === -1) r.target = r.L;
    const dir = inp.forward > 0.3 ? 1 : inp.forward < -0.3 ? -1 : 0;
    if (dir) r.target = Math.max(r.target - 0.1 * dir, 0.5);
  }
  if (r.target !== -1) {
    r.L += (r.target - r.L) / 10;
    if (onGround) { dropRope(p, st); return undefined; }
  }
  const top = add(p.location, v3(0, 1.8, 0));
  const Lp = Math.max(r.L - r.rappel * 1.8, r.target !== -1 ? 0 : 1);
  // tension -= (tension - min((dist+1)/L, 1)) / 4
  r.tension -= (r.tension - Math.min((dist(r.anchor, top) + 1) / Math.max(r.L, 0.1), 1)) / 4;
  if (onGround) {
    // no chão o jogador anda normalmente; a corda só puxa quando passa do comprimento (mesmo applyMotion)
    r.m = undefined;
    if (st.swingGrav) { st.swingGrav = false; setGravity(p, st, true); }
    const c = restrict(r.anchor, top, Lp);
    if (!c) return undefined;
    let gv = add(moveFlying(v, inp.strafe, inp.forward, Math.min(len(v), 2) / 12, yawOf(p)), c);
    const c2 = restrict(r.anchor, add(top, gv), Lp);
    if (c2) gv = add(gv, sub(c2, c));
    return { vel: add(gv, c) };
  }
  // no ar o script comanda o movimento todo (gravidade do cliente desligada; gravidade 0.08 e arrasto na conta)
  if (!st.swingGrav) { st.swingGrav = true; setGravity(p, st, false); }
  let m;
  if (st.jumpM) { m = st.jumpM; st.jumpM = undefined; }
  else if (!r.m) m = v;
  else { const pre = sub(v, r.lastR); m = v3(pre.x * 0.91, (pre.y - 0.08) * 0.98, pre.z * 0.91); }
  // EntityWebRope.applyMotion
  let moveR = v3(0, 0, 0);
  const rr = restrict(r.anchor, top, Lp);
  if (rr) {
    m = moveFlying(m, inp.strafe, inp.forward, Math.min(len(m), 2) / 12, yawOf(p)); // moveFlying(strafe, fwd, min(|v|,2)/12)
    moveR = rr;                                                   // moveEntity(r)
    m = add(m, rr);                                               // motion += r
    const r2 = restrict(r.anchor, add(top, m), Lp);
    if (r2) m = add(m, sub(r2, rr));                              // motion += r2 - r
    st.noFall = true;
  }
  // moveEntityWithHeading no ar: moveFlying(strafe*0.98, forward*0.98, 0.02 | 0.026 correndo)
  m = moveFlying(m, inp.strafe * 0.98, inp.forward * 0.98, p.isSprinting ? 0.026 : 0.02, yawOf(p));
  r.m = m; r.lastR = moveR;
  return { disp: add(moveR, m) };
}
// soltar: bater depois de 10 ticks. motion = motion*0.9 + (mx, my + clamp((corda.y - posY)*0.1, -1, 1), mz)
function releaseRope(p, st) {
  const r = st.rope;
  if (!r || r.phase !== "attached" || r.attached <= ROPE.releaseMin) return;
  const pv = p.getVelocity(), v = r.m ?? pv, onGround = p.isOnGround;
  const boost = v3(v.x * 1.9, v.y * 1.9 + clamp((r.anchor.y - p.location.y) * 0.1, -1, 1), v.z * 1.9);
  dropRope(p, st);
  if (onGround) setVel(p, boost); else setVelExact(p, boost, pv);
  sound(p.dimension, "item.trident.riptide_1", p.location, 0.25, 1.5 + Math.random() * 0.2);
}
world.afterEvents.itemStartUse.subscribe((ev) => {
  const p = ev.source, id = ev.itemStack?.typeId;
  if (id !== ATIRADOR && id !== SENSE) return;
  if (!suited(p)) { bar(p, "§cVista o traje completo do Homem-Aranha"); return; }
  const st = stateOf(p);
  if (id === SENSE) { st.slow = true; sound(p.dimension, "beacon.activate", p.location, 0.5, 1.8); bar(p, "§cSentido Aranha"); return; }
  // Shift + clique direito troca o modo (Shift + rolar o mouse também)
  if (btn(p, InputButton.Sneak) || p.isSneaking) { cycleMode(p, st, 1); return; }
  const m = MODES[modeOf(p, st)];
  // spider_man.js: web zip bloqueado planando; ligar o balanço ou um gadget desliga as asas
  if (st.glide) { if (m.key === "puxar") return; setGlide(p, st, false); }
  if (m.key === "balancar") {
    const prev = st.rope;
    shootRope(p, st);
    if (st.rope && st.rope !== prev) {
      // animação escolhida ao atirar; WEBSWING_SHOOT_LEFT/RIGHT (15 ticks) não existe separada aqui: o braço já aponta
      st.rope.anim = pickSwingAnim(st);
      setProp(p, st, `${NS}:corda`, st.rope.anim === ANIM.balanco_e ? 2 : 1);
      st.oneShot = undefined; st.dive = false;
    }
  }
  else if (m.key === "puxar") { doZip(p, st); if (st.rope?.pull) playOnce(st, ANIM.zip, 10, true); }
  else fireWeb(p, m.web);
});
world.afterEvents.itemStopUse.subscribe((ev) => {
  if (ev.itemStack?.typeId !== SENSE) return;
  const st = STATE.get(ev.source.id);
  if (st) st.slow = false;
});
world.afterEvents.playerSwingStart?.subscribe((ev) => {
  const p = ev.player;
  if (heldId(p) !== ATIRADOR || !STATE.get(p.id)?.rope || STATE.get(p.id).rope.pull) return;
  const st = stateOf(p), r = st.rope, onGround = p.isOnGround;
  // o quanto andou no último tick: a velocidade real (no ar o getVelocity é o deslocamento por tick). A posição guardada
  // no fim do tick não serve: o clique chega no mesmo tick e a distância dava ~0 (nunca saía acrobacia)
  const pv = p.getVelocity(), mv = r?.m && len(r.m) > len(pv) ? r.m : pv;
  const moved = len(mv), hs = Math.hypot(mv.x, mv.z);
  releaseRope(p, st);
  if (!st.rope && !onGround && moved > Math.SQRT2) releaseTrick(p, st, r, moved, hs);
});

// =====================================================================
// seletor de teias, gadgets, web zip e Sentido Aranha (restaurados da versão anterior, backup 2026-11-13)
// =====================================================================
const SENSE = `${NS}:sentido_aranha`;
const RAD = Math.PI / 180;
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const btn = (p, b) => { try { return p.inputInfo.getButtonState(b) === ButtonState.Pressed; } catch { return false; } };
const bar = (p, t) => { try { p.onScreenDisplay.setActionBar(t); } catch { } };
const particle = (dim, id, at) => { try { dim.spawnParticle(id, at); } catch { } };
const centerOf = (e) => { try { const h = e.getHeadLocation(); return v3(e.location.x, (e.location.y + h.y) / 2, e.location.z); } catch { return e.location; } };
// ---- animações do corpo (spider_man_base.js) ----
function playOnce(st, id, ticks, thenDive) { st.oneShot = { id, until: system.currentTick + Math.max(ticks, 2), thenDive }; }
function animFor(st, onGround) {
  const now = system.currentTick;
  if (st.oneShot) {
    if (now < st.oneShot.until) return st.oneShot.id;
    // SWING_DIVE: sorteia swing_dive / swing_dive2
    if (st.oneShot.thenDive && !onGround) { st.dive = true; st.diveAnim = Math.random() < 0.5 ? ANIM.mergulho : ANIM.mergulho2; }
    st.oneShot = undefined;
  }
  if (st.crawl) return st.crawl.side >= 2 ? ANIM.parede : ANIM.teto;
  if (st.glide) return ANIM.planar;
  const r = st.rope;
  if (r && r.pull && r.phase !== "fly") return ANIM.zip;
  // no chão com a teia: só os braços (no Fisk as pernas do balanço são multiplicadas pela velocidade)
  const chao = (a) => (a === ANIM.balanco_e ? ANIM.chao_e : a === ANIM.balanco_d ? ANIM.chao_d : ANIM.chao);
  const a = r?.anim ?? ANIM.balanco;
  if (r && !r.pull && r.phase === "attached") return r.rappel > 0.5 ? ANIM.rapel : onGround ? chao(a) : a;
  if (r && !r.pull && r.phase === "fly") return onGround ? chao(a) : a;
  if (onGround) st.dive = false;
  return st.dive ? (st.diveAnim ?? ANIM.mergulho) : ANIM.nada;
}
// InteractionWebSwing: d = renderYawOffset - rotationYaw; com chance 0.25 + min(|d|/40, 0.5) usa SWING_LEFT (d > 0) ou
// SWING_RIGHT (d < 0); senão SWING_DEFAULT (dois braços). Aqui d = giro recente da câmera.
function pickSwingAnim(st) {
  if (Math.random() < 0.25 + Math.min(Math.abs(st.turn ?? 0) / 40, 0.5)) {
    const left = (st.turn ?? 0) !== 0 ? st.turn > 0 : Math.random() < 0.5;
    return left ? ANIM.balanco_e : ANIM.balanco_d;
  }
  return ANIM.balanco;
}
// EntityWebRope.updateAll (soltar): se no ar e andou mais de sqrt(2) no último tick -> SWING_TRICK
// (roll / roll2 / roll5; se a animação era de um braço, 70% de chance de girar para o lado dele), duração
// 30 - min(distXZ + 0.5, 3) * 4 ticks, depois SWING_DIVE
function releaseTrick(p, st, r, moved, hs) {
  let trick = [ANIM.giro, ANIM.giro2, ANIM.giro3][Math.floor(Math.random() * 3)];
  if (r.anim !== ANIM.balanco && Math.random() > 0.3) trick = r.anim === ANIM.balanco_d ? ANIM.giro_d : ANIM.giro_e;
  const dur = Math.round(30 - Math.min(hs + 0.5, 3) * 4);
  st.tdur = dur;
  playOnce(st, trick, dur, true);
  st.dive = false;
}
const CFG = {
  zipRange: 48, zipCooldown: 20, fireGap: 5, leftLife: 120, leftMax: 40, slowRadius: 24,
  // web_shooters.json (equipment)
  web: {
    [`${NS}:teia_grudenta`]: { cd: 13, uses: 8, speed: 7.5, dmg: 0, kind: "sticky", life: 120 },
    [`${NS}:teia_impacto`]: { cd: 13, uses: 4, speed: 7.5, dmg: 5, kind: "impact" },
    [`${NS}:teias_rapidas`]: { cd: 30, uses: 1, speed: 7.5, dmg: 4, kind: "rapid", qty: 5 },
    [`${NS}:teia_ricochete`]: { cd: 13, uses: 4, speed: 6, dmg: 5, kind: "ricochet", bounces: 7 },
  },
};
// modos do atirador, na ordem do seletor (Shift + rolar o mouse / Shift + clique direito)
const MODES = [
  { key: "balancar", name: "Balançar" },
  { key: "puxar", name: "Puxar (Web Zip)" },
  { key: "web", web: `${NS}:teia_grudenta`, name: "Teia Grudenta" },
  { key: "web", web: `${NS}:teia_impacto`, name: "Teia de Impacto" },
  { key: "web", web: `${NS}:teias_rapidas`, name: "Teias Rápidas" },
  { key: "web", web: `${NS}:teia_ricochete`, name: "Teia Ricochete" },
];
const MODE_PROP = `${NS}:modo`;
function rayEntity(dim, from, dir, max, ignoreId) {
  try {
    for (const h of dim.getEntitiesFromRay(from, dir, { maxDistance: max })) {
      const e = h.entity;
      if (!e?.isValid || e.id === ignoreId || e.typeId === "minecraft:item" || e.typeId.startsWith(`${NS}:teia`) || e.typeId === "minecraft:xp_orb") continue;
      return { entity: e, dist: h.distance };
    }
  } catch { }
  return undefined;
}

// ---- teias (gadgets): projéteis simulados (AbstractEntityWeb: gravidade 0.02, arrasto 0.99, vida 120) ----
const SHOTS = [], TRAPS = [], LEFT = [];
const WEB_IDS = new Set();
function usesOf(st, id) { st.uses ??= {}; if (st.uses[id] === undefined) st.uses[id] = CFG.web[id].uses; return st.uses[id]; }
// Equipment: cada tiro gasta 1 uso; a recarga devolve 1 uso a cada `cd` ticks até encher
function webCooldownTick(st) {
  st.cool ??= {}; st.uses ??= {};
  for (const id in st.uses) {
    const W = CFG.web[id];
    if (st.uses[id] >= W.uses) { st.cool[id] = 0; continue; }
    st.cool[id] = (st.cool[id] || W.cd) - 1;
    if (st.cool[id] <= 0) { st.uses[id]++; st.cool[id] = st.uses[id] < W.uses ? W.cd : 0; }
  }
}
function fireWeb(p, id) {
  const st = stateOf(p), W = CFG.web[id], now = system.currentTick;
  if ((st.fireCd ?? 0) > now) return;
  if (usesOf(st, id) <= 0) { sound(p.dimension, "random.click", p.location, 0.4, 0.6); return; }
  st.uses[id]--;
  st.cool ??= {};
  if (!st.cool[id]) st.cool[id] = W.cd;
  const qty = W.qty ?? 1;
  st.fireCd = now + Math.max(CFG.fireGap, qty * 2 + 1);
  st.hudKey = "";
  for (let i = 0; i < qty; i++) system.runTimeout(() => {
    if (!p.isValid) return;
    const t = system.currentTick;
    // IWebGadget.getShootSide: atirar de novo em menos de 8 ticks troca de mão
    const side = t - (st.lastShot ?? -99) < 8 ? 1 - (st.lastSide ?? 0) : 0;
    st.lastSide = side; st.lastShot = t;
    // AbstractEntityWeb.shootFrom: nasce a 0.8 da altura - 0.1, 0.17 para o lado; desvio de ±stray*4°
    const rot = p.getRotation(), L = p.location, yr = rot.y * RAD, sx = side === 0 ? 0.17 : -0.17;
    const pos = v3(L.x - Math.cos(yr) * sx, L.y + 1.8 * 0.8 - 0.1, L.z - Math.sin(yr) * sx);
    const stray = (W.kind === "rapid" ? 0.75 : 0.25) * 8;
    const yaw = (rot.y + (0.5 - Math.random()) * stray) * RAD, pitch = (rot.x + (0.5 - Math.random()) * stray) * RAD;
    const d = v3(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const s = { owner: p, dim: p.dimension, pos, vel: mul(d, W.speed), W, life: 120, age: 0, bounces: W.bounces ?? 0 };
    try { s.ent = s.dim.spawnEntity(`${NS}:teia_voo${W.kind === "sticky" ? "" : "_p"}`, s.pos); WEB_IDS.add(s.ent.id); } catch { }
    SHOTS.push(s);
    sound(p.dimension, "random.bow", p.location, 0.4, 1.9 + Math.random() * 0.2);
    playOnce(st, side === 0 ? ANIM.atirar : ANIM.atirar_e, 7, false); // WEBSHOOTER_SHOOT_RIGHT / LEFT
  }, i * 2);
}
// HIT_COOLDOWN 0 e DAMAGE_DROPOFF: dano *= 1 - dropoff * resistência/20
const LAST_HIT = new Map();
function webDamage(e, p, dmg, dropoff) {
  const now = system.currentTick, last = LAST_HIT.get(e.id);
  const resist = last === undefined ? 0 : Math.max(0, 20 - (now - last));
  dmg *= 1 - dropoff * (resist / 20);
  LAST_HIT.set(e.id, now);
  if (LAST_HIT.size > 200) LAST_HIT.clear();
  let ok = false;
  try { ok = e.applyDamage(dmg, { cause: EntityDamageCause.projectile, damagingEntity: p }); } catch { }
  if (!ok) try { ok = e.applyDamage(dmg, { cause: EntityDamageCause.entityAttack, damagingEntity: p }); } catch { }
  if (!ok) {
    try {
      const h = e.getComponent("minecraft:health");
      if (h && h.currentValue > 0) { const left = h.currentValue - dmg; if (left <= 0) e.kill(); else h.setCurrentValue(left); ok = true; }
    } catch { }
  }
  return ok;
}
function hitEntity(s, e, at) {
  const W = s.W, p = s.owner;
  if (W.kind === "sticky") { stickToMob(s, e, at); return; }
  // calculateDamage: dano * min(velocidade / fator / 0.96, 1)
  const k = Math.min(len(s.vel) / W.speed / 0.96, 1);
  webDamage(e, p, W.dmg * k, W.kind === "rapid" ? 0.2 : 0.4);
  const kb = W.kind === "rapid" ? 0.2 : 0.4, d = norm(s.vel);
  try { e.applyKnockback({ x: d.x * kb, z: d.z * kb }, 0.15); } catch { }
  particle(s.dim, `${NS}:respingo`, centerOf(e));
}
// EntityStickyWeb no mob: gruda no ponto atingido e gira junto; nas pernas (< 0.5) deixa lento (webSlowness)
function stickToMob(s, e, at) {
  const L = e.location, yaw = (e.getRotation?.().y ?? 0) * RAD;
  let h = 1.8; try { h = e.getHeadLocation().y - L.y + 0.2; } catch { }
  let dx = at.x - L.x, dz = at.z - L.z, dl = Math.hypot(dx, dz);
  if (dl < 1e-3) { dx = -s.vel.x; dz = -s.vel.z; dl = Math.hypot(dx, dz) || 1; }
  dx /= dl; dz /= dl;
  const lx = dx * Math.cos(yaw) + dz * Math.sin(yaw), lz = -dx * Math.sin(yaw) + dz * Math.cos(yaw);
  const y = clamp(at.y - L.y, 0, Math.max(h - 0.4, 0));
  const web = spawnFlat(s.dim, `${NS}:teia_chao`, at, Math.abs(dx) > Math.abs(dz) ? v3(Math.sign(dx), 0, 0) : v3(0, 0, Math.sign(dz)));
  if (web) WEB_IDS.add(web.id);
  TRAPS.push({ entity: e, web, dim: s.dim, lx, lz, y, low: y < 0.5, until: system.currentTick + s.W.life - s.age });
  sound(s.dim, "mob.slime.small", at, 0.6, 0.8);
}
function stickToBlock(s, hb) {
  const web = spawnFlat(s.dim, `${NS}:teia_chao`, add(hb.point, mul(hb.normal, 0.03)), hb.normal);
  if (web) WEB_IDS.add(web.id);
  TRAPS.push({ web, dim: s.dim, until: system.currentTick + s.W.life - s.age });
  sound(s.dim, "mob.slime.small", hb.point, 0.6, 0.8);
}
function spawnFlat(dim, type, at, normal) {
  const n = normal ?? v3(0, 1, 0);
  const suf = Math.abs(n.y) > 0.5 ? "" : Math.abs(n.z) > 0.5 ? "_z" : "_x";
  let web;
  try { web = dim.spawnEntity(type + suf, at); } catch { return undefined; }
  try { web.setRotation({ x: 0, y: 0 }); } catch { }
  return web;
}
function leaveWeb(dim, at, normal, type = `${NS}:teia_bola`, life = CFG.leftLife) {
  const web = spawnFlat(dim, type, add(at, mul(normal, 0.03)), normal);
  if (!web) return;
  WEB_IDS.add(web.id);
  LEFT.push({ web, until: system.currentTick + life });
  if (LEFT.length > CFG.leftMax) { const o = LEFT.shift(); WEB_IDS.delete(o.web.id); try { o.web.remove(); } catch { } }
}
function leftTick() {
  const now = system.currentTick;
  for (let i = LEFT.length - 1; i >= 0; i--) {
    if (now < LEFT[i].until) continue;
    WEB_IDS.delete(LEFT[i].web.id); try { LEFT[i].web.remove(); } catch { }
    LEFT.splice(i, 1);
  }
}
function sweepWebs() {
  for (const dimId of ["overworld", "nether", "the_end"]) {
    let dim; try { dim = world.getDimension(dimId); } catch { continue; }
    let list = []; try { list = dim.getEntities({ families: [`${NS}_teia`] }); } catch { }
    for (const w of list) if (!WEB_IDS.has(w.id)) { try { w.remove(); } catch { } }
  }
}
const WEB_SLOWED = new Map();
function webSlowTick(counts) {
  for (const [id, e] of WEB_SLOWED) {
    if (counts.has(id)) continue;
    try { e.getComponent("minecraft:movement")?.resetToDefaultValue(); } catch { }
    WEB_SLOWED.delete(id);
  }
  for (const [id, { e, n }] of counts) {
    // 1 teia: 3% da velocidade (quase parado); 2 ou mais: imóvel. Pulo e empurrões também são segurados.
    const k = n >= 2 ? 0 : 0.03;
    try { const m = e.getComponent("minecraft:movement"); if (m) m.setCurrentValue(m.defaultValue * k); } catch { }
    try { e.addEffect("slowness", 10, { amplifier: 255, showParticles: false }); } catch { }
    try {
      const v = e.getVelocity();
      if (Math.abs(v.x) + Math.abs(v.z) > 0.01 || v.y > 0.01) { e.clearVelocity(); e.applyImpulse(v3(v.x * k, Math.min(v.y, 0), v.z * k)); }
    } catch { }
    WEB_SLOWED.set(id, e);
  }
}
function shotsTick() {
  for (let i = SHOTS.length - 1; i >= 0; i--) {
    const s = SHOTS[i];
    s.age++;
    let done = --s.life <= 0 || !s.owner.isValid;
    if (!done) {
      const step = len(s.vel), dir = norm(s.vel);
      const hb = rayBlock(s.dim, s.pos, dir, step);
      const he = rayEntity(s.dim, s.pos, dir, hb ? hb.dist : step, s.owner.id);
      try { if (s.ent?.isValid) s.ent.teleport(s.pos, { rotation: { x: 0, y: Math.atan2(-dir.x, dir.z) / RAD } }); } catch { }
      if (he) { hitEntity(s, he.entity, add(s.pos, mul(dir, he.dist))); done = true; }
      else if (hb) {
        if (s.W.kind === "ricochet" && s.bounces > 0) {
          s.bounces--;
          const n = hb.normal, vn = dot(s.vel, n);
          s.vel = mul(sub(s.vel, mul(n, 2 * vn)), 0.6);
          s.pos = add(hb.point, mul(n, 0.05));
          sound(s.dim, "mob.slime.small", hb.point, 0.5, 1.8);
        } else {
          if (s.W.kind === "sticky") stickToBlock(s, hb);
          else { particle(s.dim, `${NS}:respingo`, hb.point); leaveWeb(s.dim, hb.point, hb.normal, `${NS}:teia_bola`, Math.max(s.life, 1)); }
          done = true;
        }
      } else { s.pos = add(s.pos, s.vel); s.vel = mul(s.vel, 0.99); s.vel.y -= 0.02; }
    }
    if (done) { if (s.ent) { WEB_IDS.delete(s.ent.id); try { s.ent.remove(); } catch { } } SHOTS.splice(i, 1); }
  }
  const now = system.currentTick, counts = new Map();
  for (let i = TRAPS.length - 1; i >= 0; i--) {
    const t = TRAPS[i];
    if (!(now < t.until && (!t.entity || t.entity.isValid))) {
      try { if (t.web?.isValid) { WEB_IDS.delete(t.web.id); t.web.remove(); } } catch { }
      TRAPS.splice(i, 1); continue;
    }
    if (!t.entity) continue;
    const e = t.entity, L = e.location, yaw = (e.getRotation?.().y ?? 0) * RAD;
    const wx = t.lx * Math.cos(yaw) - t.lz * Math.sin(yaw), wz = t.lx * Math.sin(yaw) + t.lz * Math.cos(yaw);
    try { t.web?.teleport(v3(L.x + wx * 0.4, L.y + t.y, L.z + wz * 0.4)); } catch { }
    // pedido do usuário (2026-11-14): grudado em qualquer altura, o mob fica preso (no Fisk só as pernas deixavam lento)
    const c = counts.get(e.id); counts.set(e.id, { e, n: (c?.n ?? 0) + 1 });
  }
  webSlowTick(counts);
}

// ---- base da corda (RenderWebRope.renderBase) e corda solta: só visual, em volta do balanço aprovado ----
function ropeVisualTick(p, st) {
  const r = st.rope;
  if (r && r.phase === "attached" && !st.ropeBase) {
    // normal da face: eixo dominante entre o centro do bloco e a âncora (âncora = ponto + normal*0.05)
    const c = add(r.block ?? r.anchor, v3(0.5, 0.5, 0.5)), d = sub(r.anchor, c);
    const ax = Math.abs(d.x) >= Math.abs(d.y) && Math.abs(d.x) >= Math.abs(d.z) ? "x" : Math.abs(d.y) >= Math.abs(d.z) ? "y" : "z";
    const n = v3(0, 0, 0); n[ax] = Math.sign(d[ax]) || 1;
    const web = spawnFlat(p.dimension, `${NS}:teia_ancora`, add(r.anchor, mul(n, -0.02)), n);
    if (web) { WEB_IDS.add(web.id); st.ropeBase = { web, point: r.anchor, normal: n, rope: r }; }
  }
  if (st.ropeBase && st.ropeBase.rope !== r) {
    // corda solta: a base esmaece em 60 ticks (ticksDetached) e a corda cai em fiapos
    const b = st.ropeBase; st.ropeBase = undefined;
    WEB_IDS.delete(b.web.id); try { b.web.remove(); } catch { }
    leaveWeb(p.dimension, b.point, b.normal, `${NS}:teia_solta`, 60);
    const a = p.getHeadLocation(), n = Math.min(16, Math.max(4, Math.round(dist(a, b.point) / 0.6)));
    for (let k = 1; k < n; k++) particle(p.dimension, `${NS}:fiapo`, add(a, mul(sub(b.point, a), k / n)));
  }
}

// ---- web zip (KeyPressWebZip / EntityWebRope isPullWeb): alcance 48, recarga 20 ----
function doZip(p, st) {
  const now = system.currentTick;
  if ((st.zipCd ?? 0) > now) return;
  st.zipCd = now + CFG.zipCooldown;
  const eye = p.getHeadLocation(), dir = p.getViewDirection();
  const hb = rayBlock(p.dimension, eye, dir, CFG.zipRange);
  const he = rayEntity(p.dimension, eye, dir, hb ? hb.dist : CFG.zipRange, p.id);
  dropRope(p, st);
  const r = { pull: true, ticks: 0, pullTicks: 0, tension: 1 };
  if (he) { r.phase = "hooked"; r.hooked = he.entity; r.anchor = centerOf(he.entity); }
  else if (hb) { r.phase = "attached"; r.anchor = add(hb.point, mul(hb.normal, 0.05)); r.block = hb.block; }
  else { bar(p, "§7Web Zip: nada ao alcance (48 blocos)"); return; }
  st.rope = r;
  setProp(p, st, `${NS}:corda`, 1);
  sound(p.dimension, "item.trident.throw", eye, 0.5, 1.8 + Math.random() * 0.3);
}
// bloco: 5 ticks de vel + dir*0.4 + (0, 0.15, 0)
function zipBlockTick(p, st, v) {
  const r = st.rope;
  r.pullTicks++;
  const zv = r.zv ?? v;
  if (r.pullTicks > 5) { dropRope(p, st); return v3(zv.x * 0.91, (zv.y - 0.08) * 0.98, zv.z * 0.91); }
  const d = norm(sub(r.anchor, p.getHeadLocation()));
  st.noFall = true;
  const base = r.pullTicks === 1 ? v : v3(zv.x * 0.91, (zv.y - 0.08) * 0.98, zv.z * 0.91);
  r.zv = v3(base.x + d.x * 0.4, base.y + d.y * 0.4 + 0.15, base.z + d.z * 0.4);
  return r.zv;
}
// mob: 10 ticks de vel + dir*0.5; colisão = dano (|v|*3 - 1 + 3) * IMPACT_DAMAGE 1.5
function zipEntityTick(p, st, v) {
  const r = st.rope, e = r.hooked;
  if (!e?.isValid) { dropRope(p, st); return v; }
  r.pullTicks++;
  r.anchor = centerOf(e);
  if (r.pullTicks > 10) { dropRope(p, st); return v; }
  const me = centerOf(p);
  if (r.pullTicks > 1 && r.zv) v = v3(r.zv.x * 0.91, (r.zv.y - 0.08) * 0.98, r.zv.z * 0.91);
  v = add(v, mul(norm(sub(r.anchor, me)), 0.5));
  r.zv = v;
  st.noFall = true;
  if (dist(me, r.anchor) <= Math.max(1.4, len(v) + 0.3)) {
    let dmg = len(v) * 3 - 1;
    if (dmg > 0) {
      dmg = (dmg + 3) * 1.5;
      try { e.applyDamage(dmg, { cause: EntityDamageCause.entityAttack, damagingEntity: p }); } catch { }
      try { e.applyImpulse(v3(v.x * 0.75, v.y * 0.75 + 0.1, v.z * 0.75)); } catch { try { e.applyKnockback({ x: v.x * 0.75, z: v.z * 0.75 }, 0.3); } catch { } }
      sound(p.dimension, "mob.irongolem.hit", r.anchor, 0.8, 1.1);
      v = mul(v, 1 - 0.75 / 2);
    }
    dropRope(p, st);
  }
  return v;
}

// ---- HUD e seletor (HudElementItemModeDial do Fisk: ícone + munição sob a mira) ----
function modeOf(p, st) {
  if (st.mode === undefined) { let m = 0; try { m = p.getDynamicProperty(MODE_PROP) ?? 0; } catch { } st.mode = clamp(Math.floor(m), 0, MODES.length - 1); }
  return st.mode;
}
function clearHud(p, st) { if (st.hudKey) { try { p.onScreenDisplay.clearTitle(); } catch { } st.hudKey = ""; } }
const WHEEL_MARK = "§l§o§r", AMMO_MARK = "§o§l§r", WHEEL_OPEN = (MODES.length - 1) * 8 + 1;
function shooterHud(p, st, held) {
  const now = system.currentTick;
  if (held !== ATIRADOR) { st.wheel = undefined; clearHud(p, st); return; }
  if (st.wheel) { wheelTick(p, st, now); return; }
  const mi = modeOf(p, st), m = MODES[mi];
  let empty = false;
  if (m.web) empty = usesOf(st, m.web) <= 0;
  else if (m.key === "puxar") empty = (st.zipCd ?? 0) > now;
  const n = mi + (empty ? 6 : 0), key = `${AMMO_MARK}§${Math.floor(n / 10)}§${n % 10}`;
  if (key === st.hudKey && now - (st.hudAt ?? 0) < 20) return;
  st.hudKey = key; st.hudAt = now;
  try { p.onScreenDisplay.setTitle(key, { subtitle: " ", fadeInDuration: 0, stayDuration: 30, fadeOutDuration: 0 }); } catch { }
}
function cycleMode(p, st, dir) {
  const n = MODES.length, i = (modeOf(p, st) + dir + n) % n;
  st.mode = i;
  try { p.setDynamicProperty(MODE_PROP, i); } catch { }
  const now = system.currentTick;
  if (!st.wheel) st.wheel = { scroll: (i - dir + n) % n, fade: 0, frame: -1, sent: 0 };
  st.wheel.target = i; st.wheel.until = now + 30;
  st.hudKey = "";
  wheelTick(p, st, now);
  sound(p.dimension, "random.click", p.location, 0.4, 0.95 + Math.random() * 0.1);
}
function wheelTick(p, st, now) {
  const w = st.wheel;
  if (w.tick === now) return;
  w.tick = now;
  const show = (frame, stay) => {
    w.frame = frame; w.sent = now;
    try { p.onScreenDisplay.setTitle(`${WHEEL_MARK}§${Math.floor(frame / 10)}§${frame % 10}`, { subtitle: " ", fadeInDuration: 0, stayDuration: stay, fadeOutDuration: 0 }); } catch { }
  };
  if (now >= w.until) { st.wheel = undefined; st.hudKey = ""; shooterHud(p, st, ATIRADOR); return; }
  w.fade = Math.min(1, w.fade + 0.5);
  w.scroll -= (w.scroll - w.target) / 4;
  if (Math.abs(w.scroll - w.target) < 1 / 16) w.scroll = w.target;
  const frame = w.fade < 1 ? WHEEL_OPEN + clamp(Math.round(w.scroll), 0, MODES.length - 1) : clamp(Math.round(w.scroll * 8), 0, WHEEL_OPEN - 1);
  if (frame !== w.frame || now - w.sent >= 10) show(frame, 20);
}
// Shift + rolar o mouse com o atirador na mão: devolve o slot da hotbar e troca o modo
function scrollSelect(p, st, held, sneak) {
  let slot; try { slot = p.selectedSlotIndex; } catch { return held; }
  if (st.prevSlot !== undefined && slot !== st.prevSlot && st.prevHeld === ATIRADOR && sneak) {
    let delta = slot - st.prevSlot;
    if (delta > 4) delta -= 9; else if (delta < -4) delta += 9;
    try { p.selectedSlotIndex = st.prevSlot; } catch { }
    cycleMode(p, st, delta > 0 ? 1 : -1);
    return ATIRADOR;
  }
  st.prevSlot = slot; st.prevHeld = held;
  return held;
}
// ---- Sentido Aranha (câmera lenta aproximada): projéteis perto ficam 4x mais lentos, mobs ficam lentos ----
const SLOWED = new Set();
function senseTick(p, st, now) {
  if (!st.slow || now % 2) return;
  try {
    for (const e of p.dimension.getEntities({ location: p.location, maxDistance: CFG.slowRadius, excludeTypes: ["minecraft:item", "minecraft:player"], excludeFamilies: [`${NS}_teia`] })) {
      if (/arrow|fireball|trident|snowball|potion/.test(e.typeId)) {
        if (!SLOWED.has(e.id)) { SLOWED.add(e.id); try { const ev = e.getVelocity(); e.clearVelocity(); e.applyImpulse(mul(ev, 0.25)); } catch { } }
      } else try { e.addEffect("slowness", 4, { amplifier: 5, showParticles: false }); } catch { }
    }
  } catch { }
}

// ---- asas de teia (web_wings.json: gliding speed 1.3, lift 1.5, gravity 1.25, stall 1.0; colisão: blocos e
// entidades param o voo e dão dano, knockback 0.75). Ativa: pulo no ar (Fisk: tecla 5, só no ar e fora d'água).
const GLIDE = { speed: 1.3, lift: 1.5, gravity: 1.25, stall: 1.0, knockback: 0.75 };
function setGlide(p, st, on) {
  if (!!st.glide === on) return;
  st.glide = on; st.glideCmd = undefined;
  setProp(p, st, `${NS}:asas`, on ? 1 : 0);
  if (on) { dropRope(p, st); setGravity(p, st, false); sound(p.dimension, "mob.bat.takeoff", p.location, 0.5, 1.4); } // web_wings_open
  else { if (!st.rope) setGravity(p, st, true); sound(p.dimension, "armor.equip_leather", p.location, 0.5, 1.2); }   // web_wings_close
}
// ModifierGliding.shouldDisable: voo do criativo, no chão, agachado, montado ou na água (não é motorizado)
const glideOff = (p, onGround, sneak) => p.isFlying || onGround || sneak || !!p.getComponent?.("minecraft:riding")?.entityRidingOn || p.isInWater;
// ModifierGliding.moveEntityWithHeading (não motorizado) + SHHelper.doFlightCollision
function glideTick(p, st, v) {
  // colisão com bloco no movimento anterior: andou bem menos na horizontal do que o comandado
  const c = st.glideCmd;
  if (c) {
    const want = Math.hypot(c.d.x, c.d.z), got = Math.hypot(v.x, v.z);
    if (want > 0.05 && got < want * 0.5) {
      const dmg = (c.hv - len(v)) * 10 - 3; // (velocidade horizontal antes - |motion| depois) * 10 - 3
      if (dmg > 0) {
        sound(p.dimension, dmg > 4 ? "damage.fallbig" : "damage.fallsmall", p.location, 1, 1);
        try { p.applyDamage(dmg, { cause: EntityDamageCause.flyIntoWall }); } catch { }
        setGlide(p, st, false);
        return undefined;
      }
    }
  }
  const look = p.getViewDirection(), pitch = p.getRotation().x * RAD, cs = Math.cos(pitch);
  let m = v3(v.x, v.y, v.z);
  let { speed, lift, gravity: grav } = GLIDE;
  const hv = Math.hypot(m.x, m.z);
  if (GLIDE.stall > 0) {
    const s = Math.min(hv / 2, 1);
    lift *= 1 - (1 - s) * GLIDE.stall;
    grav *= GLIDE.stall * (1 - s) + 1;
  }
  if (m.y > -0.5 * grav) st.noFall = true;
  m.y -= 0.08 - cs * cs * (0.08 - 0.02 * grav);
  if (cs > 0) {
    if (m.y < 0) { const y = m.y * -0.1 * cs; m.y += y * cs; m.x += look.x * y; m.z += look.z * y; }
    if (pitch < 0) { const y = hv * Math.sin(pitch) * 0.04 * lift; m.y -= y * 3.2; m.x += look.x * y / cs * speed; m.z += look.z * y / cs * speed; }
    m.x += (look.x / cs * hv - m.x) * 0.1 * speed;
    m.z += (look.z / cs * hv - m.z) * 0.1 * speed;
  }
  m = v3(m.x * 0.99, m.y * 0.98, m.z * 0.99);
  // entidades: dano = |motion|*5 - 2 (x IMPACT_DAMAGE 1.5), empurra com motion*0.75 (+0.1 Y) e para o voo
  const dmg = len(m) * 5 - 2;
  if (dmg > 0) {
    let hit = false;
    try {
      for (const e of p.dimension.getEntities({ location: add(p.location, v3(0, 0.9, 0)), maxDistance: 1.3, excludeTypes: ["minecraft:item", "minecraft:xp_orb"], excludeFamilies: [`${NS}_teia`, "inanimate"] })) {
        if (e.id === p.id) continue;
        let ok = false; try { ok = e.applyDamage(dmg * 1.5, { cause: EntityDamageCause.entityAttack, damagingEntity: p }); } catch { }
        if (ok) { try { e.applyImpulse(v3(m.x * GLIDE.knockback, m.y * GLIDE.knockback + 0.1, m.z * GLIDE.knockback)); } catch { try { e.applyKnockback({ x: m.x * GLIDE.knockback, z: m.z * GLIDE.knockback }, 0.3); } catch { } } hit = true; }
      }
    } catch { }
    if (hit) { st.noFall = true; setGlide(p, st, false); return undefined; }
  }
  st.glideCmd = { d: m, hv };
  return m;
}

// ---- escalada no teto (ModifierWallCrawling / WallCrawling, Fisk 2.4.0: só o teto) ----
// gruda: agachado, sem rapel, raio de 3 blocos do olhar acerta a face de BAIXO de um bloco, cabeça encostada no teto
// (isCollidedVertically) e fora do chão -> motion = 0. Solta: pulo, ou timer >= 1 (10 ticks) e perdeu o contato.
function solidAt(dim, at) {
  try { const b = dim.getBlock(v3(Math.floor(at.x), Math.floor(at.y), Math.floor(at.z))); return !!b && !b.isAir && !b.isLiquid && b.isSolid !== false; } catch { return false; }
}
// cabeça encostada no teto: bloco sólido logo acima do topo da hitbox (1.8)
const headOnCeiling = (p) => { const L = p.location; return [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3], [0, 0]].some(([dx, dz]) => solidAt(p.dimension, v3(L.x + dx, L.y + 1.8 + 0.05, L.z + dz))); };
// parede (faces 2..5 do WallCrawling): encostado na face `side` do bloco = algum bloco sólido logo além da hitbox
// (0.3 + 0.05) no sentido contrário à normal, nos pés, na cintura ou na cabeça
function onWall(p, side) {
  const n = NORMALS[side], L = p.location, r = 0.35;
  return [0.1, 0.9, 1.7].some((h) => [-0.25, 0, 0.25].some((t) =>
    solidAt(p.dimension, v3(L.x - n.x * r + n.z * t, L.y + h, L.z - n.z * r + n.x * t))));
}
// gruda na parede (o Fisk 2.4.0 tem a física das paredes pronta, mas só ativa o teto; aqui a ativação é a do
// addon): andando para a frente contra uma parede de pelo menos 2 blocos, olhando para ela
function wallAhead(p) {
  const yaw = yawOf(p), dir = v3(-Math.sin(yaw), 0, Math.cos(yaw)), L = p.location;
  for (const h of [1.3, 0.5]) {
    const hb = rayBlock(p.dimension, v3(L.x, L.y + h, L.z), dir, 0.75);
    if (!hb || hb.fi < 2 || hb.dist > 0.6) return undefined;
    if (hb.normal.x * dir.x + hb.normal.z * dir.z > -0.5) return undefined;
    if (h === 0.5) return hb.fi;
  }
  return undefined;
}
function startCrawl(p, st, side = 0) {
  st.crawl = { timer: 0, first: true, side };
  setGravity(p, st, false);
  setVelExact(p, v3(0, 0, 0), p.getVelocity());
  sound(p.dimension, "mob.spider.step", p.location, 0.6, 1.2); // MOUNT
}
function stopCrawl(p, st) {
  if (!st.crawl) return;
  st.crawl = undefined;
  if (!st.rope && !st.glide) setGravity(p, st, true);
  sound(p.dimension, "mob.spider.step", p.location, 0.4, 0.9); // DISMOUNT
}
// moveEntityWithHeading (side 0)
function crawlTick(p, st, v, inp, sneak) {
  const c = st.crawl;
  if (c.side >= 2) return wallTick(p, st, v, inp, sneak);
  if (c.timer < 1) c.timer += 0.1;
  const touching = headOnCeiling(p);
  if (c.timer >= 1 && !touching) { stopCrawl(p, st); return undefined; }
  // atrito: 0.91 * escorregamento do bloco acima da cabeça quando encostado (0.6 normal, gelo 0.98)
  let slip = 0.6;
  try { const L = p.location, b = p.dimension.getBlock(v3(Math.floor(L.x), Math.floor(L.y + 1.8) + 1, Math.floor(L.z))); if (/ice/.test(b?.typeId ?? "")) slip = 0.98; } catch { }
  const f9 = touching ? 0.91 * slip : 0.91;
  const speed = touching ? (p.isSprinting ? 0.13 : 0.1) * (0.16277136 / (f9 * f9 * f9)) : 0.02;
  // motion no começo do tick = movimento real do tick anterior + puxão para o teto (0.08) e arrasto (0.98 Y, f9 X/Z)
  let m = c.first ? v3(0, 0, 0) : v3(v.x * f9, (v.y + 0.08) * 0.98, v.z * f9);
  c.first = false;
  const k = sneak ? 0.3 : 1; // agachado: moveStrafing/moveForward * 0.3
  m = moveFlying(m, -inp.strafe * 0.98 * k, inp.forward * 0.98 * k, speed / 1.5, yawOf(p));
  st.noFall = true;
  return v3(m.x, Math.max(m.y, 0), m.z); // moveEntity (side 0): não se afasta do teto (y < 0 -> 0)
}
// moveEntityWithHeading (sides 2..5): sem gravidade; W anda para onde olha (olhar para cima sobe:
// motY -= sin(clamp(pitch*1.5, ±90)) * forward * 1.5, horizontal * cos); puxão de 0.08 contra a parede;
// arrasto f9 em X/Y/Z; moveEntity não deixa se afastar da parede
function wallTick(p, st, v, inp, sneak) {
  const c = st.crawl, n = NORMALS[c.side];
  if (c.timer < 1) c.timer += 0.1;
  const touching = onWall(p, c.side);
  if (c.timer >= 1 && !touching) {
    // passou do topo da parede: dá o impulso para subir na beirada (o Fisk só solta)
    const climbing = v.y > 0.02;
    stopCrawl(p, st);
    if (climbing) setVel(p, v3(-n.x * 0.25, 0.45, -n.z * 0.25));
    return undefined;
  }
  // no chão e puxando para trás: solta da parede
  if (p.isOnGround && inp.forward < -0.1) { stopCrawl(p, st); return undefined; }
  const f9 = touching ? 0.91 * 0.6 : 0.91;
  const speed = touching ? (p.isSprinting ? 0.13 : 0.1) * (0.16277136 / (f9 * f9 * f9)) : 0.02;
  let m = c.first ? v3(0, 0, 0) : v3((v.x - 0.08 * n.x) * f9, v.y * f9, (v.z - 0.08 * n.z) * f9);
  c.first = false;
  const k = sneak ? 0.3 : 1;
  let s = inp.strafe * 0.98 * k, fw = inp.forward * 0.98 * k, d = s * s + fw * fw;
  if (d >= 1e-4) {
    d = Math.max(Math.sqrt(d), 1); s *= speed / d; fw *= speed / d;
    const yaw = yawOf(p), pitch = Math.max(-90, Math.min(90, p.getRotation().x * 1.5)) * Math.PI / 180;
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    m = v3(m.x + s * cy - fw * sy * cp, m.y - sp * fw * 1.5, m.z + fw * cy * cp + s * sy);
  }
  // moveEntity: o componente que afasta da parede é zerado
  if (m.x * n.x > 0) m.x = 0;
  if (m.z * n.z > 0) m.z = 0;
  st.noFall = true;
  return m;
}

// ---------------- tick ----------------
function tickPlayer(p) {
  const st = stateOf(p);
  const on = suited(p);
  // corrida: velocidade base x1.45 só enquanto corre (o Bedrock ainda aplica o +30% da corrida por cima)
  const sprint = on && p.isSprinting;
  if (sprint !== st.sprintSet) {
    try { const m = p.getComponent("minecraft:movement"); sprint ? m.setCurrentValue(m.defaultValue * ATTR.sprint) : m.resetToDefaultValue(); } catch { }
    st.sprintSet = sprint;
  }
  // sem o traje ou sem o atirador na mão a corda some (Fisk: WEB_SWINGING só com a mão vazia)
  if (st.rope && (!on || heldId(p) !== ATIRADOR)) dropRope(p, st);
  if (!on && st.glide) setGlide(p, st, false);
  if (!on && st.crawl) stopCrawl(p, st);
  if (!on) { st.jumpFix = []; st.slow = false; st.oneShot = undefined; st.dive = false; if (st.last[`${NS}:anim`]) setProp(p, st, `${NS}:anim`, 0); clearHud(p, st); ropeVisualTick(p, st); st.prevGround = p.isOnGround; st.prevPos = p.location; return; }

  const onGround = p.isOnGround, v = p.getVelocity();
  const sneak = (() => { try { return p.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed; } catch { return p.isSneaking; } })();
  st.noFall = false;
  // seletor (Shift + rolar o mouse), HUD do atirador e Sentido Aranha
  const held = scrollSelect(p, st, heldId(p), sneak);
  shooterHud(p, st, held);
  if (st.slow && held !== SENSE) st.slow = false;
  senseTick(p, st, system.currentTick);
  // pulo: no Java o tick do pulo já anda 0.42 + 0.375. O cliente do Bedrock andou só o pulo normal nesse tick, então
  // no tick seguinte o jogador recebe o que andaria no Java (d1) mais o 0.375 que faltou, e no outro tick volta à
  // sequência do Java (d2); depois disso a física do cliente segue igual (v = (v - 0.08) * 0.98).
  const swinging = st.rope?.phase === "attached" && !st.rope.pull;
  if (st.jumpFix.length && !swinging) setVel(p, v3(v.x, st.jumpFix.shift(), v.z));
  else if (st.prevGround && !onGround && v.y > 0.25) {
    const d0 = v.y + ATTR.jumpExtra, d1 = (d0 - 0.08) * 0.98, d2 = (d1 - 0.08) * 0.98;
    if (swinging) st.jumpM = v3(v.x, d1 + ATTR.jumpExtra, v.z); // o balanço assume o movimento a partir daqui
    else { setVel(p, v3(v.x, d1 + ATTR.jumpExtra, v.z)); st.jumpFix = [d2]; }
  }
  if (swinging) st.jumpFix = [];

  // corda
  // asas de teia: pulo no ar (sem corda) abre/fecha
  const jump = btn(p, InputButton.Jump), jumpEdge = jump && !st.prevJump;
  st.airTicks = onGround ? 0 : (st.airTicks ?? 0) + 1;
  // escalada no teto: pulo solta; agachado mirando o teto com a cabeça encostada gruda
  if (st.crawl && (jumpEdge || (st.rope && st.rope.phase !== "fly") || st.glide || p.isFlying)) {
    const side = st.crawl.side;
    stopCrawl(p, st);
    // pulo na parede: salta para longe dela
    if (jumpEdge && side >= 2) { const n = NORMALS[side]; setVel(p, v3(n.x * 0.45, 0.42, n.z * 0.45)); st.wallCd = 8; }
  }
  else if (!st.crawl && sneak && !onGround && !st.glide && !(st.rope?.rappel > 0) && headOnCeiling(p)) {
    const hb = rayBlock(p.dimension, p.getHeadLocation(), p.getViewDirection(), 3);
    if (hb && hb.fi === 0) startCrawl(p, st);
  }
  else if (!st.crawl && !sneak && !(st.wallCd > 0) && !st.glide && !st.rope && !p.isFlying && !p.isInWater && moveInput(p).forward > 0.3) {
    const side = wallAhead(p);
    if (side !== undefined) startCrawl(p, st, side);
  }
  if (st.wallCd > 0) st.wallCd--;
  if (st.crawl) {
    const cd = crawlTick(p, st, v, moveInput(p), sneak);
    if (cd) setVelExact(p, cd, v);
  }
  if (jumpEdge && !onGround && !st.rope && !st.crawl && !(st.wallCd > 0) && !p.isInWater && !p.isFlying && st.airTicks > 2) setGlide(p, st, !st.glide);
  st.prevJump = jump;
  if (st.glide) {
    if (glideOff(p, onGround, sneak) || st.rope) setGlide(p, st, false);
    else { const gd = glideTick(p, st, v); if (gd) setVelExact(p, gd, v); }
  }
  if (st.rope?.pull) {
    // web zip (a física do puxão é a do Fisk: KeyPressWebZip / EntityWebRope isPullWeb)
    const out = st.rope.phase === "hooked" ? zipEntityTick(p, st, v) : zipBlockTick(p, st, v);
    if (out) setVel(p, out);
  } else if (st.rope) {
    const out = ropeTick(p, st, v, moveInput(p), sneak, onGround);
    if (out?.disp) setVelExact(p, out.disp, v);
    else if (out?.vel) setVel(p, out.vel);
  }
  ropeVisualTick(p, st);
  if (st.rope) {
    const r = st.rope, a = r.anchor;
    setProp(p, st, `${NS}:ax`, a.x); setProp(p, st, `${NS}:ay`, a.y); setProp(p, st, `${NS}:az`, a.z);
    // setProp ignora mudanças < 0.003: sem isto a tensão parava em ~0.998 e a corda nunca ficava reta
    setProp(p, st, `${NS}:tens`, r.tension > 0.999 ? 1 : clamp(r.tension, 0, 1));
    setProp(p, st, "octo:yaw", Math.round(p.getRotation().y * 10) / 10); // 1ª pessoa: o cliente não tem o yaw da câmera
  }
  if (st.noFall) st.safeUntil = system.currentTick + 2;
  // animação do corpo e giro recente (substituto do renderYawOffset - rotationYaw)
  const yaw = p.getRotation().y;
  let dy = yaw - (st.prevYaw ?? yaw); dy -= 360 * Math.round(dy / 360);
  st.turn = (st.turn ?? 0) * 0.7 + dy * 0.3 * 4; st.prevYaw = yaw;
  setProp(p, st, `${NS}:tdur`, st.tdur ?? 24);
  setProp(p, st, `${NS}:anim`, animFor(st, onGround));
  st.prevGround = onGround;
  st.prevPos = p.location;
}
system.runInterval(() => {
  for (const p of world.getAllPlayers()) { try { tickPlayer(p); } catch (e) { console.warn(`[aranha] ${e}`); } }
  try { shotsTick(); leftTick(); } catch (e) { console.warn(`[aranha] teias ${e}`); }
  for (const p of world.getAllPlayers()) { const st = STATE.get(p.id); if (st) webCooldownTick(st); }
  if (system.currentTick % 200 === 0) { SLOWED.clear(); sweepWebs(); }
}, 1);
system.run(sweepWebs);
world.afterEvents.playerLeave.subscribe((ev) => STATE.delete(ev.playerId));

// ---------------- dano: queda e soco ----------------
world.beforeEvents.entityHurt.subscribe((ev) => {
  const src = ev.damageSource;
  // queda: a distância conta 12 blocos a menos -> dano 12 menor (dano do Bedrock = distância - 3)
  if (src.cause === EntityDamageCause.fall && ev.hurtEntity.typeId === "minecraft:player" && suited(ev.hurtEntity)) {
    // applyMotion: com a corda puxando, fallDistance = 0
    if (ev.damage <= ATTR.fallResistance || (stateOf(ev.hurtEntity).safeUntil ?? 0) >= system.currentTick) { ev.cancel = true; return; }
    try { ev.damage = ev.damage - ATTR.fallResistance; } catch { }
    return;
  }
  // soco com a mão vazia: 1 + 8.5 (o crítico do jogo multiplica por cima, como no Java)
  const atk = src.damagingEntity;
  if (src.cause === EntityDamageCause.entityAttack && atk?.typeId === "minecraft:player" && !src.damagingProjectile && heldId(atk) === undefined && suited(atk)) {
    try { ev.damage = ev.damage * (1 + ATTR.punch); } catch { }
  }
});
