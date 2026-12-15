import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const src=readFileSync(new URL("../test_guns_bp/scripts/feature/fieldGuns.js",import.meta.url),"utf8");
const body=src.slice(src.indexOf("function fireShell("),src.indexOf("function operate("));
for(const [wall,enemy,expected] of [[16,4,4],[4,16,4],[null,23,23],[null,null,64]]){
 const queue=[],effects=[],hits=[];
 const dim={id:"world",playSound(){},spawnParticle(){},
  getBlockFromRay(start,dir,opts){if(wall!==null&&wall>=start.x&&wall<=start.x+opts.maxDistance)return {surface:{x:wall,y:0,z:0},block:{location:{x:wall}}};},
  getEntitiesFromRay(start,dir,opts){
   const list=[{entity:{id:"mount"},distance:0},{entity:{id:"player"},distance:0}];
   if(enemy!==null&&enemy>=start.x&&enemy<=start.x+opts.maxDistance)list.push({entity:{id:"mob"},distance:enemy-start.x});
   return list;
  }};
 const player={id:"player",dimension:dim,isValid:true,getViewDirection:()=>({x:1,y:0,z:0}),getHeadLocation:()=>({x:0,y:0,z:0})};
 const env={countAmmoInInventory:()=>3,consumeAmmoFromInventory:()=>3,howitzer:{},readyKey:"ready",shell:{},
  world:{getEntity:()=>player},system:{runTimeout:fn=>queue.push(fn)},pvpCanAttack:()=>true,isPvpParticipant:()=>false,
  resolveBlockRaycastHit:x=>x,allowedTarget:(_,e)=>e.id==="mob",drawBaizhanTracer:(_,a,b)=>effects.push(b.x),
  GrenadeEngine:{explode:(d,pos)=>hits.push(pos.x)}};
 const fire=Function(...Object.keys(env),body+";return fireShell")(...Object.values(env));
 fire(player,{id:"mount",dimension:dim,setDynamicProperty(){}},0);
 while(queue.length)queue.shift()();
 assert.equal(hits.length,1);assert(Math.abs(hits[0]-expected)<1e-6);assert.equal(effects.at(-1),hits[0]);
}
