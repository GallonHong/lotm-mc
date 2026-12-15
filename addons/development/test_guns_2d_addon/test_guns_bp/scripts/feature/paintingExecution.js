// Event and weekly instances may reuse the same entity model.
const bosses=new Set(['abomination','mutant_drowned','mutant_enderman','mutant_iron_golem',
 'mutant_lobber','mutant_skeleton','mutant_zombie','sandworm','siren_head'].map(id=>'apoc_boss:'+id));

function weekly(e) {
 if(e.hasTag('weekly:boss')) return true;
 return e.typeId.startsWith('apoc_boss:') && e.getProperty?.('apoc_boss:weekly_instance')===true;
}

function boss(e) {
 if(bosses.has(e.typeId) || e.hasTag('apoc_patrol_captain') || e.hasTag('daily_imperial_captain') ||
    e.hasTag('apoc_extraction_boss') || e.hasComponent?.('minecraft:boss')) return true;
 return ['boss','apoc_boss','imperial_captain'].some(f=>e.matches({families:[f]}));
}

function regularTroop(e) {
 return e.typeId==='apoc:imperial_patrol' || e.typeId.startsWith('apoc:infected_') ||
  (e.typeId.startsWith('apoc:') && e.matches({families:['infected']}));
}
function hostileMinion(e) {
 if(regularTroop(e)) return true;
 if(e.hasTag('daily_dungeon_enemy')) return true;
 if(e.hasTag('sapi_npc') || e.hasTag('vendor') || e.getComponent('minecraft:tameable')?.isTamed) return false;
 return ['monster','hostile','apoc_hostile'].some(f=>e.matches({families:[f]}));
}

// Resolve on the original damage event to retain attribution, protection and loot.
// The active round's finale marker also follows its splash and delayed burst.
export function legendaryImpact(target, gun, damage, random=Math.random, result) {
 if(!(damage>0) || !Number.isFinite(damage)) return damage;
 const scroll=gun.id==='test_gun:type19_scroll' && !gun.skillDamage && !gun.damageOverTime;
 const silver=gun.id==='test_gun:malorian_3516' && gun.finale===true && !gun.damageOverTime;
 if(!scroll && !silver) return damage;
 try {
  const id=target.typeId;
  if(id==='apoc:pvp_bot') return damage;
  const protectedTier=id==='minecraft:player'||weekly(target);
  const archiveBoss=target.hasTag('daily_archive_boss');
  if(scroll && (protectedTier || random()>=.05)) return damage;
  const hp=target.getComponent('minecraft:health');
  const current=hp?.currentValue, max=hp?.effectiveMax;
  if(!Number.isFinite(current)||!Number.isFinite(max)||max<=0||current<=damage) return damage;
  if(silver) {
   const cutoff=protectedTier ? 1 : 3;
   if((current-damage)*10>=max*cutoff) return damage;
   if(!protectedTier && !archiveBoss && !boss(target) && !hostileMinion(target)) return damage;
   if(result) result.kind='silver';
   return current;
  }
  // Tyrants and broodmothers belong to both families. Boss rules take priority.
  if(archiveBoss || boss(target)) {
   const breakDamage=max*.05;
   if(result && breakDamage>damage) result.kind='break';
   return Math.max(damage,breakDamage);
  }
  if(regularTroop(target)) {
   if(result) result.kind='cut';
   return current;
  }
 } catch { /* An unavailable entity must not suppress the ordinary hit. */ }
 return damage;
}

// Only a confirmed lethal proc gets a kill effect. Matching a death event also
// works for mobs whose entity handle is invalid by the time applyDamage returns.
const pending = new Map();
export function observeExecutionDeath(event) {
 if (!pending.size) return;
 const state=pending.get(event.deadEntity.id);
 if (!state || event.damageSource?.damagingEntity?.id !== state.owner) return;
 state.dead=true;
 if (state.accepted) finish(state);
}
function finish(state) {
 if (pending.get(state.id)!==state) return;
 pending.delete(state.id);
 if (state.dead && state.accepted) show(state);
}

function show({dim,feet,kind,back,round}) {
 const point=(y,depth=0)=>({x:feet.x+back.x*depth,y:feet.y+y,z:feet.z+back.z*depth});
 const emit=(id,y,depth=0)=>{
  try { dim.spawnParticle('test_gun:'+id,point(y,depth)); } catch {}
 };
 if(kind==='silver') {
  if(round) round.executed=true;
  emit('execution_torch',.08);
  emit('execution_wings',1.6,.45);
  emit('execution_coals',.3);
 } else {
  const boss=kind==='break';
  emit(boss?'execution_enso':'execution_brush',1.12);
  if(!boss) emit('ink_splash',1.05);
  emit(boss?'execution_break':'execution_cut',1.7,-.38);
  if(boss) try { dim.playSound('test_gun.ink_fracture',point(1),{volume:.84,pitch:1}); } catch {}
 }
}

export function prepareFeedback(target,shooter,kind,round) {
 if(!kind) return;
 try {
  const feet=target.location,origin=shooter.location;
  const dx=feet.x-origin.x,dz=feet.z-origin.z,len=Math.hypot(dx,dz)||1;
  const state={id:target.id,owner:shooter.id,dim:target.dimension,feet,kind,round,back:{x:dx/len,z:dz/len}};
  if(kind!=='break') pending.set(state.id,state);
  return state;
 } catch { return; }
}
export function confirmFeedback(state,applied,target,system) {
 if(!state) return;
 try {
  state.accepted=applied===true;
  if(state.kind==='break') {
   if(state.accepted) show(state);
   return;
  }
  if(!state.accepted || state.dead) return finish(state);
  try {
   const hp=target.getComponent('minecraft:health')?.currentValue;
   if(Number.isFinite(hp)){
    state.dead=hp<=0;
    return finish(state);
   }
  } catch {}
  system.runTimeout(()=>finish(state),2);
 } catch { if(pending.get(state.id)===state) pending.delete(state.id); }
}
