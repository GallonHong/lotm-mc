import assert from 'node:assert/strict';
import {classify} from '../apocalypse_mobs_bp/scripts/regionLevels.js';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../apocalypse_mobs_bp/scripts/spawnDirector.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replaceAll('export ','');
const tasks=[],expiry=[];
const system={currentTick:1,run:f=>tasks.push(f),runTimeout:f=>expiry.push(f)};
let spawn,interact;
const world={afterEvents:{entitySpawn:{subscribe:f=>spawn=f},playerInteractWithBlock:{subscribe:f=>interact=f}}};
const dimension={id:'minecraft:overworld'};
const safe={type:'safe'};
const env={world,system,convoyExcludes:()=>false,CONFIG:{},MOB_PROFILES:{basic:{typeId:'apoc:infected_basic'}},ZONE_POOLS:{law:{}},
 isArmorHostile:()=>false,PATROL:'apoc:imperial_patrol',isPvpArea:()=>false,isWeeklyArea:()=>false,
 isPvpExcluded:()=>false,isWeeklyExcluded:()=>false,ZoneRegistry:{isSafe:(_,p)=>p.x<10,resolve:()=>safe}};
const D=Function(...Object.keys(env),src+';return SpawnDirector')(...Object.values(env));
D.registerSpawnConfiguration();
D.configureEntity=e=>e.configured=true;
function emit(id,cause='Spawned',x=.5,tags=[]){
 const entity={dimension,typeId:'minecraft:'+id,isValid:true,location:{x,y:65,z:.5},
  hasTag:t=>tags.includes(t),remove(){this.gone=true;}};
 spawn({entity,cause});
 return entity;
}
const egg=(id,dim=dimension)=>interact({beforeItemStack:{typeId:'minecraft:'+id+'_spawn_egg'},
 block:{dimension:dim,location:{x:0,y:64,z:0}},blockFace:'Up'});
const flush=()=>{system.currentTick++;while(tasks.length)tasks.shift()();};
for(let i=0;i<500;i++)emit('cow');
assert.equal(tasks.length,0);
const manual=emit('zombie');
egg('zombie');
const natural=emit('zombie'),inside=emit('creeper');
inside.location.x=50;
egg('skeleton',{id:'minecraft:nether'});
const wrongDim=emit('skeleton');
egg('spider');
const wrongBlock=emit('spider','Spawned',2.5);
const allowed=[manual,emit('creeper','Spawned',20),emit('skeleton','Loaded'),emit('zombie','Event'),
 emit('spider','Spawned',.5,['manual_placed']),emit('pillager','Spawned',.5,['daily_event_entity','daily_allow_safe_zone'])];
assert.equal(tasks.length,1);
flush();
for(const e of allowed)assert(e.configured&&!e.gone,e.typeId);
for(const e of [natural,inside,wrongDim,wrongBlock])assert(e.gone&&!e.configured,e.typeId);
system.currentTick+=3;
for(const f of expiry)f();
const expired=emit('spider');flush();assert(expired.gone);
D.findGround=()=>({x:0,y:65,z:0});
dimension.spawnEntity=()=>({addTag(){}});
const player={dimension,location:{x:0,y:65,z:0},hasTag:()=>false};
assert.equal(D.spawnNearPlayer(player,'basic'),null);
assert.equal(D.spawnAt(dimension,player.location,'basic',['apoc_admin_spawn']),null);
assert(D.spawnNearPlayer(player,'basic',['apoc_admin_spawn'])?.configured);
console.log('Safe spawn batch, egg matching, expiry, manual admin and origin checks passed.');

