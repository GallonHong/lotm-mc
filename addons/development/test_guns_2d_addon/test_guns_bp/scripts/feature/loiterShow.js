import { system } from '@minecraft/server';
import { pvpCanAttack, pvpMatch, pvpWeaponAllowed } from './utils/pvpRules.js';
import { clipSegment } from './utils/muzzleUtils.js';
import { getHeldGun, getCurrentAmmo, setCurrentAmmo } from './utils/gunUtils.js';
import { LegendaryGunSkills } from './legendaryGunSkills.js';
import { ShootManager } from './shoot.js';
import { ReloadManager } from './reload.js';
import { SkillManager } from './skillManager.js';
import { GunVisuals } from './gunVisuals.js';
import { updateActionBar } from './ui.js';

import { drawTracerSegment, tracerStyle } from './utils/tracerUtils.js';

const ribbon={...tracerStyle(1,.62,.23,.073),particle:'test_gun:loiter_ribbon'};
function clearModel(s) {
 try { s?.model?.remove(); } catch {}
 if(s) s.model=undefined;
}
function moveModel(s,dim,from,to,small=false) {
 const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;
 const len=Math.hypot(dx,dy,dz);
 if(len<.001 || s.noModel) return;
 const rotation={x:-Math.atan2(dy,Math.hypot(dx,dz))*180/Math.PI,y:-Math.atan2(dx,dz)*180/Math.PI};
 // Keep the chase camera clear of its own cosmetic mesh.
 const at=small ? to : add(to,{x:dx,y:dy,z:dz},-1.05/len);
 try {
  s.model??=dim.spawnEntity(small?'test_gun:loiter_shard':'test_gun:loiter_body',at);
  s.model.teleport(at,{rotation});
 } catch { clearModel(s); s.noModel=true; }
}
function sound(dim,key,at,volume,pitch) {
 try { dim.playSound('test_gun.loiter_'+key,at,{volume,pitch}); } catch {}
}

const lease = 'test_gun:loiter_camera';
const sessions = new Map();
const finished = new Map();
const add = (a,b,t) => ({x:a.x+b.x*t,y:a.y+b.y*t,z:a.z+b.z*t});
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function effect(dim,key,at) {
 try { dim.spawnParticle('test_gun:loiter_'+key,at); } catch {}
}

function clearView(p,command=false) {
 try {
  if(command && p.runCommand('camera @s clear')?.successCount) return true;
 } catch {}
 try { p.camera.clear(); return true; }
 catch {
  try { return !!p.runCommand('camera @s clear')?.successCount; } catch { return false; }
 }
}

// A final free-camera packet can arrive in the same tick as the release.
// Keep ownership until the deferred clear, and never clear a newer session.
const pendingReset=new Map();
function restore(p) {
 const id=p.id, token={};
 pendingReset.set(id,token);
 clearView(p);
 for(const delay of [1,4]) system.runTimeout(()=>{
  if(pendingReset.get(id)!==token || sessions.has(id)) return;
  if(delay===4) pendingReset.delete(id);
  if(!p.isValid) return;
  if(clearView(p,delay===1) && delay===4) {
   try { p.removeTag(lease); } catch {}
  }
 },delay);
}

function allowed(p,held) {
 return p.isValid && held?.gun.isJavelin && pvpCanAttack(p) && pvpWeaponAllowed(p,held.item) &&
  !ReloadManager.isReloading(p) && !SkillManager.isOverdriveActive(p) &&
  p.getComponent('minecraft:health')?.currentValue>0 &&
  String(p.getGameMode?.()).toLowerCase()!=='spectator';
}

function valid(p,s,held) {
 return allowed(p,held) && p.selectedSlotIndex===s.slot && p.dimension.id===s.dim.id &&
  pvpMatch(p)===s.match && system.currentTick<s.end && p.hasTag(lease);
}

