import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {STANDALONE_CONFIG} from "../standalone_disasters_bp/scripts/config.js";
import * as instances from "../standalone_disasters_bp/scripts/instanceIsolation.js";
import * as pvp from "../standalone_disasters_bp/scripts/pvpIsolation.js";
const code=readFileSync(new URL("../standalone_disasters_bp/scripts/main.js",import.meta.url),"utf8").replace(/^import .*$/gm,"");
const timers=new Map(),errors=[],props=new Map(),objectives=new Map();
const signal=()=>({subscribe(fn){this.send=fn;}});
let serial=0,reads=0,local=0,settingsWrites=0;
function schedule(fn,delay,repeat=0) {
 const id=serial++;timers.set(id,{fn,due:system.currentTick+delay,repeat});return id;
}
const system={currentTick:0,run:fn=>schedule(fn,1),runInterval:(fn,d)=>schedule(fn,d,d),runTimeout:schedule,clearRun:id=>timers.delete(id),
 afterEvents:{scriptEventReceive:signal()},beforeEvents:{startup:signal()}};
function advance(n) {
 for(let i=0;i<n;i++){
  system.currentTick++;
  for(const [id,t] of [...timers])if(t.due===system.currentTick&&timers.has(id)){
   if(t.repeat)t.due+=t.repeat;else timers.delete(id);
   t.fn();
  }
 }
}
const intervals=()=>[...timers.values()].map(t=>t.repeat).filter(Boolean).sort((a,b)=>a-b);
const players=[],commands=[];
const dim={id:"minecraft:overworld",getPlayers(){local++;return players.slice();},getEntities:()=>[],runCommand(){},
 getBlock:()=>({typeId:"minecraft:stone",isAir:false}),spawnEntity:()=>({isValid:false}),spawnParticle(){}};
const world={getDimension:()=>dim,getAllPlayers(){reads++;return players.slice();},
 scoreboard:{getObjective:key=>objectives.get(key),addObjective(key){const scores=new Map();
  objectives.set(key,{getScore:p=>scores.get(p),setScore:(p,v)=>scores.set(p,v),addScore:(p,v)=>scores.set(p,(scores.get(p)||0)+v)});}},
 getDynamicProperty:k=>props.get(k),setDynamicProperty(k,v){if(k.includes("settings"))settingsWrites++;props.set(k,v);},
 afterEvents:{entityDie:signal(),playerSpawn:signal(),playerLeave:signal(),itemUse:signal()},sendMessage(){}};
