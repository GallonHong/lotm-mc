import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=f=>readFileSync(new URL("../apocalypse_mobs_bp/scripts/"+f,import.meta.url),"utf8");
const code=read("patrolArmor.js").replace(/^import .*$/gm,"").replaceAll("export ","");
const queue=[],damage=[],fx=[];
let zone="law",blocked=false,wall=false;
const env={system:{runTimeout:(fn,t)=>queue.push([t,fn])},ZoneRegistry:{resolve:()=>({type:zone})},
 isPvpArea:()=>false,isWeeklyArea:()=>false,isPvpExcluded:p=>p.pvp,isWeeklyExcluded:p=>p.weekly};
const spawn=Function(...Object.keys(env),code+";return deployPatrolArmor")(...Object.values(env));
const dim={id:"minecraft:overworld",getBlock:({y})=>({isSolid:y<=0||blocked,isAir:y>0&&!blocked,typeId:y<=0?"minecraft:stone":"minecraft:air"}),
 getEntities:()=>[],getPlayers:o=>o.maxDistance===5?[]:[hero,{...hero,pvp:true},{...hero,weekly:true},{...hero,hasTag:k=>k==="apoc:downed"}],
 spawnEntity:(typeId,location)=>({typeId,location,dimension:dim,addTag:t=>tags.add(t),isValid:true,remove(){this.isValid=false},getComponent:()=>({currentValue:320})}),
 getBlockFromRay:()=>wall?{}:undefined,spawnParticle:n=>fx.push(n),playSound(){}};
const tags=new Set(),captain={dimension:dim,location:{x:0,y:1,z:0},hasTag:k=>k==="apoc_director"};
const hero={location:{x:16,y:1,z:0},dimension:dim,isValid:true,getComponent:()=>({currentValue:20}),getGameMode:()=>"Survival",hasTag:()=>false,playSound(){},applyDamage:n=>damage.push(n)};
const run=t=>{const i=queue.findIndex(v=>v[0]===t);assert(i>=0,String(t));queue.splice(i,1)[0][1]()};
assert.equal(spawn(captain),undefined);zone="outlaw";blocked=true;assert.equal(spawn(captain),undefined);
blocked=false;const armor=spawn(captain);
assert.equal(armor.typeId,"daily:school_btr4e");assert(tags.has("apoc_director")&&tags.has("apoc_hostile"));
run(60);assert.equal(fx.length,12);run(12);run(26);assert.deepEqual(damage,[12]);
wall=true;run(110);assert.equal(queue.length,1);
wall=false;run(110);zone="safe";run(12);run(26);assert.equal(damage.length,1);run(110);
assert.equal(queue.length,0);assert(!armor.isValid);
zone="outlaw";const second=spawn(captain);run(60);second.remove();run(12);run(26);run(110);
assert.equal(queue.length,0);assert.deepEqual(damage,[12]);
console.log("Natural patrol vehicle footprint, protection, telegraph, defeat and cleanup passed.");