// Exercise the shipped zone map through the actual batched entitySpawn listener.
const zoneSource=readFileSync(new URL('../apocalypse_mobs_bp/scripts/zones.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replaceAll('export ','');
Object.assign(env.CONFIG,{overworld:dimension.id,zonesKey:'zones',sapiRegionsKey:'regions',sapiWarpsKey:'warps',fallbackSafeRadius:64});
Object.assign(world,{getDynamicProperty(){},getDefaultSpawnLocation:()=>({x:2423,y:16,z:2019})});
const registry=Function('world','classify','CONFIG','tickPlayers',zoneSource+';return ZoneRegistry')(world,classify,env.CONFIG,()=>[]);
const director=Function(...Object.keys(env),src+';return SpawnDirector')(...Object.values({...env,ZoneRegistry:registry}));
director.registerSpawnConfiguration();
director.configureEntity=e=>e.configured=true;
const cases=[
 [2423,2019,0],[1989,1359,0],[2369,1259,1],[1910,1359,1],[1640,680,1],
 [3641,2278,2],[2041,2888,2],[1123,1462,3],[2705,3688,4],[2470,4346,5],[2024,4160,6]
];
const checks=[];
for(const [x,z,level] of cases){
 const location={x,y:125,z};
 assert.equal(registry.resolve(dimension.id,location).level,level);
 for(const [id,cause,blocked] of [['phantom','Spawned',level<=2],['phantom','Event',false],['creeper','Spawned',level===0]]){
  const entity={typeId:'minecraft:'+id,dimension,location:{...location},hasTag:()=>false,remove(){this.gone=true;}};
  spawn({entity,cause});
  entity.location=blocked?{x:1123,y:125,z:1462}:{x:2423,y:125,z:2019};
  checks.push({entity,blocked,level,cause});
 }
}
const eggBlock={dimension,location:{x:2369,y:64,z:1259}};
interact({beforeItemStack:{typeId:'minecraft:phantom_spawn_egg'},block:eggBlock,blockFace:'Up'});
const placed={dimension,typeId:'minecraft:phantom',location:{x:2369.5,y:65,z:1259.5},hasTag:()=>false,remove(){this.gone=true;}};
spawn({entity:placed,cause:'Spawned'});
assert.equal(tasks.length,1);
flush();
assert(placed.configured&&!placed.gone);
for(const {entity,blocked,level,cause} of checks){
 assert.equal(!!entity.gone,blocked,[level,entity.typeId,cause].join(' '));
 assert.equal(!!entity.configured,!blocked);
}
console.log('Phantom spawn policy passed at 11 map sites across levels 0–6, including border crossings and spawn eggs.');

const slimeRule=JSON.parse(readFileSync(new URL('../apocalypse_mobs_bp/spawn_rules/slime.json',import.meta.url),'utf8'))['minecraft:spawn_rules'];
assert.equal(slimeRule.description.identifier,'minecraft:slime');
assert.equal(slimeRule.conditions[0]['minecraft:weight'].default,12);
assert.deepEqual(slimeRule.conditions[0]['minecraft:density_limit'],{surface:1,underground:1});
for(const [x,y,z] of [[2011,21,1369],[2472,18,1995],[2501,16,1270],[1123,18,1462]]){
 for(const cause of ['Spawned','Event']){
  const e={typeId:'minecraft:slime',dimension,location:{x,y,z},hasTag:()=>false,remove(){this.gone=true;}};
  spawn({entity:e,cause});flush();
  assert.equal(!!e.gone,cause==='Spawned'&&x!==1123);
 }
}
console.log('Slime weight, density and all former repeat-block sites passed.');

const catalog=readFileSync(new URL('../../sapi_server_addon/sapi_server_bp/scripts/data/propertyCatalog.js',import.meta.url),'utf8');
const plots=catalog.split('\n').filter(l=>l.includes('"kind":"island"')).map(l=>JSON.parse(l.trim().replace(/,$/,'')));
const manor=Function(...Object.keys(env),src+';return manorSpawn')(...Object.values(env));
assert.equal(plots.length,40);
D.registerSpawnConfiguration();
function infected(pos,tags=[],typeId='apoc:infected_basic'){
 const e={location:{...pos},typeId,dimension,isValid:true,hasTag:t=>tags.includes(t),remove(){this.gone=true;}};
 spawn({entity:e,cause:'Spawned'});flush();return e;
}
for(const {bounds:[x,z,X,Z],base} of plots){
 const center={x:(x+X)/2,y:base+1,z:(z+Z)/2};
 for(const p of [center,{x,z,y:base-1},{x:X+.99,z:Z+.99,y:base+32}]){
  assert(manor(dimension.id,p));assert(!manor('minecraft:nether',p));
  assert(infected(p).gone);assert(infected(p,['daily_event_entity']).gone);
  assert.equal(D.spawnAt(dimension,p,'basic'),null);
 }
 assert(!infected(center,['apoc_admin_spawn']).gone);
 assert(!infected(center,[],'sapi:manor_keeper').gone);
 assert(!manor(dimension.id,{...center,y:base+33}));
}
assert(!manor(dimension.id,{x:0,y:5,z:0}));
console.log('All 40 manor interiors and borders, spawned and scripted infected, dimensions and guard exemptions passed.');

