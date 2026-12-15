import assert from "node:assert/strict";
import { buildEarly, earlyTick } from "../daily_events_bp/scripts/dungeons/allianceEarly.js";
const all={outpost_defense:{},abandoned_clinic:{},convoy_escort:{}};
buildEarly(all,{cp:(id,name,x,z)=>({id,x,z}),sp:(id,x,z)=>({id,x,z})});
const t=all.convoy_escort;
const point=(x,y,z)=>({x,y,z});
const entities=[];
const dimension={
 spawnEntity(typeId,location){
  const actor={typeId,location,isValid:true,tags:[],addTag(tag){this.tags.push(tag);},
   teleport(p){this.location=p;},health:{currentValue:350},getComponent(){return this.health;}};
  entities.push(actor);return actor;
 },spawnParticle(){},runCommand(){}
};
const p={location:t.entryOffset,onScreenDisplay:{setActionBar(){}},playSound(){},applyDamage(){}};
const instance={tag:"daily_test",templateId:"convoy_escort"};
for(const stage of t.stages){
 instance.stageData={};
 let advanced=0;
 const ctx={instance,stage,players:[p],dimension,point,next(){advanced++;}};
 const cp=t.checkpoints.find(c=>c.id===stage.checkpoint);
 if(cp)p.location=point(cp.x,1,cp.z);
 if(stage.action==="drive") {
  p.location=point(93,1,93);
  const last=instance.road;
  earlyTick({...ctx,elapsed:10});
  assert.equal(instance.road,last);
  p.location=point(cp.x,1,cp.z);
 }
 for(let elapsed=20;elapsed<=500 && !advanced;elapsed+=10){
  if(stage.action==="armor" && elapsed===90)instance.armor.health.currentValue=0;
  earlyTick({...ctx,elapsed});
 }
 assert.equal(advanced,stage.type==="custom"?1:0,stage.name);
 if(stage.action==="drive")assert.equal(instance.road,stage.to);
 if(stage.action==="capture")instance.trucks[2].health.currentValue=1;
}
assert.equal(entities.length,4);
assert(entities.every(e=>e.tags.includes("daily_test")&&e.tags.includes("daily_dungeon_entity")));
assert.equal(instance.convoySurvivors,2);
assert.deepEqual(instance.trucks[0].location,point(77.5,1,28.5));
console.log("Convoy wait, four routes, capture, armor, damaged fleet and delivery passed.");