for(let i=0;i<32;i++){
 const tags=new Set();
 players.push({id:"id"+i,name:"p"+i,dimension:dim,location:{x:50+i,y:65,z:50},isValid:true,typeId:"minecraft:player",
  tags,hasTag:t=>tags.has(t),isOp:()=>i===0,sendMessage(){},runCommand:c=>commands.push([i,c])});
}
let busy=false;
const env={world,system,STANDALONE_CONFIG,occupied:()=>busy,notifyRegion(){},...await import("../standalone_disasters_bp/scripts/regionLevels.js"),...await import("../standalone_disasters_bp/scripts/surfaceMap.js"),occupied:()=>busy,notifyRegion(){},...await import("../standalone_disasters_bp/scripts/regionLevels.js"),...await import("../standalone_disasters_bp/scripts/surfaceMap.js"),...instances,...pvp,Math:Object.assign(Object.create(Math),{random:()=>0}),console:{warn(){},error:m=>errors.push(m)}};
const api=Function(...Object.keys(env),code+"\nreturn {exploration,scheduled:()=>scheduledAutoRegion,active:()=>activeAutoRegion,surfaceY,automaticRegionForPlayer,scheduleNextAuto,power,startGame,stopGame,phase:()=>phase,deadline:()=>nextAutoTick,queued:()=>fogOwners.size,queueFloodRestore,deadParticipants,runParticipants,deathChecks};")(...Object.values(env));
let rays=0;
const ground={id:'mock',getBlockFromRay(origin,dir,options){
 rays++;assert.equal(options.maxDistance,26.99);assert.equal(dir.y,-1);
 return {block:{location:{y:63}}};
}};
assert.equal(api.surfaceY(ground,12,65,17),63);
assert.equal(api.surfaceY(ground,12,65,17),63);
assert.equal(rays,1);
advance(1200);
assert.deepEqual(intervals(),[100]);assert.equal(reads,1);assert.equal(local,0);assert.equal(settingsWrites,1);
assert(api.deadline()>system.currentTick);
for(let i=0;i<500;i++)system.afterEvents.scriptEventReceive.send({id:"daily:weekly",message:"__sapi_player__=p0&data=x"});
assert.equal(reads,1);
const settingsKey="sando_standalone:settings:v6";
props.set(settingsKey,JSON.stringify({...STANDALONE_CONFIG,autoEnabled:false,warningSeconds:2,disasterSeconds:10,cooldownSeconds:10}));
advance(100);
assert.equal(timers.size,1);assert.equal(api.deadline(),Infinity);
const [a,b,c,d]=players;
b.tags.add("weekly:participant");c.tags.add("pvp:participant");
api.startGame(a,"lightning",dim.id,2);
// Stale persisted warnings are ignored, even for the admin controller.
assert.equal(api.phase(),"active");assert.deepEqual(intervals(),[1,100]);assert.equal(api.queued(),0);
const burstStart=commands.length;
for(let tick=1;tick<=17;tick++){
 const before=commands.length;
 advance(1);
 assert(commands.length-before<=4,"opening budget exceeded");
}
assert.equal(commands.length-burstStart,60);
assert.equal(api.queued(),30);
assert(!commands.some(([i,cmd])=>(i===1||i===2)&&cmd.includes("fog @s push")));
const prior=reads;
d.tags.add("pvp:participant");advance(182);
assert.equal(reads,prior,"active frames should not query players outside this dimension");
assert.equal(local,8,"ten seconds of level-two lightning only need eight candidate snapshots");
assert.equal(commands.filter(([i,cmd])=>i===3&&cmd.includes("fog @s remove")).length,1);
advance(1);
assert.equal(api.queued(),0);assert.equal(api.phase(),"cooldown");assert.deepEqual(intervals(),[20,100]);
advance(200);
assert.equal(api.phase(),"idle");assert.deepEqual(intervals(),[100]);assert.equal(timers.size,1);
api.startGame(a,"tornado",dim.id,1);advance(45);api.stopGame(a);
assert.deepEqual(intervals(),[100]);assert.equal(api.queued(),0);

const notices=[],strikes=[],impulses=[],explosions=[];
world.sendMessage=s=>notices.push(s);
const city={...dim,id:"apoc_extract:city",getBlock:({y})=>({isAir:y>64,typeId:y>64?"minecraft:air":"minecraft:stone"}),
 getPlayers:()=>players.filter(p=>p.dimension===city),getEntities:()=>players.filter(p=>p.dimension===city),
 spawnEntity(type,location){
  if(type==="minecraft:lightning_bolt")strikes.push(location);
  return {id:type,isValid:true,location,teleport(p){this.location=p;},remove(){this.isValid=false;}};
 },createExplosion(pos){explosions.push(pos);}};