// A short Bedrock ray can end on a block boundary without returning a face.
// Only confirm the fallback on loaded solid cells. Keep the blast in free space.
function flightPath(dim,from,to) {
 const path=clipSegment(dim,from,to);
 if(path.blocked && path.reason==='collision')return path;
 const block=dim.getBlock(to);
 if(!block)return {blocked:true,reason:'unavailable'};
 if(block.isSolid!==true || block.isAir || block.isLiquid)return path;
 const v={x:to.x-from.x,y:to.y-from.y,z:to.z-from.z};
 let low=0,high=1;
 for(let n=0;n<5;n++){
  const t=(low+high)/2;
  const cell=dim.getBlock(add(from,v,t));
  if(!cell)return {blocked:true,reason:'unavailable'};
  if(cell.isSolid)high=t;else low=t;
 }
 return {blocked:true,reason:'collision',location:add(from,v,Math.max(0,low-.08))};
}

// Keep visual offsets separate from the one authoritative damage point.
function blockBurst(p,s,path,dir,token){
 const hit=path.contact;
 const visual=hit?.effectOrigin&&hit?.faceNormal
  ? add(hit.effectOrigin,hit.faceNormal,.24) : add(path.location,dir,-.27);
 try{
  const back=clipSegment(s.dim,s.pos,add(s.pos,dir,-3.6));
  if(back.reason!=='unavailable' && distance(back.location,visual)>.7)
   p.camera.setCamera('minecraft:free',{location:back.location,facingLocation:visual});
 }catch{}
 // Let the camera packet arrive before the second, visual-only beat.
 system.runTimeout(()=>{
  if(pendingReset.get(p.id)!==token || !p.isValid || p.dimension.id!==s.dim.id)return;
  try{s.dim.spawnParticle('test_gun:mgl_explosion',visual);}catch{}
  try{s.dim.spawnParticle('test_gun:mgl_shockwave',visual);}catch{}
  effect(s.dim,'bloom',visual);
 },2);
 return visual;
}

function impact(p,s,point,seen,visual=point) {
 const {dim,gun}=s;
 if(!seen){
  try { dim.spawnParticle('minecraft:huge_explosion_emitter',visual); } catch {}
  if(distance(p.location,point)>16)try{p.playSound('random.explode',{volume:.55,pitch:.8});}catch{}
 }
 effect(dim,'flash',visual);
 effect(dim,'dust',visual);
 effect(dim,'cloud',visual);
 try { dim.playSound('random.explode',point,{volume:seen ? .62 : 1.2,pitch:seen ? .92+Math.random()*.28 : .78}); } catch {}
 LegendaryGunSkills.loiterPulse(p,gun,point,seen ? 4.5 : gun.stats.heRadius,
  seen ? gun.loiter.damage : gun.stats.heSplashDamage,seen);
}

// Trace the two visual segments once, not once per shard per animation tick.
// Long downward queries may end beyond the loaded height range. Stop at the
// first actual contact; an unavailable block is never treated as an impact.
function clusterSegment(p,dim,start,end){
 const terrain=clipSegment(dim,start,end);
 if(terrain.reason==='unavailable')return terrain;
 const stop=terrain.location,span=distance(start,stop);
 if(span<.001)return terrain;
 const dir={x:(stop.x-start.x)/span,y:(stop.y-start.y)/span,z:(stop.z-start.z)/span};
 let nearest=span,entity;
 try{
  for(const hit of dim.getEntitiesFromRay(start,dir,{maxDistance:span,ignoreBlockCollision:false})){
   if(hit.distance<0 || !(hit.distance<=nearest) || !LegendaryGunSkills.clusterTarget(p,hit.entity))continue;
   entity=hit.entity;nearest=hit.distance;
  }
 }catch{} // Some unloaded chunks cannot supply an entity ray. Keep the block contact.
 return entity?{blocked:true,location:add(start,dir,nearest)}:terrain;
}
function clusterFloor(p,dim,start){
 const bottom=Math.max((dim.heightRange?.min??-64)+.01,start.y-160);
 let from=start;
 while(from.y>bottom){
  const to={...from,y:Math.max(bottom,from.y-32)};
  const result=clusterSegment(p,dim,from,to);
  if(result.blocked||result.reason==='unavailable')return result;
  from=to;
 }
 return {blocked:false,location:from};
}

