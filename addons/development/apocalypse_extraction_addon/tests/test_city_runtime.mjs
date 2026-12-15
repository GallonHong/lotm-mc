// Exercise the actual entry point with an event clock. The city dimension is
// intentionally unavailable when empty, just as during delayed beta registration.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {CONFIG} from "../extraction_bp/scripts/config.js";

const js = readFileSync(new URL("../extraction_bp/scripts/main.js",import.meta.url),"utf8").replace(/^import .*$/gm,"");
const signal = () => ({subscribe(fn){this.emit=fn;}});
const afterEvents = Object.fromEntries(["playerSpawn","playerLeave","playerDimensionChange","entitySpawn","entityLoad","entityHurt","entityDie"].map(k=>[k,signal()]));
const jobs = new Map();
let next = 0;
function schedule(fn,delay,repeat=0) {
 const id = next++;
 jobs.set(id,{fn,due:system.currentTick+delay,repeat});
 return id;
}
const system = {
 currentTick:0,afterEvents:{scriptEventReceive:signal()},
 run:fn=>schedule(fn,1),runTimeout:schedule,runInterval:(fn,d)=>schedule(fn,d,d),
 clearRun:id=>jobs.delete(id)
};
function advance(ticks) {
 while(ticks--) {
  system.currentTick++;
  for(const [id,job] of [...jobs]) {
   if(job.due!==system.currentTick || !jobs.has(id))continue;
   if(job.repeat)job.due+=job.repeat;else jobs.delete(id);
   job.fn();
  }
 }
}
const warnings=[],drops=[],dropSites=[],settlements=[],commands=[],players=[],messages=[],bars=[],doorCalls=[];
let roster=0,cityReads=0,particles=0,pointReads=0,phantomReads=0,bossReads=0,available=false;
const city={
 id:CONFIG.dimensionId,getPlayers(){cityReads++;return players.filter(p=>p.dimension===city);},
 getEntities(q){if(q.type==="minecraft:phantom")phantomReads++;if(q.tags?.includes("apoc_extraction_boss"))bossReads++;return [];},
 spawnParticle(){particles++;},spawnItem(item,loc){drops.push(item);dropSites.push(loc);},getTopmostBlock(){return null;}
};
const overworld={id:"minecraft:overworld",runCommand(cmd){commands.push(cmd);}};
const world={
 gameRules:{},beforeEvents:{chatSend:signal(),playerInteractWithBlock:signal()},afterEvents,
 getAllPlayers(){roster++;return players.slice();},
 getDimension(id){if(id===CONFIG.dimensionId){if(!available)throw Error("registration");return city;}return overworld;},
 getDefaultSpawnLocation:()=>({x:0,y:80,z:0}),setDynamicProperty(){},getDynamicProperty(key){if(key===CONFIG.pointsKey)pointReads++;},sendMessage(){}
};
function makePlayer(i) {
 const data=new Map(),tags=new Set();
 const items=Array(36);items[1]={id:"insured"};items[25]={id:"uninsured"};
 const container={size:36,getItem:n=>items[n],setItem:(n,v)=>items[n]=v};
 const health={currentValue:20};
 return {id:String(i),name:"p"+i,typeId:"minecraft:player",dimension:overworld,items,tags,health,
  getTags:()=>[...tags],hasTag:t=>tags.has(t),removeTag:t=>tags.delete(t),getComponent:key=>key==="minecraft:inventory"?{container}:key==="minecraft:health"?health:undefined,
  getDynamicProperty:k=>data.get(k),setDynamicProperty:(k,v)=>data.set(k,v),
  getViewDirection:()=>({x:1,z:0}),location:{...CONFIG.extractionPoints[0],y:65},
  sendMessage:m=>messages.push(m),runCommand:c=>commands.push(c),onScreenDisplay:{setActionBar:t=>bars.push(t)},
  teleport(location,{dimension}){this.location=location;this.dimension=dimension;}
 };
}
for(let i=0;i<32;i++)players.push(makePlayer(i));
let shown=0;
class FakeForm {
 title(){return this;} body(){return this;} button(){return this;}
 async show(){shown++;return {canceled:true};}
}
const env={CONFIG,system,world,EquipmentSlot:{},clearCityCoinRun(){},settleCityDeathCoins(p){settlements.push(p.id);},tickCityDoors:(d,residents,targets)=>doorCalls.push([residents.length,targets.length]),console:{warn:m=>warnings.push(m)}};
const api=Function(...Object.keys(env),"ActionFormData",js+"\nreturn {nearestExit,backpackSnapshots,extractionJobs,pendingReturn,insuredReturns,tickCityBosses};")(...Object.values(env),FakeForm);
advance(1203);
assert.equal(roster,1);assert.equal(cityReads,0);assert.equal(jobs.size,1);
for(let i=0;i<500;i++)system.afterEvents.scriptEventReceive.emit({id:"sapi:daily_probe",message:"x"});
assert.equal(roster,1,"unrelated traffic must not resolve the city player");
const [a,b,c]=players;
function enter(player){player.dimension=city;afterEvents.playerDimensionChange.emit({player,fromDimension:overworld,toDimension:city});}
function leave(player){player.dimension=overworld;afterEvents.playerDimensionChange.emit({player,fromDimension:city,toDimension:overworld});}
available=true;
enter(a);enter(b);enter(c);c.tags.add("pvp:participant");b.tags.add("apoc:downed");
assert.equal(jobs.size,2);
advance(20);
assert.equal(cityReads,2);assert.equal(pointReads,2);assert.equal(phantomReads,1);
assert.equal(api.backpackSnapshots.size,2);assert.equal(api.extractionJobs.size,1);
assert(!api.extractionJobs.has(b.id),"a downed resident never starts extraction");
assert.deepEqual(doorCalls.at(-1),[3,1]);
assert.equal(particles,20,"two nearby players share both visible columns, ten particles per point");
assert(bars.some(m=>m.includes("撤离中")));
let removed=0;afterEvents.entityLoad.emit({entity:{typeId:"minecraft:phantom",dimension:city,remove(){removed++;}}});
assert.equal(removed,1);
api.tickCityBosses(city,[a,b]);assert.equal(bossReads,1);
b.tags.clear();advance(10);assert(api.extractionJobs.has(b.id));
b.location={x:0,y:65,z:0};advance(10);
assert.equal(api.extractionJobs.size,1);
assert(messages.some(m=>m.includes("倒计时取消")));
b.tags.add("apoc:downed");afterEvents.entityDie.emit({deadEntity:b});
assert.equal(drops.length,0,"downed is not dead");
b.tags.add("apoc:true_death");
afterEvents.entityDie.emit({deadEntity:b});afterEvents.entityDie.emit({deadEntity:b});
assert.deepEqual(drops,[{id:"uninsured"}]);
assert(api.pendingReturn.has(b.id));assert.equal(b.items[25],undefined);
b.items[1]=undefined;leave(b);afterEvents.playerSpawn.emit({player:b});
b.tags.add("pvp:participant");advance(20);assert(api.pendingReturn.has(b.id));
b.tags.clear();afterEvents.playerSpawn.emit({player:b});advance(20);
assert.equal(api.pendingReturn.size,0);assert.equal(api.insuredReturns.size,0);
assert.deepEqual(b.items[1],{id:"insured"});
leave(c);advance(350);
assert.equal(a.dimension,overworld);assert.equal(api.extractionJobs.size,0);
assert.equal(commands.filter(c=>c.includes("extraction_success")).length,1);
assert.equal(roster,1);assert.equal(jobs.size,1);
const prior=cityReads;advance(1200);assert.equal(cityReads,prior);
a.dimension=city;afterEvents.playerSpawn.emit({player:a,initialSpawn:true});advance(10);
assert.equal(cityReads,prior+1);
afterEvents.playerLeave.emit({playerId:a.id});players.shift();advance(10);
assert(!api.backpackSnapshots.has(a.id));assert.equal(jobs.size,1);
// Last instant before success: Extraction receives native death before Life.
const survivor=players[3],total=CONFIG.extractionSeconds*20;
const successes=()=>commands.filter(c=>c.includes("extraction_success")).length;
const event=(id,sourceEntity)=>system.afterEvents.scriptEventReceive.emit({id,sourceEntity});
enter(survivor);advance(total);
assert.equal(system.currentTick-api.extractionJobs.get(survivor.id).startedTick,total-10);
survivor.health.currentValue=0;
afterEvents.entityHurt.emit({hurtEntity:survivor});
assert(!api.extractionJobs.has(survivor.id));
afterEvents.entityDie.emit({deadEntity:survivor});
const beforeRescue=bars.length;
leave(survivor);survivor.health.currentValue=20;
afterEvents.playerSpawn.emit({player:survivor});
advance(1);survivor.tags.add("apoc:downed_pending");enter(survivor);
event("extract:exit",survivor);advance(12);
assert(!api.extractionJobs.has(survivor.id));
survivor.tags.clear();survivor.tags.add("apoc:downed");
event("extract:exit",survivor);event("extract:force_drop_backpack",survivor);
advance(total+10);
assert.equal(bars.length,beforeRescue,"never clear or write over rescue UI");
assert.equal(survivor.dimension,city);assert.equal(successes(),1);
assert.equal(drops.length,1);assert.equal(survivor.items[25].id,"uninsured");
survivor.tags.clear();advance(10);
const restarted=api.extractionJobs.get(survivor.id).startedTick;
advance(total-(system.currentTick-restarted)-1);assert.equal(successes(),1);
advance(1);assert.equal(successes(),2);assert.equal(survivor.dimension,overworld);
// Tag-only interruption and duplicate true death receipts before auto-respawn.
const victim=players[4],home={dimension:overworld.id,x:117,y:71,z:-42};
victim.setDynamicProperty(CONFIG.returnKey,JSON.stringify(home));
enter(victim);advance(20);assert(api.extractionJobs.has(victim.id));
victim.tags.add("apoc:downed_pending");advance(10);
assert(!api.extractionJobs.has(victim.id));
victim.tags.clear();victim.tags.add("apoc:true_death");
victim.location={x:12.5,y:70,z:-9.5};
event("extract:force_drop_backpack",victim);
victim.health.currentValue=0;afterEvents.entityHurt.emit({hurtEntity:victim});
afterEvents.entityDie.emit({deadEntity:victim});event("extract:force_drop_backpack",victim);
assert.deepEqual(dropSites.at(-1),victim.location);assert.equal(drops.length,2);
victim.tags.clear();victim.health.currentValue=20;victim.items[1]=undefined;
afterEvents.playerSpawn.emit({player:victim});afterEvents.playerSpawn.emit({player:victim});
advance(19);assert(api.pendingReturn.has(victim.id));assert(!api.extractionJobs.has(victim.id));
advance(1);assert.deepEqual(victim.location,home);assert.deepEqual(victim.items[1],{id:"insured"});
assert.equal(victim.items[25],undefined);assert.equal(successes(),2);
assert.deepEqual(settlements,[b.id,victim.id]);
// Standalone mode: no rescue pack claims this native death.
const vanilla=players[5];enter(vanilla);advance(20);
afterEvents.entityDie.emit({deadEntity:vanilla});leave(vanilla);
afterEvents.playerSpawn.emit({player:vanilla});advance(22);
assert.equal(drops.length,3);assert.equal(settlements.at(-1),vanilla.id);
assert.equal(api.pendingReturn.size,0);assert.equal(successes(),2);
// Life can finish an execution after our entityDie, then remove true_death
// before our spawn subscriber sees it. Only a new receipt proves that death.
const executed=players[6];enter(executed);advance(20);
executed.tags.add("apoc:death_id:old");executed.tags.add("apoc:downed_pending");
afterEvents.entityDie.emit({deadEntity:executed});afterEvents.playerSpawn.emit({player:executed});
executed.tags.delete("apoc:downed_pending");advance(3);
assert.equal(drops.length,3);
executed.tags.add("apoc:downed");afterEvents.entityDie.emit({deadEntity:executed});
executed.tags.clear();executed.tags.add("apoc:death_id:new");leave(executed);
afterEvents.playerSpawn.emit({player:executed});advance(22);
assert.equal(drops.length,4);assert.equal(settlements.at(-1),executed.id);
assert.equal(api.pendingReturn.size,0);assert.equal(successes(),2);
const request={id:"extract:menu",message:"125",sourceEntity:b};
system.afterEvents.scriptEventReceive.emit(request);system.afterEvents.scriptEventReceive.emit(request);
assert.equal(commands.filter(c=>c.startsWith("scriptevent sapi:extraction_ack ")).length,2);
const receipt=commands.find(c=>c.startsWith("scriptevent sapi:extraction_ack ")).split(" ").at(-1);
assert(receipt.startsWith("v1:")&&!receipt.includes("["));
assert.deepEqual(JSON.parse(decodeURIComponent(receipt.slice(3))),[b.id,125]);
assert.equal(jobs.size,2,"repeated request must acknowledge twice and open once");
assert.equal(warnings.filter(m=>m.includes("failed")).length,0,warnings.join("\n"));
let seed=41;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let i=0;i<500;i++){
 const points=Array.from({length:i%33},(_,id)=>({id,x:Math.floor(rnd()*240-120),z:Math.floor(rnd()*240-120)}));
 const player={location:{x:0,z:0}},list=[];
 const best=api.nearestExit(player,points,list);
 const expected=points.map(p=>({...p,d:p.x**2+p.z**2})).sort((a,b)=>a.d-b.d);
 assert.equal(best?.id,expected[0]?.id);
 assert.deepEqual(list.map(e=>e.point.id),expected.filter(e=>e.d<=96**2).slice(0,3).map(e=>e.id));
}
// A real mob pack can be live while the city cannot see its private property.
const query=()=>system.afterEvents.scriptEventReceive.emit({id:"extract:status",sourceEntity:b});
const probes=()=>commands.filter(c=>c.startsWith("scriptevent apoc:city_probe "));
query();assert.equal(probes().length,0);
b.tags.add("admin");query();query();advance(1);
assert.equal(probes().length,1,"concurrent admin requests should share an on-demand probe");
assert.equal(shown,1,"the pending menu opened just once");
const sent=probes()[0].split(" ").at(-1);
system.afterEvents.scriptEventReceive.emit({id:"extract:mobs_ack",message:"old"});
await Promise.resolve();
assert(!messages.some(m=>m.includes("Apocalypse Mobs")));
system.afterEvents.scriptEventReceive.emit({id:"extract:mobs_ack",message:sent});
await Promise.resolve();
assert.equal(messages.filter(m=>m.includes("已连接")).length,2);
query();advance(21);await Promise.resolve();
assert.equal(messages.filter(m=>m.includes("未收到响应")).length,1);
assert.equal(probes().length,2);
console.log("City clock, 32-player idle, transfers, insurance, marker sharing, menu dedup and mob status passed.");
