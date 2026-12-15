import { createTeslaSkill } from './teslaSkill.js';
import { createFlyby } from './flyby.js';
import { GunVisuals } from './gunVisuals.js';
import { system, world, MolangVariableMap } from '@minecraft/server';
import { DamageHandler } from './damageHandler.js';
import { canTargetPvpBot, isCombatDowned, pvpCanAttack, pvpMatch } from './utils/pvpRules.js';
import { isProtectedTeammate } from './utils/teamRules.js';
import { clipSegment } from './utils/muzzleUtils.js';
import { drawTracerSegment, tracerStyle } from './utils/tracerUtils.js';

const M='test_gun:mgl', T='test_gun:arc_emitter', H='test_gun:m134';
const states=new Map(), marks=new Map(), heatProp='test_gun:forge_stage';
const now=()=>system.currentTick;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const move=(a,v,n)=>({x:a.x+v.x*n,y:a.y+v.y*n,z:a.z+v.z*n});
const lift=(a,n)=>({...a,y:a.y+n});
const ctx=p=>p.dimension.id+'/'+pvpMatch(p);
function valid(p,e){
 try {
  if(e?.typeId==='apoc:pvp_bot')return canTargetPvpBot(p,e);
  if(e?.dimension?.id!==p.dimension.id)return false;
  if(!e?.isValid||e.id===p.id||isProtectedTeammate(p,e)||isCombatDowned(e))return false;
  if(e.typeId==='minecraft:npc'||e.typeId==='minecraft:item'||e.typeId==='minecraft:xp_orb'||
     e.typeId==='test_gun:nano_hive_display'||e.typeId==='test_gun:baizhan_mount'||
     e.hasTag('sapi_npc')||e.hasTag('vendor')||e.hasTag('daily_managed_npc')||e.hasTag('quest_npc'))return false;
  if(e.typeId==='minecraft:player' && (p.hasTag('weekly:participant')||e.hasTag('weekly:participant')||
     p.hasTag('pvp:admission')||e.hasTag('pvp:admission')||e.hasTag('apoc:true_death')||
     ['creative','spectator'].includes(String(e.getGameMode?.()).toLowerCase())))return false;
  if(e.typeId.startsWith('minecraft:')&&e.getTags?.().some(t=>t.startsWith('daily_merchant_')))return false;
  return e.getComponent('minecraft:health')?.currentValue>0 && !e.getComponent('minecraft:tameable')?.isTamed;
 } catch {return false;}
}
// Only independently acquired targets need hostile intent. Manually placed effects
// and direct-hit passives use the normal damage protections above.
function autoTarget(e){
 try {
  return e.typeId==='apoc:pvp_bot'||e.typeId.startsWith('apoc:infected_')||e.typeId.startsWith('apoc_boss:')||
   ['monster','infected','undead','apoc_hostile','boss'].some(f=>e.matches({families:[f]}));
 } catch {return false;}
}
const manualExclusions=['minecraft:item','minecraft:xp_orb'];
const autoExclusions=[...manualExclusions,'minecraft:player'];
function targets(p,o,r,max,skip,manual=false){
 const out=[];
 for(const e of p.dimension.getEntities({location:o,maxDistance:r,closest:32,excludeTypes:manual?manualExclusions:autoExclusions})){
  if(skip?.has(e.id)||!valid(p,e)||(!manual&&!autoTarget(e)))continue;
  const pos=e.getHeadLocation();
  if(!clipSegment(p.dimension,o,pos).blocked)out.push({e,pos});
  if(out.length>=max)break;
 }
 return out;
}
function hit(p,g,e,d,pos){
 if(!valid(p,e)||!pvpCanAttack(p)||isCombatDowned(p))return false;
 return DamageHandler.handleHit(null,p,e,{...g,skillDamage:true,disableCritical:true,disableHeadshot:true,
  skipScriptKnockback:true,stats:{...g.stats,damage:d,damageDropOff:0}},pos)===true;
}
function fx(p,k,o){try{p.dimension.spawnParticle('test_gun:'+k,o);}catch{}}
function sound(p,k,o,pitch=1){try{p.dimension.playSound(k,o,{volume:.85,pitch});}catch{}}
function line(p,a,b,red=false){
 try{drawTracerSegment(p.dimension,a,b,red?tracerStyle(1,.08,.04,.026):tracerStyle(.35,.7,1,.044));}catch{}
}
function flight(p,a,b) {
 try{
  const vars=new MolangVariableMap();
  for(const axis of ['x','y','z'])vars.setFloat('variable.travel_'+axis,b[axis]-a[axis]);
  p.dimension.spawnParticle('test_gun:nano_flight',a,vars);
 }catch{line(p,a,b,true);}
}
function bolt(p,a,b){
 const mid=lift(move(a,{x:b.x-a.x,y:b.y-a.y,z:b.z-a.z},.5),.38);
 mid.x+=Math.random()-.5;mid.z+=Math.random()-.5;
 line(p,a,mid);line(p,mid,b);fx(p,'arc_spark',b);
}
function state(p){
 let s=states.get(p.id);
 if(s && s.ctx!==ctx(p)){clear(p.id);s=null;}
 if(!s){s={p,ctx:ctx(p),cd:new Map(),heat:0,charges:new Map(),last:-100};states.set(p.id,s);}
 return s;
}
function stage(s){
 const n=Math.floor(s.heat/25);
 if(s.stage===n)return;
 try{s.p.setProperty(heatProp,n);s.stage=n;}catch{}
}
// Restore only the movement change owned by this skill, including after a disconnect.
const leaseKey='test_gun:forge_lease';
function recover(p,lease){
 try{
  const f=lease??JSON.parse(p.getDynamicProperty?.(leaseKey)??'null');
  if(!f)return;
  const m=p.getComponent('minecraft:movement');
  if(Math.abs(m.currentValue-f.slow)<.00001)m.setCurrentValue(f.base);
  p.setDynamicProperty?.(leaseKey,undefined);
 }catch{}
}
function removeHive(h){try{h?.display?.remove();}catch{}}
function clear(id){
 const s=states.get(id);
 if(s){removeHive(s.hive);air.clear(s);s.heat=0;stage(s);states.delete(id);}
 for(const [key,m] of marks)if(m.owner===id)marks.delete(key);
}
function mark(p,e,n=1,passed=false){
 if(!valid(p,e))return;
 state(p);
 const old=marks.get(e.id);
 const stacks=Math.min(3,n+(old?.end>now()?old.stacks:0));
 marks.set(e.id,{e,pos:e.getHeadLocation(),stacks,end:now()+160,owner:p.id,passed});
 fx(p,stacks===3?'nano_nodes':'nano_bug',e.getHeadLocation());
}
function openHive(p,s,h,o){
 if(s.hive!==h||states.get(p.id)!==s||!p.isValid||ctx(p)!==s.ctx||!pvpCanAttack(p)||isCombatDowned(p))return;
 h.o=lift(o,.6);h.start=now();h.next=h.start;h.hosts=new Map();
 sound(p,'test_gun.fx_hive',h.o);
 try{h.display=p.dimension.spawnEntity('test_gun:nano_hive_display',h.o);}catch{}
 if(!h.display)fx(p,'nano_hive',h.o);
}
function settle(p,s,h){
 const ratio=Math.min(1,(now()-h.start)/80);
 const dead=[];
 for(const [id,a] of h.hosts){
  if(!valid(p,a.e)||dist(h.o,a.e.location)>32)continue;
  const pos=a.e.getHeadLocation();
  fx(p,'nano_burst',pos);
  const amount=a.n*35*(1+.5*ratio);
  if(hit(p,h.g,a.e,amount,pos)&&!valid(p,a.e))dead.push({pos,amount});
 }
 sound(p,'test_gun.fx_rupture',h.o);
 removeHive(h);s.hive=null;
 if(!dead.length)return;
 // Share one candidate pool for the single transfer generation.
 const pool=targets(p,h.o,22,18,h.hosts);
 const next=[];
 for(const d of dead){
  const i=pool.findIndex(t=>dist(d.pos,t.pos)<=6&&!clipSegment(p.dimension,d.pos,t.pos).blocked);
  if(i<0)continue;
  const [t]=pool.splice(i,1);flight(p,d.pos,t.pos);
  next.push({...t,amount:d.amount*.5});
 }
 if(next.length)s.echo={g:h.g,next,due:now()+8};
}
function swarm(p,s,h){
 if(!h.o){if(now()>h.sent+85){s.hive=null;s.cd.delete(M);}return;}
 if(now()>=h.start+80){settle(p,s,h);return;}
 if(now()<h.next)return;
 h.next=now()+10;
 const elapsed=now()-h.start;
 if(elapsed%20===0){fx(p,'nano_wings',h.o);sound(p,'test_gun.fx_swarm',h.o);}
 for(const [key,a] of h.hosts)if(!valid(p,a.e))h.hosts.delete(key);
 const free=36-[...h.hosts.values()].reduce((n,a)=>n+a.n,0);
 if(free>0 && h.hosts.size<18){
  for(const {e,pos} of targets(p,h.o,16,Math.min(free,18-h.hosts.size),h.hosts)){
   h.hosts.set(e.id,{e,n:1});
   flight(p,h.o,pos);
  }
 }
 let count=[...h.hosts.values()].reduce((n,a)=>n+a.n,0);
 for(let pass=1;pass<6&&count<36;pass++){
  for(const a of h.hosts.values())if(a.n===pass&&count<36){a.n++;count++;}
 }
 // Six nearby animated hosts, with lightweight markers for the remaining targets.
 let visible=0;
 for(const a of h.hosts.values()){
  const pos=a.e.getHeadLocation();
  if(visible>=6||dist(p.location,pos)>32){fx(p,'nano_nodes',pos);continue;}
  visible++;
  try{
   const vars=new MolangVariableMap(),vel=a.e.getVelocity();
   vars.setFloat('variable.phase',(elapsed*18+visible*53)%360);
   for(const k of ['x','y','z'])vars.setFloat('variable.v'+k,Math.max(-5,Math.min(5,vel[k]*20)));
   p.dimension.spawnParticle('test_gun:nano_orbit',lift(pos,-.38),vars);
  }catch{fx(p,'nano_nodes',pos);}
 }
}
function charge(p,s,g,e,pos,pool){
 if(!valid(p,e))return;
 const old=s.charges.get(e.id),n=(old?.end>now()?old.n:0)+1;
 if(n<3){
  s.charges.set(e.id,{n,end:now()+100,e,pos,g});
  fx(p,'arc_spark',pos);
  if(n===2)slow(e,100,0);
  return;
 }
 s.charges.delete(e.id);fx(p,'storm_pop',pos);
 const nearby=pool??targets(p,pos,6,5);
 let left=3;
 for(const t of nearby){
  if(t.e.id===e.id||!valid(p,t.e)||dist(pos,t.pos)>6||clipSegment(p.dimension,pos,t.pos).blocked)continue;
  bolt(p,pos,t.pos);hit(p,g,t.e,22,t.pos);if(!--left)break;
 }
}
function slow(e,ticks,amp){
 try{
  if(e.hasTag('weekly:boss')||e.getProperty?.('apoc_boss:weekly_instance')||e.hasTag('apoc_extraction_boss'))return;
  e.addEffect('slowness',ticks,{amplifier:e.typeId.startsWith('apoc_boss:')?0:amp,showParticles:false});
 }catch{}
}
const tesla=createTeslaSkill({now,targets:(p,o,r,max)=>targets(p,o,r,max,undefined,true),valid,hit,fx,sound,bolt,clipSegment,animate:(p,g)=>GunVisuals.vent(p,g)});
const air=createFlyby({now,valid,hit,fx,sound,streak:(p,a,b)=>drawTracerSegment(p.dimension,a,b,tracerStyle(1,.53,.13,.078))});
function profile(s){
 const h=s.heat;
 return {boost:Math.min(3,Math.floor(h/25))*.1,pen:h>=50 ? .1 : 0,burn:h>=75};
}
export const Heavy={
 supports:g=>[M,T,H].includes(g?.id),
 clear,mark,valid,
 reset(p){clear(p.id);recover(p);try{if(p.getProperty(heatProp))p.setProperty(heatProp,0);}catch{}},
 armor:e=>{const a=marks.get(e.id);return a?.end>now()?1-.05*a.stacks:1;},

 cooldown:(p,g)=>Math.max(0,Math.ceil(((states.get(p.id)?.cd.get(g.id)??0)-now())/20)),
 electric(p,g,e,pos){if(valid(p,e))charge(p,state(p),g,e,pos);},
 cast(p,g,launch){
  if(!pvpCanAttack(p)||isCombatDowned(p))return false;
  const s=state(p);
  if(g.id===M&&s.hive){
   if(!s.hive.o||now()-s.hive.start<5||!s.hive.hosts.size)return false;
   settle(p,s,s.hive);return true;
  }
  if(g.id===T&&s.storm)return tesla.reverse(p,s);
  if(this.cooldown(p,g))return false;
  if(g.id===M){
   const h={g,sent:now()};s.hive=h;
   if(!launch(p,{...g,nanoImpact:o=>openHive(p,s,h,o)})){s.hive=null;return false;}
   sound(p,g.shootSound,p.location,1.3);
  }else if(g.id===T){
   const start=p.getHeadLocation(),v=p.getViewDirection();
   let end=move(start,v,16);
   try{const t=p.getEntitiesFromViewDirection({maxDistance:25}).find(x=>valid(p,x.entity));if(t)end=t.entity.getHeadLocation();}catch{}
   const ray=clipSegment(p.dimension,start,end);
   if(ray.reason==='unavailable')return false;
   const o=move(ray.location,v,-.25);
   const floor=clipSegment(p.dimension,o,lift(o,-10));
   const point=floor.reason==='collision'?lift(floor.location,.96):o;
   if(!tesla.start(p,s,g,point))return false;
  }else if(g.id===H){
   if(!air.start(p,s,g))return false;
  }else return false;
  s.cd.set(g.id,now()+g.skillCooldownSec*20);return true;
 },
 shot(p,g){
  if(g.id!==H)return g;
  const s=state(p);s.last=now();s.heat=Math.min(100,s.heat+2);stage(s);
  return {...g,forge:profile(s)};
 },
 status(p,g){
  const s=states.get(p.id),cd=this.cooldown(p,g);
  const ready=cd?'§7冷却 '+cd+'s':'§a就绪';
  const left=end=>Math.max(0,(end-now())/20).toFixed(1)+'s';
  if(g.id===M&&s?.hive){
   const h=s.hive;
   return h.o?'§c寄生 '+h.hosts.size+' · '+left(h.start+80)+' 潜行左键引爆':'§6蜂巢飞行中';
  }
  if(g.id===T&&s?.storm)return s.storm.pull?'§d极性反转':'§b雷霆禁锢 '+left(s.storm.end)+' 潜行左键聚怪';
  if(g.id===H){
   const h=s?.heat??0,n=Math.floor(h/10);
   return '§6热量 '+'■'.repeat(n)+'§8'+'□'.repeat(10-n)+' §e'+h+'%\n'+
    (s?.air?'§c天火支援 '+left(s.air.end):'§6天火支援 '+ready);
  }
  return '§b'+g.skillName+' '+ready;
 },
 tick(p,g){
  const s=states.get(p.id);if(!s)return;
  if(!s.air&&!s.hive&&!s.echo&&!s.storm&&!s.heat&&!s.charges.size && now()%20!==0)return;
  if(ctx(p)!==s.ctx||!pvpCanAttack(p)||isCombatDowned(p)){clear(p.id);return;}
  if(s.air)air.tick(p,s);
  if(s.heat&&now()-s.last>20&&now()%2===0){s.heat--;stage(s);}
  if(s.storm && dist(p.location,s.storm.o)>48)s.storm=null;
  if(s.hive?.o && dist(p.location,s.hive.o)>96){removeHive(s.hive);s.hive=null;}
  if(s.storm)tesla.tick(p,s);
  if(s.hive)swarm(p,s,s.hive);
  if(s.echo&&now()>=s.echo.due){
   const {next,g}=s.echo;s.echo=null;
   sound(p,'test_gun.fx_relay',next[0].pos);
   for(const a of next)if(valid(p,a.e)){
    const pos=a.e.getHeadLocation();fx(p,'nano_burst',pos);hit(p,g,a.e,a.amount,pos);
   }
  }
  if(now()%10===0){
   for(const [id,a] of s.charges){
    if(a.end<=now()||!valid(p,a.e))s.charges.delete(id);
    else a.pos=a.e.getHeadLocation();
   }
  }
 },
 died(e){
  const m=marks.get(e.id);marks.delete(e.id);
  for(const s of states.values()){
   const a=s.charges.get(e.id);s.charges.delete(e.id);
   const pass=m?.owner===s.p.id&&!m.passed&&m.end>now();
   if(!pass&&!(a?.end>now()))continue;
   if(!s.p.isValid||s.ctx!==ctx(s.p)||!pvpCanAttack(s.p)||isCombatDowned(s.p))continue;
   const pos=a?.pos??m.pos;
   const t=targets(s.p,pos,6,1,new Set([e.id]))[0];if(!t)continue;
   if(pass)mark(s.p,t.e,m.stacks,true);
   if(a?.end>now()){
    const prev=s.charges.get(t.e.id);
    s.charges.set(t.e.id,{...a,...t,n:Math.min(2,a.n+(prev?.end>now()?prev.n:0))});
    bolt(s.p,pos,t.pos);
   }
  }
 },
 maintain(){
  if(now()%20!==0)return;
  for(const [id,a] of marks){
   if(a.end<=now()||!a.e.isValid)marks.delete(id);
   else try {
    a.pos=a.e.getHeadLocation();
    if(a.stacks===3)fx(a.e,'nano_nodes',a.pos);
   }catch{marks.delete(id);}
  }
 }
};
world.beforeEvents.entityHurt?.subscribe(ev=>{
 if(tesla.blocks(ev.damageSource?.damagingEntity))ev.cancel=true;
});