// The projectiles are short-lived game effects. One callback advances the
// entire group and a shared hit set limits overlapping bursts to one hit.
function scatter(p,s) {
 const {dim,pos}=s, seen=new Set(), paths=[];
 const radius=s.gun.loiter.radius;
 for(let i=0;i<7;i++) {
  const angle=i*Math.PI/3, r=i ? radius*.63 : 0;
  const offset={x:r*Math.cos(angle),y:-3-(i%3),z:r*Math.sin(angle)};
  const split=clusterSegment(p,dim,pos,add(pos,offset,1));
  if(split.reason==='unavailable') continue;
  const end=split.blocked?split:clusterFloor(p,dim,split.location);
  if(end.reason==='unavailable') continue;
  const stop=end.location;
  const span=distance(pos,split.location), length=span+distance(stop,split.location);
  const ticks=Math.max(1,Math.min(56,Math.ceil(length/1.8)+(i%3)));
  paths.push({index:i,turn:split.location,stop,span,length,ticks,hit:end.blocked,last:pos});
 }
 effect(dim,'flash',pos);
 effect(dim,'smoke',pos);
 sound(dim,'split',pos,2.2,1);
 try { p.playSound('test_gun.loiter_pass',{volume:.42,pitch:1.08}); } catch {}
 let frame=0;
 function advance() {
  if(!p.isValid || p.dimension.id!==dim.id || s.match!==pvpMatch(p) || !pvpCanAttack(p) ||
     !(p.getComponent('minecraft:health')?.currentValue>0)) {
   paths.forEach(clearModel);
   return;
  }
  frame++;
  for(let i=paths.length-1;i>=0;i--) {
   const path=paths[i], progress=frame/path.ticks, d=path.length*progress;
   const first=d<=path.span;
   const a=first?pos:path.turn, b=first?path.turn:path.stop;
   const t=first?d/Math.max(path.span,.001):(d-path.span)/Math.max(path.length-path.span,.001);
   const next={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};
   if(first || (frame-1)*path.length/path.ticks>=path.span) {
    drawTracerSegment(dim,path.last,next,ribbon);
   } else {
    drawTracerSegment(dim,path.last,path.turn,ribbon);
    drawTracerSegment(dim,path.turn,next,ribbon);
   }
   if(frame<path.ticks) moveModel(path,dim,path.last,next,true);
   if(path.index%3===0 && frame===Math.max(1,path.ticks-9))
    sound(dim,'pass',next,1.45,.92+path.index*.04);
   effect(dim,'trail',next);
   if(frame%2===1) effect(dim,'smoke',path.last);
   path.last=next;
   if(frame>=path.ticks) {
    clearModel(path);
    paths.splice(i,1);
    if(path.hit) impact(p,s,path.stop,seen);
   }
  }
  if(paths.length) system.runTimeout(advance,1);
 }
 if(paths.length) system.runTimeout(advance,1);
}

