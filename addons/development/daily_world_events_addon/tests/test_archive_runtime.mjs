import assert from "node:assert/strict";
import fs from "node:fs";
import {DUNGEON_TEMPLATES as all} from "../daily_events_bp/scripts/dungeons/dungeonTemplates.js";
import {earlyTick} from "../daily_events_bp/scripts/dungeons/allianceEarly.js";
import {middleTick} from "../daily_events_bp/scripts/dungeons/allianceMiddle.js";
import {finaleTick} from "../daily_events_bp/scripts/dungeons/allianceFinale.js";
const js=fs.readFileSync(new URL("../daily_events_bp/scripts/dungeons/archiveRuntime.js",import.meta.url),"utf8");
let canceled=true;
class Stack{constructor(id){this.typeId=id;}setLore(l){this.l=l}getLore(){return this.l;}}
const used=new Set(),placed=new Set();
const BlockPermutation={resolve(id){placed.add(id);return {id}}};
class Form{title(){return this}body(){return this}button(){return this}async show(){return {canceled,selection:0}}}
const system={currentTick:100};
const {archiveTick,readArchive,clearArchiveStage,leaveArchive}=Function("ItemStack","BlockPermutation","system","earlyTick","middleTick","finaleTick","ActionFormData",js.replace(/^import .*$/gm,"").replaceAll("export ","")+";return {archiveTick,readArchive,clearArchiveStage,leaveArchive}")(Stack,BlockPermutation,system,earlyTick,middleTick,finaleTick,Form);
const point=(x,y,z)=>({x,y,z});
let serial=0;
const dimension={id:"minecraft:overworld",spawnEntity(typeId,location){return {typeId,id:String(serial++),location,isValid:true,addTag(){},remove(){},teleport(){}}},getEntities:()=>[],getBlock(location){return {isAir:!(location.x<40&&location.y===2&&Math.floor(location.z)%3===0),isSolid:location.x<40&&location.y===2&&Math.floor(location.z)%3===0,location,dimension,setType(){},setPermutation(){}}},spawnParticle(){}};
function player(id){
 const tags=new Set();
 const items=[{typeId:"minecraft:compass"}];
 const container={size:id==="a"?9:1,getItem:n=>items[n],setItem(n,x){if(x)used.add(x.typeId);items[n]=x;}};
 return {id,items,getComponent:()=>({container}),location:point(0,1,0),dimension,addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),hasTag:t=>tags.has(t),runCommand:()=>({successCount:1}),onScreenDisplay:{setTitle(){},setActionBar(){}},playSound(){},playMusic(){},stopMusic(){}};
}
const players=[player("a"),player("b")];
let count=0,inspections=0;
for(const t of Object.values(all).filter(v=>!v.oneTimeReward)){
 const i={state:"active",templateId:t.id,participantScores:{a:0,b:0},participantIds:["a","b"],slot:{origin:point(0,0,0),dimension:dimension.id},tag:"test"};
 for(const [idx,s] of t.stages.entries()){
  count++;i.stageIndex=idx;i.stageData={startedTick:0,routeIndex:0};
  let advances=0;
  const ctx={instance:i,point,dimension,elapsed:10,stage:s,players,enemies:()=>[],next(){advances++}};
  archiveTick(ctx,t);
  if(s.type==="inspect"){
   inspections++;
   const r=i.stageData.records[0];
   for(const p of players)p.location=r.pos;
   assert(!readArchive(i,players[0],null,r.key));
   if(r.actor){
    assert(readArchive(i,players[0],r.actor));
    assert(!readArchive(i,players[1],null,r.key));
    assert(readArchive(i,players[0],null,r.key));
   }else{
    canceled=true;assert(readArchive(i,players[0]));await Promise.resolve();assert(!r.done);
    canceled=false;system.currentTick+=30;
    for(const p of players)assert(readArchive(i,p));
    await Promise.resolve();
   }
   assert(r.done);assert(i.stageData.read);archiveTick(ctx,t);assert.equal(advances,1);
  }
  clearArchiveStage(i,players);
  for(const p of players)assert(!p.hasTag("archive_shot"));
 }
 for(const p of players){leaveArchive(p);assert(!p.hasTag("daily_archive"));assert(!p.hasTag("daily_valley_rain"));assert.equal(p.items.filter(Boolean).length,1);assert.equal(p.items[0].typeId,"minecraft:compass");}
}
assert.equal(used.size,9);
assert.equal(placed.size,7);
console.log([...placed],used.size,"shared items");
console.log(count,"stage starts,",inspections,"co-op inspections and cleanup passed");
