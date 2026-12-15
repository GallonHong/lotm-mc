import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=f=>readFileSync(new URL("../daily_events_bp/"+f,import.meta.url),"utf8").replace(/^\uFEFF/,"");
const scenes=JSON.parse(read("dialogue/valley_dialogues.json"))["minecraft:npc_dialogue"].scenes;
const ids=new Set(scenes.map(s=>s.scene_tag));
assert.equal(ids.size,scenes.length);
const callbacks=new Set();
for(const {scene_tag,npc_name,text,buttons} of scenes) {
 assert.ok(npc_name && text && buttons.length>0 && buttons.length<=6);
 assert.doesNotMatch(text,/后室|backrooms?|警笛头/i);
 for(const button of buttons)for(const cmd of button.commands) {
  if(cmd==="/dialogue close @initiator")continue;
  if(cmd.startsWith("/dialogue open @s @initiator ")) {
   const tag=cmd.split(" ").at(-1);
   assert.ok(ids.has(tag),tag);
   assert.equal(tag.split("_")[1],scene_tag.split("_")[1]);
  } else {
   const m=cmd.match(/^\/execute as @initiator run scriptevent daily:valley_talk (\w+) (\w+)$/);
   assert.ok(m,cmd);
   assert.equal(m[1],scene_tag.split("_")[1]);
   callbacks.add(m[1]+" "+m[2]);
  }
 }
}
assert.deepEqual(callbacks,new Set(["luyuan triage","luyuan collected","luyuan radio","luyuan depart","luyuan cabin","luyuan warehouse","luyuan bridge","zhou garage","suhe medical","aqi market","xiaoman sketch"]));
const story=read("scripts/dungeons/valleyStory.js").replaceAll("export ","");
const {VALLEY_STAGES,VALLEY_ID}=Function(story+";return {VALLEY_STAGES,VALLEY_ID}")();
const code=read("scripts/dungeons/valleyDialogue.js").replace(/^import .*$/gm,"").replaceAll("export ","");
const runtime=read("scripts/dungeons/valleyRuntime.js").replace(/^import .*$/gm,"").replaceAll("export ","");
const {recordValleyTalk,holdReady}=Function("VALLEY_STAGES","system",runtime+";return {recordValleyTalk,holdReady}")(VALLEY_STAGES,{currentTick:1});
const calls=[],commands=[];
let successCount=1,selection=0;
class Form {
 title(){return this;} body(){return this;} button(){return this;}
 async show(){return {selection};}
}
const dialogue=Function("system","ActionFormData","VALLEY_STAGES","VALLEY_ID","recordValleyTalk",code+";return ValleyDialogue")({currentTick:127},Form,VALLEY_STAGES,VALLEY_ID,(i,p,key,choice)=>{calls.push(key+" "+choice);return recordValleyTalk(i,p,key,choice);});
const dimension={id:"minecraft:overworld"},base={dimension,isValid:true,location:{x:0,y:0,z:0}};
const player={...base,id:"me",typeId:"minecraft:player",hasTag:t=>t==="daily_in_dungeon",runCommand:cmd=>{commands.push(cmd.split(" ").at(-1));return {successCount};}};
const npc=key=>{
 const typeId="daily:valley_"+key;
 const data=JSON.parse(read("entities/valley_"+key+".json"))["minecraft:entity"];
 assert.equal(data.description.identifier,typeId);
 assert.ok(data.components["minecraft:npc"]);
 if(key==="luyuan"){
  const action=data.components["minecraft:interact"].interactions[0];
  assert.ok(action.interact_text);
  assert.equal(action.on_interact.filters.value,"player");
  assert.ok(data.events[action.on_interact.event]);
 }
 return {...base,id:key,typeId,hasTag:t=>t==="instance",getProperty:()=>true};
};
const actor=npc("luyuan"),extras=["zhou","suhe","aqi","xiaoman","father"].map(npc);
const i={templateId:VALLEY_ID,state:"active",ownerId:"me",participantIds:["me"],slot:{dimension:dimension.id,origin:base.location},guide:{actor,extras},tag:"instance"};
function start(predicate){
 i.stageIndex=VALLEY_STAGES.findIndex(predicate);
 assert.ok(i.stageIndex>=0);
 i.stageData={};
}
const ready=()=>holdReady(i,VALLEY_STAGES[i.stageIndex],player,{offset:base.location},()=>0);
start(s=>s.craft);
dialogue.open(i,player,actor);
assert.equal(commands.at(-1),"valley_luyuan_workshop");
i.stageData.crafted=true;
assert.equal(dialogue.receive(i,player,"luyuan bridge"),false);
dialogue.open(i,player,actor);
assert.equal(commands.at(-1),"valley_luyuan_bridge");
assert.equal(ready(),false);
assert.equal(dialogue.receive(i,{...player,id:"stranger"},"luyuan bridge"),false);
const bridge=scenes.find(s=>s.scene_tag===commands.at(-1)).buttons[0].commands.at(-1).split("daily:valley_talk ")[1];
assert.ok(dialogue.receive(i,player,bridge));
assert.equal(i.stageData.spoke,true);
assert.equal(ready(),true);
assert.equal(dialogue.receive(i,player,"luyuan bridge"),false);
start(s=>s.campTalk);
const [zhou,suhe,aqi,kid,father]=extras;
dialogue.open(i,player,zhou);
assert.equal(dialogue.receive(i,player,"suhe medical"),false);
assert.equal(dialogue.receive(i,{...player,location:{x:6,y:0,z:0}},"zhou garage"),false);
assert.equal(dialogue.receive(i,{...player,dimension:{id:"minecraft:nether"}},"zhou garage"),false);
assert.equal(dialogue.receive(i,player,"zhou garage"),true);
dialogue.open(i,player,{...suhe,id:"wrong"});
assert.equal(dialogue.receive(i,player,"suhe medical"),false);
dialogue.open(i,player,suhe);
dialogue.open(i,player,aqi);
assert.equal(dialogue.receive(i,player,"suhe medical"),false);
assert.ok(dialogue.receive(i,player,"aqi market"));
dialogue.open(i,player,kid);
assert.ok(dialogue.receive(i,player,"xiaoman sketch"));
assert.equal(i.sketchQuest,true);
assert.equal(ready(),false);
successCount=0;selection=1;
dialogue.open(i,player,suhe);
await Promise.resolve();
assert.deepEqual(calls,["luyuan bridge","zhou garage","aqi market","xiaoman sketch"]);
selection=0;
dialogue.open(i,player,suhe);
await Promise.resolve();
assert.equal(calls.at(-1),"suhe medical");
assert.equal(ready(),false,"All four optional conversations must leave free exploration active");
dialogue.open(i,player,zhou);
start(s=>s.chapter===8&&s.rescue);
await Promise.resolve();
assert.equal(calls.length,5);
assert.equal(dialogue.receive(i,player,"zhou garage"),false);
dialogue.open(i,player,father);
assert.equal(commands.at(-1),"valley_father_hurt");
start(s=>s.chapter===10 && s.type==="checkpoint");
dialogue.open(i,player,actor);
assert.equal(commands.at(-1),"valley_luyuan_echo");
successCount=1;
for(const key of ["cabin","warehouse"]){
 start(s=>s.guideTalk===key);
 assert(!ready());
 assert(dialogue.open(i,player,actor));
 assert.equal(commands.at(-1),"valley_luyuan_"+key);
 assert(!dialogue.receive(i,player,"luyuan bridge"));
 assert(dialogue.receive(i,player,"luyuan "+key));
 assert(!dialogue.receive(i,player,"luyuan "+key));
 assert(ready());
}
for(const [kind,decision,label] of [["street","radio","继续出发"],["camp","depart","我们出发吧"]]){
 const message="luyuan "+decision;
 const root=scenes.find(s=>s.scene_tag==="valley_luyuan_"+kind);
 const leave=root.buttons.find(b=>b.name===label);
 assert.deepEqual(leave.commands,["/dialogue close @initiator","/execute as @initiator run scriptevent daily:valley_talk "+message]);
 assert(root.buttons.some(b=>b.commands.length===0),"Free exploration must have a stay option");
 assert(root.buttons.filter(b=>b.commands.some(c=>c.startsWith("/dialogue open"))).length>=2);
 start(s=>s.explore===kind);
 i.sketchQuest=false;
 assert(!ready());
 assert(dialogue.open(i,player,actor));
 assert.equal(i.stageData.dialogueSession.openedAt,127);
 assert.equal(commands.at(-1),root.scene_tag);
 assert(!ready());
 assert(!dialogue.receive(i,player,kind==="camp"?"luyuan radio":"luyuan depart"));
 assert(!dialogue.receive(i,{...player,location:{x:6,y:0,z:0}},message));
 assert(!ready());
 assert(dialogue.receive(i,player,message));
 assert(ready());
 assert(!dialogue.receive(i,player,message));
 start(s=>s.explore===kind);
 successCount=0;selection=1;
 dialogue.open(i,player,actor);await Promise.resolve();
 assert(!ready(),"Declining a fallback must not advance the chapter");
 selection=0;
 dialogue.open(i,player,actor);await Promise.resolve();
 assert(ready());
 successCount=1;
}
successCount=1;
start(s=>s.search==="clinic");
dialogue.open(i,player,actor);assert.equal(commands.at(-1),"valley_luyuan_triage");
assert(!dialogue.receive(i,player,"luyuan collected"));
assert(dialogue.receive(i,player,"luyuan triage"));
dialogue.open(i,player,actor);assert.equal(commands.at(-1),"valley_luyuan_check");
start(s=>s.checkpoint==="clinic" && s.type==="interact");
dialogue.open(i,player,actor);assert.equal(commands.at(-1),"valley_luyuan_box");
assert(!dialogue.receive(i,player,"luyuan collected"));
i.stageData.collected=true;
dialogue.open(i,player,actor);assert.equal(commands.at(-1),"valley_luyuan_collected");
assert(dialogue.receive(i,player,"luyuan collected"));
assert(i.stageData.reported);
for(const id of commands)assert.ok(ids.has(id));
console.log("Valley dialogue OK:",scenes.length,"scenes,",callbacks.size,"guarded actions");