world.getDimension=id=>id===city.id?city:dim;
const streak=objectives.get("ds_streak");
const victim=players[4],outsider=players[5];
function useCity(p){
 p.dimension=city;p.location={x:50,y:65,z:50};p.tags.clear();p.getTags=()=>[...p.tags];
 p.applyImpulse=()=>impulses.push(p.id);
}
const die=p=>world.afterEvents.entityDie.send({deadEntity:p});
const spawn=p=>world.afterEvents.playerSpawn.send({player:p,initialSpawn:false});
const start=(kind="lightning",seconds=30)=>{
 props.set(settingsKey,JSON.stringify({...STANDALONE_CONFIG,autoEnabled:false,warningSeconds:0,disasterSeconds:seconds,cooldownSeconds:10}));
 api.startGame(a,kind,city.id,2);
 assert.equal(api.phase(),"active");
};
useCity(a);streak.setScore(a,6);streak.setScore(outsider,9);
start();
// Disaster callback first, Life adds pending only after temporary respawn.
die(a);a.dimension=dim;advance(1);spawn(a);advance(1);
a.tags.add("apoc:downed_pending");a.dimension=city;advance(1);
a.tags.clear();a.tags.add("apoc:downed");advance(100);
assert.equal(api.phase(),"active");assert.equal(api.deadParticipants.size,0);
assert.equal(strikes.length,0);assert.equal(streak.getScore(a),6);
a.tags.clear();advance(30);assert(strikes.length>0,"rescued player rejoins the event");
advance(600-133);assert.equal(api.phase(),"cooldown");assert.equal(streak.getScore(a),7);
advance(200);assert.equal(api.phase(),"idle");
// A 30-second event expires before the 35-second bleed-out. No victory or
// premature death, and a later cooldown death cannot reset the schedule.
start();a.tags.add("apoc:downed_pending");die(a);spawn(a);advance(3);
a.tags.clear();a.tags.add("apoc:downed");advance(597);
assert.equal(api.phase(),"cooldown");assert.equal(streak.getScore(a),7);
a.tags.clear();a.tags.add("apoc:true_death");die(a);advance(100);
assert.equal(api.phase(),"cooldown");assert(!notices.some(s=>s.includes("全部死亡")));
advance(100);a.tags.clear();
// Another standing player may draw a strike next to the casualty.
useCity(victim);victim.location.x+=5;
for(const kind of ["lightning","meteors","tornado"]){
 start(kind);victim.tags.add("apoc:downed");die(victim);spawn(victim);
 strikes.length=impulses.length=explosions.length=0;
 advance(90);assert.equal(api.phase(),"active");
 assert.equal(strikes.length,0);assert.equal(explosions.length,0);assert(!impulses.includes(victim.id));
 if(kind==="tornado")assert(impulses.includes(a.id));
 api.stopGame(a);victim.tags.clear();
}
// Ordinary native death, a duplicate spawn, then true death with an already
// retired true_death tag: Life's changed receipt identifies the execution.
start("lightning",60);die(victim);spawn(victim);spawn(victim);advance(3);
assert(api.deadParticipants.has(victim.id));assert.equal(api.phase(),"active");
assert.equal(streak.getScore(victim),0);
a.tags.add("apoc:downed");a.tags.add("apoc:death_id:old");die(a);
a.tags.clear();a.tags.add("apoc:death_id:new");a.dimension=dim;spawn(a);advance(3);
assert.equal(api.phase(),"idle");assert.equal(streak.getScore(a),0);
assert.equal(streak.getScore(outsider),9,"all-dead cannot reset unrelated players");
assert.equal(notices.filter(s=>s.includes("全部死亡")).length,1);
assert.equal(api.deathChecks.size,0);assert.equal(api.runParticipants.size,0);
// Late callbacks must not kill the next event, or keep an empty one alive.
useCity(a);victim.dimension=dim;start();
die(a);world.afterEvents.playerLeave.send({playerId:a.id});assert.equal(api.phase(),"idle");
start();advance(3);assert.equal(api.phase(),"active");
a.dimension=dim;advance(20);assert.equal(api.phase(),"idle");
useCity(a);start("lightning",10);advance(199);a.tags.add("apoc:true_death");die(a);a.tags.clear();spawn(a);advance(3);
assert.equal(api.phase(),"idle");assert.equal(notices.filter(s=>s.includes("全部死亡")).length,2);
// A standalone player who stays on the native death screen cannot pin a run.
start();a.getComponent=()=>({currentValue:0});die(a);advance(60);
assert.equal(api.phase(),"idle");assert.equal(api.deathChecks.size,0);
delete a.getComponent;
assert.deepEqual(intervals(),[100]);
players.length=0;advance(1);
props.set(settingsKey,JSON.stringify({...STANDALONE_CONFIG,autoEnabled:true}));
advance(100);
const retry=api.deadline();assert(Number.isFinite(retry));
advance(retry-system.currentTick);
assert.equal(api.deadline(),retry+1200);assert.deepEqual(intervals(),[100]);assert.equal(timers.size,2);
for(let i=0;i<25;i++)api.queueFloodRestore(i+",20,5","minecraft:air",dim.id);
assert.equal(timers.size,3);advance(2);assert.equal(timers.size,3);advance(1);assert.equal(timers.size,2);
assert.deepEqual(errors,[]);
console.log("Disaster clocks, rescue, protected impacts, death receipts, departures, cleanup and region retry passed.");

