import {isCover,obscured} from './cover.js';
import { MolangVariableMap } from '@minecraft/server';
import { getGunById } from '../../vendor/baizhan_damage/data/guns.js';
import { nextSprayState, spreadProfile, sampleSpreadDirection } from '../../vendor/baizhan_damage/feature/utils/spreadUtils.js';

const BOT_SPREAD_SCALE=1.12;
// This item is newer than the SAPI data mirror. Keep its stance flags local.
const sprintKit={id:'test_gun:ump45',recoil:.14,sprintFire:true};
const singleKit={id:'test_gun:echo_single',recoil:.58,stats:{damage:20}};
const delta=(from,to)=>({x:to.x-from.x,y:to.y-from.y,z:to.z-from.z});
const length=v=>Math.hypot(v.x,v.y,v.z);
const point=(a,v,t)=>({x:a.x+v.x*t,y:a.y+v.y*t,z:a.z+v.z*t});
const chest=e=>{const pos=e.location;return {...pos,y:pos.y+1.1};};
// Keep the origin inside the bot's column. A protruding model locator could
// otherwise put the start of a shot on the far side of a thin wall.
const shoulder=(e,crouching)=>{const pos=e.location;return {...pos,y:pos.y+(crouching?1.06:1.34)};};

function wallDistance(d,a,v,range,contact){
 const hit=d.getBlockFromRay(a,v,{maxDistance:range,excludeTypes:['sapi:front_grate'],includeLiquidBlocks:false,includePassableBlocks:false});
 if(!hit)return range;
 if(contact)contact.block=hit.block;
 const base=hit.block?.location,local=hit.faceLocation;
 if(!base||!local)return 0;
 const n=length(delta(a,point(base,local,1)));
 return Number.isFinite(n)?Math.min(n,range):0;
}

export function visible(e,enemy,crouching=false){
 try{
  if(e.dimension.id!==enemy.dimension.id)return false;
  const to=chest(enemy);
  if(obscured(e.getHeadLocation(),to))return false;
  for(const a of [e.getHeadLocation(),shoulder(e,crouching)]){
   const v=delta(a,to),n=length(v);
   if(n<0.01||wallDistance(e.dimension,a,{x:v.x/n,y:v.y/n,z:v.z/n},n)<n)return false;
  }
  return true;
 }catch{return false;}
}

function tracer(d,a,v,n){
 if(n<0.05)return;
 try{
  const vars=new MolangVariableMap();
  vars.setVector3('variable.tracer_dir',v);
  vars.setFloat('variable.half_length',n/2);
  vars.setFloat('variable.half_width',0.032);
  vars.setColorRGB('variable.tracer_color',{red:1,green:0.86,blue:0.49});
  d.spawnParticle('test_gun:directional_tracer',point(a,v,n/2),vars);
 }catch{}
}

// Pick only the first wall on a line to public map geometry or a radio mark.
// A bot never uses an unseen actor's coordinates to decide where to open the floor.
export function probeWall(b,to,limit=12){
 const a=shoulder(b.e,b.crouching),v=delta(a,to),n=length(v);
 if(n<.05||n>limit||obscured(a,to))return;
 const hit={};
 wallDistance(b.e.dimension,a,{x:v.x/n,y:v.y/n,z:v.z/n},Math.min(n+.25,b.kit.range),hit);
 if(isCover(hit.block))return hit.block;
}
export function shoot(b,actors,enemy,now,blockTarget=null,last=null){
 const e=b.e,d=e.dimension,gun=b.kit.gun===sprintKit.id?sprintKit:b.kit.gun===singleKit.id?singleKit:getGunById(b.kit.gun);
 if(!gun||(!blockTarget&&d.id!==enemy.dimension.id))return;
 const origin=shoulder(e,b.crouching);
 if(enemy&&obscured(origin,chest(enemy)))return;
 b.spray=nextSprayState(b.spray,now,gun.id);
 const profile=spreadProfile(gun.recoil,b.spray.count,{
  sneaking:b.crouching,sprinting:e.isSprinting,sprintFire:gun.sprintFire,
  falling:e.isFalling,climbing:e.isClimbing
 });
 const spread=b.level?.spread??BOT_SPREAD_SCALE;
 const steady=!!b.objective?.sniper&&b.atPost&&!b.moving&&!blockTarget;
 const target=blockTarget??chest(enemy);
 // Visible actors inherit the seat's tracking lag. Map cells keep their old precision.
 let yaw=profile.yawDegrees,pitch=profile.pitchDegrees;
 if(!blockTarget){
  const age=now-last?.tick;
  if(last?.id===enemy.id&&age>0&&age<=20){
   const drift=delta(target,last),gap=length(drift);
   if(gap>0&&gap<=age*.65){
    const fraction=Math.min(.8,2.4*spread/age,.85/gap);
    target.x+=drift.x*fraction;target.z+=drift.z*fraction;
   }
  }
  const handling=(steady ? .42 : b.moving?1.28:1)*(b.crouching ? .55 : 1);
  yaw=Math.hypot(steady?yaw*.48:yaw,2.35*handling);
  pitch=Math.hypot(steady?pitch*.48:pitch,1.25*handling);
 }
 const direction=sampleSpreadDirection(delta(origin,target),{
  ...profile,yawDegrees:yaw*spread,pitchDegrees:pitch*spread
 });
 let n,first;const contact={};
 try{
  n=wallDistance(d,origin,direction,b.kit.range,contact);
  if(n<=0)return;
  // Do not filter the query to opponents. A teammate or an unrelated mob
  // physically in front of the intended target must intercept the shot.
  for(const hit of d.getEntitiesFromRay(origin,direction,{maxDistance:n,ignoreBlockCollision:true})){
   const other=hit.entity;
   if(other.id===e.id||other.typeId==="sapi:cover_label"||!(hit.distance>=0&&hit.distance<n))continue;
   if(!other.getComponent('minecraft:health'))continue;
   n=hit.distance;first=other;
  }
 }catch{return;}
 e.triggerEvent('apoc:bot_fire');
 b.firingUntil=now+Math.max(6,b.kit.interval||0);
 tracer(d,origin,direction,n);
 if(b.kit.sound)try{d.playSound(b.kit.sound,origin,{volume:1.2});}catch{}
 if(!first){
  if(contact.block&&isCover(contact.block)){
   const {x,y,z}=contact.block.location;
   const damage=Math.min(70,Math.max(1,gun.stats?.damage||12));
   e.runCommand('scriptevent sapi:arena_hit '+[x,y,z,damage].join(' '));
  }
  return;
 }
 const actor=actors.find(a=>a.e?.id===first.id);
 if(actor&&actor.team!==b.team&&first.hasTag('pvp:active')&&!first.hasTag('pvp:protected')&&!first.hasTag('pvp:dead')){
  const hit=point(origin,direction,n);
  e.runCommand(`scriptevent tg:bot_hit ${first.id} ${hit.x} ${hit.y} ${hit.z}`);
 }
 return first;
}
