// Native-query budget tests. No Bedrock runtime required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG,inBounds} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
const js=path=>readFileSync(new URL('../sapi_server_bp/scripts/modules/'+path,import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replaceAll('export ','');
function load(path,name,env){
 return Function(...Object.keys(env),js(path)+'\nreturn '+name)(...Object.values(env));
}
const jobs=new Map(),timeouts=new Map();
let uid=0;
const system={currentTick:0,run:fn=>fn(),runInterval(fn,delay){jobs.set(++uid,{fn,delay});return uid;},
 runTimeout(fn,delay){timeouts.set(++uid,{fn,delay});return uid;},clearRun(id){jobs.delete(id);timeouts.delete(id);}};
function advance(ticks){
 while(ticks--){
  system.currentTick++;
  for(const {fn,delay} of [...jobs.values()])if(system.currentTick%delay===0)fn();
 }
}
function signal(){return {subscribe(fn){this.fn=fn;}};}
const events={entityLoad:signal(),entitySpawn:signal()};
let scans=0;
const existing=[];
const world={beforeEvents:{worldInitialize:signal()},afterEvents:events,getDimension:id=>({getEntities(q){
 assert.equal(q.type,'sapi:secure_safe');scans++;return id==='minecraft:overworld'?existing:[];
}})};
const Utils={isValid:e=>e?.valid};
const Safe=load('safe.js','SafeManager',{system,world,Utils,Config:{safe:{watchdogTicks:1}}});
let writes=0;
const safe=(id,missing=0)=>{const health={effectiveMax:1000,currentValue:1000-missing,setCurrentValue(n){this.currentValue=n;}};
 return {id,typeId:'sapi:secure_safe',valid:true,getComponent:()=>health};};
Safe.isBreached=()=>false;
Safe.applyVirtualDamage=(e,src,amount,external)=>{assert.equal(external,true);writes+=amount;};
Safe.registerEvents();
advance(1200);assert.equal(scans,3);assert.equal(jobs.size,0);
events.entitySpawn.fn({entity:{typeId:'minecraft:pig'}});assert.equal(jobs.size,0);
const a=safe('a',8);events.entityLoad.fn({entity:a});events.entitySpawn.fn({entity:a});
assert.equal(jobs.size,1);advance(1);assert.equal(writes,8);assert.equal(a.getComponent().currentValue,1000);
a.getComponent().currentValue=995;Safe.nativeDamageTicks.set('a',system.currentTick);advance(1);
assert.equal(writes,8,'do not charge direct-health fallback twice');
a.valid=false;advance(6);assert.equal(jobs.size,0);
const reloaded=safe('a',4);events.entityLoad.fn({entity:reloaded});advance(1);assert.equal(writes,12);
advance(600);assert.equal(scans,3);
reloaded.valid=false;advance(1);assert.equal(jobs.size,0);
const b=safe('b',2);existing.push(b);Safe.discoverSafes();advance(1);assert.equal(writes,14);
b.valid=false;advance(1);assert.equal(jobs.size,0);

let recovery=JSON.stringify({dimension:'minecraft:overworld',location:{x:0,y:64,z:0},gameMode:'survival',movementEnabled:true});
let tries=0;
const installer={id:'builder',isValid:()=>true,getDynamicProperty:()=>recovery,setDynamicProperty:(_,v)=>recovery=v,
 teleport(){if(++tries===1)throw new Error('chunk not ready');},inputPermissions:{},setGameMode(){},removeTag(){},sendMessage(){}};
const recover=load('pvp/chunk_loading.js','recoverInstaller',{world,system,console:{warn(){}}});
assert.equal(recover(installer),true);assert.equal(timeouts.size,1);
const retry=[...timeouts.values()][0];assert.equal(retry.delay,20);timeouts.clear();retry.fn();
assert.equal(tries,2);assert.equal(recovery,undefined);assert.equal(timeouts.size,0);
assert.equal(installer.inputPermissions.movementEnabled,true);
assert.equal(recover(installer),false);
let reads=0,score=0,menus=0,rescue=0;
const player={id:'a',dimension:{id:'minecraft:overworld'},location:{x:0,y:1,z:0},isSneaking:true,
 hasTag:t=>t==='pvp:participant'||t==='pvp:active',getComponent:()=>null};
world.getAllPlayers=()=>{reads++;return [player];};
world.getDynamicProperty=()=>undefined;
const P=load('pvp.js','PvPManager',{world,system,Utils,C:{},PvpRescue:{configure(){},tick(online){assert.equal(online[0],player);rescue++;}},
 Bots:{nearDownedAlly:()=>false},removeOwnArea(){},recoverInstaller:()=>false,readTransaction:()=>null});
P.init();const initialReads=reads;
advance(1200);assert.equal(reads,initialReads);assert.equal(jobs.size,0);
P.match={phase:'ACTIVE',downed:{x:{}}};
P.openMenu=()=>menus++;P.tick=online=>{assert.equal(online[0],player);score++;};
P.ensureMatchLoop();P.ensureMatchLoop();assert.equal(jobs.size,1);
advance(1200);assert.equal(reads-initialReads,240);assert.equal(menus,1);assert.equal(score,60);assert.equal(rescue,240);
P.match=null;advance(5);assert.equal(jobs.size,0);
// A busy world has at most eight combatants, with most of its players well
// outside the arena. Preserve the old boundary and rescue cadence for each.
{
 const bounds=PVP_CONFIG.bounds, dimensionId=PVP_CONFIG.dimension;
 const far=Array.from({length:256},(_,i)=>({id:'other'+i,location:{x:i,y:64,z:20}}));
 const inside={...player,id:'inside',typeId:'minecraft:player',isSneaking:false,location:PVP_CONFIG.red};
 const away={...inside,id:'away',dimension:{id:'minecraft:nether'},location:{x:0,y:80,z:0}};
 let evictions=0,queries=0,misses=0,scores=0,revives=0;
 const edge={...inside,id:'intruder',hasTag:()=>false,location:{x:bounds.maxX,y:bounds.minY,z:bounds.maxZ},
  teleport(){evictions++;}};
 const outside={...edge,id:'outside',location:{...edge.location,x:bounds.maxX+.1},teleport(){assert.fail('outside the bounding box');}};
 const dim={getPlayers({location:l,maxDistance}){
  queries++;for(const x of [bounds.minX,bounds.maxX])for(const y of [bounds.minY,bounds.maxY])
   for(const z of [bounds.minZ,bounds.maxZ])assert.ok(Math.hypot(x-l.x,y-l.y,z-l.z)<maxDistance);
  return [inside,edge,outside];
 }};
 const envWorld={getDimension:id=>{assert.equal(id,dimensionId);return dim;},getDefaultSpawnLocation:()=>({x:0,y:64,z:0}),
  getAllPlayers:()=>{assert.fail('full-roster traversal on native path');return [...far,inside,away];},
  getEntity(id){misses++;assert.notEqual(id,inside.id);return id===away.id?away:undefined;}};
 const V=load('pvp.js','PvPManager',{world:envWorld,system,Utils,C:PVP_CONFIG,inBounds,
  PvpRescue:{tick(roster){revives++;assert.deepEqual(roster,[inside,edge,outside,away]);}}});
 V.match={players:[inside.id,away.id,'disconnected'],phase:'ACTIVE',downed:{x:{}}};
 V.tick=roster=>{assert.deepEqual(roster,[inside,edge,outside,away]);scores++;};
 V.ensureMatchLoop();advance(1200);
 assert.deepEqual([queries,evictions,misses,scores,revives],[240,240,480,60,240]);
 V.match=null;advance(600);assert.equal(jobs.size,0);assert.equal(queries,240);
 // The fallback must still enforce the boundary if native queries fail.
 dim.getPlayers=()=>{throw Error('unavailable');};envWorld.getAllPlayers=()=>[inside,edge,outside,away];
 V.match={players:['inside','away'],phase:'COUNTDOWN'};V.ensureMatchLoop();advance(5);
 assert.equal(evictions,241);V.match=null;advance(5);assert.equal(jobs.size,0);
}
console.log('SAPI: 3 startup dimension queries, 0 idle rescans; safe reload, installer retry, shared PvP snapshots and menu timing passed');