// Overworld timings happen after an occupied region is found, never during the empty retry.
a.dimension=dim;a.tags.clear();players.push(a);
for(const [x,z,min,max,pct,seconds] of [[3641,2278,10,15,40,20],[1123,1462,8,12,60,25],[3149,4069,6,10,80,30],[2470,4346,5,8,90,30],[2024,4160,4,6,100,30]]){
 a.location={x,z,y:30};
 const region=api.automaticRegionForPlayer(a);
 assert.deepEqual(region.weather,[min,max,pct,seconds]);
 api.scheduleNextAuto();
 const row=api.exploration.get(a.id);
 row.surface={done:0,roll:0,first:false};api.scheduleNextAuto();
 assert.equal(api.deadline()-system.currentTick,min*1200);
 row.surface.roll=1;api.scheduleNextAuto();
 assert.equal(api.deadline()-system.currentTick,max*1200);
}
for(const [x,z] of [[2423,2019],[1910,1359],[2369,1259]]){
 a.location={x,z,y:30};
 assert.equal(api.automaticRegionForPlayer(a),null);
}

// One portable budget, actual current coordinates, busy regions and safe zones.
a.location={x:3641,z:2278,y:22};api.exploration.clear();api.scheduleNextAuto();
const row=api.exploration.get(a.id);
assert.equal(api.deadline()-system.currentTick,2400);
advance(1200);
a.location={x:2513,z:3442,y:22};api.scheduleNextAuto();
assert.equal(api.scheduled().name,"密斯卡大学");assert(Math.abs(row.surface.done-.5)<.001);
a.location={x:2423,z:2019,y:16};api.scheduleNextAuto();
const paused=row.surface.done;advance(1300);
assert.equal(row.surface.done,paused);assert.equal(api.phase(),"idle");
a.location={x:2513,z:3442,y:22};busy=true;api.scheduleNextAuto();advance(1400);
assert.equal(row.surface.done,1);assert.equal(api.phase(),"idle");
busy=false;advance(102);assert.equal(api.phase(),"active");
assert.equal(api.active().name,"密斯卡大学");assert.equal(api.power(),.8);
assert(!row.surface.first && !row.surface.done);
assert.equal(api.active().minX,2513-96);
api.stopGame(null);row.surface={done:.5,roll:1,first:false};
a.location={x:3641,z:2278,y:22};api.scheduleNextAuto();
assert.equal(api.deadline()-system.currentTick,9000);
a.location={x:2024,z:4160,y:22};api.scheduleNextAuto();
assert.equal(api.deadline()-system.currentTick,3600);
assert.deepEqual(intervals(),[100]);assert.deepEqual(errors,[]);
console.log("Surface pity: first visit, scaled progress, safe pause, conflict deferral, current site and upper bounds passed.");

// Restoring a clock keeps its random roll. Only players at the actual site
// consume their progress, even if two explorers reach the deadline together.
const store=new Map();
a.getDynamicProperty=k=>store.get(k);a.setDynamicProperty=(k,v)=>store.set(k,v);
row.surface={done:.62,roll:1,first:false};a.location={x:2423,y:17,z:2019};api.scheduleNextAuto();
assert.equal(store.size,1);api.exploration.delete(a.id);
a.location={x:3641,y:22,z:2278};api.scheduleNextAuto();
const restored=api.exploration.get(a.id);
assert(Math.abs(restored.surface.done-.62)<.001);assert.equal(restored.surface.roll,1);
assert.equal(restored.surface.first,false);
const other={...a,id:"second",name:"second",getDynamicProperty:()=>undefined,setDynamicProperty(){},location:{x:2513,y:22,z:3442}};
players.push(other);spawn(other);api.scheduleNextAuto();
restored.surface.done=1;api.exploration.get(other.id).surface.done=1;
api.scheduleNextAuto();advance(2);assert.equal(api.phase(),"active");
assert.equal(api.active().name,"秋日森林");
assert.equal(api.exploration.get(other.id).surface.done,1);assert.equal(restored.surface.done,0);
api.stopGame(null);advance(2);
assert.equal(api.active().name,"密斯卡大学");
assert.equal(api.exploration.get(other.id).surface.done,0);
console.log("Saved exploration progress and two simultaneous districts passed.");
