import {system} from '@minecraft/server';
import {isCombatDowned,pvpCanAttack,pvpMatch,isPvpParticipant} from './utils/pvpRules.js';
import {isProtectedTeammate} from './utils/teamRules.js';
import {applyKnockback2D} from './utils/mathUtils.js';
import {clipSegment} from './utils/muzzleUtils.js';
import {getCurrentAmmo,setCurrentAmmo} from './utils/gunUtils.js';

const active=new Map(), key='test_gun:guts_ready';
const now=()=>system.currentTick;
const scope=p=>p.dimension.id+'|'+pvpMatch(p);
const safe=f=>{try{return f();}catch{}};
const onFloor=p=>p.isOnGround===true;
const alive=p=>p.getComponent('minecraft:health')?.currentValue>0 && !isCombatDowned(p);
function canImpact(p,e){
 if(!e?.isValid||e.id===p.id||isProtectedTeammate(p,e)||isCombatDowned(e))return false;
 if(e.typeId==='minecraft:npc'||e.typeId==='minecraft:item'||e.typeId==='minecraft:xp_orb'||
    e.typeId==='test_gun:nano_hive_display'||e.typeId==='test_gun:baizhan_mount'||
    e.hasTag('sapi_npc')||e.hasTag('vendor')||e.hasTag('daily_managed_npc')||e.hasTag('quest_npc'))return false;
 if(e.typeId==='minecraft:player' && (p.hasTag('weekly:participant')||e.hasTag('weekly:participant')||
    p.hasTag('pvp:admission')||e.hasTag('pvp:admission')||e.hasTag('apoc:true_death')||
    ['creative','spectator'].includes(String(e.getGameMode?.()).toLowerCase())))return false;
 if(e.typeId.startsWith('minecraft:')&&e.getTags?.().some(t=>t.startsWith('daily_merchant_')))return false;
 return e.getComponent('minecraft:health')?.currentValue>0 && !e.getComponent('minecraft:tameable')?.isTamed;
}
function effect(p,id,at=p.location){
 safe(()=>p.dimension.spawnParticle('test_gun:guts_'+id,{...at,y:at.y+.12}));
}
function get(p){
 const a=active.get(p.id);
 return a && a.context===scope(p) && a.slot===p.selectedSlotIndex && now()<a.end ? a : undefined;
}
function impact(p,a,gun,handler,ground){
 const at=ground??p.location,dive=!ground&&a?.dive,radius=dive?6:3.6;
 const base=ground?(a?(gun.gutsAirborne?90:54):36):dive?120+Math.min(100,a.power*13):60;
 // Preserve the cast cue and flight trail, not the circular ground impact.
 safe(()=>p.dimension.playSound('random.explode',at,{volume:ground ? .45:dive?1.25:.65,pitch:dive ? .77:1.28}));
 const center={...at,y:at.y+(ground ? .15:.65)};
 const wave={...gun,skillDamage:true,disableHeadshot:true,skipScriptKnockback:true,
    stats:{...gun.stats,damage:base,damageDropOff:0,knockback:{x:0,y:0}}};
 for(const e of p.dimension.getEntities({location:at,maxDistance:radius,closest:32})){
  try{
   if(!canImpact(p,e))continue;
   const pos={...e.location,y:e.location.y+.7};
   if(clipSegment(p.dimension,center,pos).blocked)continue;
   if(ground){
    const d=Math.hypot(e.location.x-at.x,e.location.y-at.y,e.location.z-at.z);
    wave.stats.damage=base*(1-.5*Math.min(1,d/radius));
   }
   if(handler.handleHit(null,p,e,wave,pos)===true && !ground && e.isValid && !e.hasTag('weekly:boss') && !e.hasTag('apoc_extraction_boss') &&
      !e.hasComponent?.('minecraft:boss') && !e.matches({families:['boss']}) && !e.typeId.startsWith('apoc_boss:'))
    applyKnockback2D(e,pos.x-center.x,pos.z-center.z,dive?1.45:.85,dive ? .58:.37);
  }catch{}
 }
}

