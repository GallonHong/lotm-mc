import { isWeeklyArea } from "./weeklyIsolation.js";
import { infectedPose } from "./infectedPose.js";
import { bossSkillTargets } from "./bossSkillTargets.js";
import { isCombatExcluded } from "./downedTarget.js";
import { isPvpPlayer, isPvpArea } from "./pvpIsolation.js";
import { world, system, EntityDamageCause } from "@minecraft/server";
import { CONFIG, ZONE_DIFFICULTY } from "./config.js";
import { ZoneRegistry } from "./zones.js";
import { SpawnDirector } from "./spawnDirector.js";
import { valid, findTarget, vector, face, telegraph, isFlashDisabled } from "./combatAI.js";

const states = new Map();
const buildStates = new Map();

function stateOf(entity) { return states.get(entity.id) || { phase: "idle", nextTick: 0 }; }
function setState(entity, state) { states.set(entity.id, state); }
function zoneType(entity) {
 try {
  if (entity.hasTag("apoc_zone_extraction")) return "extraction";
  if (entity.hasTag("apoc_zone_outlaw")) return "outlaw";
 } catch {}
 return "law";
}
function damage(entity, target, amount) {
 if (isCombatExcluded(target)) return;
 const multiplier = ZONE_DIFFICULTY[zoneType(entity)]?.skillDamageMultiplier || 1;
 try { target.applyDamage(amount * multiplier, { cause: EntityDamageCause.entityAttack, damagingEntity: entity }); } catch {}
}
function warn(entity, sound = "mob.zombie.say") {
 telegraph(entity, "warning");
 try { entity.dimension.playSound(sound, entity.location, { volume: 1.4, pitch: 0.65 }); } catch {}
}
function nearbyEventCount(entity) {
 try { return entity.dimension.getEntities({ location: entity.location, maxDistance: 32, tags: ["apoc_hostile"] }).length; }
 catch { return 99; }
}
function summon(entity, count, tag) {
 if (nearbyEventCount(entity) >= 24) return;
 const pool = zoneType(entity) === "extraction"
  ? ["runner", "runner", "spitter", "charger", "hunter"]
  : ["basic", "basic", "runner", "spitter"];
 for (let i = 0; i < count; i++) {
  const angle = Math.random() * Math.PI * 2;
  const location = SpawnDirector.findGround(entity.dimension, entity.location, 4, 9);
  if (!location) continue;
  SpawnDirector.spawnAt(entity.dimension, location, pool[Math.floor(Math.random() * pool.length)], [tag], zoneType(entity));
 }
}

function tickShrieker(entity, now) {
 const state = stateOf(entity);
 if (now < state.nextTick) return;
 const target = findTarget(entity, 24);
 if (!target) return setState(entity, { phase: "idle", nextTick: now + 20 });
 face(entity, target.location);
 if (state.phase !== "scream") {
  try { entity.playAnimation("animation.apoc.infected_skill.shriek", { controller: "apoc_infected_skill", stopExpression: "query.all_animations_finished" }); } catch {}
  warn(entity, "mob.warden.roar");
  try { target.sendMessage("§c尖啸者正在长声蓄力呼叫尸群——尽快集火打断！"); } catch {}
  return setState(entity, { phase: "scream", nextTick: now + 70 });
 }

 // 附近丧尸数量上限防护：若 16 格内已有 5 只以上感染者，不再继续暴兵
 try {
  const nearbyInfected = entity.dimension.getEntities({
   location: entity.location,
   maxDistance: 16,
   tags: ["apoc_hostile"]
  });
  if (nearbyInfected.length < 5) {
   summon(entity, zoneType(entity) === "law" ? 2 : 3, "apoc_shrieker_reinforcement");
  }
 } catch {
  summon(entity, 2, "apoc_shrieker_reinforcement");
 }

 // 冷却延长至 36 秒 (720 ticks)
 setState(entity, { phase: "cooldown", nextTick: now + 720 });
}

