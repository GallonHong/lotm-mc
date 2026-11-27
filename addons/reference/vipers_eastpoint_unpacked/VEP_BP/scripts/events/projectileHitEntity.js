// This Code Is By @dvixoofficial You Shameless Stealer


import { world, system, Player, GameMode, EntityDamageCause } from "@minecraft/server";
import { damage_list, armor_piercing_list, armor_test } from "../global/damage.js";
const PROTECTED_VEHICLES = [
"msd:bmp3", "msd:blackhawk", "msd:humvee1", "msd:humvee3", "msd:gaztigr1",
"msd:t90seat1", "msd:t90seat2", "msd:t90seat3",
"msd:abramsseat1", "msd:abramsseat2", "msd:abramsseat3"
];
function dbg(msg) {
try { if (world.getDynamicProperty("tac_debug")) world.sendMessage("§e[TAC] " + msg); } catch (e) {}
}
system.afterEvents.scriptEventReceive.subscribe((ev) => {
if (ev.id !== "tac:debug") return;
const on = ev.message.trim().toLowerCase() === "on";
world.setDynamicProperty("tac_debug", on);
world.sendMessage("§e[TAC] damage debug " + (on ? "ON" : "OFF"));
});
function getGamemode(player) {
if (typeof player.getGameMode === "function") return player.getGameMode();
for (const gameMode of Object.values(GameMode)) {
if (world.getPlayers({ name: player.name, gameMode }).length > 0) return gameMode;
}
return null;
}
const NON_BLEEDERS = /(bmp|humvee|blackhawk|gaztigr|t90|abrams|truck|jeep|tank|heli|car$)/i;
function bleeds(target) {
try {
if (target instanceof Player) return true;
if (NON_BLEEDERS.test(target.typeId)) return false;
if (target.matches({ families: ["inanimate", "minecart", "boat"] })) return false;
return !!target.getComponent("minecraft:health");
} catch (e) { return false; }
}
const BLOOD_COLOR = { "minecraft:creeper": "green", "minecraft:warden": "blue", "minecraft:pig": "pink" };
function spawnBlood(target, loc, amount) {
try {
const dim = target.dimension;
const at = loc ?? { x: target.location.x, y: target.location.y + 1, z: target.location.z };
const col = BLOOD_COLOR[target.typeId];
const sfx = col ? "_" + col : "";
dim.spawnParticle("vep:blood" + sfx, at);
dim.spawnParticle("vep:blood_splat" + sfx, at);
if (amount >= 20) dim.spawnParticle("vep:blood" + sfx, at);
const pitch = (0.9 + Math.random() * 0.25).toFixed(2);
dim.runCommand(`playsound tac_guns.blood_hit @a ${at.x.toFixed(2)} ${at.y.toFixed(2)} ${at.z.toFixed(2)} 1 ${pitch}`);
} catch (e) {  }
}
function friendlyFire(target, source) {
if (!source) return false;
if (target.hasTag("TeamRed") && source.hasTag("TeamRed")) return true;
if (target.hasTag("TeamBlue") && source.hasTag("TeamBlue")) return true;
return false;
}
function applyBulletDamage(target, amount, source) {
const health = target.getComponent("minecraft:health");
if (!health || amount <= 0) { dbg("no health component / zero amount"); return; }
const opts = source
? { cause: EntityDamageCause.entityAttack, damagingEntity: source }
: { cause: EntityDamageCause.override };
const dealDamage = (amt) => {
try { return target.applyDamage(amt, opts); }
catch (e) {
dbg("applyDamage failed (" + e + "), retrying with override");
return target.applyDamage(amt, { cause: EntityDamageCause.override });
}
};
const before = health.currentValue;
if (before - amount > 0) {
try { health.setCurrentValue(before - amount); } catch (e) { dbg("setCurrentValue threw: " + e); }
system.runTimeout(() => {
try {
const h = target.getComponent("minecraft:health");
if (h && h.currentValue >= before) {
dbg("setCurrentValue ignored, using applyDamage");
dealDamage(amount);
}
} catch (e) { dbg("fallback failed: " + e); }
}, 1);
dbg("hp " + before + " -> " + (before - amount));
} else {
try { dealDamage(before + 1000); dbg("lethal applyDamage"); } catch (e) { dbg("lethal failed: " + e); }
}
}
world.afterEvents.projectileHitEntity.subscribe((data) => {
const { projectile, source } = data;
const hit = data.getEntityHit();
const target = hit?.entity;
dbg("hit event: " + projectile?.typeId + " -> " + target?.typeId);
if (!target || !projectile) return;
const typeId = projectile.typeId;
const isNormal = typeId in damage_list;
const isPiercing = typeId in armor_piercing_list;
if (!isNormal && !isPiercing) { dbg("bullet not in damage_list: " + typeId); return; }
const sourceRide = source?.getComponent?.("minecraft:riding")?.entityRidingOn;
if (sourceRide && sourceRide.id === target.id) return;
if (target.matches({ families: ["immortal"] })) return;
try { projectile.remove(); } catch (e) {  }
if (friendlyFire(target, source)) { dbg("skipped: friendly fire"); return; }
if (target instanceof Player) {
const mode = getGamemode(target);
dbg("target player mode: " + mode);
if (mode === GameMode.Spectator || mode === GameMode.Creative) { dbg("skipped: creative/spectator"); return; }
const ride = target.getComponent("minecraft:riding")?.entityRidingOn;
if (ride && PROTECTED_VEHICLES.includes(ride.typeId)) return;
}
const amount = isPiercing ? armor_piercing_list[typeId] : damage_list[typeId];
if (!(amount > 0)) return;
if (target instanceof Player) {
const reduced = isPiercing ? amount : Math.max(0, amount - armor_test(target));
applyBulletDamage(target, reduced, source);
if (bleeds(target)) spawnBlood(target, data.location, amount);
} else if (bleeds(target)) {
spawnBlood(target, data.location, amount);
}
});