export const Guts={
 ground(p,gun,handler,at){
  if(!gun.guts||!at||isPvpParticipant(p)||!pvpCanAttack(p))return;
  safe(()=>impact(p,get(p),gun,handler,at));
 },
 install(world){
  world.beforeEvents.entityHurt?.subscribe(ev=>{
   if(ev.damageSource?.cause!=='fall'||!active.has(ev.hurtEntity.id))return;
   const p=ev.hurtEntity,a=active.get(p.id);
   if(!isPvpParticipant(p) && scope(p)===a.context && p.selectedSlotIndex===a.slot && pvpCanAttack(p) &&
      (now()<a.end || now()<=a.safeUntil))ev.cancel=true;
  });
 },
 clear(id){active.delete(id);},
 diving(p){return !!get(p)?.dive;},
 status(p){
  const a=get(p);
  if(a)return a.dive?'§d铁胆 · 俯冲中':('§b空中超载 '+((a.end-now())/20).toFixed(1)+'秒 §d'+(onFloor(p)?'向下射击升空':'潜行左键 · 俯冲'));
  const cd=Math.ceil(((p.getDynamicProperty(key)||0)-Date.now())/1000);
  return cd>0?'§7疯子才会刹车 '+cd+'秒':'§d疯子才会刹车 §a潜行左键';
 },
 cast(p){
  if(!pvpCanAttack(p)||!alive(p)||isPvpParticipant(p)||p.isInWater||p.isGliding||p.getComponent('minecraft:riding'))return '§7当前状态无法超载';
  const a=get(p);
  if(a){
   if(a.dive||now()-a.start<5||onFloor(p))return this.status(p);
   a.dive=true;a.air=true;a.power=(a.end-now())/20;
   a.end=now()+55;
   effect(p,'trail');
   p.applyImpulse({x:0,y:-Math.max(0,1.6+p.getVelocity().y),z:0});
   return this.status(p);
  }
  if((p.getDynamicProperty(key)||0)>Date.now())return this.status(p);
  p.setDynamicProperty(key,Date.now()+35000);
  active.set(p.id,{slot:p.selectedSlotIndex,context:scope(p),start:now(),end:now()+160,
    limit:now()+240,air:!onFloor(p),lastImpact:-100,safeUntil:-1});
  effect(p,'ring');
  safe(()=>p.playSound('beacon.activate',{pitch:1.6,volume:.8}));
  return this.status(p);
 },
 shot(p,gun){
  const a=get(p);
  if(!a||a.dive)return gun;
  const airborne=!onFloor(p);
  const view=p.getViewDirection(), velocity=p.getVelocity();
  const lift=view.y<-.38 ? (airborne ? .48:1.04)*-view.y : 0;
  // Preserve jetpack momentum. Never consume a jump or reset its cooldown.
  const x=-view.x*.39,z=-view.z*.39;
  const push=(v,d)=>v*d>0?Math.sign(d)*Math.min(Math.abs(d),Math.max(0,1.35-Math.abs(v))):d;
  safe(()=>p.applyImpulse({x:push(velocity.x,x),z:push(velocity.z,z),y:Math.max(0,Math.min(lift,1.36-velocity.y))}));
  effect(p,'trail');
  const killed=new Set();
  return {...gun,gutsAirborne:airborne,stats:{...gun.stats,damage:gun.stats.damage*(airborne?1.8:1)},
   gutsHit(target,apply){
    const eligible=safe(()=>canImpact(p,target));
    const id=target.id,ok=apply();
    if(ok===true && eligible && !killed.has(id) && get(p)===a && safe(()=>target.getComponent('minecraft:health')?.currentValue<=0)){
     killed.add(id);
     a.end=Math.min(a.limit,a.end+20);
     safe(()=>setCurrentAmmo(p,gun,Math.min(gun.maxAmmo,getCurrentAmmo(p,gun)+2)));
    }
    return ok;
   }};
 },
 tick(p,gun,handler){
  const a=active.get(p.id);
  if(!a)return;
  if(!gun?.guts||isPvpParticipant(p)||p.selectedSlotIndex!==a.slot||scope(p)!==a.context||!alive(p)||!pvpCanAttack(p)||p.isInWater||p.isGliding||p.getComponent('minecraft:riding')){
   this.clear(p.id);return;
  }
  if(now()>=a.end){
   if(a.air && !onFloor(p) && now()<a.end+60){a.safeUntil=now()+2;return;}
   if(a.air){a.air=false;a.safeUntil=Math.min(a.end+60,now()+2);}
   if(now()>a.safeUntil)this.clear(p.id);
   return;
  }
  if(!onFloor(p)){
   a.air=true;
   a.peak=Math.max(a.peak??0,Math.abs(p.getVelocity().y));
   if(now()%3===0)effect(p,'trail');
   if(a.dive && p.getVelocity().y>-.95)p.applyImpulse({x:0,y:-.62,z:0});
  }else if(a.air){
   a.air=false;
   if(a.dive||((a.peak??0)>.38 && now()-a.lastImpact>=16)){
    a.lastImpact=now();a.peak=0;
    safe(()=>impact(p,a,gun,handler));
   }
   if(a.dive){a.end=now();a.safeUntil=now()+2;}
  }
 }
};
