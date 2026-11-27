// This Code Is By @dvixoofficial You Shameless Stealer


import { world, system } from '@minecraft/server';
import { GUNS, current, hasLauncher, underKind } from './fireMode.js';
const GRENADE = "vep:grenade40mm";
const AMMO = "vep:40mm";
const COOLDOWN = 25;
const SPEED = 1.9;
const last = new Map();
function heldGun(player) {
const id = player.getComponent("minecraft:equippable")?.getEquipment("Mainhand")?.typeId;
if (!id || !id.startsWith("vep:")) return null;
const k = id.slice(4).replace(/_emp$/, "");
return k in GUNS ? k : null;
}
function takeAmmo(player, ammo = AMMO) {
const inv = player.getComponent("minecraft:inventory")?.container;
if (!inv) return false;
for (let i = 0; i < inv.size; i++) {
const it = inv.getItem(i);
if (it?.typeId !== ammo) continue;
if (it.amount > 1) { it.amount -= 1; inv.setItem(i, it); } else inv.setItem(i, undefined);
return true;
}
return false;
}
function launch(player) {
const gun = heldGun(player);
if (!gun || !hasLauncher(player, gun) || current(player, gun) !== "grenade") return;
const now = system.currentTick;
if (now - (last.get(player.id) ?? -999) < COOLDOWN) return;
const kind = underKind(player, gun);
if (kind === "laser") { last.set(player.id, now); laser(player); return; }
if (kind === "shotgun") { last.set(player.id, now); if (!takeAmmo(player, "vep:12gauge")) { try { player.onScreenDisplay.setActionBar("§cNo 12 gauge"); } catch { } return; } scatter(player); return; }
if (!takeAmmo(player)) {
last.set(player.id, now);
try { player.onScreenDisplay.setActionBar("§cNo 40mm grenades"); } catch { }
return;
}
last.set(player.id, now);
const d = player.getViewDirection();
const h = player.getHeadLocation();
const pos = { x: h.x + d.x * 1.2, y: h.y + d.y * 1.2 - 0.1, z: h.z + d.z * 1.2 };
try {
const e = player.dimension.spawnEntity(GRENADE, pos);
const pc = e.getComponent("minecraft:projectile");
try { pc.owner = player; } catch { }
pc.shoot({ x: d.x * SPEED, y: d.y * SPEED, z: d.z * SPEED });
} catch { }
try { player.dimension.playSound("vep.gl.shoot", h); } catch { }
try { player.runCommand("camerashake add @s 0.06 0.25 rotational"); } catch { }
}
world.afterEvents.itemStartUse.subscribe(({ source }) => { if (source?.typeId === "minecraft:player") launch(source); });
world.afterEvents.itemUse.subscribe(({ source }) => { if (source?.typeId === "minecraft:player") launch(source); });
function boom(ev) {
const p = ev.projectile;
if (!p || p.typeId !== GRENADE) return;
const loc = ev.location ?? p.location;
const dim = p.dimension;
try { p.remove(); } catch { }
try { dim.createExplosion(loc, 3, { breaksBlocks: true, causeFire: false, source: ev.source }); } catch { }
}
world.afterEvents.projectileHitBlock.subscribe(boom);
world.afterEvents.projectileHitEntity.subscribe(boom);
world.afterEvents.playerLeave.subscribe((e) => last.delete(e.playerId));

function ray(player, dir, range, dmg, fx) {
const dim = player.dimension;
const o = player.getHeadLocation();
for (let t = 0.6; t < range; t += 0.5) {
const p = { x: o.x + dir.x * t, y: o.y + dir.y * t, z: o.z + dir.z * t };
let b = null;
try { b = dim.getBlock(p); } catch { }
if (b && !b.isAir && !b.isLiquid) {
try { dim.spawnParticle("vep:bullet_hole", { x: p.x - dir.x * 0.1, y: p.y - dir.y * 0.1, z: p.z - dir.z * 0.1 }); dim.spawnParticle("vep:impact_spark", p); dim.spawnParticle("vep:impact_dust", p); } catch { }
return;
}
try {
for (const e of dim.getEntities({ location: p, maxDistance: 0.9 })) {
if (e.id === player.id || e.typeId === "minecraft:item" || e.typeId === "minecraft:xp_orb" || e.typeId.startsWith("vep:")) continue;
try { e.applyDamage(dmg, { cause: "projectile", damagingEntity: player }); } catch { }
try { dim.spawnParticle("vep:impact_spark", p); } catch { }
return;
}
} catch { }
if (fx && Math.floor(t * 2) % 3 === 0) { try { dim.spawnParticle(fx, p); } catch { } }
}
}
function scatter(player) {
const d = player.getViewDirection();
for (let i = 0; i < 9; i++) {
const s = 0.07;
const v = { x: d.x + (Math.random() - 0.5) * s * 2, y: d.y + (Math.random() - 0.5) * s * 2, z: d.z + (Math.random() - 0.5) * s * 2 };
const m = Math.hypot(v.x, v.y, v.z);
ray(player, { x: v.x / m, y: v.y / m, z: v.z / m }, 36, 3.5, null);
}
try { player.dimension.playSound("vep.gl.shoot", player.location); } catch { }
try { player.runCommand("camerashake add @s 0.1 0.2 rotational"); } catch { }
}
function laser(player) {
ray(player, player.getViewDirection(), 70, 7, "minecraft:redstone_ore_dust_particle");
try { player.dimension.playSound("random.fizz", player.location, { volume: 1, pitch: 2 }); } catch { }
}
