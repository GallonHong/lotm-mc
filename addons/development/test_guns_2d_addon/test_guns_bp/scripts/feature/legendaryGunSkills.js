import { system } from '@minecraft/server';
import { DamageHandler } from './damageHandler.js';
import { isCombatDowned, pvpCanAttack, pvpMatch } from './utils/pvpRules.js';
import { isProtectedTeammate } from './utils/teamRules.js';
import { clipSegment } from './utils/muzzleUtils.js';

const CREATION = 'test_gun:kc17_creation';
const BLADES = 'test_gun:dualblade_saint';
const CHIP_COUNT = 'test_gun:creation_chips';
const states = new Map();
const WORKSHOP = 'test_gun:creation_workshop';
const protectedTypes = new Set([
 'minecraft:armor_stand', 'minecraft:npc', 'minecraft:villager', 'minecraft:villager_v2',
 'minecraft:wandering_trader', 'test_gun:baizhan_mount',
]);

function context(player) {
 return player.dimension.id + '/' + pvpMatch(player);
}

function syncWorkshop(player, state) {
 const count = (state?.chips ?? 0) + (state?.bonus ?? 0);
 try {
  if (player.getProperty(CHIP_COUNT) !== count) player.setProperty(CHIP_COUNT, count);
  const active = (state?.workshopEnd ?? 0) > system.currentTick;
  if (player.getProperty(WORKSHOP) !== active) player.setProperty(WORKSHOP, active);
 } catch {}
}

function stateFor(player) {
 const current = context(player);
 let state = states.get(player.id);
 if (!state || state.context !== current) {
  state = { owner: player, context: current, chips: 0, hits: 0, bonus: 0, pulses: 0, workshopEnd: 0,
   bladeEnd: 0, first: '', marks: new Map(), cooldowns: new Map() };
  states.set(player.id, state);
  syncWorkshop(player, state);
 }
 return state;
}

function clearWorkshop(state) {
 state.workshopEnd = 0;
 state.bonus = 0;
 state.pulses = 0;
 syncWorkshop(state.owner, state);
}

function protectedTarget(player, target) {
 try {
  if (!target?.isValid || target.id === player.id || target.dimension.id !== player.dimension.id ||
      isProtectedTeammate(player, target) || protectedTypes.has(target.typeId) ||
      target.typeId.startsWith('daily:lore_npc_') || target.typeId.includes('hud') ||
      target.hasTag('sapi_npc') || target.hasTag('vendor')) return true;
  if (target.typeId === 'minecraft:player') return ['creative', 'spectator'].includes(String(target.getGameMode?.()).toLowerCase());
  const family = target.getComponent('minecraft:type_family');
  if (family?.hasTypeFamily('npc') || family?.hasTypeFamily('decoration')) return true;
  const tameable = target.getComponent('minecraft:tameable');
  if (!tameable?.isTamed) return false;
  const owner = tameable.tamedToPlayer;
  return tameable.tamedToPlayerId === player.id || (owner && isProtectedTeammate(player, owner));
 } catch { return true; }
}

function validEnemy(player, target) {
 try {
  if (protectedTarget(player, target) || isCombatDowned(target) ||
      !(target.getComponent('minecraft:health')?.currentValue > 0)) return false;
  const family = target.getComponent('minecraft:type_family');
  if (['inanimate', 'vehicle', 'projectile'].some(f => family?.hasTypeFamily(f))) return false;
  return !target.getComponent('minecraft:tameable')?.isTamed;
 } catch { return false; }
}

function hostileSplash(player, target) {
 if (!validEnemy(player, target)) return false;
 if (target.typeId === 'minecraft:player') return true;
 const family = target.getComponent('minecraft:type_family');
 return ['monster','undead','boss','apoc_boss','illager','hostile'].some(f => family?.hasTypeFamily(f)) ||
  target.target?.id === player.id;
}

function spawn(dim, particle, position) {
 try { dim.spawnParticle('test_gun:' + particle, position); } catch {}
}

function line(dim, particle, a, b, count) {
 for (let i = 0; i <= count; i++) {
  const t = i/count;
  spawn(dim, particle, { x: a.x+(b.x-a.x)*t, y: a.y+(b.y-a.y)*t, z: a.z+(b.z-a.z)*t });
 }
}

function markFX(player, target, complete, slash = false) {
 const p = target.location, view = player.location;
 const dx = view.x-p.x, dz = view.z-p.z, length = Math.hypot(dx,dz) || 1;
 const head = target.getHeadLocation();
 const center = {x:p.x+dx/length*.35, y:(p.y+head.y)*.5, z:p.z+dz/length*.35};
 const size = slash ? .75 : .26;
 const stroke = side => {
  const x=dz/length*size*side, z=-dx/length*size*side;
  line(target.dimension, slash ? 'saint_slash' : 'saint_mark',
   {x:center.x-x,y:center.y-size,z:center.z-z},{x:center.x+x,y:center.y+size,z:center.z+z},slash ? 12 : 6);
 };
 stroke(1);
 if (complete) stroke(-1);
}

function abilityHit(player, target, gun, fraction, position) {
 if (!validEnemy(player,target) || !pvpCanAttack(player)) return;
 // This calls only damage settlement; shot counters and marks live at the ray entry point.
 DamageHandler.handleHit(null, player, target, { ...gun, disableHeadshot:true,
  skipScriptKnockback:true, stats:{...gun.stats, damage:gun.stats.damage*fraction} }, position);
}

