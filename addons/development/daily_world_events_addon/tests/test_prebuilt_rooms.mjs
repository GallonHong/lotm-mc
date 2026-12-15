import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DUNGEON_TEMPLATES,DUNGEON_SLOTS,dungeonTemplate,absolutePoint} from '../daily_events_bp/scripts/dungeons/dungeonTemplates.js';
import {arenaColumns,waitForArena} from '../daily_events_bp/scripts/dungeons/chunkReadiness.js';

const read=k=>readFileSync(new URL('../daily_events_bp/scripts/dungeons/'+k+'.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replace(/^export /gm,'');
const cells=new Map(),store=new Map(),players=new Map(),drops=[],commands=[],alerts=[];
const makeProps=map=>({getDynamicProperty:k=>map.get(k),setDynamicProperty:(k,v)=>v===undefined?map.delete(k):map.set(k,v)});
const world={...makeProps(store),getDynamicPropertyIds:()=>Array.from(store.keys()),getDimension:()=>dim};
const system={currentTick:100,runTimeout:f=>queueMicrotask(f)};
const BlockPermutation={resolve:(id,states)=>({id,states})};
const dim={
 id:'minecraft:overworld',getEntities(){return [];},
 runCommand(c){
  assert(!c.startsWith("structure ")&&(!c.startsWith("fill ")||c.includes('air replace ')),c);
  commands.push(c);
  return {successCount:c.startsWith('tickingarea preload')?0:1};
 },
 getBlock(location){
  const k=[location.x,location.y,location.z].join();
  if(cells.has(k))return cells.get(k);
  const slot=DUNGEON_SLOTS.find(s=>Math.abs(s.origin.x-location.x)<135&&Math.abs(s.origin.z-location.z)<135);
  const b={location:{...location},typeId:location.y===249?dungeonTemplate(slot.templateId).platform.block:'minecraft:stone',isAir:false,
   states:{facing_direction:3},get permutation(){return {getAllStates:()=>this.states};},
   setPermutation(q){this.typeId=q.id;this.states=q.states;}};
  cells.set(k,b);
  return b;
 }
};
const p=(id,story=false)=>{
 const tags=new Set(story?['hope_harbor_intro']:[]);
 const value={id,name:id,...makeProps(new Map()),dimension:dim,location:{x:2366,y:29,z:1240},
  hasTag:k=>tags.has(k),addTag:k=>tags.add(k),removeTag:k=>tags.delete(k),isValid:()=>true,sendMessage:t=>alerts.push([id,t]),
  runCommand:t=>commands.push(t),teleport(at){this.location=at;},getRotation:()=>({x:0,y:0}),selectedSlotIndex:0,
  getComponent:k=>k.endsWith('inventory')?{container:{size:1,getItem:()=>({typeId:'test_gun:echo_single'})}}:null};
 players.set(id,value);return value;
};
const env={world,system,BlockPermutation,DUNGEON_SLOTS,dungeonTemplate,absolutePoint,arenaColumns,waitForArena,
 onlinePlayer:id=>players.get(id),VALLEY_ID:'newcomer_valley',clearBill(){},leaveArchive:p=>p.removeTag('daily_archive'),clearArchiveStage(){},
 DailyQuestManager:{getDayKey:()=>42},RewardManager:{giveOrQueue:(p,x)=>drops.push([p.id,x.id,x.amount])}};
const {M,enableRoomEdits,checkRoom,restoreRoom}=Function(...Object.keys(env),read("prebuilt")+"\n"+read("DungeonManager")+
 ";return {M:DungeonManager,enableRoomEdits,checkRoom,restoreRoom};")(...Object.values(env));
const defer=()=>new Promise(resolve=>setImmediate(resolve));
const restore=s=>new Promise((resolve,reject)=>restoreRoom(s,dim,()=>true,resolve,reject));
const templates=Object.keys(DUNGEON_TEMPLATES);
assert.equal(DUNGEON_SLOTS.length,40);
const claimed=new Set();
for(const id of templates){
 const slots=DUNGEON_SLOTS.filter(s=>s.templateId===id);
 assert.equal(slots.length,4);
 const max=dungeonTemplate(id).arenaBounds.max;
 for(const slot of slots){
  const columns=arenaColumns(slot.origin,max.x,max.z);assert(columns.length<=100);
  for(const c of columns){
   const k=c.x+','+c.z;assert(!claimed.has(k));claimed.add(k);
  }
  assert(checkRoom(dungeonTemplate(id),slot.origin,dim));
  const at={x:slot.origin.x+2,y:slot.origin.y+2,z:slot.origin.z+1};
  const b=dim.getBlock(at),original=b.typeId;
  const run={slot};enableRoomEdits(run);run.remember(b);
  b.typeId='minecraft:air';b.states={};run.remember(b);b.typeId='minecraft:black_concrete';
  await restore(slot);
  assert.equal(b.typeId,original);assert.equal(b.states.facing_direction,3);assert.equal(store.size,0);
 }
}
const slot=M.availableSlot("convoy_escort"),run={slot};enableRoomEdits(run);
const at=(x,y,z)=>absolutePoint(slot.origin,{x,y,z});
run.rememberRegion(dim,at(43,0,37),at(55,1,51));
assert.equal(run.dirtyRoom.cells.length,390);
assert([...store.values()][0].length<32767);
for(let i=43;i<=55;i++)dim.getBlock(at(i,0,37)).typeId='minecraft:air';
const real=dim.getBlock;dim.getBlock=()=>undefined;
await assert.rejects(restore(slot));assert(store.size);
dim.getBlock=real;await restore(slot);assert.equal(store.size,0);
for(let i=43;i<=55;i++)assert.equal(dim.getBlock(at(i,0,37)).typeId,"minecraft:stone");
const pump={slot:M.availableSlot("drowned_pumpstation")};enableRoomEdits(pump);
pump.rememberWater();pump.rememberWater();await restore(pump.slot);
assert.equal(commands.filter(c=>c.startsWith("fill ")).length,2);
M.beginStage=(i,n)=>i.stageIndex=n;
for(let n=0;n<4;n++)assert(M.start(p("archive"+n),"outpost_defense"));
assert(!M.start(p("over"),"abandoned_clinic"));
assert(M.availableSlot("newcomer_valley"));await defer();
for(const i of [...M.active.values()]){
 assert.equal(i.state,"active");assert.equal(i.stageIndex,0);
 M.finish(i,false);
}
assert.equal(M.active.size,0);assert.equal(M.resettingSlots.size,0);
const lead=p("student",true),helper=p("helper"),newcomer=p("second",true);
assert(!M.start(helper,"outpost_defense",true));assert(!M.start(lead,"abandoned_clinic",true));
const stage=k=>dungeonTemplate("outpost_defense",true).stages.findIndex(x=>k===1?x.checkpoint==="radio":x.impact);
const first=M.startGroup(lead,[lead,helper],"outpost_defense",true);await defer();
assert(first.storyHarbor&&first.state==="active");
assert(!M.join(newcomer,first.instanceId));
M.saveHarbor(first,{checkpoint:"radio"});M.saveHarbor(first,{checkpoint:"radio"});
assert.deepEqual(drops,[["student","ab_ve:bandage",2],["student","test_gun:ammo_rifle",24]]);
assert.equal(M.harborProgress(lead),1);
M.finish(first,false);
const retry=M.start(lead,"outpost_defense",true);await defer();
assert.equal(retry.stageIndex,stage(1));assert.equal(lead.location.x,retry.slot.origin.x+46.5);
M.saveHarbor(retry,{impact:true});retry.participantScores.student=5;
M.finish(retry,true);assert.equal(M.harborProgress(lead),2);assert(!lead.hasTag("hope_harbor_clear"));
const together=M.startGroup(lead,[lead,newcomer],"outpost_defense",true);await defer();
assert.equal(together.stageIndex,0,"no skipping a new player's investigation");
M.saveHarbor(together,{checkpoint:"radio"});
assert.equal(drops.length,4);assert.equal(M.harborProgress(lead),2);
M.finish(together,false);
const last=M.start(lead,"outpost_defense",true);await defer();assert.equal(last.stageIndex,stage(2));
last.participantScores.student=6;M.finish(last,true);await defer();
assert(lead.hasTag("hope_harbor_clear"));assert(!lead.hasTag("daily_in_dungeon"));
assert(M.hasHarborRecord(lead));assert.equal(lead.getDynamicProperty("daily:dungeon_economy:v1"),undefined);
assert.equal(lead.getDynamicProperty("daily:harbor_story_checkpoint"),undefined);
assert.equal(commands.filter(c=>c==="scriptevent hope:district cleared").length,1);
assert(!M.start(lead,"outpost_defense",true));
assert.equal(store.size,0);
console.log("40 permanent rooms, 4+4 concurrency, interrupted reset and story/standard separation passed.");


const weekly=await import("../daily_events_bp/scripts/weekly/mapsConfig.js");
let reads=0;
const source=f=>readFileSync(new URL("../daily_events_bp/scripts/weekly/"+f+".js",import.meta.url),"utf8")
 .replace(/^import .*$/gm,"").replace(/^export \{.*$/gm,"").replaceAll("export ","");
const api=Function("world",...Object.keys(weekly),source("maps")+"\n"+source("isolation")+
 "\nreturn {inspectWeeklyMap,isWeeklyMapInstalled,isWeeklyArea};")({getDynamicProperty(){reads++;}},...Object.values(weekly));
for(let i=0;i<300;i++)assert(!api.isWeeklyArea("overworld",{x:2400+i,y:258,z:2000}));
assert.equal(reads,0);
for(const id of ["sirok","mogathul"]){
 const view=api.inspectWeeklyMap(id);
 assert(view.installed&&view.record.installedBy==="世界预置");
 assert.equal(view.record.completedTiles,weekly.getMapTiles(view).length);
 assert(api.isWeeklyArea(view.dimension,view.spawn));
 const moved={...weekly.DEFAULT_WEEKLY_SLOTS,[id]:{dimension:view.dimension,origin:{...view.origin,x:view.origin.x+4096}}};
 assert(!api.isWeeklyMapInstalled(id,moved));
}
console.log("Preloaded weekly rooms, relocated-room checks and idle overworld cost passed.");

for(const {origin:o} of [...DUNGEON_SLOTS,...Object.values(weekly.DEFAULT_WEEKLY_SLOTS)]){
 const distance=Math.hypot(o.x-2430,o.z-2015);
 assert(distance>=3000&&distance<=5000);
}
function runLoad(readyAt,stopAt=Infinity){
 let now=0,reads=0,ready=0,errors=0;
 const dim={getBlock(point){
  reads++;
  if(point===99&&now<readyAt)return undefined;
  return {};
 }};
 waitForArena(dim,Array.from({length:100},(_,n)=>n),(fn,t)=>{now+=t;fn();},
  ()=>{assert(now>=readyAt);ready++;},()=>{errors++;},()=>now<stopAt);
 return {now,reads,ready,errors};
}
assert.deepEqual(runLoad(0),{now:1,reads:200,ready:1,errors:0});
assert.deepEqual(runLoad(12),{now:13,reads:206,ready:1,errors:0});
assert.deepEqual(runLoad(10,3),{now:4,reads:101,ready:0,errors:0});
const timeout=runLoad(Infinity);
assert.equal(timeout.now,1200);assert.equal(timeout.ready,0);assert.equal(timeout.errors,1);
console.log("42 locations, warm 1-tick confirmation, delayed column, timeout and cancellation passed.");

