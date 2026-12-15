import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=path=>readFileSync(new URL('../apocalypse_life_bp/scripts/'+path,import.meta.url),'utf8');
let id=0, scans=0, rosterReads=0;
const jobs=new Map(),deferred=[],handlers=new Map();
const events=new Proxy({}, {get(_,key){return {subscribe(fn){
 if(!handlers.has(key))handlers.set(key,[]);handlers.get(key).push(fn);
}};}});
const emit=(event,data)=>handlers.get(event)?.forEach(cb=>cb(data));
const system={currentTick:0,run:fn=>deferred.push(fn),runInterval(fn,period){
 assert.ok(period>0);jobs.set(id,{fn,period});return id++;
},clearRun:n=>jobs.delete(n),runTimeout:fn=>deferred.push(fn),beforeEvents:events,afterEvents:events};
const dimension={id:'minecraft:overworld',getEntities(q){scans++;assert.ok(q.type||q.families);return [];}};
const world={beforeEvents:events,afterEvents:events,scoreboard:{getObjective:()=>({})},getAllPlayers(){rosterReads++;return [];},
 getDimension(name){if(name!=='overworld')throw Error('no such dimension');return dimension;}};
const ActiveMap=Function('system',read('runtime/ActiveMap.js').replace(/^import .*$/gm,'').replace('export class','class')+';return ActiveMap;')(system);
let fired=0;
const map=new ActiveMap(1,()=>{fired++;map.clear();});
map.set('x',1).set('y',2);assert.equal(jobs.size,1);map.delete('x');jobs.get(0).fn();
assert.equal(fired,1);assert.equal(jobs.size,0);
map.set('x',3);map.delete('x');assert.equal(jobs.size,0);
const forPlayersOnLoad=Function('world','system',read('runtime/online.js').replace(/^import .*$/gm,'').replaceAll('export ','')+';return forPlayersOnLoad;')(world,system);
const context={ActiveMap,forPlayersOnLoad,InputPermissionCategory:{Camera:'camera',LateralMovement:'xy',Jump:'jump'},console:{warn(){},log(){},error(){}}};
const source=read('arcade/ArcadeSystem.js').replace(/^import\s*\{([^}]+)\}\s*from\s*["'][^"']+["'];/gm,(_,bindings)=>{
 for(const item of bindings.split(',')){
  const [key,alias=key]=item.trim().split(/\s+as\s+/);
  if(key&&!(alias in context))context[alias]=key==='system'?system:key==='world'?world:class {};
 }
 return '';
}).replaceAll('export function','function');
vm.createContext(context);
vm.runInContext(source+'\ninitArcadeSystem();',context);
while(deferred.length)deferred.shift()();
assert.equal(jobs.size,0,'no cabinet, tickets or games at boot');
assert.doesNotMatch(source,/syncHighscore|ensureLeaderboard/);
assert.equal(rosterReads,1,'startup recovery shares a single pass, delayed cleanups leave the roster alone');
const calls=[],saved=new Map(),axes=new Map([['camera',false],['xy',false],['jump',true]]);
const other={id:'visitor',getDynamicProperty:k=>saved.get(k),setDynamicProperty:(k,v)=>v===undefined?saved.delete(k):saved.set(k,v),
 camera:{clear:()=>calls.push('camera'),setFov:()=>calls.push('fov')},stopMusic:()=>calls.push('stop'),
 inputPermissions:{isPermissionCategoryEnabled:k=>axes.get(k),setPermissionCategory(k,v){axes.set(k,v);calls.push([k,v]);}}};
