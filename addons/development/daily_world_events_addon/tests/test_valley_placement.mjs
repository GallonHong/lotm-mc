import assert from 'node:assert/strict';
import {patrolSpace,recoverPatrol} from '../daily_events_bp/scripts/dungeons/valleyPlacement.js';
const dim={getBlock({x,y,z}){
 if(y===0)return {typeId:'minecraft:stone',isAir:false};
 if(x===53&&z===78)return {typeId:'minecraft:leaves',isAir:false};
 return {isAir:true};
},getBlockFromRay:()=>null};
const taken=new Set(),a={x:53,y:1,z:78};
for(let k=0;k<3;k++)assert(patrolSpace(dim,a,k,taken));
assert(!taken.has('53,78'));assert.equal(taken.size,3);
const i={stageData:{},slot:{origin:{x:0,y:0,z:0}}};
const e={id:'e',location:{x:59,y:1,z:85},getHeadLocation(){return this.location},teleport(at){this.location=at;}};
const p={location:{x:60,y:1,z:78},getHeadLocation(){return this.location}};
const tick=t=>recoverPatrol(i,{chapter:13},[e],p,dim,t);
tick(0);assert.equal(e.location.z,78.5);
const first=e.location;tick(30);tick(60);tick(90);assert.equal(e.location,first);
dim.getBlockFromRay=()=>({});tick(120);assert.notEqual(e.location,first);
console.log('Valley patrol spacing, foliage, blocked path and stationary clear sight passed.');
