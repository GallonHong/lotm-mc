import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=n=>readFileSync(new URL("../apocalypse_mobs_bp/scripts/"+n+".js",import.meta.url),"utf8").replace(/^import .*$/gm,"").replaceAll("export ","");
const worldProps=new Map(),world={getDynamicProperty:k=>worldProps.get(k),setDynamicProperty:(k,v)=>worldProps.set(k,v)};
let zone={level:3,name:"南区",type:"outlaw"},entities=[],blocked=false,occupied=false,rejectCar=false,serial=1,scans=0,callbacks=[];
const system={currentTick:0,runTimeout:(fn,t)=>callbacks.push({fn,t})};
const center={x:30.5,y:1,z:.5},home={x:0,y:1,z:0};
const floor=({y})=>({typeId:y===0?"minecraft:stone":"minecraft:air",isAir:y>0,isSolid:y===0,location:{y}});
const dim={id:"minecraft:overworld",getTopmostBlock:()=>floor({y:0}),getBlock:floor,getPlayers:()=>[],
 getEntities:o=>{scans++;return occupied && o.families?.includes("infected")?[1,2,3]:[]},
 spawnEntity(typeId,location){
  if(rejectCar&&typeId==="daily:school_btr4e")throw Error("no vehicle");
  const tags=new Set(),props={},events=[];
  const e={id:"e"+serial++,typeId,location,events,dimension:dim,isValid:true,remove(){this.isValid=false},
   setProperty:(k,v)=>props[k]=v,getProperty:k=>props[k],setDynamicProperty(){},triggerEvent:n=>events.push(n),
   addTag:t=>tags.add(t),hasTag:t=>tags.has(t),getComponent:()=>({currentValue:50}),runCommand(){},
   tryTeleport(p){this.location=p;return true;}};
  entities.push(e);return e;
 }};
const notices=[],properties=new Map();
const p={id:"explorer",isValid:true,location:home,dimension:dim,sendMessage:s=>notices.push(s),hasTag:()=>false,
 getDynamicProperty:k=>properties.get(k),setDynamicProperty:(k,v)=>properties.set(k,v)};
const env={system,world,Math:Object.assign(Object.create(Math),{random:()=>0}),ZoneRegistry:{resolve:()=>zone},
 isPvpExcluded:()=>false,isWeeklyExcluded:()=>false,isPvpArea:()=>false,isWeeklyArea:()=>false,MOB_ARMOR_PREFIX:"armor",MOB_ARMOR_SOURCE_PREFIX:"src"};
