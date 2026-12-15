import { Demon } from './possession.js';
import { EntityDamageCause, system } from '@minecraft/server';
import { isCombatDowned, isPvpParticipant, pvpCanAttack, pvpMatch } from './utils/pvpRules.js';
import { isProtectedTeammate } from './utils/teamRules.js';
import { dragonBreath, veilAsh, burnEmbers, pactTrails, offeringFx } from './dbssFx.js';

const states = new Map();
const cap = 12;
const reserveCap = 4;
const riteKey = 'test_gun:dbss_rite';
function setRite(p,value) {
 try {p.setProperty(riteKey,value);} catch {}
 return value;
}
const debtKey='test_gun:dbss_debt';
const fatal=new Set();
function debt(p) {return Number(p.getDynamicProperty(debtKey))||0;}
function tell(p,msg) {try {p.sendMessage('§4[猎魔血契] §r'+msg);} catch {}}

const health = e => e.getComponent('minecraft:health');
const context = p => p.dimension.id + ':' + (isPvpParticipant(p) ? 'match:'+pvpMatch(p) : 'world');
const families = ['monster','infected','apoc_hostile','undead','boss','apoc_boss','illager','hostile'];
function enemy(p,e) {
 try {
  if (!e?.isValid || e.id===p.id || e.dimension.id!==p.dimension.id ||
      isProtectedTeammate(p,e) || isCombatDowned(e) || e.hasTag('apoc:true_death') ||
      ['minecraft:player','minecraft:npc','minecraft:armor_stand','apoc:pvp_bot'].includes(e.typeId) ||
      e.hasTag('sapi_npc') || e.hasTag('vendor') || !(health(e)?.currentValue>0)) return false;
  if (e.getComponent('minecraft:tameable')?.isTamed) return false;
  return e.typeId.startsWith('apoc:infected_') || e.typeId==='apoc:imperial_patrol' || e.hasTag('daily_dungeon_enemy') ||
   e.hasTag('daily_archive_boss') || e.hasTag('apoc_extraction_boss') || e.typeId.startsWith('apoc_boss:') ||
   e.hasTag('weekly:boss') || e.hasComponent?.('minecraft:boss') ||
   families.some(f=>e.matches({families:[f]})) || e.target?.id===p.id;
 } catch {return false;}
}

function sync(p,s,n) {
 if(n<cap && (s.stacks===cap || n===0))try {p.setProperty('test_gun:dbss_awakened',false);} catch {}
 s.stacks=n;
 try {p.setProperty('test_gun:blood_pact',n);} catch {}
}
function state(p) {
 const key=context(p);
 let s=states.get(p.id);
 if (!s || s.context!==key) {
  s={context:key,burns:new Map(),decay:0,reserve:0,loaded:0};
  states.set(p.id,s);
  sync(p,s,0);
 }
 return s;
}
function reward(p,s,origin,kind) {
 s.reserve=Math.min(reserveCap,s.reserve+2);
 s.origin=origin;
 try {
  if (s.lastRound) s.redeemed=true;
  const h=health(p);
  if (h.currentValue>0 && !isCombatDowned(p)) h.setCurrentValue(Math.min(h.effectiveMax,h.currentValue+Demon.recovery(p,kind)));
  const due=debt(p);
  if (due>0) {
   p.setDynamicProperty(debtKey,due-1);
   if (due===1) {
    sync(p,s,cap);
    s.decay=system.currentTick+300;
    tell(p,'§6「契约逆转」三份血债已偿清。现在，轮到恶魔为你效命。');
    p.playSound('beacon.activate');
   } else tell(p,'§c恶魔追债 · 还欠 '+due+' 次猎杀');
  }
 } catch {}
}

// A death may be reported during applyDamage, before it returns. Only credit
// a confirmed fatal application, never a later kill by an unrelated attack.
let pending;
function applyTracked(p,s,e,apply,shot,impact) {
 // Snapshot before applying a potentially lethal hit. Only direct pellets carry a shot.
 const devour=shot?.devourReady && impact?.weekly;
 const prev=pending;
 const hit={source:p.id,target:e.id,dead:false,origin:e.location};
 pending=hit;
 let applied;
 try { applied=apply(); } finally { pending=prev; }
 if (!applied || states.get(p.id)!==s) return applied;
 const now=system.currentTick;
 if (devour) {
  shot.devourReady=false;
  try {
   const h=health(p);
   if (h.currentValue>0 && h.currentValue<h.effectiveMax && !isCombatDowned(p))
    h.setCurrentValue(Math.min(h.effectiveMax,h.currentValue+h.effectiveMax*.02));
  } catch {}
 }
 if (shot && !shot.credited && !Demon.live(p)) {
  shot.credited=true;
  sync(p,s,Math.min(cap,s.stacks+1));
  s.decay=now+300;
  if (s.stacks===cap && shot.level<cap) {
   try {p.playSound('beacon.activate',{pitch:0.65});} catch {}
  }
 }
 let dead=hit.dead;
 try {dead ||= health(e)?.currentValue<=0;} catch {}
 if (impact) Demon.confirm(p,impact,dead);
 if (dead) {
  s.burns.delete(hit.target);
  reward(p,s,hit.origin,impact?.kind);
 } else if (shot && !shot.targets.has(hit.target)) {
  shot.targets.add(hit.target);
  const old=s.burns.get(hit.target);
  // Refresh duration without postponing the next pulse.
  s.burns.set(hit.target,{e,next:old?.next??now+20,end:now+60,kind:impact?.kind??Demon.category(e),level:shot.level,damage:1+Math.floor(shot.level*shot.level/6)});
 }
 return applied;
}