function tickCharger(entity, now) {
 const state = stateOf(entity);
 if (state.phase === "charge") {
  if (now >= state.endTick) return setState(entity, { phase: "cooldown", nextTick: now + 100 });
  try { entity.applyImpulse({ x: state.direction.x * 0.42, y: 0.02, z: state.direction.z * 0.42 }); } catch {}
  const target = findTarget(entity, 2.3);
  if (target && target.id !== state.hitId) {
   damage(entity, target, 8);
   try { target.applyKnockback(state.direction.x, state.direction.z, 2.4, 0.25); } catch {}
   setState(entity, { ...state, hitId: target.id });
  }
  return;
 }
 if (now < state.nextTick) return;
 const target = findTarget(entity, 20);
 if (!target) return setState(entity, { phase: "idle", nextTick: now + 12 });
 if (state.phase !== "windup") {
  face(entity, target.location); warn(entity, "mob.ravager.roar");
  infectedPose(entity, "charge_ready");
  try { target.sendMessage("§6冲锋者俯身蓄力——离开它的直线！"); } catch {}
  return setState(entity, { phase: "windup", targetId: target.id, nextTick: now + 24 });
 }
 const direction = vector(entity.location, target.location);
 infectedPose(entity, "charge");
 setState(entity, { phase: "charge", direction, endTick: now + 22, hitId: "" });
}

function tickHunter(entity, now) {
 const state = stateOf(entity);
 if (now < state.nextTick) return;
 const target = findTarget(entity, 16);
 if (!target) return setState(entity, { phase: "idle", nextTick: now + 12 });
 if (state.phase !== "windup") {
  face(entity, target.location); warn(entity, "mob.cat.hiss");
  infectedPose(entity, "pounce_ready");
  try { target.sendMessage("§e猎手正在蓄力扑击！"); } catch {}
  return setState(entity, { phase: "windup", targetId: target.id, nextTick: now + 18 });
 }
 const direction = vector(entity.location, target.location);
 infectedPose(entity, "pounce");
 try { entity.applyImpulse({ x: direction.x * 0.95, y: 0.48, z: direction.z * 0.95 }); } catch {}
 system.runTimeout(() => {
  if (!valid(entity)) return;
  const victim = findTarget(entity, 2.8);
  if (victim) damage(entity, victim, 7);
 }, 8);
 setState(entity, { phase: "cooldown", nextTick: now + 90 });
}

function skillTarget(entity, radius) {
 const player = findTarget(entity, radius);
 if (player) return player;
 return entity.dimension.getEntities({location: entity.location, maxDistance: radius, type: "apoc:imperial_patrol"})
  .find(target => !isCombatExcluded(target));
}

function tickTyrant(entity, now) {
 const state = stateOf(entity);
 if (now < state.nextTick) return;
 const target = skillTarget(entity, 14);
 if (!target) return setState(entity, { phase: "idle", nextTick: now + 16 });
 if (state.phase !== "slam") {
  infectedPose(entity, "slam_ready");
  warn(entity, "mob.ravager.roar");
  return setState(entity, { phase: "slam", nextTick: now + 30 });
 }
 infectedPose(entity, "slam");
 try { entity.dimension.spawnParticle("minecraft:large_explosion", entity.location); } catch {}
 for (const player of bossSkillTargets(entity.dimension, entity.location, 6)) damage(entity, player, 12);
 setState(entity, { phase: "cooldown", nextTick: now + 120 });
}

function tickBroodmother(entity, now) {
 const state = stateOf(entity);
 if (now < state.nextTick) return;
 const target = skillTarget(entity, 32);
 if (!target) return setState(entity, { phase: "idle", nextTick: now + 20 });
 if (state.phase !== "summon") {
  infectedPose(entity, "summon_ready");
  warn(entity, "mob.enderdragon.growl");
  try { target.sendMessage("§4召唤母体正在孕育尸潮——立即集火！"); } catch {}
  return setState(entity, { phase: "summon", nextTick: now + 50 });
 }
 infectedPose(entity, "summon");
 summon(entity, 6, "apoc_broodmother_spawn");
 setState(entity, { phase: "cooldown", nextTick: now + 220 });
}

