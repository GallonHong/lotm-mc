import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../apocalypse_mobs_bp/scripts/'+f,import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
const events=Object.fromEntries(['entitySpawn','entityLoad','entityRemove','playerSpawn','playerLeave','playerDimensionChange']
 .map(k=>[k,{subscribe(fn){this.fire=fn;}}]));
let online=[],reads=0,queries=0,tagReads=0;
const props=new Map();
const world={afterEvents:events,getAllPlayers(){reads++;return [...online];},getDynamicProperty:k=>props.get(k),getDefaultSpawnLocation:()=>({x:0,y:64,z:0})};
const system={currentTick:0,run:fn=>fn(),runTimeout(){assert.fail('unexpected fallback timer');}};
const index=Function('world','system',read('actorIndex.js')+';return {tickPlayers,playerCandidates,installActorIndex,forActive}')(world,system);
const CONFIG={overworld:'minecraft:overworld',zonesKey:'zones',sapiRegionsKey:'regions',sapiWarpsKey:'warps',fallbackSafeRadius:40};
const classify=Function(read("regionLevels.js")+";return classify")();
const Zone=Function("world","CONFIG","tickPlayers","classify",read("zones.js")+";return ZoneRegistry")(world,CONFIG,index.tickPlayers,classify);
const load=(f,env,expr)=>Function(...Object.keys(env),read(f)+';return '+expr)(...Object.values(env));
const {CombatAI,findTarget}=load('combatAI.js',{...index,system,isCombatExcluded:e=>e.excluded},'{CombatAI,findTarget}');
const {SpecialInfectedAI,handlers}=load('specialInfectedAI.js',{...index,system,CONFIG:{...CONFIG,builderCheckInterval:20},isFlashDisabled:()=>false},'{SpecialInfectedAI,handlers}');
let current=153;
function random(n){current=(Math.imul(current,1664525)+1013904223)>>>0;return Math.floor(n*current/2**32);}
const point=()=>({x:random(260)-130,y:random(24)+55,z:random(260)-130});
const entities=[];
function dimension(id){
 return {id,getEntities(q){
  queries++;
  return entities.filter(e=>e.dimension.id===id&&e.isValid()&&(
   q.type?e.typeId===q.type:q.families[0]==='apoc_boss'?e.typeId.startsWith('apoc_boss:'):e.typeId.startsWith('apoc:infected')||e.typeId==='apoc:raider_rifleman'));
 }};
}
const home=dimension('minecraft:overworld'),city=dimension('apoc_extract:city');
const actor=(id,typeId,dimension,location)=>({id,typeId,dimension,location,hasTag:()=>false,isValid(){return !this.removed;},
 getTags(){tagReads++;return this.tags??[];},getGameMode(){return this.mode??'survival';}});
const combat=['apoc:infected_spitter','apoc:raider_rifleman','apoc:shelter_guard'];
const special=Object.keys(handlers);
const types=[...combat,...special,'apoc:infected_basic','apoc_boss:fog_man','minecraft:pig'];
const p=actor('owner','minecraft:player',home,{x:-48,y:70,z:0});
online.push(p);
const initial=actor('first',combat[0],home,{x:0,y:70,z:0});entities.push(initial);
index.installActorIndex();
assert.equal(queries,3);
const seen=[];
const collect=e=>seen.push(e.id);
CombatAI.tickGuard=CombatAI.tickRaider=CombatAI.tickSpitter=collect;
for(const key of special)handlers[key]=collect;
CombatAI.tick();assert.deepEqual(seen,['first']);
initial.location.y+=.001;seen.length=0;CombatAI.tick();assert.equal(seen.length,0);
initial.location.y=70;
for(let i=0;i<18;i++){
 const q=actor('p'+i,'minecraft:player',i%3?home:city,point());q.excluded=i%5===0;q.mode=i%7?'survival':'spectator';
 online.push(q);events.playerSpawn.fire({player:q});
}
assert.equal(queries,6);
for(let i=0;i<210;i++){
 const e=actor('m'+i,types[i%types.length],i%2?home:city,point());
 entities.push(e);events.entitySpawn.fire({entity:e});events.entityLoad.fire({entity:e});
}
const sq=(a,b)=>(a.location.x-b.location.x)**2+(a.location.y-b.location.y)**2+(a.location.z-b.location.z)**2;
const base=reads;
for(let tick=1;tick<=160;tick++){
 system.currentTick=tick;
 for(const player of online)player.location=point();
 if(tick===10){p.dimension=city;events.playerDimensionChange.fire({player:p});}
 if(tick===11){p.dimension=home;events.playerDimensionChange.fire({player:p});}
 if(tick===30){initial.removed=true;events.entityRemove.fire({removedEntityId:initial.id});}
 if(tick===40){const e=actor('first',combat[0],home,point());entities.push(e);events.entityLoad.fire({entity:e});}
 const moved=entities[random(entities.length)];moved.location=point();
 const want=entities.filter(e=>e.isValid()&&online.some(q=>e.dimension===q.dimension&&sq(e,q)<=48**2&&
  (special.includes(e.typeId)||(combat.includes(e.typeId)&&!q.excluded)))).map(e=>e.id);
 seen.length=0;CombatAI.tick();SpecialInfectedAI.tick();
 assert.deepEqual(seen.sort(),want.sort());
 const radius=1+random(46);
 const targets=online.filter(q=>!q.excluded&&q.mode!=='spectator'&&q.dimension===moved.dimension&&sq(moved,q)<=radius**2);
 assert.equal(findTarget(moved,radius),targets.sort((a,b)=>sq(a,moved)-sq(b,moved))[0]??null);
}
assert.equal(reads-base,160);assert.equal(queries,6);
const loc={x:66000,y:70,z:-81000},dim=CONFIG.overworld;
p.tags=['sapi_plot_safe:{bad','sapi_plot_safe:'+JSON.stringify({dimension:'overworld',minX:65999,maxX:66001,minZ:-81001,maxZ:-80999})];
system.currentTick++;
for(let i=0;i<300;i++)assert.equal(Zone.resolve(dim,loc).source,'plot');
assert.equal(tagReads,online.length);
p.tags=[];system.currentTick++;assert.equal(Zone.resolve(dim,loc).source,'default');
const zone={id:'x',type:'safe',dimension:dim,min:loc,max:loc,priority:3};
props.set('zones',JSON.stringify([zone,{...zone,id:'y',type:'law',priority:8}]));
assert.equal(Zone.resolve(dim,loc).type,'law');
props.set('zones',JSON.stringify([zone]));assert.equal(Zone.resolve(dim,loc).type,'safe');
const list=Zone.getLocalZones();list.pop();assert.equal(Zone.resolve(dim,loc).type,'safe');
assert.equal(Zone.resolve(dim,{x:2730.8,y:70,z:2118.9}).name,'快乐101');
console.log('Mobs: 160 indexed vs exhaustive ticks, 19 players/211 actors, 2 dimensions, one seed per dimension, 300 plot lookups in a single tag pass');