export const BloodPact={
 spawn(p) {
  this.reset(p);
  if (debt(p)>0) tell(p,'§c「恶魔追债」用裁决者再猎杀 '+debt(p)+' 个敌人，偿清血债，立即满契。');
 },
 observeDeath(event) {
  const p=event.deadEntity;
  if (p?.typeId==='minecraft:player' && fatal.delete(p.id)) {
   try {p.setDynamicProperty(debtKey,3);} catch {}
   tell(p,'§4「收契之日」你把最后一滴血交给了恶魔。');
  }
  if (pending && event.deadEntity?.id===pending.target && event.damageSource?.damagingEntity?.id===pending.source) pending.dead=true;
 },
 clear(id) {states.delete(id);fatal.delete(id);Demon.clear(id);},
 reset(p) {
  Demon.clear(p);
  states.delete(p.id);
  setRite(p,0);
  try {p.setProperty('test_gun:blood_pact',0);} catch {}
  try {p.setProperty('test_gun:dbss_awakened',false);} catch {}
 },
 level(p) {return Demon.live(p)?cap:states.get(p.id)?.stacks??0;},
 casting(p){return states.get(p.id)?.cast;},
 beginCast(p) {
  const s=state(p);
  if(s.cast)return '§4仪式进行中';
  const error=Demon.check(p);
  if(error)return error;
  s.cast={start:system.currentTick,ticks:30,slot:p.selectedSlotIndex,mode:p.getGameMode?.()};
  try {p.playSound('beacon.activate',{pitch:.52,volume:.64});} catch {}
  return '';
 },
 activate(p) {
  const s=state(p);
  const error=Demon.activate(p,s.stacks);
  if(!error) {
   s.decay=Math.max(s.decay,Demon.live(p).end+300);
   try {p.setProperty('test_gun:blood_pact',cap);} catch {}
  }
  return error;
 },
 balance(p) {
  const s=states.get(p.id);
  return {reserve:s?.reserve??0,loaded:s?.loaded??0};
 },
 inspect(p) {
  const due=debt(p)>0;
  if (due) tell(p,'§4「债主」你的灵魂，仍属于我。');
  return setRite(p,due ? 2 : 0);
 },
 plan(p,missing) {
  const s=state(p);
  return {context:s.context,units:Math.min(s.reserve,missing),mixed:s.reserve===1 && missing===2,origin:s.origin};
 },
 begin(p,plan) {
  setRite(p,plan.mixed ? 3 : plan.units ? 1 : 0);
  try {
   offeringFx(p,plan.units>0,plan.origin);
   if(plan.mixed)offeringFx(p,false);
  } catch {}
  // Native invisibility culls the entire first-person player rig, including
  // the two camera layers. The synced reload action drives the observer veil.
  try {veilAsh(p);} catch {}
 },
 finish(p,plan,oldAmmo,newAmmo) {
  const s=state(p);
  if (!plan || plan.context!==s.context) return;
  // Only commit the units selected at the beginning and actually loaded.
  // New kills from lingering burns stay available for the following reload.
  const added=Math.max(0,newAmmo-oldAmmo);
  const use=Math.min(s.reserve,plan.units,added);
  if (added>use && !Demon.live(p)) {
   // One offering per completed reload. At half a heart the original
   // final-shot wager still resolves on the next self-supplied round.
   const h=health(p);
   if (h?.currentValue>1 && !isCombatDowned(p)) h.setCurrentValue(Math.max(1,h.currentValue-4-Math.max(0,h.effectiveMax||0)*.01));
  }
  s.reserve-=use;
  s.loaded=Math.min(s.loaded,oldAmmo)+use;
 },
 ready(p) {
  try {
   const h=health(p);
   return !this.casting(p) && h?.currentValue>0 && !isCombatDowned(p);
  } catch {return false;}
 },
 fire(p,gun,shoot) {
  const s=state(p), h=health(p);
  if(Demon.live(p))return shoot(this.shot(p,gun));
  const free=s.loaded>0;
  s.lastRound=!free && h.currentValue<=1;
  s.redeemed=false;
  if (free) s.loaded--;
  // Let the last shot settle first. Only its own immediate kill can buy back life.
  try {shoot(this.shot(p,gun));}
  finally {
   if (s.lastRound && states.get(p.id)===s && h.currentValue>0) {
    if (s.redeemed) {
     tell(p,'§6「死里逃生」最后一发，赎回一命。');
    } else {
     const id=p.id;
     // Write while the player is still valid. Revert on a cancelled death.
     const prior=debt(p);
     p.setDynamicProperty(debtKey,3);
     fatal.add(id);
     try {p.kill();} finally {
      if (fatal.has(id)) system.run(()=>{
       if (fatal.delete(id) && p.isValid && health(p)?.currentValue>0) p.setDynamicProperty(debtKey,prior);
      });
     }
    }
   }
   s.lastRound=false;
  }
 },
 shot(p,gun) {
  const s=state(p);
  const level=this.level(p);
  // Only earned stacks count. Possession can temporarily display level 12.
  const shot={level,credited:false,devourReady:s.stacks===cap,targets:new Set()};
  const eligible=new Map();
  try {dragonBreath(p,level,!!Demon.live(p));} catch {}
  // Snapshot per discharge: pellets 2–8 cannot benefit from pellet 1.
  return {...gun,pact:{
   trace:pactTrails(level),
   multiplier(e) {
    if (!eligible.has(e.id)) {
     const hostile=enemy(p,e);
     eligible.set(e.id,hostile && shot.devourReady && Demon.category(e)==='weekly' ? 'weekly' : hostile);
    }
    return eligible.get(e.id) ? 1+level*level/6 : 1;
   },
   apply(e,fn,amount) {
    const hostile=eligible.get(e.id);
    const player=e.typeId==='minecraft:player'||e.typeId==='apoc:pvp_bot';
    if ((!hostile && !player) || !(health(e)?.currentValue>0)) return fn(amount);
    const info={id:e.id,location:e.location,eligible:!!hostile||player,weekly:hostile==='weekly'};
    const adjusted=Demon.impact(p,e,amount,info);
    if(player)return fn(adjusted);
    return applyTracked(p,s,e,()=>fn(adjusted),shot,info);
   }
  }};
 },
 tick(p,held) {
  const ended=Demon.tick(p,held);
  const s=states.get(p.id);
  if(ended && s)sync(p,s,s.stacks);
  if (!s) return;
  const now=system.currentTick;
  if (s.context!==context(p) || isCombatDowned(p) || !pvpCanAttack(p) || !(health(p)?.currentValue>0)) {
   this.reset(p);return;
  }
  if (s.cast) {
   const c=s.cast,t=now-c.start;
   if(!held?.bloodPact || p.selectedSlotIndex!==c.slot || p.getGameMode?.()!==c.mode || p.hasTag('apoc:true_death')) {
    delete s.cast;
    return true;
   }
   if(t>=c.ticks) {
    delete s.cast;
    const error=this.activate(p);
    if(error)tell(p,error);
    return true;
   }
   if(t===8) {
    try {p.playSound('anvil.land',{pitch:.62,volume:.34});} catch {}
    try {p.dimension.spawnParticle('test_gun:dbss_eclipse',p.location);} catch {}
   }
   if(t>=8 && t<=26 && (t-8)%3===0) {
    try {p.dimension.spawnParticle('test_gun:dbss_ascension',{...p.location,y:p.location.y+.08+(t-8)*.066});} catch {}
   }
  }
  if (s.stacks && !s.cast && !Demon.live(p) && now>=s.decay) {
   sync(p,s,s.stacks-1);
   s.decay=now+20;
  }
  for (const [id,b] of s.burns) {
   if (now<b.next) continue;
   b.next+=20;
   try {
    if (now>b.end || !enemy(p,b.e) || b.e.isInWater || b.e.getEffect('fire_resistance')) {
     s.burns.delete(id);continue;
    }
    if (b.next>b.end) s.burns.delete(id);
    burnEmbers(b.e,b.level);
    applyTracked(p,s,b.e,()=>b.e.applyDamage(b.damage,{cause:EntityDamageCause.override,damagingEntity:p}),null,{kind:b.kind, dot:true});
   } catch {s.burns.delete(id);}
  }
  if (!s.cast && !s.stacks && !s.burns.size && !s.reserve && !s.loaded && !Demon.live(p)) states.delete(p.id);
  return ended;
 }
};
