import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EVENT_TEMPLATES } from "../daily_events_bp/scripts/events/templates/eventTemplates.js";
const load=(name,key)=>Function(...Object.keys(env),readFileSync(new URL("../daily_events_bp/scripts/"+name+".js",import.meta.url),"utf8")
 .replace(/^import .*$/gm,"").replaceAll("export ","")+";return "+key)(...Object.values(env));
let blocked=false, present=true, seq=0;
const center={x:2474,y:21,z:3593},results=[],grants=[],entities=new Map(),messages=[];
const player={id:"a",location:center,sendMessage:m=>messages.push(m)},bystander={...player,id:"b"};
const dimension={id:"minecraft:overworld",getPlayers:()=>present?[player]:[],getEntities:()=>[],
 getBlock:pos=>({typeId:pos.y<21?"minecraft:stone":"minecraft:air"}),
 spawnEntity(typeId,location){
  if(blocked)throw Error("unavailable");
  const tags=new Set(),e={id:"test"+ ++seq,isValid:true,location,typeId,dimension,addTag:t=>tags.add(t),hasTag:t=>tags.has(t),remove(){this.isValid=false}};
  entities.set(e.id,e);return e;
 }};
const system={currentTick:0},env={EVENT_TEMPLATES,system,world:{getDimension:()=>dimension,getAllPlayers:()=>[player,bystander],getEntity:id=>entities.get(id)},
 CONFIG:{eventTimeoutTicks:3600,eventJoinRadius:60,eventMaxEntities:24,participantMinScore:3},
 occupied:()=>false,notifyRegion(){},regions:{4:{label:"非法区"}},isWeeklyArea:()=>false,isPvpArea:()=>false,isPvpExcluded:()=>false,isWeeklyExcluded:()=>false,
 DailyNewsManager:{publishEventStart(){},publishEventResult:(_,t,ok,why)=>results.push([ok,why])},EventNodeRegistry:{setCooldown(){}},
 RewardManager:{grant:p=>grants.push(p.id)},DailyQuestManager:{onWorldEventSuccess(){}},HopePostManager:{record(){}}};
const bridge=env.IntegrationBridge=load("integration/IntegrationBridge","IntegrationBridge");
bridge.resolveZone=()=>({type:"outlaw",level:4,name:"密斯卡大学"});
const E=load("events/WorldEventManager","WorldEventManager");
const start=()=>E.start({id:"test",dimension:dimension.id,location:center},"toxic_outbreak",player);
const step=(n=40)=>{system.currentTick+=n;E.tick()};
function clear(i,hit){
 for(const mob of [...i.pendingMobs.values()]){
  if(hit)E.recordCombat(mob,player,2,true);
  E.onWaveDeath(mob);mob.remove();
 }
}
blocked=true;let i=start();step();step();
assert.equal(i.spawnedWaves,0);assert.equal(results.at(-1)[0],false);
blocked=false;i=start();step();step();step();
assert.equal(i.spawnedWaves,1);assert.equal(i.pendingMobs.size,9);
clear(i,false);step();assert.equal(results.at(-1)[0],false);assert.equal(i.state,"failed");
i=start();const missing=[...i.pendingMobs.values()][0];E.recordCombat(missing,player,2);missing.remove();
step();step(201);assert.equal(i.state,"failed");assert.deepEqual(grants,[]);
i=start();const first=[...i.pendingMobs.values()][0];first.remove();step();entities.set(first.id,{...first,isValid:true});step();
assert.equal(i.pendingMobs.get(first.id).isValid,true);
for(const n of [9,7,4]){
 assert.equal(i.pendingMobs.size,n);clear(i,true);
 present=false;step();assert.equal(i.state,"active");present=true;step();
}
assert.equal(i.state,"success");assert.deepEqual(grants,["a"]);assert.equal(results.filter(x=>x[0]).length,1);
assert(messages.every(m=>!m.includes("预计敌人")));
console.log("Toxic event: empty spawns, idle, lost mobs, unload, 9/7/4 credited waves and bystander passed");
