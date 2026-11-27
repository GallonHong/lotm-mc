// This Code Is By @dvixoofficial You Shameless Stealer


import { world, system } from '@minecraft/server';
import * as SERVER from '@minecraft/server';
import * as UI from '@minecraft/server-ui';
const BUTTON_TITLE = "§c§c§b";
const INITIAL_DELAY = 30;
const RETRY_DELAY = 5;
const BUSY_RETRY_DELAY = 10;
const FLAG_TICKS = 4;
const sessions = new Map();
const MODE_RETRY_DELAY = 20;
const GUN_RETRY_DELAY = 5;
function isTouchInput(player) {
try {
const info = player.inputInfo;
if (!info) return true;
const mode = info.lastInputModeUsed;
if (mode === undefined) return true;
const touch = SERVER.InputMode?.Touch ?? "Touch";
return mode === touch;
} catch (e) {
return true;
}
}
import { GUNS as GUN_TABLE, cycleHeld } from './fireMode.js';
const GUNS = new Set(Object.keys(GUN_TABLE));
function isGun(typeId) {
if (!typeId || !typeId.startsWith("vep:")) return false;
return GUNS.has(typeId.slice("vep:".length).replace(/_emp$/, ""));
}
function isHoldingGun(player) {
try {
const held = player.getComponent("minecraft:equippable")?.getEquipment("Mainhand");
return isGun(held?.typeId);
} catch (e) {
return false;
}
}
function getObj(name) {
return world.scoreboard.getObjective(name) ?? world.scoreboard.addObjective(name);
}
function pulse(player, objective) {
const obj = getObj(objective);
try { obj.setScore(player, 1); } catch (e) { return; }
system.runTimeout(() => {
try { obj.setScore(player, 0); } catch (e) {}
}, FLAG_TICKS);
}
const CELL_COUNT = 60;
const LAYOUT_PROP = "tz_btn_layout";
const LONGPRESS_PROP = "tz_btn_longpress";
function getLayout(player) {
const out = { i: null, r: null };
try {
const raw = player.getDynamicProperty(LAYOUT_PROP);
if (typeof raw !== "string") return out;
const mi = /I(\d\d);/.exec(raw), mr = /R(\d\d);/.exec(raw);
if (mi && +mi[1] < CELL_COUNT) out.i = +mi[1];
if (mr && +mr[1] < CELL_COUNT) out.r = +mr[1];
} catch (e) {}
return out;
}
const two = (n) => String(n).padStart(2, "0");
function saveLayout(player, layout) {
try {
let raw = "";
if (layout.i != null) raw += "I" + two(layout.i) + ";";
if (layout.r != null) raw += "R" + two(layout.r) + ";";
player.setDynamicProperty(LAYOUT_PROP, raw === "" ? undefined : raw);
} catch (e) {}
}
function longPressEnabled(player) {
try { return player.getDynamicProperty(LONGPRESS_PROP) === true; } catch (e) { return false; }
}
function titleFor(player) {
const l = getLayout(player);
let code = "";
if (l.i != null) code += "Xi;I" + two(l.i) + ";";
if (l.r != null) code += "Xr;R" + two(l.r) + ";";
if (longPressEnabled(player)) code += "L;";
return BUTTON_TITLE + code;
}
function isActive(player, session) {
return player.isValid && sessions.get(player.id) === session;
}
async function showPlacement(player, session) {
const which = session.move;
let result;
session.open = true;
try {
const form = new UI.ActionFormData().title(BUTTON_TITLE + "P" + (which === "i" ? "I" : "R") + ";");
for (let k = 0; k < CELL_COUNT; k++) form.button(String(k + 1));
result = await form.show(player);
} catch {
session.open = false;
if (isActive(player, session)) system.runTimeout(() => showButton(player, session), RETRY_DELAY);
return;
}
session.open = false;
if (session.autoClosed) {
session.autoClosed = false;
if (isActive(player, session)) system.runTimeout(() => showButton(player, session), GUN_RETRY_DELAY);
return;
}
if (result.canceled && UI.FormCancelationReason && result.cancelationReason === UI.FormCancelationReason.UserBusy) {
if (isActive(player, session)) system.runTimeout(() => showButton(player, session), BUSY_RETRY_DELAY);
return;
}
session.move = null;
if (result.canceled) { try { player.sendMessage("§7Move cancelled."); } catch (e) {} }
if (!result.canceled) {
const sel = result.selection;
const name = which === "i" ? "Inspect" : "Reload";
if (sel < CELL_COUNT) {
const l = getLayout(player);
l[which] = sel;
saveLayout(player, l);
try { player.sendMessage("§a" + name + " button moved to square " + (sel + 1) + " (row " + (Math.floor(sel / 10) + 1) + ", column " + ((sel % 10) + 1) + ")."); } catch (e) {}
} else if (sel === CELL_COUNT + 1) {
saveLayout(player, { i: null, r: null });
try { player.sendMessage("§aButtons reset to the default layout."); } catch (e) {}
} else if (sel === CELL_COUNT) {
try { player.sendMessage("§7Move cancelled."); } catch (e) {}
}
}
if (isActive(player, session)) system.runTimeout(() => showButton(player, session), 1);
}
async function showButton(player, session) {
if (!isActive(player, session)) return;
if (player.hasTag("inWorkbench")) {
system.runTimeout(() => showButton(player, session), BUSY_RETRY_DELAY);
return;
}
if (!session.move && !isHoldingGun(player)) {
system.runTimeout(() => showButton(player, session), GUN_RETRY_DELAY);
return;
}
if (!isTouchInput(player)) {
system.runTimeout(() => showButton(player, session), MODE_RETRY_DELAY);
return;
}
if (session.move) { await showPlacement(player, session); return; }
let result;
session.open = true;
try {
result = await new UI.ActionFormData()
.title(titleFor(player))
.button("i")
.button("r")
.button("mi")
.button("mr")
.button("f")
.show(player);
} catch {
session.open = false;
if (isActive(player, session)) system.runTimeout(() => showButton(player, session), RETRY_DELAY);
return;
}
session.open = false;
if (session.autoClosed) {
session.autoClosed = false;
if (isActive(player, session)) system.runTimeout(() => showButton(player, session), GUN_RETRY_DELAY);
return;
}
if (result.canceled && UI.FormCancelationReason && result.cancelationReason === UI.FormCancelationReason.UserClosed) {
sessions.delete(player.id);
setButtonOff(player, true);
try { player.sendMessage("§7Button off. Type §f/scriptevent reim:button on§7 to bring it back."); } catch (e) {}
return;
}
if (!result.canceled) {
if (result.selection === 2) session.move = "i";
else if (result.selection === 3) session.move = "r";
if (result.selection === 4) system.run(() => { if (player.isValid) { try { player.runCommand("scriptevent reim:firemode"); } catch (e) {} } });
const cmd = result.selection === 0 ? "scriptevent reim:inspect run"
: result.selection === 1 ? "scriptevent reim:reload run" : null;
if (cmd) {
system.run(() => {
if (player.isValid) { try { player.runCommand(cmd); } catch (e) {} }
});
}
}
const busy = UI.FormCancelationReason && result.cancelationReason === UI.FormCancelationReason.UserBusy;
system.runTimeout(() => showButton(player, session), busy ? BUSY_RETRY_DELAY : 1);
}
const OFF_PROP = "tz_btn_off";
function buttonOff(player) { try { return player.getDynamicProperty(OFF_PROP) === true; } catch (e) { return false; } }
function setButtonOff(player, off) { try { player.setDynamicProperty(OFF_PROP, off ? true : undefined); } catch (e) {} }
function startButton(player) {
if (!player.isValid || sessions.has(player.id) || buttonOff(player)) return;
const session = {};
sessions.set(player.id, session);
system.runTimeout(() => showButton(player, session), INITIAL_DELAY);
}
function stopButton(playerId) {
sessions.delete(playerId);
}
world.afterEvents.playerSpawn.subscribe(({ player }) => startButton(player));
world.afterEvents.entityDie.subscribe(({ deadEntity }) => {
if (deadEntity.typeId !== "minecraft:player") return;
stopButton(deadEntity.id);
try { UI.uiManager.closeAllForms(deadEntity); } catch {}
});
world.afterEvents.playerLeave.subscribe(({ playerId }) => stopButton(playerId));
world.afterEvents.worldLoad.subscribe(() => {
for (const player of world.getAllPlayers()) startButton(player);
});
system.afterEvents.scriptEventReceive.subscribe((event) => {
if (event.id !== "reim:button") return;
const player = event.sourceEntity;
if (!player || player.typeId !== "minecraft:player") return;
if (event.message === "off") { stopButton(player.id); setButtonOff(player, true); try { UI.uiManager.closeAllForms(player); } catch (e) {} player.sendMessage("§7Button off. Type §f/scriptevent reim:button on§7 to bring it back."); }
else if (event.message === "on") { setButtonOff(player, false); startButton(player); player.sendMessage("§aButton on."); }
});
system.afterEvents.scriptEventReceive.subscribe((event) => {
if (event.id !== "reim:move" && event.id !== "reim:layout" && event.id !== "reim:longpress") return;
const player = event.sourceEntity;
if (!player || player.typeId !== "minecraft:player") return;
const msg = (event.message ?? "").trim().toLowerCase();
const say = (t) => { try { player.sendMessage(t); } catch (e) {} };
if (event.id === "reim:layout") {
if (msg === "reset") { saveLayout(player, { i: null, r: null }); say("§aButtons reset to the default layout."); }
else say("§7Usage: §f/scriptevent reim:layout reset");
return;
}
if (event.id === "reim:longpress") {
if (msg === "on" || msg === "off") {
try { player.setDynamicProperty(LONGPRESS_PROP, msg === "on"); } catch (e) {}
say(msg === "on"
? "§aLong press enabled (experimental). Move a button once with §f/scriptevent reim:move inspect§a, then long press a button to move it."
: "§7Long press disabled.");
} else say("§7Usage: §f/scriptevent reim:longpress on|off");
return;
}
const which = msg === "inspect" || msg === "i" ? "i" : msg === "reload" || msg === "r" ? "r" : null;
if (!which) { say("§7Usage: §f/scriptevent reim:move inspect§7 or §f/scriptevent reim:move reload"); return; }
if (!isTouchInput(player)) { say("§cThe on-screen buttons only exist on touch input."); return; }
if (!sessions.has(player.id)) startButton(player);
const session = sessions.get(player.id);
if (!session) return;
session.move = which;
if (session.open) {
session.autoClosed = true;
try { UI.uiManager.closeAllForms(player); } catch (e) { session.autoClosed = false; }
}
});
system.afterEvents.scriptEventReceive.subscribe((event) => {
if (event.id !== "reim:reload" && event.id !== "reim:inspect") return;
const player = event.sourceEntity;
if (!player || player.typeId !== "minecraft:player") return;
if (player.hasTag("inWorkbench")) return;
const held = player.getComponent("minecraft:equippable")?.getEquipment("Mainhand");
if (!isGun(held?.typeId)) return;
pulse(player, event.id === "reim:reload" ? "tz_reload" : "tz_inspect");
});
const LEFTOVER_ITEM = "vep:hud_blank";
function clearLeftovers(player) {
try {
const inv = player.getComponent("minecraft:inventory")?.container;
if (!inv) return;
let stuck = false;
for (let i = 0; i < inv.size; i++) {
if (inv.getItem(i)?.typeId !== LEFTOVER_ITEM) continue;
inv.setItem(i, undefined);
if (inv.getItem(i)?.typeId === LEFTOVER_ITEM) stuck = true;
}
if (stuck) player.runCommand("clear @s " + LEFTOVER_ITEM);
} catch (e) {}
}
world.afterEvents.playerSpawn.subscribe(({ player }) => system.runTimeout(() => clearLeftovers(player), 10));
system.runInterval(() => {
for (const player of world.getAllPlayers()) clearLeftovers(player);
}, 20);
system.runInterval(() => {
for (const player of world.getAllPlayers()) {
const session = sessions.get(player.id);
if (!session || !session.open) continue;
if (isTouchInput(player) && (isHoldingGun(player) || session.move)) continue;
session.autoClosed = true;
try { UI.uiManager.closeAllForms(player); } catch (e) { session.autoClosed = false; }
}
}, 10);
function unlockPlayer(player) {
try { player.removeTag("inWorkbench"); } catch (e) {}
try {
player.inputPermissions.setPermissionCategory(1, true);
player.inputPermissions.setPermissionCategory(2, true);
} catch (e) {}
try { const cur = player.getProperty("vep:wb") ?? 0; if (cur >= 9) player.setProperty("vep:wb", cur % 9); } catch (e) {}
try { player.triggerEvent("vep:noreload"); } catch (e) {}
try { player.runCommand("hud @s reset crosshair"); } catch (e) {}
try { player.runCommand("gamerule sendcommandfeedback true"); } catch (e) {}
}
system.afterEvents.scriptEventReceive.subscribe((event) => {
if (event.id !== "reim:unstuck") return;
const player = event.sourceEntity;
if (!player || player.typeId !== "minecraft:player") return;
unlockPlayer(player);
try { player.sendMessage("§aCamera and movement unlocked."); } catch (e) {}
});
world.afterEvents.playerSpawn.subscribe(({ player }) => {
if (!player.hasTag("inWorkbench")) {
try {
player.inputPermissions.setPermissionCategory(1, true);
player.inputPermissions.setPermissionCategory(2, true);
} catch (e) {}
}
});
