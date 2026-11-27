import { world, system } from '@minecraft/server';
const SKINS = { "vep:skin_m4a1_asiimov": [1, "M4A1 Asiimov"], "vep:skin_l96a1_hyperbeast": [2, "L96A1 Hyperbeast"], "vep:skin_m4sopmodii_bartender": [3, "M4 SOPMOD II Bartender"] };
world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
const s = itemStack && SKINS[itemStack.typeId];
if (!s || source?.typeId !== "minecraft:player") return;
const cur = source.getProperty("vep:gskin");
const on = cur !== s[0];
try { source.setProperty("vep:gskin", on ? s[0] : 0); source.onScreenDisplay.setActionBar(on ? "§a" + s[1] + " skin applied" : "§eSkin removed"); } catch { }
});
const FACE = { Up: [0, 1, 0], Down: [0, -1, 0], North: [0, 0, -1], South: [0, 0, 1], West: [-1, 0, 0], East: [1, 0, 0] };
world.afterEvents.projectileHitBlock.subscribe((ev) => {
const p = ev.projectile;
if (!p || !p.typeId.startsWith("vep:bullet_") || !ev.location) return;
const n = FACE[ev.getBlockHit()?.face] ?? [0, 0, 0];
const at = { x: ev.location.x + n[0] * 0.03, y: ev.location.y + n[1] * 0.03, z: ev.location.z + n[2] * 0.03 };
for (const id of ["vep:bullet_hole", "vep:impact_dust", "vep:impact_spark"]) { try { ev.dimension.spawnParticle(id, at); } catch { } }
});
const EXPL = { "vep:bullet_at4": 4, "vep:bullet_smaw": 4, "vep:bullet_m32mgl": 3 };
const done = new Set();
function blow(p, loc, dim, src, r) {
try {
const id = p.id;
if (done.has(id)) return;
done.add(id);
system.runTimeout(() => done.delete(id), 40);
} catch { }
try { p.remove(); } catch { }
try { dim.createExplosion(loc, r, { breaksBlocks: true, causeFire: false, source: src }); } catch {
try { dim.createExplosion(loc, r, { breaksBlocks: true, causeFire: false }); } catch { }
}
for (const f of ["minecraft:huge_explosion_emitter", "vep:jav_sparks"]) { try { dim.spawnParticle(f, loc); } catch { } }
}
function boom(ev) {
try {
const p = ev.projectile;
let t = null;
try { t = p.typeId; } catch { return; }
const r = EXPL[t];
if (!r) return;
const loc = ev.location ?? p.location;
blow(p, loc, p.dimension, ev.source, r);
} catch { }
}
world.afterEvents.projectileHitBlock.subscribe(boom);
world.afterEvents.projectileHitEntity.subscribe(boom);
world.afterEvents.entitySpawn.subscribe(({ entity }) => {
let t = null;
try { t = entity.typeId; } catch { return; }
const r = EXPL[t];
if (!r) return;
const dim = entity.dimension;
let age = 0, last = null;
const id = system.runInterval(() => {
age++;
let ok = false;
try { ok = entity.isValid; } catch { }
if (!ok) { system.clearRun(id); return; }
const l = entity.location;
try { dim.spawnParticle("minecraft:basic_smoke_particle", l); } catch { }
if (age > 3 && last && Math.hypot(l.x - last.x, l.y - last.y, l.z - last.z) < 0.02) { system.clearRun(id); blow(entity, l, dim, null, r); return; }
if (age > 230) { system.clearRun(id); blow(entity, l, dim, null, r); return; }
last = l;
}, 1);
});