const {arcadeSeat,recoverArcadeControls,saveControls,sessions7}=vm.runInContext('({arcadeSeat,recoverArcadeControls,saveControls,sessions7})',context);
emit('playerSpawn',{player:other,initialSpawn:true});
assert.deepEqual(calls,[],"leave non-arcade player input, audio, FOV and camera untouched");
arcadeSeat(other,"bonk",true);assert.equal(axes.get("jump"),false);
assert.equal(saved.size,1);
arcadeSeat(other,"memory",false);assert.equal(axes.get("jump"),false,"wrong seat must not unlock");
recoverArcadeControls(other);assert.equal(axes.get("jump"),true);assert.equal(axes.get("xy"),false);
assert.equal(saved.size,0);
arcadeSeat(other,"claw",true);sessions7.set("test",{playerId:other.id});calls.length=0;
emit('playerSpawn',{player:other,initialSpawn:true});assert.deepEqual(calls,[],"keep an active claw session");
sessions7.clear();recoverArcadeControls(other);assert.deepEqual(calls,[["xy",false],["jump",true],"fov"]);
saveControls(other,{music:true,view:{enabled:false}});
calls.length=0;recoverArcadeControls(other);assert.deepEqual(calls,[["camera",false],"fov","camera","stop"]);
assert.equal(saved.size,0);assert.equal(jobs.size,0);
const at={x:1,y:65,z:4};
const local={id:'local'};
const nearest=vm.runInContext('nearestPlayer',context);
let query;
assert.equal(nearest({getPlayers(q){query=q;return [local];}},at,8),local);
assert.equal(query.closest,1);assert.equal(query.maxDistance,8);assert.equal(query.location,at);
assert.equal(rosterReads,1,'no global nearest-player query');
for(const name of ['sessions2','sessions3','sessions4','sessions6','sessions7','sessions8','gameOverUntil','gameOverUntil2','gameOverUntil3','ticketHoldSessions']){
 const table=vm.runInContext(name,context);
 table.set(1,{});table.set(2,{});assert.equal(jobs.size,1,name);
 table.delete(1);table.delete(2);assert.equal(jobs.size,0,name);
}
const machine={dimension,id:'cab',typeId:'vol_arcade:dino_main',isValid:true,location:{x:3,y:65,z:1},
 getDynamicProperty:()=>undefined,setDynamicProperty(){}};
emit('entitySpawn',{entity:machine});emit('entityLoad',{entity:machine});
assert.equal(jobs.size,1);
const start=scans;
for(let i=0;i<30;i++)for(const job of jobs.values())job.fn();
assert.equal(scans,start);
emit('entityRemove',{removedEntityId:machine.id});assert.equal(jobs.size,0);
machine.typeId='vol_arcade:claw_main';emit('entityLoad',{entity:machine});assert.equal(jobs.size,2);
emit('entityRemove',{removedEntityId:machine.id});assert.equal(jobs.size,0);
console.log('ActiveMap: handle zero, restart, arcade initialization, six games, locks, ticket holds, no periodic dimension scans passed');
// The second recovery pass may race a live Memory game. Its buttons and
// controls must survive. Cabinet count must not multiply dimension queries.
const memory=vm.runInContext('sessions8',context), liveId='memory-live';
memory.set(liveId,{playerId:'seated',cabinetId:liveId});
let kept=0,discarded=0,created=0;
const seats=[{id:liveId},...Array.from({length:128},(_,i)=>({id:'idle-'+i}))];
for (const seat of seats)Object.assign(seat,{dimension,location:at,getRotation:()=>({y:0}),
 setProperty(){if(this.id===liveId)kept++;}});
dimension.getEntities=({type})=>{
 scans++;
 if(type==='vol_arcade:memory_main')return seats;
 return [{getDynamicProperty:()=>liveId,remove(){kept++;}},
  {getDynamicProperty:()=>'old',remove(){discarded++;}}];
};
dimension.spawnEntity=()=>{created++;return {setDynamicProperty(){}};};
const before=scans;
vm.runInContext('cleanup3()',context);
assert.equal(scans-before,4,'three button types plus cabinets, independent of count');
assert.equal(discarded,3);assert.equal(kept,0);assert.equal(created,128);
assert.ok(memory.has(liveId));memory.clear();assert.equal(jobs.size,0);
assert.equal(rosterReads,1,"no new sweeps during cleanup or respawn");