function kcHit(player, target, gun, state, muzzle, impact) {
 state.hits++;
 if (state.hits === 3) {
  state.hits = 0;
  if (state.chips < 3) {
   state.chips++;
   spawn(player.dimension,'creation_chip',muzzle);
  }
 }
 if (system.currentTick < state.workshopEnd && state.pulses < 4 && state.bonus+state.chips > 0) {
  if (state.bonus) state.bonus--; else state.chips--;
  state.pulses++;
  const dist = Math.hypot(impact.x-muzzle.x,impact.y-muzzle.y,impact.z-muzzle.z);
  line(player.dimension,'creation_pulse',muzzle,impact,Math.max(2,Math.min(32,Math.ceil(dist/.45))));
  spawn(player.dimension,'creation_chip',impact);
  abilityHit(player,target,gun,.5,impact);
 }
 syncWorkshop(player,state);
}

function bladeHit(player, target, targetId, gun, state, impact, close, mark) {
 const now=system.currentTick;
 if (mark && now < mark.end && now < state.bladeEnd) {
  state.marks.delete(targetId);
  state.bladeEnd=0;
  state.first='';
  // The initial bullet can kill the marked target. Keep its confirmed impact as the burst origin.
  if (validEnemy(player,target)) markFX(player,target,true,true);
  spawn(player.dimension,'saint_slash',impact);
  abilityHit(player,target,gun,1,impact);
  for (const other of player.dimension.getEntities({location:impact,maxDistance:3})) {
   if (other.id === targetId || !hostileSplash(player,other)) continue;
   const pos=other.getHeadLocation();
   if (clipSegment(player.dimension,impact,pos).blocked) continue;
   abilityHit(player,other,gun,.5,pos);
  }
  return;
 }
 if (!close || !validEnemy(player,target)) { state.first=''; return; }
 if (mark && mark.end > now) { state.first=''; return; }
 if (state.first === targetId) {
  state.first='';
  state.marks.set(targetId,{target,end:now+80});
  markFX(player,target,true);
 } else {
  state.first=targetId;
  markFX(player,target,false);
 }
}

export const LegendaryGunSkills = {
 supports(gun) { return gun?.id === CREATION || gun?.id === BLADES; },
 getRemainingCooldown(player,gun) {
  return Math.max(0,Math.ceil(((states.get(player.id)?.cooldowns.get(gun?.id) ?? 0)-system.currentTick)/20));
 },
 activate(player,gun) {
  if (!this.supports(gun) || !pvpCanAttack(player) || isCombatDowned(player)) return false;
  const state=stateFor(player), now=system.currentTick;
  if (this.getRemainingCooldown(player,gun)>0) return false;
  state.cooldowns.set(gun.id,now+Math.round(gun.skillCooldownSec*20));
  const expires=now+Math.round(gun.skillDurationSec*20);
  if (gun.id===CREATION) {
   state.workshopEnd=expires;
   state.bonus=1;
   state.pulses=0;
   syncWorkshop(player,state);
   spawn(player.dimension,'creation_chip',player.getHeadLocation());
  } else state.bladeEnd=expires;
  return true;
 },
 directShot(player,gun,target,muzzle,impact,token) {
  if (!pvpCanAttack(player) || isCombatDowned(player)) return;
  const state=stateFor(player);
  if (protectedTarget(player, target)) {
   if (gun.id === BLADES) state.first = '';
   return;
  }
  // Ordinary bullets retain the common damage path, including vehicles and PvP finishers.
  // Eligibility for chips and marks is captured before that hit can kill the target.
  const eligible = validEnemy(player, target);
  const targetId=target.id;
  const a=player.location,b=target.location;
  const close=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=12;
  const mark=state.marks.get(targetId);
  const applied=DamageHandler.handleHit(null,player,target,gun,impact,token);
  if (!eligible || applied !== true) {
   if (gun.id === BLADES) state.first = '';
   return;
  }
  if (states.get(player.id)!==state || !pvpCanAttack(player)) return;
  if (gun.id===CREATION) kcHit(player,target,gun,state,muzzle,impact);
  else bladeHit(player,target,targetId,gun,state,impact,close,mark);
 },
 tick(player,gun) {
  const state=states.get(player.id);
  if (!state) {
   if (gun?.id===CREATION) syncWorkshop(player);
   return;
  }
  const now=system.currentTick;
  if (context(player)!==state.context || isCombatDowned(player)) { this.clearEntity(player.id); return; }
  if (state.workshopEnd && (now>=state.workshopEnd || gun?.id!==CREATION)) clearWorkshop(state);
  if (gun?.id!==BLADES) { state.first=''; state.bladeEnd=0; state.marks.clear(); }
  else {
   if (now>=state.bladeEnd) state.bladeEnd=0;
   for (const [id,mark] of state.marks) {
    if (now>=mark.end || !validEnemy(player,mark.target)) state.marks.delete(id);
    else if (now%12===0) markFX(player,mark.target,true);
   }
  }
 },
 status(player,gun) {
  if (!this.supports(gun)) return '';
  const state=states.get(player.id),now=system.currentTick;
  if (gun.id===CREATION) {
   const charge=(state?.chips ?? 0)+(state?.bonus ?? 0);
   const active=state?.workshopEnd>now ? ' §b轨道工坊 '+Math.ceil((state.workshopEnd-now)/20)+'s' : '';
   return '§b晶片 '+charge+active+'§r';
  }
  return state?.bladeEnd>now ? '§c绯光收刃 '+Math.ceil((state.bladeEnd-now)/20)+'s§r' : '';
 },
 clearEntity(entityOrId) {
  const entityId=typeof entityOrId==='string' ? entityOrId : entityOrId?.id;
  const state=states.get(entityId);
  if (state || entityOrId?.typeId==='minecraft:player') syncWorkshop(entityOrId?.typeId === 'minecraft:player' ? entityOrId : state.owner);
  states.delete(entityId);
  for (const active of states.values()) {
   if (active.first===entityId) active.first='';
   active.marks.delete(entityId);
  }
 }
};