function get(s,exp){return Function(...Object.keys(env),s+";return "+exp)(...Object.values(env));}
Object.assign(env,get(source("imperialPatrol"),"{PATROL,equipConvoyGuard}"));
Object.assign(env,get(source("patrolArmor"),"{deployPatrolArmor,resumePatrolArmor}"));
const code=source("supplyConvoy"),make=()=>get(code,"{journeys,active,owners,tryConvoy,convoyDeath,convoyLoaded,convoyExcludes,maintainConvoys}");
let C=make();
const direct=source("spawnDirector");
assert(direct.indexOf("tryConvoy(player,zone")<direct.indexOf("if (nearby.length >= cap)"));
assert(code.includes('families:["infected"],closest:1'));
let probes=0;
function attempt(n=20,spot=center,player=p){
 system.currentTick+=80;
 return C.tryConvoy(player,zone,()=>{probes++;return spot;},(_,x,y,z)=>blocked?null:{x:x+.5,y:1,z:z+.5});
}
function travel(spot=center){
 for(let n=0;n<=15;n++)if(attempt(0,spot))return true;
 return false;
}
C.maintainConvoys(()=>assert.fail("idle roster lookup"));
for(let i=0;i<10;i++)assert(!attempt());
zone={level:4,type:"outlaw",name:"新区"};
for(let i=0;i<5;i++)assert(!attempt());
assert.equal(scans,0);assert.equal(probes,0);
blocked=true;assert(!attempt());blocked=false;
assert(probes);assert.equal(C.journeys.get(p.id).left,0);
assert(!attempt());rejectCar=true;assert(!attempt());rejectCar=false;
assert(entities.every(e=>!e.isValid));assert.equal(C.owners.size,0);
assert.equal(notices.length,0);
occupied=true;
assert(!travel());assert.equal(C.owners.size,0);assert.equal(C.journeys.get(p.id).left,0);
occupied=false;
for(const level of [3,4,5,6]){
 zone={level,name:"区"+level,type:level>4?"severe":"outlaw"};assert(travel());
 const c=C.active.get(zone.name),box=c.box.entity;
 assert(notices.at(-1).includes(zone.name));const sent=notices.length;
 C.maintainConvoys(()=>[p,p]);assert.equal(notices.length,sent);
 const soldiers=[...c.parts.values()].filter(q=>q.kind==="guard");
 assert.equal(soldiers.length,[4,6,7,7][level-3]);assert.equal(soldiers.filter(q=>q.entity.events.includes("apoc:hp_85")).length,[0,1,2,2][level-3]);
 assert(!attempt());assert(C.convoyExcludes(dim.id,{...center,x:center.x+40}));assert(!C.convoyExcludes(dim.id,{...center,x:center.x+40.1}));
 const first=soldiers[0];first.entity.location={...center,z:35};C.maintainConvoys(()=>[p]);assert.equal(first.entity.location,first.home);
 first.entity.isValid=false;C.maintainConvoys(()=>[p]);assert(!box.hasTag("apoc_convoy_open"));first.entity.isValid=true;C.convoyLoaded(first.entity);
 for(const {entity} of soldiers){C.convoyDeath(entity);C.convoyDeath(entity);}
 assert(!box.hasTag("apoc_convoy_open"));C.convoyDeath(c.vehicle.entity);
 assert(box.getProperty("daily:unsealed")&&box.hasTag("apoc_convoy_open"));
 assert(!C.convoyExcludes(dim.id,center));system.currentTick+=3601;C.maintainConvoys(()=>[p]);assert(!box.isValid);assert(!attempt());
}
C=make();assert(!attempt()); // Cooldown survives a script restart
zone={level:3,type:"outlaw",name:"新区域"};assert(travel());zone={...zone,name:"相邻区域"};assert(!travel({...center,x:center.x+63}));
system.currentTick+=1201;C.maintainConvoys(()=>[]);assert.equal(C.active.size,0);assert.equal(C.owners.size,0);
zone={level:5,name:"山地区",type:"severe"};assert(travel());
const damaged=C.active.get(zone.name);const missing=[...damaged.parts.values()].find(q=>q.kind==="guard").entity;
missing.isValid=false;C.maintainConvoys(()=>[p]);system.currentTick+=400;C.maintainConvoys(()=>[p]);
assert.equal(C.active.size,0);assert(!damaged.box.entity.hasTag("apoc_convoy_open"));
missing.isValid=true;C.convoyLoaded(missing);assert(!missing.isValid);
for(let k=0;k<6;k++){
 zone={level:4,name:"工业"+k,type:"outlaw"};
 assert(travel({...center,x:center.x+80*k}));
}
zone={...zone,name:"超出上限"};const before=scans;
assert(!travel({...center,x:700}));assert.equal(scans,before);
for(let i=0;i<1000;i++)C.convoyExcludes(dim.id,{x:i,z:0});
assert.equal(scans,before);
assert(!code.includes("runInterval"));assert(!code.includes("getAllPlayers"));
console.log("Convoy tiers, rollback, exclusion, tether, reload, kill gate, cooldown and cleanup passed");

C=make();properties.clear();zone={name:"极限时间",type:"severe",level:5};env.Math.random=()=>.99999;
const beforeMax=probes;
for(let i=0;i<45;i++)assert(!attempt());
assert.equal(beforeMax,probes);assert(attempt());assert(C.active.has(zone.name));
const count=notices.length;
const p2={...p,id:"companion"};
C.maintainConvoys(()=>[p,p2]);C.maintainConvoys(()=>[p,p2]);assert.equal(notices.length,count+1);
assert(!attempt(0,center,p2));
C=make();zone={name:"安全",type:"safe",level:0};
assert(!travel());assert.equal(C.journeys.size,0);
console.log("Convoy: cross-zone 60–180s cap, failed site retry, full population, player notices, safe exclusion passed");

C=make();zone={name:"重连区域",level:4,type:"outlaw"};
env.Math.random=()=>0;properties.clear();
for(let i=0;i<9;i++)assert(!attempt());
assert.equal(properties.get('apoc:convoy_journey_v1'),560);
C=make();
for(let i=0;i<7;i++)assert(!attempt());
assert(attempt());
const lead=entities.length;
for(let i=0;i<32;i++){
 const someone={...p,id:"crowd"+i};
 assert(!attempt(0,center,someone));
}
assert.equal(entities.length,lead);assert.equal(C.active.size,1);
console.log("Convoy persistence and 32-player regional deduplication passed.");

const groups=JSON.parse(readFileSync(new URL('../apocalypse_mobs_bp/entities/imperial/patrol.json',import.meta.url)))['minecraft:entity'].component_groups;
for(const role of ['convoy_guard','convoy_officer']){
 const profile=groups[role];
 assert(!profile['minecraft:type_family'].family.includes('imperial'));
 for(const behavior of ['nearest_attackable_target','hurt_by_target']){
  const types=profile['minecraft:behavior.'+behavior].entity_types;
  assert.equal(types.length,1);
  assert.equal(types[0].filters.all_of[0].value,'player');
 }
}
for(const name of ['specialInfectedAI','bossSkillTargets'])assert.match(source(name),/excludeTags: \[["']apoc_convoy["']\]/);
