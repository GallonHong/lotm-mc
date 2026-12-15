import assert from 'node:assert/strict';
import { findCover } from '../sapi_server_bp/scripts/modules/pvp/botCover.js';
import { PVP_CONFIG as C, onPoint } from '../sapi_server_bp/scripts/modules/pvp/rules.js';

function scene(){
 const x=6334,z=6354,y=288;
 const cells=new Map(),calls={blocks:0,rays:0};
 const set=(i,j,k,type='stone')=>cells.set([x+i,y+j,z+k].join(),type);
 const wall=(i,k)=>{set(i,0,k);set(i,1,k);};
 const block=(p)=>{
  const type=cells.get([p.x,p.y,p.z].join())??(p.y<y?'stone':'air');
  if(type==='unloaded')throw Error('unloaded');
  return {typeId:'minecraft:'+type,isSolid:type==='stone',isAir:type==='air',isLiquid:type==='water',location:p};
 };
 const d={
  id:C.dimension,
  getBlock(p){calls.blocks++;return block(p);},
  getBlockFromRay(p,v,{maxDistance}){
   calls.rays++;
   for(let t=0;t<maxDistance;t+=0.05){
    const b=block({x:Math.floor(p.x+t*v.x),y:Math.floor(p.y+t*v.y),z:Math.floor(p.z+t*v.z)});
    if(b.isSolid)return {block:b};
   }
  }
 };
 const actor=(i,k)=>({dimension:d,location:{x:x+i+0.5,y,z:z+k+0.5},getHeadLocation(){return {...this.location,y:y+1.62};}});
 const e=actor(0,0),enemy=actor(0,12);
 return {actor,e,enemy,set,wall,calls,find:(p=e.location)=>findCover(e,enemy,p)};
}
{
 const {calls,find}=scene();
 assert.equal(find(),null);
 assert.equal(calls.blocks,0);
 assert.ok(calls.rays<=13);
}
{
 const {e,enemy,actor,wall,find}=scene();wall(1,2);
 const plan=find();
 assert.deepEqual(plan,{peek:e.location,hide:actor(1,0).location});
 assert.deepEqual(findCover(actor(1,0),enemy,e.location),plan);
 assert.ok(onPoint(plan.hide,e.location));
}
for(const hazard of ['air','water','unloaded','ladder']){
 const {set,wall,find}=scene();
 wall(2,2);set(1,-1,0,hazard);
 assert.equal(find(),null);
}
{
 const {wall,find}=scene();wall(2,2);wall(1,0);
 assert.equal(find(),null);
}
{
 const {set,find}=scene();set(1,0,2);
 assert.equal(find(),null);
}
{
 const {wall,find}=scene();wall(1,7);
 assert.equal(find(),null);
}
{
 const {wall,find,actor}=scene();wall(1,2);
 assert.equal(find(actor(-4,0).location),null);
}
console.log('Cover checks: open ground, local occlusion, peeking, blocked lanes, ledges, capture bounds and unloaded blocks OK');
