import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const js=name=>readFileSync(new URL("../apocalypse_mobs_bp/scripts/"+name+".js",import.meta.url),"utf8")
 .replace(/^import .*$/gm,"").replaceAll("export ","");
const signal=()=>{const listeners=[];return {subscribe:fn=>listeners.push(fn),emit:event=>listeners.forEach(fn=>fn(event))};};
const afterEvents=Object.fromEntries(["entitySpawn","entityLoad","entityRemove","playerSpawn","playerLeave","playerDimensionChange"].map(k=>[k,signal()]));
const jobs=new Map(),received=[],money=[];
let serial=0,rosters=0,queries=0;
const schedule=(fn,d,period=0)=>{const id=serial++;jobs.set(id,{fn,due:system.currentTick+d,period});return id;};
const system={currentTick:0,run:fn=>schedule(fn,1),runInterval:(fn,d)=>schedule(fn,d,d),runTimeout:schedule,clearRun:id=>jobs.delete(id)};
function advance(ticks){
 while(ticks--){
  system.currentTick++;
  for(const [id,job] of [...jobs])if(job.due===system.currentTick&&jobs.has(id)){
   if(job.period)job.due+=job.period;else jobs.delete(id);
   job.fn();
  }
 }
}
const dim={id:"minecraft:overworld",getPlayers:()=>[player],getEntities(){queries++;return [];}};
const player={id:"p",typeId:"minecraft:player",isValid:()=>true,location:{x:0,y:70,z:0},dimension:dim,sendMessage(){},hasTag:()=>false};
const world={afterEvents,getAllPlayers(){rosters++;return [player];},getDimension:()=>dim};
const env={world,system,CONFIG:{eventCooldownTicks:200},MOB_PROFILES:{},EquipmentSlot:{},isArmorHostile:()=>false,
 PATROL:"apoc:imperial_patrol",ZoneRegistry:{isSafe:()=>false},isPvpExcluded:()=>false,isWeeklyExcluded:()=>false,
 LootManager:{rewardCurrency:(p,n)=>money.push([p.id,n])}};
const load=(name,expr)=>Function(...Object.keys(env),js(name)+"\nreturn "+expr)(...Object.values(env));
const api=load("actorIndex","{installActorIndex,whileActors,tickPlayers,forActive}");
api.installActorIndex();
api.whileActors(["combat"],2,()=>received.push(system.currentTick));
api.whileActors(["special","infected"],4,()=>received.push("s"+system.currentTick));
advance(1201);assert.equal(jobs.size,0);assert.equal(rosters,1);assert.equal(queries,3);
const actor={id:"m",typeId:"apoc:infected_spitter",dimension:dim,location:{...player.location},isValid(){return !this.gone;}};
afterEvents.entityLoad.emit({entity:actor});afterEvents.entitySpawn.emit({entity:actor});
assert.equal(jobs.size,2);advance(11);
assert(received.includes(1210));assert(received.includes("s1204"));assert.equal(received.filter(n=>typeof n==="number"&&n%2!==0).length,0);
actor.gone=true;afterEvents.entityRemove.emit({removedEntityId:"m"});advance(5);assert.equal(jobs.size,0);
const Director=load("spawnDirector","SpawnDirector");
Director.registerSpawnConfiguration();
for(let i=0;i<2000;i++)afterEvents.entitySpawn.emit({entity:{...actor,typeId:i%2?"minecraft:item":"minecraft:arrow"}});
assert.equal(jobs.size,0,"no deferred work for unrelated entities");
const configured=[];
Director.configureEntity=(e,zone,origin)=>configured.push([e.id,origin.location.x]);
for(let i=0;i<100;i++){
 const entity={...actor,gone:false,id:"guard"+i,typeId:"apoc:imperial_patrol_member",location:{x:i,y:75,z:0},isValid:()=>true};
 afterEvents.entitySpawn.emit({entity});entity.location.x=-1;
}
assert.equal(jobs.size,1);advance(1);assert.equal(configured.length,100);
assert.deepEqual(configured[75],["guard75",75]);assert.equal(jobs.size,0);

let next=0;
env.SpawnDirector={spawnNearPlayer:()=>({id:"mob"+(++next)})};env.tickPlayers=api.tickPlayers;
const events=load("events","WorldEventDirector");
assert(events.trigger(player,true));assert.equal(jobs.size,1);
advance(80);assert.equal(money.length,0,"an empty dimension query cannot complete a live event");
events.recordDeath("ghost");for(let i=1;i<=5;i++)events.recordDeath("mob"+i);
advance(40);assert.equal(money.length,0);events.recordDeath("mob6");advance(40);
assert.deepEqual(money,[["p",100]]);assert.equal(jobs.size,0);
assert(events.trigger(player,true));advance(3600);assert.equal(money.length,1);assert.equal(jobs.size,0);assert.equal(queries,3);
console.log("Actor wake, deferred spawn batch, confirmed ambush completion and cleanup passed.");
