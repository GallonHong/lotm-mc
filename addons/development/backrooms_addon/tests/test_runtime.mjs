import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=file=>readFileSync(new URL("../backrooms_bp/scripts/"+file+".js",import.meta.url),"utf8");
const entry=source("main");
const code=source("apocalypseRuntime").replace(/^import .*$/gm,"").replaceAll("export ","");
const managerText=entry.slice(entry.indexOf("var id={\"xp_backrooms:bacteria\""),entry.indexOf("var nr=Lt;nr.init()"));
const boatText=entry.slice(entry.indexOf("var Ai=class Ai"),entry.indexOf("var Fn=Ai;Fn.init()"));
assert(managerText.includes("startBackroomsPopulation(this)"));
assert(boatText.includes("loadedBackroomsBoats()"));
assert(entry.includes("static updateEntityHitbox(){if((!je.size&&!Be.size)||!hasBackroomsSmilers())return;"));
assert(!entry.includes(".getAllPlayers()"));
function mock(supported) {
 const signal=()=>{const handlers=[];return {subscribe:f=>handlers.push(f),emit:data=>handlers.forEach(f=>f(data))};};
 const events={playerSpawn:signal(),playerLeave:signal(),entityLoad:signal(),entitySpawn:signal(),entityRemove:signal()};
 if(!supported)delete events.entityLoad;
 const entities=new Map(),players=[],timers=new Map(),hits=[];
 let scans=0,rosters=0,serial=0;
 const system={currentTick:0,runInterval(fn,ticks){timers.set(++serial,{fn,ticks});return serial;},clearRun:id=>timers.delete(id)};
 const dim=id=>({id:id.includes(":")?id:"minecraft:"+id,getEntities(q){
  scans++;
  return [...entities.values()].filter(e=>e.isValid&&e.dimension.id===this.id&&(!q?.type||e.typeId===q.type)&&(!q?.families||e.boat));
 }});
 const world={afterEvents:events,getDimension:dim,getAllPlayers(){rosters++;return players.slice();}};
 const env={world,system,D:{getLogger:()=>({})},L:{getNodeAt:p=>p.inside?{}:undefined},B_:{Rideable:"rideable"}};
 const api=Function(...Object.keys(env),code+managerText+boatText+";return {Lt,Ai,backroomsPlayers,startBackroomsPopulation,startBackroomsBoats,hasBackroomsSmilers};")(...Object.values(env));
 function put(id,typeId,dimension="overworld",inside=false) {
  const boat=/boat$|raft$/.test(typeId);
  const entity={id:String(id),typeId,dimension:dim(dimension),isValid:true,boat,location:{inside},matches:()=>boat,
   applyDamage:()=>hits.push(id),getComponent:()=>({getRiders:()=>[{matches:()=>inside}]})};
  entities.set(entity.id,entity);return entity;
 }
 function start(){api.startBackroomsPopulation(api.Lt);api.startBackroomsBoats(api.Ai);}
 function pulse(ticks){system.currentTick+=ticks;for(const job of [...timers.values()])if(job.ticks===ticks)job.fn();}
 function remove(e){entities.delete(e.id);e.isValid=false;events.entityRemove.emit({removedEntityId:e.id});}
 return {api,scans:()=>scans,rosters:()=>rosters,players,events,timers,hits,put,start,pulse,remove,entities};
}
{
 const h=mock(true);
 for(let i=0;i<3500;i++)h.put("n"+i,"minecraft:pig");
 h.start();assert.equal(h.timers.size,0);assert.equal(h.scans(),8);
 assert(!h.api.hasBackroomsSmilers());
 for(let i=0;i<100;i++){h.pulse(40);h.pulse(60);}
 assert.equal(h.scans(),8);
 h.players.push({id:"p"});
 for(let i=0;i<29;i++)assert.equal(h.api.backroomsPlayers().length,1);
 assert.equal(h.rosters(),1);
 h.players.push({id:"q"});h.events.playerSpawn.emit({});assert.equal(h.api.backroomsPlayers().length,2);
 const boat=h.put("o","minecraft:boat","nether",true);h.events.entityLoad.emit({entity:boat});
 const raft=h.put("r","minecraft:bamboo_raft","the_end");h.events.entitySpawn.emit({entity:raft});
 h.pulse(40);assert.deepEqual(h.hits,["o"]);assert.equal(h.timers.size,1);
 h.remove(boat);h.remove(raft);assert.equal(h.timers.size,0);
 const retained=[];
 for(let i=0;i<80;i++) {
  const e=h.put("e"+i,["xp_backrooms:bacteria","xp_backrooms:smiler","xp_backrooms:faceling_test","xp_backrooms:marker_poi"][i%4],
   i%5?(i%2?"apoc_backrooms:liminal":"overworld"):"nether",i%3===0);
  h.events.entitySpawn.emit({entity:e});h.events.entityLoad.emit({entity:e});retained.push(e);
 }
 assert(h.api.hasBackroomsSmilers());assert.equal(h.timers.size,1);
 for(let j=0;j<60;j++){
  retained[j].location.inside=!retained[j].location.inside;
  if(j%2===0)h.remove(retained[j]);
  h.pulse(60);
  for(const inside of [false,true]){
   const expected=new Map();
   for(const e of h.entities.values()){
    if(!h.api.Lt.isControlledEntity(e.typeId)||!["minecraft:overworld","apoc_backrooms:liminal"].includes(e.dimension.id)||inside&&(e.dimension.id!=="apoc_backrooms:liminal"||!e.location.inside))continue;
    expected.set(e.typeId,(expected.get(e.typeId)||0)+1);
   }
   assert.deepEqual(inside?h.api.Lt.backroomsEntityCount:h.api.Lt.entityCount,expected);
  }
 }
 for(const e of retained)if(e.isValid)h.remove(e);
 assert.equal(h.timers.size,0);assert.equal(h.api.Lt.entityCount.size,0);assert(!h.api.hasBackroomsSmilers());assert.equal(h.scans(),8);
}
{
 const h=mock(false);h.put("seed","xp_backrooms:bacteria","apoc_backrooms:liminal",true);
 h.start();assert.equal(h.api.Lt.backroomsEntityCount.get("xp_backrooms:bacteria"),1);
 assert.equal(h.timers.size,2);h.pulse(40);h.pulse(60);assert.equal(h.scans(),8,"two population probes in both dimensions plus four boat probes");
 assert(h.api.hasBackroomsSmilers(),"fall back to native visibility checks without full lifecycle events");
}
console.log("Backrooms 3,500 unrelated entities, 60 count comparisons, lifecycle, fallback and boat handling passed.");
