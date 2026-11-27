// This Code Is By @dvixoofficial You Shameless Stealer


import './global/optimize.js';
import './events/bench.js';
import { scopeChar } from './events/extras.js';
import './events/minigun.js';
import './events/hudButtons.js';
import './events/fireMode.js';
import './events/grenade.js';
import './events/extras2.js';
import './events/extras3.js';
import './events/javelin.js';
import './events/printer.js';
import './events/projectileHitEntity.js';
import './global/global.js';
import { world, system, ItemLockMode } from "@minecraft/server";
import { GUNS, fmCode, fmLetter } from './events/fireMode.js';
const _objCache = new Map();
function getObj(obj) {
let o = _objCache.get(obj);
if (o) { try { o.id; return o; } catch { _objCache.delete(obj); } }
o = world.scoreboard.getObjective(obj) ?? world.scoreboard.addObjective(obj);
_objCache.set(obj, o);
return o;
}
world.afterEvents.worldLoad.subscribe(() => { for (const g of Object.keys(GUNS)) { getObj(g); getObj(g + "_fm"); } getObj("tz_reload"); getObj("tz_inspect"); });
const _crosshairHidden = new Set();
system.runInterval(() => {
for (const player of world.getAllPlayers()) {
let want = false;
try {
const it = player.getComponent("minecraft:equippable")?.getEquipment("Mainhand")?.typeId;
want = !!it && it.startsWith("vep:") && ((it.split(":")[1].split("_emp")[0] in GUNS) || it === "vep:m134");
} catch { }
const has = _crosshairHidden.has(player.id);
if (want && !has) { try { player.runCommand("hud @s hide crosshair"); } catch { } _crosshairHidden.add(player.id); }
else if (!want && has) { try { player.runCommand("hud @s reset crosshair"); } catch { } _crosshairHidden.delete(player.id); }
}
}, 2);
const SC_CH = ["", "1", "2", "3", "4", "5", "6", "7", "8", "9", "k", "l", "n"];
const VIPER_CH = ["", "q", "8", "9", "k", "l", "n"];
function scopeCode(player, gunName) {
return "";
}
const _hud = new Map();
function sendHud(player, text) {
const now = system.currentTick, h = _hud.get(player.id);
if (h && h.text === text && now - h.tick < 30) return;
_hud.set(player.id, { text, tick: now });
try { player.runCommand(`title @s actionbar ${text}`); } catch { }
}
function clearHud(player) {
if (!_hud.has(player.id)) return;
_hud.delete(player.id);
try { player.runCommand(`title @s actionbar xv`); } catch { }
}
const _swayLast = new Map();
function setSway(player, ev) {
const now = system.currentTick, last = _swayLast.get(player.id);
if (last && last.ev === ev && now - last.tick < 40) return;
_swayLast.set(player.id, { ev, tick: now });
}
const _ammoCache = new Map();
world.afterEvents.playerLeave.subscribe((e) => { _hud.delete(e.playerId); _swayLast.delete(e.playerId); _ammoCache.delete(e.playerId); _crosshairHidden.delete(e.playerId); });
function getMovementDirection(player) {
const v = player.inputInfo.getMovementVector();
if (v.x == 0 && v.y == 0) return;
return Math.abs(v.x) > Math.abs(v.y) ? (v.x > 0 ? "left" : "right") : (v.y > 0 ? "forward" : "backward");
}
system.runInterval(() => {
for (const player of world.getAllPlayers()) {
const held = player.getComponent("minecraft:equippable")?.getEquipment("Mainhand")?.typeId;
const gunId = held?.split("_emp")[0];
const gunName = gunId?.split(":")[1];
if (!gunId || !gunId.startsWith("vep:") || !(gunName in GUNS)) { clearHud(player); continue; }
const ammoItem = GUNS[gunName].ammo;
const now = system.currentTick, c = _ammoCache.get(player.id);
let total;
if (c && c.gun === gunId && now - c.tick < 5) total = c.total;
else {
total = 0;
const cont = player.getComponent("minecraft:inventory")?.container;
for (let i = 0; i < (cont?.size ?? 0); i++) { const it = cont.getItem(i); if (it?.typeId == ammoItem) total += it.amount; }
_ammoCache.set(player.id, { gun: gunId, total, tick: now });
}
const mag = String(getObj(gunName).getScore(player) ?? 0).padStart(3, "0");
const mv = player.getComponent("minecraft:mark_variant");
if (mv && (mv.value == 2 || mv.value == 1)) continue;
const reserve = String(Math.min(total, 9999)).padStart(4, "0");
const mode = fmLetter(player, gunName);
sendHud(player, `xv${mag}r${reserve}${GUNS[gunName].letter}${mode}${player.isSneaking ? "z" + scopeCode(player, gunName) : ""}`);
}
});
const PUT_INDEX = { scarl: 1, viper: 2, m134: 3, ak47: 4, gm6lynx: 5, aug: 6, aa12: 7, ak12: 8, ak74: 9, an94: 10, ar57: 11, aughbar: 12, ballista: 13, c14: 14, deserteagle: 15, g3: 16, g36c: 17, g36k: 18, g41: 19, glock17: 20, glock18: 21, hk416: 22, l96a1: 23, lamg: 24, m16a1: 25, m1911a1: 26, m249: 27, m4a1: 28, m4a1mod1: 29, m4sopmodii: 30, m9: 31, m950: 32, mk14ebr: 33, mk23: 34, mk48: 35, mp5: 36, mp7: 37, p30l: 38, p90: 39, rhino: 40, ro635: 41, sl8: 42, star15: 43, tmp: 44, uar10: 45, ump45: 46, vector: 47, wa2000: 48, xm29: 49, xm7: 50, javelin: 60 };
const PUT_SECONDS = { scarl: 0.54, viper: 0.4, m134: 0.6, ak47: 0.54, gm6lynx: 0.54, aug: 0.54, aa12: 0.54, ak12: 0.54, ak74: 0.54, an94: 0.54, ar57: 0.54, aughbar: 0.54, ballista: 0.54, c14: 0.54, deserteagle: 0.54, g3: 0.54, g36c: 0.54, g36k: 0.54, g41: 0.54, glock17: 0.54, glock18: 0.54, hk416: 0.54, l96a1: 0.54, lamg: 0.54, m16a1: 0.54, m1911a1: 0.54, m249: 0.54, m4a1: 0.54, m4a1mod1: 0.54, m4sopmodii: 0.54, m9: 0.54, m950: 0.54, mk14ebr: 0.54, mk23: 0.54, mk48: 0.54, mp5: 0.54, mp7: 0.54, p30l: 0.54, p90: 0.54, rhino: 0.54, ro635: 0.54, sl8: 0.54, star15: 0.54, tmp: 0.54, uar10: 0.54, ump45: 0.54, vector: 0.54, wa2000: 0.54, xm29: 0.54, xm7: 0.54, javelin: 0.54 };
const PUT_MARK = "vep:put_temp";
const _put = new Map(), _lastSel = new Map();
const _putKey = (id) => { if (!id || !id.startsWith("vep:")) return null; const k = id.split(":")[1].replace(/_emp$/, ""); return PUT_INDEX[k] ? k : null; };
const _keyAt = (inv, slot) => _putKey(inv.getItem(slot)?.typeId);
function _putBegin(player, inv, home, key) {
const gun = inv.getItem(home), saved = [];
for (let i = 0; i < 9; i++) saved.push(inv.getItem(i));
gun.lockMode = ItemLockMode.slot; gun.keepOnDeath = false;
try { gun.setDynamicProperty(PUT_MARK, true); } catch { }
for (let i = 0; i < 9; i++) inv.setItem(i, gun);
_put.set(player.id, { key, saved, until: system.currentTick + Math.ceil((PUT_SECONDS[key] ?? 0.5) * 20) + 1 });
player.setProperty("vep:putaway", PUT_INDEX[key]);
}
function _putEnd(player, inv, st) {
for (let i = 0; i < 9; i++) { try { inv.setItem(i, st.saved[i]); } catch { } }
_put.delete(player.id);
try { player.setProperty("vep:putaway", 0); } catch { }
}
system.runInterval(() => {
const now = system.currentTick;
for (const player of world.getAllPlayers()) {
try {
const inv = player.getComponent("minecraft:inventory")?.container;
if (!inv) continue;
const cur = player.selectedSlotIndex, st = _put.get(player.id);
if (st) {
try { getObj("tz_reload").setScore(player, 0); getObj("tz_inspect").setScore(player, 0); } catch { }
if (!(cur < 9 && _keyAt(inv, cur) === st.key) || now >= st.until) {
_putEnd(player, inv, st);
_lastSel.set(player.id, { slot: cur, key: _keyAt(inv, cur) });
}
continue;
}
const ls = _lastSel.get(player.id);
if (!ls) { _lastSel.set(player.id, { slot: cur, key: _keyAt(inv, cur) }); continue; }
if (cur !== ls.slot) {
if (ls.key && _keyAt(inv, ls.slot) === ls.key && cur < 9 && ls.slot < 9) _putBegin(player, inv, ls.slot, ls.key);
else _lastSel.set(player.id, { slot: cur, key: _keyAt(inv, cur) });
continue;
}
ls.key = _keyAt(inv, cur);
} catch { }
}
}, 1);
world.beforeEvents.itemUse.subscribe((ev) => { if (_put.has(ev.source?.id)) ev.cancel = true; });
world.afterEvents.entityDie.subscribe(({ deadEntity }) => {
if (deadEntity?.typeId !== "minecraft:player") return;
const st = _put.get(deadEntity.id);
_put.delete(deadEntity.id); _lastSel.delete(deadEntity.id);
if (!st) return;
try {
const dim = deadEntity.dimension, loc = deadEntity.location;
for (const e of dim.getEntities({ type: "minecraft:item", location: loc, maxDistance: 6 })) {
try { if (e.getComponent("minecraft:item")?.itemStack?.getDynamicProperty(PUT_MARK)) e.remove(); } catch { }
}
for (const it of st.saved) if (it) dim.spawnItem(it, loc);
} catch { }
});
world.afterEvents.playerLeave.subscribe((e) => { _put.delete(e.playerId); _lastSel.delete(e.playerId); });
world.afterEvents.playerSpawn.subscribe(({ player }) => system.runTimeout(() => {
try {
_put.delete(player.id); _lastSel.delete(player.id);
player.setProperty("vep:putaway", 0);
const inv = player.getComponent("minecraft:inventory")?.container;
for (let i = 0; i < (inv?.size ?? 0); i++) { const it = inv.getItem(i); if (it?.getDynamicProperty(PUT_MARK)) inv.setItem(i, undefined); }
} catch { }
}, 5));
