import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {VALLEY_STAGES} from "../daily_events_bp/scripts/dungeons/valleyStory.js";
import {VALLEY_MAP} from "../daily_events_bp/scripts/dungeons/valleyMap.js";
const system={currentTick:0,runTimeout(){assert.fail("Rest must not schedule a timer");}};
const load=(file,key)=>{
 const src=readFileSync(new URL("../daily_events_bp/scripts/dungeons/"+file+".js",import.meta.url),"utf8");
 return Function("system","VALLEY_MAP",src.replace(/^import .*$/gm,"").replace("export const","const")+";return "+key)(system,VALLEY_MAP);
};
const guide=load("valleyGuide","ValleyGuide"),audio=load("valleyAudio","ValleyAudio");
const actors=new Set(),sounds=[],lines=new Set();
const dim={id:"minecraft:overworld",getBlock:v=>({isAir:v.y>=1}),spawnEntity(typeId,location){
 const e={typeId,location,moves:0,poses:[],isValid:()=>actors.has(e),addTag(){},setProperty(){},runCommand(){},
  remove(){actors.delete(e);},teleport(at){this.location=at;this.moves++;},playAnimation(id){this.poses.push(id.split(".").at(-1));}};
 actors.add(e);return e;
}};
const p={dimension:dim,isValid:()=>true,location:{x:80,y:1,z:14},hasTag:()=>false,playSound(id,o){sounds.push({id,...o});}};
const i={slot:{dimension:dim.id,origin:{x:0,y:0,z:0}},tag:"test"};
function start(stage){
 i.stageData={startedTick:system.currentTick};
 audio.begin(i,stage,p);guide.begin(i,stage,p);
 return i.guide.actor;
}
function advance(stage,ticks){
 for(let t=0;t<ticks;t+=10){
  system.currentTick+=10;audio.tick(i,stage,p);guide.tick(i,stage,p);
  if(i.stageData.ambientUntil>system.currentTick)lines.add(i.stageData.ambientLine);
 }
}
const street=VALLEY_STAGES.find(s=>s.explore==="street"),camp=VALLEY_STAGES.find(s=>s.campTalk);
const actor=start(street),initial=actor.moves;
assert.deepEqual(actor.location,{x:79.5,y:1,z:16.5});
advance(street,50);
assert(sounds.some(s=>s.id==="random.fizz"&&s.location.x===79.5));
p.location={x:60,y:1,z:24};sounds.length=0;
advance(street,1000);
assert.equal(actor.moves,initial);assert(actor.poses.includes("radio")&&actor.poses.includes("kneel"));
assert(sounds.some(s=>s.id==="test_gun.star_wind"));
assert(!sounds.some(s=>s.id==="random.fizz"));assert.equal(lines.size,0);
p.location={x:107,y:1,z:15};sounds.length=0;
start(camp);const atCamp=actor.moves;
assert.deepEqual(actor.location,{x:107.5,y:1,z:17.5});
i.stageData.dialogueSession={openedAt:system.currentTick};
advance(camp,220);assert.equal(lines.size,0);
advance(camp,2400);
assert.equal(actor.moves,atCamp);assert(actor.poses.includes("sit")&&actor.poses.includes("hurt"));
assert.equal(lines.size,9);
assert(sounds.some(s=>s.id==="block.campfire.crackle"&&s.location.z===21.5));
assert(sounds.some(s=>s.id==="mob.wolf.bark"));
assert(sounds.some(s=>s.id==="armor.equip_leather"));
assert(!i.stageData.leaving);assert(!i.stageData.talks);
audio.stop(i);guide.stop(i,p);assert.equal(actors.size,0);
console.log("Valley exploration: stationary guide, radio, bandage, overheard conversations and spatial audio passed.");
