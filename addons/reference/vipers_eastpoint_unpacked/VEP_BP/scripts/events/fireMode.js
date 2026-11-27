// This Code Is By @dvixoofficial You Shameless Stealer


import { world, system } from '@minecraft/server';
import { BENCH_GUNS } from './bench.js';
export const GUNS = {
scarl: { ammo: "vep:556x45mm", letter: "l", modes: ["single", "auto", "burst"], gl: { prop: "vep:att_under", value: 7 } },
viper: { ammo: "vep:45acp", letter: "v", modes: ["single"] },
ak47: { ammo: "vep:762x39mm", letter: "a", modes: ["auto", "single"], gl: { prop: "vep:akatt_under", value: 7 } },
gm6lynx: { ammo: "vep:50bmg", letter: "g", modes: ["single"] },
aug: { ammo: "vep:556x45mm", letter: "u", modes: ["auto", "single"] },
aa12: { ammo: "vep:12gauge", letter: "x", modes: ["auto", "single"] },
usp45: { ammo: "vep:45acp", letter: "x", modes: ["single"] },
m32mgl: { ammo: "vep:40mm", letter: "x", modes: ["single"] },
smaw: { ammo: "vep:javelin_rocket", letter: "x", modes: ["single"] },
at4: { ammo: "vep:javelin_rocket", letter: "x", modes: ["single"] },
xm3: { ammo: "vep:762x51mm", letter: "x", modes: ["single"] },
citoricxs: { ammo: "vep:12gauge", letter: "x", modes: ["single"] },
hs12: { ammo: "vep:12gauge", letter: "x", modes: ["single"] },
spas12: { ammo: "vep:12gauge", letter: "x", modes: ["single"] },
m1014: { ammo: "vep:12gauge", letter: "x", modes: ["single"] },
m590: { ammo: "vep:12gauge", letter: "x", modes: ["single"] },
m870: { ammo: "vep:12gauge", letter: "x", modes: ["single"] },
ak12: { ammo: "vep:545x39mm", letter: "x", modes: ["auto", "single"] },
ak74: { ammo: "vep:545x39mm", letter: "x", modes: ["auto", "single"] },
an94: { ammo: "vep:545x39mm", letter: "x", modes: ["auto", "single"] },
ar57: { ammo: "vep:57x28mm", letter: "x", modes: ["auto", "single"] },
aughbar: { ammo: "vep:556x45mm", letter: "x", modes: ["auto", "single"] },
ballista: { ammo: "vep:338lapua", letter: "x", modes: ["single"] },
c14: { ammo: "vep:338lapua", letter: "x", modes: ["single"] },
deserteagle: { ammo: "vep:50ae", letter: "x", modes: ["single"] },
g3: { ammo: "vep:762x51mm", letter: "x", modes: ["auto", "single"] },
g36c: { ammo: "vep:556x45mm", letter: "x", modes: ["auto", "single"] },
g36k: { ammo: "vep:556x45mm", letter: "x", modes: ["auto", "single"] },
g41: { ammo: "vep:556x45mm", letter: "x", modes: ["auto", "single"] },
glock17: { ammo: "vep:9mm", letter: "x", modes: ["single"] },
glock18: { ammo: "vep:9mm", letter: "x", modes: ["auto", "single"] },
hk416: { ammo: "vep:556x45mm", letter: "x", modes: ["auto", "single"] },
l96a1: { ammo: "vep:338lapua", letter: "x", modes: ["single"] },
lamg: { ammo: "vep:556x45mm", letter: "x", modes: ["auto", "single"] },
m16a1: { ammo: "vep:556x45mm", letter: "x", modes: ["auto", "single"] },
m1911a1: { ammo: "vep:45acp", letter: "x", modes: ["single"] },
m249: { ammo: "vep:556x45mm", letter: "x", modes: ["auto"] },
m4a1: { ammo: "vep:556x45mm", letter: "x", modes: ["auto", "single"] },
m4a1mod1: { ammo: "vep:556x45mm", letter: "x", modes: ["auto", "single"] },
m4sopmodii: { ammo: "vep:556x45mm", letter: "x", modes: ["auto", "single"] },
m9: { ammo: "vep:9mm", letter: "x", modes: ["single"] },
m950: { ammo: "vep:9mm", letter: "x", modes: ["auto", "single"] },
mk14ebr: { ammo: "vep:762x51mm", letter: "x", modes: ["auto", "single"] },
mk23: { ammo: "vep:45acp", letter: "x", modes: ["single"] },
mk48: { ammo: "vep:762x51mm", letter: "x", modes: ["auto"] },
mp5: { ammo: "vep:9mm", letter: "x", modes: ["auto", "single"] },
mp7: { ammo: "vep:46x30mm", letter: "x", modes: ["auto", "single"] },
p30l: { ammo: "vep:9mm", letter: "x", modes: ["single"] },
p90: { ammo: "vep:57x28mm", letter: "x", modes: ["auto", "single"] },
rhino: { ammo: "vep:357magnum", letter: "x", modes: ["single"] },
ro635: { ammo: "vep:9mm", letter: "x", modes: ["auto", "single"] },
sl8: { ammo: "vep:556x45mm", letter: "x", modes: ["single"] },
star15: { ammo: "vep:556x45mm", letter: "x", modes: ["single"] },
tmp: { ammo: "vep:9mm", letter: "x", modes: ["auto", "single"] },
uar10: { ammo: "vep:762x51mm", letter: "x", modes: ["single"] },
ump45: { ammo: "vep:45acp", letter: "x", modes: ["auto", "single"] },
vector: { ammo: "vep:45acp", letter: "x", modes: ["auto", "single"] },
wa2000: { ammo: "vep:762x51mm", letter: "x", modes: ["single"] },
xm29: { ammo: "vep:556x45mm", letter: "x", modes: ["auto", "single"] },
xm7: { ammo: "vep:68x51mm", letter: "x", modes: ["auto", "single"] },
javelin: { ammo: "vep:javelin_rocket", letter: "j", modes: ["single"] },
};
const CODE = { auto: 0, single: 1, burst: 2, grenade: 3 };
const LETTER = { auto: "A", single: "S", burst: "B", grenade: "G" };
const NAME = { auto: "AUTOMATIC", single: "SINGLE", burst: "BURST", grenade: "GRENADE" };
const ALIAS = { grenade: "grenade", launcher: "grenade", auto: "auto", automatic: "auto", full: "auto", single: "single", semi: "single", burst: "burst" };
function obj(gun) { return world.scoreboard.getObjective(gun + "_fm") ?? world.scoreboard.addObjective(gun + "_fm"); }
const UNDER_KIND = { "vep:att_m203launcher": "m203", "vep:att_fn40": "m203", "vep:att_m870modshotgun": "shotgun", "vep:att_ulg99cannon": "laser" };
export function underKind(player, gun) {
try {
const sl = BENCH_GUNS[gun]?.slots?.under;
if (!sl) return null;
const v = Number(player.getProperty(sl.prop) ?? 0);
return v > 0 ? (UNDER_KIND[sl.items[v - 1]] ?? null) : null;
} catch { return null; }
}
export function hasLauncher(player, gun) {
if (!GUNS[gun]) return false;
return !!underKind(player, gun);
}
function allowed(player, gun) {
const g = GUNS[gun];
return hasLauncher(player, gun) ? [...g.modes, "grenade"] : g.modes;
}
export function current(player, gun) {
const g = GUNS[gun]; let code = 0;
try { code = obj(gun).getScore(player) ?? 0; } catch { }
let mode = Object.keys(CODE).find(k => CODE[k] === code) ?? "auto";
const ok = allowed(player, gun);
if (!ok.includes(mode)) {
mode = g.modes[0];
try { obj(gun).setScore(player, CODE[mode]); } catch { }
}
return mode;
}
export function fmCode(player, gun) { return CODE[current(player, gun)]; }
export function fmLetter(player, gun) { return LETTER[current(player, gun)]; }
function heldGun(player) {
const id = player.getComponent("minecraft:equippable")?.getEquipment("Mainhand")?.typeId;
if (!id || !id.startsWith("vep:")) return null;
const k = id.slice(4).replace(/_emp$/, "");
return k in GUNS ? k : null;
}
export function setMode(player, gun, want) {
const g = GUNS[gun];
const ok = allowed(player, gun);
if (ok.length < 2) return null;
const cur = current(player, gun);
let next;
if (want) { if (!ok.includes(want)) return null; next = want; }
else {
let i = ok.indexOf(cur);
next = ok[(i + 1) % ok.length];
}
if (next === cur) return null;
try { obj(gun).setScore(player, CODE[next]); } catch { return null; }
return next;
}
export function cycleHeld(player, want) {
const gun = heldGun(player);
if (!gun) return;
const res = setMode(player, gun, want);
if (res) {
try { player.playSound("vep.click"); } catch { }
try { player.onScreenDisplay.setActionBar; } catch { }
} else if (want && !allowed(player, gun).includes(want)) {
try { player.sendMessage("§7This gun has no " + want + " mode."); } catch { }
}
}
system.afterEvents.scriptEventReceive.subscribe((ev) => {
if (ev.id !== "reim:firemode") return;
const p = ev.sourceEntity;
if (!p || p.typeId !== "minecraft:player") return;
const arg = (ev.message ?? "").trim().toLowerCase();
if (arg && !(arg in ALIAS) && arg !== "next") { p.sendMessage("§7Usage: §f/scriptevent reim:firemode [auto|single|burst]"); return; }
cycleHeld(p, arg && arg !== "next" ? ALIAS[arg] : null);
});
const _swAt = new Map();
world.beforeEvents.itemUse.subscribe((ev) => {
const player = ev.source;
if (!player || player.typeId !== "minecraft:player") return;
let gun = null, pitch = 0;
try { gun = heldGun(player); pitch = player.getRotation().x; } catch { return; }
if (!gun || pitch > -65) return;
ev.cancel = true;
const now = system.currentTick;
if (now - (_swAt.get(player.id) ?? -100) < 8) return;
_swAt.set(player.id, now);
system.run(() => { try { cycleHeld(player); } catch { } });
});
