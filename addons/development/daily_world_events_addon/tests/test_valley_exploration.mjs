import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {VALLEY_STAGES} from "../daily_events_bp/scripts/dungeons/valleyStory.js";
import {VALLEY_MAP} from "../daily_events_bp/scripts/dungeons/valleyMap.js";
const raw=p=>readFileSync(new URL(p,import.meta.url),"utf8").replace(/^import .*$/gm,"").replaceAll("export ","");
const system={currentTick:0},data=new Map(),cells=new Map(),particles=[],loot=[];
const dim={id:"minecraft:overworld",spawnParticle(id,at){particles.push([id,at]);},getBlock(location){
 const key=JSON.stringify(location);
 if(!cells.has(key))cells.set(key,{dimension:dim,location,isAir:true,setType(t){this.isAir=false;this.typeId=t;}});
 return cells.get(key);
}};
const bag={emptySlotsCount:5,addItem(item){loot.push(item);}};
const p={id:"me",dimension:dim,location:{x:80,y:1,z:14},hasTag:()=>false,getComponent:k=>k==="minecraft:inventory"?{container:bag}:null,
 getDynamicProperty:k=>data.get(k),setDynamicProperty:(k,v)=>data.set(k,v),sendMessage(){}};
class ItemStack{constructor(typeId,amount){Object.assign(this,{typeId,amount});}}
const {saveChapter,restoreChapter,valleyTick,exploreBlock,storyInspect,holdReady}=Function('system','ItemStack','VALLEY_STAGES',raw('../daily_events_bp/scripts/dungeons/valleyRuntime.js')+';return {saveChapter,restoreChapter,valleyTick,exploreBlock,storyInspect,holdReady}')(system,ItemStack,VALLEY_STAGES);
const stage=VALLEY_STAGES.find(s=>s.explore==="street");
const i={stageData:{},stageIndex:VALLEY_STAGES.indexOf(stage),startTick:0,ownerId:p.id,state:"active",participantScores:{me:0},slot:{origin:{x:0,y:0,z:0},dimension:dim.id},respawnOffset:VALLEY_MAP.checkpoints.find(c=>c.id==="workshop").offset};
saveChapter(i,p,stage,VALLEY_MAP);valleyTick(i,stage,p);
assert.equal(cells.size,3);assert.equal(particles.length,0);
for(const b of cells.values()){
 assert.equal(b.typeId,"daily:loot_crate_common");assert(!exploreBlock(i,p,stage,b));
 p.location=b.location;
 assert(exploreBlock(i,p,stage,b));assert(exploreBlock(i,p,stage,b));
}
assert.equal(loot.length,3);assert.equal(i.caches,7);
p.location={x:68,y:1,z:8};p.isSneaking=true;valleyTick(i,stage,p);assert(i.diary);
const fresh={participantScores:{}};
assert.equal(restoreChapter(fresh,p,VALLEY_MAP),i.stageIndex);assert.equal(fresh.caches,7);assert(fresh.diary&&fresh.needLoan);
const clinic=VALLEY_STAGES.find(s=>s.search==='clinic');
p.isSneaking=false;i.stageData={accepted:true};p.location={x:52,y:1,z:16};
particles.length=0;holdReady(i,clinic,p,{});assert.equal(particles.length,5);
assert(particles.every(([id])=>id==="daily_events:valley_item"));
assert(storyInspect(i,p,clinic,dim.getBlock({x:52,y:1,z:18})));
system.currentTick+=72;p.location={x:58,y:1,z:17};holdReady(i,clinic,p,{});
assert(storyInspect(i,p,clinic,dim.getBlock({x:58,y:1,z:18})));
const markers=new Set(["pvp"]);
const actor={typeId:"daily:valley_luyuan",dimension:dim,hasTag:t=>t==="daily_dng_x"};
const server={world:{getEntity:id=>id==="42"?actor:null},ScriptEventSource:{Entity:"Entity"},WaypointTexture:{Circle:1},EntityWaypoint:class{constructor(e){this.actor=e;}}};
const sync=Function("server",raw("../../apocalypse_life_addon/apocalypse_life_bp/scripts/valleyLocator.js")+";return syncValleyLocator")(server);
Object.assign(p,{typeId:"minecraft:player",isValid:true,hasTag:t=>t.startsWith("daily_"),locatorBar:{addWaypoint:m=>markers.add(m),hasWaypoint:m=>markers.has(m),removeWaypoint:m=>markers.delete(m)}});
const send=message=>sync({message,sourceEntity:p,sourceType:"Entity"});
send("daily_dng_y 42");assert.equal(markers.size,1);
send("daily_dng_x 42");send("daily_dng_x 42");assert.equal(markers.size,2);
assert.equal([...markers][1].actor,actor);
send("off");assert.deepEqual([...markers],["pvp"]);
console.log("Exploration, discovery, one-time loot, checkpoint, clinic hit areas, marker isolation passed.");
