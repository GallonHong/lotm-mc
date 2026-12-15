// MK.VI field care. An ally interaction is consumed even when no healing is due.
import { system } from '@minecraft/server';
import { getHeldGun, getCurrentAmmo, setCurrentAmmo } from './utils/gunUtils.js';
import { hasTag, isCombatDowned, isPvpParticipant, pvpCanAttack, pvpMatch, pvpTeam, pvpWeaponAllowed } from './utils/pvpRules.js';

const states = new Map();
const SELF = { key: 'self', amount: 40, ticks: 400 };
const ALLY = { key: 'ally', amount: 10, ticks: 40 };

function sameGroup(a,b,prefix) {
 const tags = a.getTags().filter(t=>t.startsWith(prefix) && t.length>prefix.length);
 return tags.length===1 && hasTag(b,tags[0]);
}

function friendly(a,b) {
 if (!b || a.id===b.id || a.dimension.id!==b.dimension.id) return false;
 if (b.typeId!=='minecraft:player' && b.typeId!=='apoc:pvp_bot') return false;
 // A party can be split between teams. The active instance takes precedence.
 if (isPvpParticipant(a) || isPvpParticipant(b)) {
  return isPvpParticipant(a) && isPvpParticipant(b) && !!pvpMatch(a) &&
   pvpMatch(a)===pvpMatch(b) && !!pvpTeam(a) && pvpTeam(a)===pvpTeam(b);
 }
 if (b.typeId!=='minecraft:player') return false;
 if (hasTag(a,'weekly:participant') || hasTag(b,'weekly:participant')) {
  return hasTag(a,'weekly:participant') && hasTag(b,'weekly:participant') && sameGroup(a,b,'weekly:room:');
 }
 if (hasTag(a,'daily_in_dungeon') !== hasTag(b,'daily_in_dungeon')) return false;
 return sameGroup(a,b,'sapi_team_');
}

function aimed(player,range) {
 const hits=player.getEntitiesFromViewDirection({
  maxDistance:range, ignoreBlockCollision:false, includeLiquidBlocks:false,
  includePassableBlocks:false, excludeTypes:['minecraft:item','minecraft:xp_orb']
 });
 let nearest;
 for (const hit of hits) {
  if (hit.entity.id===player.id) continue;
  if (!nearest || hit.distance<nearest.distance) nearest=hit;
 }
 return nearest?.entity;
}

function eligible(target) {
 if (isCombatDowned(target) || hasTag(target,'apoc:true_death') ||
     hasTag(target,'pvp:dead') || hasTag(target,'pvp:downed_waiting') ||
     hasTag(target,'pvp:guns_finished')) return false;
 if (isPvpParticipant(target) && !hasTag(target,'pvp:active')) return false;
 return target.typeId!=='minecraft:player' || String(target.getGameMode?.()).toLowerCase()!=='spectator';
}

function apply(player,gun,target,rule) {
 const held=getHeldGun(player);
 if (held?.gun.id!==gun.id || !pvpWeaponAllowed(player,held.item) ||
     !pvpCanAttack(player) || !eligible(player)) return;
 const now=system.currentTick;
 let state=states.get(player.id);
 if (!state) { state={}; states.set(player.id,state); }
 // One input can arrive as both an interaction and a use/swing event.
 if (now < state.debounce) return;
 state.debounce=now+3;
 const note=message=>{state.message=message;state.until=now+25;};
 if (now < state[rule.key]) return note('§e'+(rule===SELF?'自疗':'支援')+'冷却 '+Math.ceil((state[rule.key]-now)/20)+' 秒');
 if (!eligible(target)) return note('§7当前无法治疗');
 const hp=target.getComponent('minecraft:health');
 const before=hp?.currentValue, max=hp?.effectiveMax;
 if (!(before>0) || !Number.isFinite(max) || max<=0) return note('§7当前无法治疗');
 if (before>=max) return note(rule===SELF?'§a生命值已满':'§a队友生命值已满');
 const count=getCurrentAmmo(player,gun);
 if (!(count>=1)) return note('§e弹药不足 · 松开潜行后左键补充');
 if (setCurrentAmmo(player,gun,count-1)!==count-1) return note('§c治疗未生效');
 let gain=0;
 try {
  hp.setCurrentValue(Math.min(max,before+rule.amount));
  gain=hp.currentValue-before;
 } catch {}
 if (!(gain>0)) {
  setCurrentAmmo(player,gun,count);
  return note('§7治疗未生效');
 }
 state[rule.key]=now+rule.ticks;
 const label=rule===SELF?'自疗':'治疗 '+(target.name || '队友');
 note('§a'+label+' +'+Math.round(gain*10)/10);
 try { target.dimension.spawnParticle('makercamp_dr:healing_drone_2',target.location); } catch {}
 try { player.playSound('random.orb',{volume:.65,pitch:1.35}); } catch {}
 if (rule===ALLY && target.typeId==='minecraft:player') {
  try { target.playSound('random.orb',{volume:.5,pitch:1.15}); } catch {}
 }
 return true;
}

export const FieldCare={
 friendly,
 clear(id){ states.delete(id); },
 status(player) {
  const state=states.get(player.id),now=system.currentTick;
  if(state && state.until>now)return state.message;
  const self=state?.self>now?Math.ceil((state.self-now)/20)+'秒':'潜行左键';
  const ally=state?.ally>now?Math.ceil((state.ally-now)/20)+'秒':'右键队友';
  return '§a自疗 §f'+self+'  §b支援 §f'+ally;
 },
 self(player,gun) {
  if (gun?.id!=='test_gun:deagle' || !player.isSneaking) return false;
  return apply(player,gun,player,SELF)===true;
 },
 // null means ordinary interaction, false means an ally was targeted but no
 // resource was spent. Never forward a full-health ally to the damage path.
 ally(player,gun,expectedId) {
  if (gun?.id!=='test_gun:deagle' || player.isSneaking) return null;
  const target=aimed(player,gun.stats.maxRange);
  if ((expectedId && target?.id!==expectedId) || !friendly(player,target)) return null;
  return apply(player,gun,target,ALLY)===true;
 }
};