function tryBuild(entity, now) {
 if (!entity.typeId.startsWith("apoc:infected_") || !valid(entity) || entity.hasTag("daily_event_entity")) return;
 const dim = entity.dimension, pos = entity.location;
 const prev = buildStates.get(entity.id);
 if (prev && now < prev.nextTick) return;
 const zone = ZoneRegistry.resolve(dim.id, pos);
 if (zone.type !== "outlaw" || isPvpArea(dim.id, pos) || isWeeklyArea(dim.id, pos)) return;
 const target = findTarget(entity, 16);
 if (!target || target.location.y - pos.y < 1.2 || !entity.isOnGround || isFlashDisabled(entity)) {
  buildStates.delete(entity.id);
  return;
 }
 const sameChase = prev?.target === target.id && now - prev.nextTick <= CONFIG.builderCheckInterval * 2;
 const placed = sameChase ? prev.placed : 0;
 const state = { target: target.id, x: pos.x, z: pos.z, y: pos.y, placed, nextTick: now };
 buildStates.set(entity.id, state);
 if (!sameChase || placed >= 2 || Math.hypot(pos.x-prev.x, pos.y-prev.y, pos.z-prev.z) > 0.45) return;
 const total = Number(entity.getDynamicProperty("apoc:steps_placed") || 0);
 if (total >= CONFIG.builderMaxBlocksPerMob) return;
 const tx = target.location.x - pos.x, tz = target.location.z - pos.z;
 const dx = Math.abs(tx) >= Math.abs(tz) ? Math.sign(tx) || 1 : 0;
 const dz = dx ? 0 : Math.sign(tz);
 const x = Math.floor(pos.x) + dx, y = Math.floor(pos.y + 0.05), z = Math.floor(pos.z) + dz;
 // The two shoulders of a pillar remain reachable when the block straight ahead is occupied.
 for (const side of [0, 1, -1]) {
  const cell = { x: x + side*dz, y, z: z - side*dx };
  const block = dim.getBlock(cell);
  if (!block?.isAir || !block.above()?.isAir || !block.above(2)?.isAir) continue;
  const floor = block.below();
  if (!floor || floor.isAir || floor.isLiquid || floor.isSolid === false) continue;
  if (isPvpArea(dim.id, cell) || isWeeklyArea(dim.id, cell) || ZoneRegistry.resolve(dim.id, cell).type !== "outlaw") continue;
  block.setType("minecraft:cobblestone");
  entity.setDynamicProperty("apoc:steps_placed", total + 1);
  infectedPose(entity, "build", "apoc_infected_build");
  state.placed++;
  state.nextTick = now + CONFIG.builderCooldownTicks;
  break;
 }
}

export class SpecialInfectedAI {
 static nextBuildCheck = 0;
 static nextCleanup = 600;
 static tick() {
  const now = system.currentTick;
  const players = world.getAllPlayers();
  if (!players.length) return;
  const handlers = {
   "apoc:infected_shrieker": tickShrieker,
   "apoc:infected_charger": tickCharger,
   "apoc:infected_hunter": tickHunter,
   "apoc:infected_tyrant": tickTyrant,
   "apoc:infected_broodmother": tickBroodmother
  };
  const seen = new Set();
  const seenBuild = new Set();
  const doBuild = now >= this.nextBuildCheck;
  if (doBuild) this.nextBuildCheck = now + CONFIG.builderCheckInterval;
  for (const player of players) {
   let dim, loc;
   try { dim = player.dimension; loc = player.location; } catch { continue; }
   for (const [typeId, handler] of Object.entries(handlers)) {
    for (const entity of dim.getEntities({ location: loc, maxDistance: 48, type: typeId })) {
     if (seen.has(entity.id) || !valid(entity)) continue;
     seen.add(entity.id);
     if (isFlashDisabled(entity)) {
      const phase = states.get(entity.id)?.phase;
      if (["windup", "charge", "slam", "summon", "scream"].includes(phase)) infectedPose(entity, "release");
      setState(entity, { phase: "stunned", nextTick: now + 12 });
      continue;
     }
     handler(entity, now);
    }
   }
   if (doBuild && dim.id === CONFIG.overworld) {
    for (const entity of dim.getEntities({ location: loc, maxDistance: 48, tags: ["apoc_hostile"] })) {
     if (seenBuild.has(entity.id)) continue;
     seenBuild.add(entity.id);
     try { tryBuild(entity, now); } catch {}
    }
   }
  }
  if (now >= this.nextCleanup) {
   this.nextCleanup = now + 600;
   for (const [id, state] of states) if (now - Number(state.nextTick || 0) > 2400) states.delete(id);
   for (const [id, state] of buildStates) if (now - Number(state.nextTick || 0) > 2400) buildStates.delete(id);
  }
 }
}
