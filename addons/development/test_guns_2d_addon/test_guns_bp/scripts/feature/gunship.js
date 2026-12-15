import {system} from '@minecraft/server';
import {DamageHandler} from './damageHandler.js';
import {clipSegment} from './utils/muzzleUtils.js';
import {drawBaizhanTracer} from './baizhanFeedback.js';
import {isProtectedTeammate} from './utils/teamRules.js';
import {isCombatDowned,pvpCanAttack,isPvpParticipant,canTargetPvpBot} from './utils/pvpRules.js';

const CD='test_gun:air_until', LEASE='test_gun:air_view';
const safe=fn=>{try{return fn();}catch{}};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const rad=Math.PI/180;
const duration=600, cadence=4;
const BONUS='test_gun:gunship_gold';
// One pool of temporary hearts. Never refill on damage or touch armor health.
function grantCover(p){
 const old=p.getEffect('absorption');
 const maximum=p.getComponent?.('minecraft:health')?.effectiveMax??100;
 const amplifier=Math.min(255,Math.max(0,Math.round(maximum/20)-1));
 if(old?.amplifier>=amplifier)return;
 p.addEffect('absorption',duration,{amplifier,showParticles:false});
 p.setDynamicProperty(BONUS,JSON.stringify({amplifier,until:system.currentTick+duration,
  prior:old?{until:system.currentTick+old.duration,level:old.amplifier}:null}));
}
function releaseCover(p){
 const raw=p.getDynamicProperty(BONUS);
 if(!raw)return;
 p.setDynamicProperty(BONUS,undefined);
 const {until,prior,amplifier=4}=JSON.parse(raw),effect=p.getEffect('absorption');
 if(effect&&(effect.amplifier!==amplifier||Math.abs(effect.duration+system.currentTick-until)>3))return;
 if(effect)p.removeEffect('absorption');
 if(prior&&prior.until>system.currentTick&&!p.getEffect('absorption')&&!isCombatDowned(p))
  p.addEffect('absorption',prior.until-system.currentTick,{amplifier:prior.level,showParticles:false});
}
function pose(p,a){
 const r=p.getRotation(),yaw=r.y*rad, pitch=Math.max(32,Math.min(87,60+r.x-a.pitch));
 const phase=a.yaw+(system.currentTick-a.start)*.008;
 const location={x:a.o.x+Math.cos(phase)*13,y:a.o.y+27,z:a.o.z+Math.sin(phase)*13};
 const dir={x:-Math.sin(yaw)*Math.cos(pitch*rad),y:-Math.sin(pitch*rad),z:Math.cos(yaw)*Math.cos(pitch*rad)};
 return {location,dir,rotation:{x:pitch,y:r.y},heading:phase/rad};
}
function view(p,a){
 const v=pose(p,a);
 a.plane.teleport({...v.location,y:v.location.y+4},{rotation:{x:0,y:v.heading}});
 p.camera.setCamera('minecraft:free',{location:v.location,rotation:v.rotation});
 a.view=v;
 // A two-tick camera-local sight cannot survive a control session.
 const {location:o,dir:d}=v;
 safe(()=>p.spawnParticle(system.currentTick<a.hitUntil?'test_gun:gunship_confirm':'test_gun:gunship_reticle',
  {x:o.x+d.x*3,y:o.y+d.y*3,z:o.z+d.z*3}));

}
function valid(p,e){
 if(!e.isValid||p.id===e.id||isProtectedTeammate(p,e)||isCombatDowned(e)||e.hasTag('vendor')||e.hasTag('sapi_npc'))return false;
 if(e.typeId==='apoc:pvp_bot')return canTargetPvpBot(p,e);
 if(e.typeId==='minecraft:player')return p.typeId==='minecraft:player' && pvpCanAttack(e) &&
  !['creative','spectator'].includes(String(e.getGameMode?.()).toLowerCase()) &&
  !p.hasTag('weekly:participant') && !e.hasTag('weekly:participant') &&
  !e.hasTag('apoc:true_death') && !e.hasTag('pvp:admission') && !p.hasTag('pvp:admission');
 if(e.typeId==='minecraft:npc'||e.hasTag('daily_managed_npc')||e.hasTag('quest_npc')||
    e.getTags?.().some(tag=>tag.startsWith('daily_merchant_')))return false;
 if(e.getComponent('minecraft:tameable')?.isTamed)return false;
 return e.getComponent('minecraft:health')?.currentValue>0;
}
function impact(p,gun,e,a,point,factor){
 const damage=(isPvpParticipant(p)||e.typeId==='minecraft:player'?24:52)*factor;
 const applied=DamageHandler.handleHit(null,p,e,{...gun,isBaizhan:false,skillDamage:true,disableCritical:true,
  disableHeadshot:true,skipScriptKnockback:true,stats:{...gun.stats,damage,damageDropOff:0}},point);
 if(applied===true)a.hitUntil=system.currentTick+4;
}
const splashRadius=4.5;
function burst(p,gun,pos,a,directId){
 const dim=p.dimension;
 safe(()=>dim.spawnParticle('test_gun:air_splash',pos));
 safe(()=>dim.spawnParticle('minecraft:large_explosion',pos));
 if(a.shots%3===1)safe(()=>dim.playSound('test_gun.flyby_impact',pos,{volume:.8,pitch:1.1}));
 const nearby=dim.getEntities({location:pos,maxDistance:splashRadius,closest:12,excludeTypes:['minecraft:item','minecraft:xp_orb','test_gun:nano_hive_display']});
 let hits=0;
 for(const e of nearby){
  if(hits>=5)break;
  safe(()=>{
   if(e.id===directId||e.id===a.plane.id||!valid(p,e))return;
   const head=e.getHeadLocation();
   if(clipSegment(dim,pos,head).blocked)return;
   hits++;
   impact(p,gun,e,a,head,1-.6*Math.min(1,dist(e.location,pos)/splashRadius));
  });
 }
}
export const Gunship={
 cooldown(p){return Math.max(0,Math.ceil(((Number(p.getDynamicProperty(CD))||0)-Date.now())/1000));},
 recover(p){
  safe(()=>releaseCover(p));
  if(!safe(()=>p.hasTag(LEASE)))return;
  if(safe(()=>p.hasTag("weekly:finale_camera"))){safe(()=>p.removeTag(LEASE));return;}
  try{p.camera.clear();}catch{if(!safe(()=>p.runCommand('camera @s clear').successCount))return;}
  safe(()=>p.removeTag(LEASE));
 },
 stop(s){
  const a=s?.air;if(!a)return;
  s.air=null;s.trigger=false;s.waitForStand=!!safe(()=>s.player.isSneaking);
  safe(()=>a.plane.remove());
  this.recover(s.player);
  safe(()=>s.player.playSound('beacon.deactivate',{pitch:.8,volume:.5}));
 },
 start(s){
  const p=s.player,dim=p.dimension,o={...p.location},now=system.currentTick;
  const cd=this.cooldown(p);
  if(cd)return '空中炮艇冷却 '+cd+'秒';
  if(dim.id!=='minecraft:overworld'||o.y+39>=(dim.heightRange?.max??320)||p.isInWater)return '请在主世界开阔地带呼叫炮艇';
  const r=p.getRotation(),a={o,dimension:dim.id,start:now,end:now+duration,pitch:r.x,yaw:r.y*rad-Math.PI/2,next:now,shots:0,hitUntil:0,shells:[]};
  try{
   for(let i=-1;i<12;i++){
    const x=i<0?o.x:o.x+13*Math.cos(i*Math.PI/6),z=i<0?o.z:o.z+13*Math.sin(i*Math.PI/6);
    const top=dim.getTopmostBlock({x:Math.floor(x),z:Math.floor(z)})?.location.y;
    if(top==null||top>=(i<0?p.getHeadLocation().y:o.y+24))return '上空有遮挡或区域未加载';
   }
   a.plane=dim.spawnEntity('test_gun:gunship',{...o,y:o.y+31});
   for(const tag of p.getTags?.()??[]){
    if(tag==='pvp:participant'||tag==='pvp:active'||tag.startsWith('pvp:match:')||tag.startsWith('pvp:team:'))a.plane.addTag(tag);
   }
   p.addTag(LEASE);
   view(p,a);
   p.setDynamicProperty(CD,Date.now()+300000);
  }catch{
   safe(()=>a.plane.remove());this.recover(p);return '炮艇未能接入，未消耗冷却';
  }
  s.air=a;s.trigger=false;
  safe(()=>grantCover(p));
  safe(()=>p.playSound('test_gun.flyby_radio',{location:a.view.location,volume:.8}));
  safe(()=>p.playSound('test_gun.flyby_engine',{location:a.view.location,volume:.35}));
  return '§b机载机关炮 §f30秒 · 机体 420/420\n§7按住右键连射 · 左键退出';
 },
 fire(s){
  const a=s.air,p=s.player,now=system.currentTick;
  if(!a||now+2>a.end||now<a.next||!pvpCanAttack(p)||!a.plane.isValid)return;
  if(p.dimension.id!==a.dimension)return this.stop(s);
  const {location:o,dir}=a.view;
  // The downward view intersects the dimension floor. No player or shot range cutoff.
  const depth=(o.y-(p.dimension.heightRange?.min??-64))/(-dir.y);
  const end={x:o.x+dir.x*depth,y:o.y+dir.y*depth,z:o.z+dir.z*depth};
  const trace=clipSegment(p.dimension,o,end);
  a.next=now+cadence;
  if(trace.reason==='unavailable')return;
  // Treat the first entity in front of terrain as the direct hit, including airborne targets.
  let limit=dist(o,trace.location??end),direct;
  const hits=safe(()=>p.dimension.getEntitiesFromRay(o,dir,{maxDistance:limit,ignoreBlockCollision:true}))||[];
  for(const hit of hits){
   const e=hit.entity;
   if(!e?.isValid||e.id===p.id||e.id===a.plane.id||!Number.isFinite(hit.distance)||hit.distance>=limit||
      e.typeId==='minecraft:item'||e.typeId==='minecraft:xp_orb'||e.typeId==='test_gun:nano_hive_display')continue;
   limit=hit.distance;direct=e;
  }
  if(!direct&&trace.reason!=='collision')return;
  const pos=direct?{x:o.x+dir.x*limit,y:o.y+dir.y*limit,z:o.z+dir.z*limit}:{...trace.location,y:trace.location.y+.08};
  if(direct)safe(()=>{if(valid(p,direct))impact(p,s.gun,direct,a,pos,1);});
  a.shots++;
  a.shells.push({pos,due:now+2,directId:direct?.id});
  safe(()=>drawBaizhanTracer(p.dimension,{...o,y:o.y+1},pos,'splash'));

  safe(()=>p.playSound('test_gun.gunship_cannon',{location:o,volume:.95,pitch:.96+Math.random()*.08}));
 },
 tick(s,tell){
  const a=s.air,p=s.player,now=system.currentTick;
  try{
   const refresh=(now-a.start)%4===0;
   const hull=a.plane.isValid ? (refresh ? (a.plane.getComponent?.('minecraft:health')?.currentValue??420) : 420) : 0;
   if(hull<=0){
    this.stop(s);
    safe(()=>p.playSound('random.explode',{volume:.6,pitch:.75}));
    safe(()=>p.sendMessage('§c[百战] 炮艇已被击落，控制中断。'));
    return;
   }
   if(p.dimension.id!==a.dimension||!p.hasTag(LEASE)||p.hasTag('weekly:finale_camera'))return this.stop(s);
   if(a.shells.length&&a.shells[0].due<=now){
    const shot=a.shells.shift();
    if(pvpCanAttack(p)&&!isCombatDowned(p))safe(()=>burst(p,s.gun,shot.pos,a,shot.directId));
   }
   if(now>=a.end)return this.stop(s);
   if((now-a.start)%2===0)view(p,a);
   if(s.trigger && now<=s.triggerUntil && now>=a.next)this.fire(s);
   if(refresh){
    const hp=Math.ceil(hull);
    const status=now<a.hitUntil?'§c命中':now<a.next?'§6连射':'§a就绪';
    tell(p,'§b机载机关炮 §f'+Math.ceil((a.end-now)/20)+'秒 · '+(hp<=120?'§c':'§f')+'机体 '+hp+'/420\n'+status+' §7按住右键连射 · 左键退出');
   }
  }catch{this.stop(s);}
 }
};
