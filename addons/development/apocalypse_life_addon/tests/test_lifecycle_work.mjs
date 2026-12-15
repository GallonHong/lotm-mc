import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const js=path=>readFileSync(new URL('../apocalypse_life_bp/scripts/'+path,import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
const jobs=new Map();
let counter=0,reads=0;
const signal=()=>({subscribe(fn){this.fn=fn;}});
const world={getAllPlayers(){reads++;return [p];},getDynamicProperty:()=>undefined,getEntity:id=>id===p.id?p:undefined,
 afterEvents:{playerLeave:signal(),playerSpawn:signal()},beforeEvents:{chatSend:signal()}};
const system={currentTick:0,run:fn=>fn(),runInterval(fn,period){jobs.set(++counter,{fn,period});return counter;},
 runTimeout(fn,delay){jobs.set(++counter,{fn,delay});return counter;},clearRun(id){jobs.delete(id);},
 afterEvents:{scriptEventReceive:signal()}};
function advance(n){
 while(n--){
  system.currentTick++;
  for(const [id,job] of [...jobs]){
   if(job.period&&system.currentTick%job.period===0)job.fn();
   if(job.delay&&--job.delay===0){jobs.delete(id);job.fn();}
  }
 }
}
function load(path,name,overrides={}){
 const deps={world,system,...overrides};
 return Function(...Object.keys(deps),js(path)+'\nreturn '+name)(...Object.values(deps));
}
const tags=new Set();
const p={id:'test',typeId:'minecraft:player',isValid:true,hasTag:t=>tags.has(t),location:{x:1,y:1,z:1},getTags:()=>[...tags],dimension:{id:'minecraft:overworld'}};
const participant=p=>p.hasTag('pvp:participant');
let state=null,inputs=0;
const forPlayersOnLoad=load('runtime/online.js','forPlayersOnLoad');
const L=load('pvp/PvpLifeManager.js','PvpLifeManager',{forPlayersOnLoad,lifeState:()=>state,participant,matchId:()=>123,team:()=>'blue',
 DroneClass:{getActiveDrone(){},isPlayerInManualControl:()=>false},ManualControlSession:{recover:()=>true},
 DroneGarageManager:{recoverPvpCrash(){}},MEDICAL_TYPES:[],createJumpHold:()=>({ticks:0}),readJumpPressed:()=>{inputs++;return false;},updateJumpHold:()=>false});
L.init();advance(1200);assert.equal(reads,1);assert.equal(jobs.size,0);
tags.add('pvp:active');tags.add('pvp:participant');tags.add('pvp:downed');tags.add('pvp:downed_waiting');
state={matchId:123,status:'active'};
system.afterEvents.scriptEventReceive.fn({id:'pvp:downed',message:JSON.stringify({playerId:p.id,matchId:123})});
advance(20);assert.equal(inputs,0);
tags.delete('pvp:downed_waiting');world.afterEvents.playerSpawn.fn({player:p});
L.watch(p);advance(65);assert.equal(inputs,65);assert.equal(jobs.size,2);
tags.delete('pvp:downed');advance(20);assert.equal(inputs,65);assert.equal(jobs.size,1);
const applied=new Set(['pvp:dead','other']);let writes=0;
const drone={isValid:true,getTags:()=>[...applied],addTag:t=>{writes++;applied.add(t);},removeTag:t=>{writes++;applied.delete(t);}};
L.syncEntityTags(p,drone);assert.ok(applied.has('other')&&!applied.has('pvp:dead')&&applied.has('pvp:team:blue'));
writes=0;L.syncEntityTags(p,drone);assert.equal(writes,0);
tags.add('pvp:protected');L.syncEntityTags(p,drone);assert.equal(writes,1);
world.afterEvents.playerLeave.fn({playerId:p.id});assert.equal(jobs.size,0);assert.equal(reads,1);
tags.clear();
const Manual=load('drones/ManualControlSession.js','ManualControlSession',{Permission:{},participant,
 ItemStack:class{constructor(t){this.typeId=t;}setDynamicProperty(k,v){this[k]=v;}getDynamicProperty(k){return this[k];}}});
let saved=JSON.stringify({token:'stale',slot:0,previousSlot:1,permissions:[]}),container,clears=0;
Object.assign(p,{getDynamicProperty:()=>saved,setDynamicProperty:(k,v)=>saved=v,selectedSlotIndex:1,
 inputInfo:{},inputPermissions:{isPermissionCategoryEnabled:()=>true,setPermissionCategory(){}},
 camera:{clear(){clears++;}},getComponent:()=>({container})});
assert.equal(Manual.recover(p),false);assert.equal(jobs.size,1);
const stale=[...jobs.values()][0].fn;
const slots=new Map();
container={size:9,getItem:i=>slots.get(i),setItem:(i,v)=>slots.set(i,v)};
const session=Manual.begin(p);assert.ok(Manual.held(p,session));assert.equal(jobs.size,0);
const before=clears;stale();advance(40);assert.equal(clears,before);assert.ok(Manual.held(p,session));
container=null;assert.equal(Manual.recover(p),false);
container={size:9,getItem:i=>slots.get(i),setItem:(i,v)=>slots.set(i,v)};advance(20);
assert.equal(saved,undefined);assert.equal(jobs.size,0);assert.equal(slots.get(0),undefined);
const D=load('drones/DroneClass.js','DroneClass',{forPlayersOnLoad,DRONE_REGISTRY:{unit:{baseHp:20}},EntityComponentTypes:{Health:'hp'},clearDroneCombatBuffs(){}});
const model=id=>({id,isValid:true,dimension:p.dimension,location:p.location,setProperty(){},getComponent:()=>null});
const a=model('a'),b=model('b');
D.registerActiveDrone(p,a,'unit',{});assert.equal(D.findDroneByEntity(a).ownerId,p.id);
D.registerActiveDrone(p,b,'unit',{});assert.equal(D.findDroneByEntity(a),null);assert.equal(D.findDroneByEntity(b).ownerId,p.id);
assert.equal(jobs.size,1);
D.unregisterActiveDrone(p.id);assert.equal(jobs.size,0);assert.equal(D.findDroneByEntity(b),null);
const FX=load('drones/DroneEffects.js','DroneEffects');
for(let i=0;i<2;i++){
 FX.skill({spawnParticle(){},playSound(){}},{x:0,y:0,z:0},{x:1,y:1,z:1},{entity:{isValid:false}},'grenade_shot');
 assert.equal(jobs.size,1);advance(1);assert.equal(jobs.size,0);
}
{
 const pending=[],restored=[],roster=Array.from({length:32},(_,i)=>({id:i,name:'角色 '+i}));
 let queries=0,named=0;
 const host={getAllPlayers(){queries++;return roster;},getPlayers({name}){named++;return roster.filter(x=>x.name===name);}};
 const runtime=load('runtime/online.js','({forPlayersOnLoad,menuPlayer})',{world:host,system:{currentTick:1,run:fn=>pending.push(fn)}});
 for(let i=0;i<5;i++)runtime.forPlayersOnLoad(player=>restored.push([player.id,i]));
 assert.equal(pending.length,1);pending.shift()();
 assert.equal(queries,1);assert.equal(restored.length,160);
 assert.deepEqual(restored.slice(0,5),[0,1,2,3,4].map(i=>[0,i]));
 assert.equal(runtime.menuPlayer({sourceEntity:p}),p);
 assert.equal(runtime.menuPlayer({message:'__sapi_player__=%xx'}),undefined);
 assert.equal(runtime.menuPlayer({message:'__sapi_player__='+encodeURIComponent(roster[12].name)+'&data='}),roster[12]);
 assert.equal(named,1);assert.equal(queries,1);assert.equal(pending.length,0);
}
console.log('Life: player recovery, menu routing, downed input lifecycle, tag deltas, manual retry isolation, drone index and idle timers passed');