export const LoiterShow = {
 active(p) { return sessions.has(p.id); },
 begin(p,gun) {
  if(this.active(p) || !allowed(p,getHeldGun(p)) || ShootManager.playerCooldowns.get(p.id)>0) return;
  if(getCurrentAmmo(p,gun)<1) {
   updateActionBar(p,'§e巡飞弹需要 1 发弹药 · 松开潜行后左键换弹');
   return;
  }
  const pos=p.getHeadLocation();
  const s={gun,pos,dim:p.dimension,slot:p.selectedSlotIndex,match:pvpMatch(p),
   end:system.currentTick+gun.loiter.ticks};
  try {
   pendingReset.delete(p.id);
   if(!p.hasTag(lease) && !p.addTag(lease)) return;
   const id=p.id;
   sessions.set(id,s);
   system.runTimeout(()=>{
    if(sessions.get(id)!==s) return;
    if(p.isValid) this.cancel(p);
    else this.leave(id);
   },gun.loiter.ticks+1);
   p.camera.setCamera('minecraft:free',{location:pos,rotation:p.getRotation()});
   ShootManager.setTriggerState(p,false);
   SkillManager.javelinLocks.delete(p.id);
   setCurrentAmmo(p,gun,0);
   if(getCurrentAmmo(p,gun)!==0) { this.cancel(p); return; }
   ShootManager.playerCooldowns.set(p.id,gun.fireRate);
   ShootManager.deductDurability(p,gun);
   GunVisuals.fire(p,gun);
   try { p.playSound('test_gun.rpg_shoot',{volume:.6,pitch:1.16}); } catch {}
  } catch {
   this.cancel(p);
   updateActionBar(p,'§c无法开启巡飞视角');
  }
 },
 cancel(p) {
  clearModel(sessions.get(p.id));
  if(!sessions.delete(p.id)) return;
  restore(p);
 },
 recover(p,force=false) {
  clearModel(sessions.get(p.id));
  sessions.delete(p.id);
  finished.delete(p.id);
  if(force || p.hasTag(lease)) restore(p);
 },
 leave(id) {
  clearModel(sessions.get(id));
  pendingReset.delete(id);
  sessions.delete(id);
  finished.delete(id);
 },
 // Consume both use callbacks without launching the normal item a second time.
 use(p) {
  const s=sessions.get(p.id);
  if(!s) {
   if((finished.get(p.id) ?? -1)>=system.currentTick) return true;
   finished.delete(p.id);
   return false;
  }
  try {
   const show=valid(p,s,getHeldGun(p));
   this.cancel(p);
   finished.set(p.id,system.currentTick+2);
   if(show) scatter(p,s);
  } catch { this.cancel(p); }
  return true;
 },
 tick(p,held) {
  const s=sessions.get(p.id);
  if(!s) return false;
  try {
   if(!valid(p,s,held)) { this.cancel(p); return false; }
   const dir=p.getViewDirection(), next=add(s.pos,dir,s.gun.loiter.step);
   if(distance(next,p.location)>96) { this.cancel(p); return false; }
   const path=flightPath(s.dim,s.pos,next);
   if(path.blocked) {
    if(path.reason!=='collision'){this.cancel(p);return false;}
    // End control immediately. Keep the last unobstructed frame briefly so the
    // player sees the contact before the camera returns to their character.
    clearModel(s);
    sessions.delete(p.id);
    finished.set(p.id,system.currentTick+6);
    const token={};
    pendingReset.set(p.id,token);
    system.runTimeout(()=>{
     if(pendingReset.get(p.id)!==token || sessions.has(p.id))return;
     if(p.isValid)restore(p);else pendingReset.delete(p.id);
    },6);
    const visual=blockBurst(p,s,path,dir,token);
    impact(p,s,path.location,undefined,visual);
    return false;
   }
   const contact=s.dim.getEntitiesFromRay(s.pos,dir,{maxDistance:s.gun.loiter.step})
    .find(hit=>hit.entity?.isValid && hit.entity.id!==p.id && !hit.entity.typeId.startsWith('test_gun:loiter_') && hit.entity.hasComponent('minecraft:health'));
   if(contact) {
    this.cancel(p);
    s.pos=add(s.pos,dir,contact.distance);
    impact(p,s,s.pos);
    return false;
   }
   moveModel(s,s.dim,s.pos,next);
   effect(s.dim,'trail',s.pos);
   if(system.currentTick%3===0) effect(s.dim,'smoke',s.pos);
   s.pos=next;
   p.camera.setCamera('minecraft:free',{location:next,rotation:p.getRotation()});
   const left=Math.ceil((s.end-system.currentTick)/20);
   if (left !== s.displayed) {
    s.displayed=left;
    updateActionBar(p,'§6巡飞弹 §f'+left+'s §b转动视角操控 §e右键释放集束导弹 §7切栏退出');
   }
   return true;
  } catch {
   this.cancel(p);
   return false;
  }
 }
};
