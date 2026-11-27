// This Code Is By @dvixoofficial You Shameless Stealer


import { world, system } from '@minecraft/server';
const GUN = "vep:javelin";
const BULLET = "vep:bullet_javelin";
const RANGE = 160;
const LOCK_STEPS = 5;
const CONE = Math.cos(6 * Math.PI / 180);
const SPEED = 1.6;
const TURN = 0.35;
const STRAIGHT = 6;
const TTL = 200;
const state = new Map();
const SKIP = new Set(["minecraft:item", "minecraft:xp_orb", "minecraft:arrow", "minecraft:snowball", "minecraft:thrown_trident"]);
function holding(player) {
return player.getComponent("minecraft:equippable")?.getEquipment("Mainhand")?.typeId === GUN;
}
function valid(e) {
try { return e && e.isValid && e.hasComponent("minecraft:health") && !SKIP.has(e.typeId) && !e.typeId.startsWith("vep:"); } catch { return false; }
}
function findTarget(player) {
const d = player.getViewDirection();
const h = player.getHeadLocation();
try {
const hits = player.getEntitiesFromViewDirection({ maxDistance: RANGE });
for (const h2 of hits) if (h2.entity.id !== player.id && valid(h2.entity)) return h2.entity;
} catch { }
let best = null, bestDot = CONE;
let list = [];
try { list = player.dimension.getEntities({ location: h, maxDistance: RANGE }); } catch { }
for (const e of list) {
if (e.id === player.id || !valid(e)) continue;
const l = e.location;
const vx = l.x - h.x, vy = l.y + 0.8 - h.y, vz = l.z - h.z;
const m = Math.hypot(vx, vy, vz);
if (m < 3) continue;
const dot = (vx * d.x + vy * d.y + vz * d.z) / m;
if (dot > bestDot) { bestDot = dot; best = e; }
}
return best;
}
function show(player, text, sub) {
try { player.onScreenDisplay.setTitle(text, { subtitle: sub, fadeInDuration: 0, stayDuration: 6, fadeOutDuration: 2 }); } catch { }
}
system.runInterval(() => {
for (const player of world.getPlayers()) {
let s = state.get(player.id);
if (!holding(player) || !player.isSneaking) {
if (s) state.delete(player.id);
continue;
}
const t = findTarget(player);
if (!t) {
if (s) state.delete(player.id);
continue;
}
if (!s || s.id !== t.id) {
s = { id: t.id, step: 0, locked: false };
state.set(player.id, s);
}
s.target = t;
if (!s.locked) {
s.step++;
if (s.step === 1 || s.step % 3 === 0) { try { player.playSound("vep.javelin.locking"); } catch { } }
show(player, "§e[ ]", "§eLOCKING...");
if (s.step >= LOCK_STEPS) {
s.locked = true;
try { player.playSound("vep.javelin.locked"); } catch { }
}
} else {
show(player, "§c[X]", "§cLOCKED");
}
}
}, 2);
function explode(e, owner) {
let loc;
try { loc = e.location; } catch { return; }
const dim = e.dimension;
try { e.remove(); } catch { }
try { dim.createExplosion(loc, 7, { breaksBlocks: true, causeFire: false, source: owner }); } catch { }
const fx = ["vep:jav_blast", "vep:jav_blast_smoke", "vep:jav_sparks", "minecraft:huge_explosion_emitter"];
for (const f of fx) { try { dim.spawnParticle(f, loc); } catch { } }
try { dim.playSound("random.explode", loc, { volume: 3, pitch: 0.8 }); } catch { }
try {
for (const pl of dim.getPlayers({ location: loc, maxDistance: 24 })) {
try { pl.runCommand("camerashake add @s 0.35 0.6 positional"); } catch { }
}
} catch { }
}
function norm(x, y, z) {
const m = Math.hypot(x, y, z) || 1;
return { x: x / m, y: y / m, z: z / m };
}
function face(e, d) {
try { e.setRotation({ x: -Math.asin(Math.max(-1, Math.min(1, d.y))) * 180 / Math.PI, y: Math.atan2(-d.x, d.z) * 180 / Math.PI }); } catch { }
}
function solid(dim, loc) {
try {
const b = dim.getBlock(loc);
return !!b && !b.isAir && !b.isLiquid;
} catch { return false; }
}
function hitEntity(dim, loc, owner, self) {
try {
for (const o of dim.getEntities({ location: loc, maxDistance: 1.8 })) {
if (o.id === self.id || (owner && o.id === owner.id) || SKIP.has(o.typeId) || o.typeId.startsWith("vep:")) continue;
return true;
}
} catch { }
return false;
}
function home(e, owner, target) {
let age = 0;
let phase = target ? "climb" : "free";
let dirv = null;
let start = null;
try { start = e.location; } catch { }
let cruiseY = 0;
if (target && start) {
let tl0 = null;
try { tl0 = target.location; } catch { }
if (tl0) {
const h0 = Math.hypot(tl0.x - start.x, tl0.z - start.z);
cruiseY = Math.max(start.y, tl0.y) + Math.min(28, Math.max(10, h0 * 0.35 + 6));
if (h0 < 12) phase = "dive";
}
}
const dim = e.dimension;
const id = system.runInterval(() => {
age++;
let ok = false;
try { ok = e.isValid; } catch { }
if (!ok) { system.clearRun(id); return; }
if (age > TTL) { system.clearRun(id); try { explode(e, owner); } catch { } return; }
const p = e.location;
try {
dim.spawnParticle("vep:jav_trail", p);
dim.spawnParticle("minecraft:basic_smoke_particle", p);
} catch { }
if (!dirv) {
const v0 = e.getVelocity();
const m0 = Math.hypot(v0.x, v0.y, v0.z);
if (m0 > 0.01) dirv = { x: v0.x / m0, y: v0.y / m0, z: v0.z / m0 };
else if (owner) { const vd = owner.getViewDirection(); dirv = norm(vd.x, vd.y, vd.z); }
else dirv = { x: 0, y: 0, z: 1 };
}
if (phase === "free") {
if (age > 25) { try { e.applyImpulse({ x: 0, y: -0.035, z: 0 }); } catch { } }
face(e, dirv);
return;
}
let tv = false;
try { tv = target.isValid; } catch { }
if (!tv) { target = null; phase = "free"; return; }
const tl = target.location;
const to = { x: tl.x - p.x, y: tl.y + 0.9 - p.y, z: tl.z - p.z };
const dist = Math.hypot(to.x, to.y, to.z);
if (dist < 3) { system.clearRun(id); explode(e, owner); return; }
const horiz = Math.hypot(to.x, to.z) || 1;
const hd = { x: to.x / horiz, z: to.z / horiz };
let want, spd = SPEED;
if (phase === "climb") {
want = norm(hd.x * 0.6, 1, hd.z * 0.6);
if (p.y >= cruiseY - 1.5 || age > 40) phase = "cruise";
else if (horiz < 10) phase = "dive";
}
if (phase === "cruise") {
const vy = Math.max(-0.5, Math.min(0.5, (cruiseY - p.y) * 0.12));
want = norm(hd.x, vy, hd.z);
spd = SPEED * 1.15;
if (horiz <= Math.max(8, (p.y - tl.y) * 1.1) || age > 110) phase = "dive";
}
if (phase === "dive") {
want = norm(to.x, to.y, to.z);
spd = SPEED * 1.3;
}
const t = phase === "dive" ? 0.5 : 0.35;
dirv = norm(dirv.x + (want.x - dirv.x) * t, dirv.y + (want.y - dirv.y) * t, dirv.z + (want.z - dirv.z) * t);
const mid = { x: p.x + dirv.x * spd * 0.5, y: p.y + dirv.y * spd * 0.5, z: p.z + dirv.z * spd * 0.5 };
const np = { x: p.x + dirv.x * spd, y: p.y + dirv.y * spd, z: p.z + dirv.z * spd };
if (solid(dim, mid) || solid(dim, np) || hitEntity(dim, np, owner, e)) {
system.clearRun(id);
try { e.teleport(solid(dim, np) ? mid : np); } catch { }
explode(e, owner);
return;
}
try {
e.clearVelocity();
e.teleport(np);
} catch { }
face(e, dirv);
}, 1);
}
world.afterEvents.entitySpawn.subscribe(({ entity }) => {
if (entity.typeId !== BULLET) return;
let owner = null, bd = 25;
for (const p of world.getPlayers()) {
if (p.dimension.id !== entity.dimension.id || !holding(p)) continue;
const a = p.location, b = entity.location;
const d2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
if (d2 < bd) { bd = d2; owner = p; }
}
let target = null;
if (owner) {
const s = state.get(owner.id);
if (s && s.locked && s.target) target = s.target;
try { owner.dimension.playSound("vep.gl.shoot", owner.location); } catch { }
}
home(entity, owner, target);
});
function hit(ev) {
const p = ev.projectile;
if (!p || p.typeId !== BULLET) return;
explode(p, ev.source);
}
world.afterEvents.projectileHitBlock.subscribe(hit);
world.afterEvents.projectileHitEntity.subscribe(hit);
world.afterEvents.playerLeave.subscribe((e) => state.delete(e.playerId));
