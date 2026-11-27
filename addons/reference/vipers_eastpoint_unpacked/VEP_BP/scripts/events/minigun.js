// This Code Is By @dvixoofficial You Shameless Stealer


import { world, system } from '@minecraft/server';
const GUN = "vep:m134";
const AMMO = "vep:762x51mm";
const MAX_TEMP = 160;
const COOLING = 80;
const _objs = new Map();
function getObj(name) {
let o = _objs.get(name);
if (o) { try { o.id; return o; } catch { _objs.delete(name); } }
o = world.scoreboard.getObjective(name) ?? world.scoreboard.addObjective(name);
_objs.set(name, o);
return o;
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
try { player.runCommand("title @s actionbar xv"); } catch { }
}
world.afterEvents.playerLeave.subscribe((e) => _hud.delete(e.playerId));
function pad3(n) {
return String(Math.max(0, Math.min(999, n))).padStart(3, "0");
}
system.runInterval(() => {
const temp = getObj("m134_temp");
const usage = getObj("m134Usage");
for (const player of world.getAllPlayers()) {
const held = player.getComponent("minecraft:equippable")?.getEquipment("Mainhand")?.typeId;
const isMg = held === GUN;
const t = temp.getScore(player) ?? 0;
const u = usage.getScore(player) ?? 0;
const hot = player.hasTag("overheat");
if (isMg || hot || t > 0 || u !== 0) {
if (u === 1 && t < MAX_TEMP) {
temp.addScore(player, 1);
} else if (u === 0 && t > 0) {
temp.addScore(player, -Math.ceil(MAX_TEMP / COOLING));
} else if (t >= MAX_TEMP && !hot) {
player.addTag("overheat");
usage.setScore(player, 0);
player.dimension.playSound("vep.m134.overheat", player.location);
} else if (hot && t === 0) {
player.removeTag("overheat");
}
}
if ((temp.getScore(player) ?? 0) < 0) temp.setScore(player, 0);
if (!isMg) { clearHud(player); continue; }
let total = 0;
const inv = player.getComponent("minecraft:inventory")?.container;
for (let i = 0; i < (inv?.size ?? 0); i++) {
const it = inv.getItem(i);
if (it?.typeId === AMMO) total += it.amount;
}
getObj("m134").setScore(player, total);
let shown = temp.getScore(player) ?? 0;
if (player.hasTag("overheat")) shown = 200 - Math.floor((shown / MAX_TEMP) * 100);
else shown = Math.floor((shown / MAX_TEMP) * 100);
const heat = String(Math.max(0, Math.min(100, shown > 100 ? 200 - shown : shown))).padStart(4, "0");
sendHud(player, `xv${pad3(total)}r${heat}q${player.hasTag('overheat') ? 'O' : 'M'}`);
}
});
world.beforeEvents.itemUse.subscribe((ev) => {
if (ev.itemStack?.typeId === GUN && ev.source.hasTag("overheat")) ev.cancel = true;
});
world.afterEvents.itemStartUse.subscribe(({ itemStack: item, source: player }) => {
const usage = getObj("m134Usage");
if (item?.typeId === GUN && (getObj("m134").getScore(player) ?? 0) > 0) usage.setScore(player, 1);
else usage.setScore(player, 0);
});
world.afterEvents.itemStopUse.subscribe(({ itemStack: item, source: player }) => {
if (item?.typeId === GUN) getObj("m134Usage").setScore(player, 0);
});
