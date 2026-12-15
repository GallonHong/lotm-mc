import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as templates from '../daily_events_bp/scripts/dungeons/dungeonTemplates.js';
import * as story from '../daily_events_bp/scripts/dungeons/valleyStory.js';
const T=templates.dungeonTemplate(story.VALLEY_ID);
assert.equal(new Set(T.stages.map(x=>x.chapter)).size,18);
assert.equal(T.stages.filter(x=>x.chapterStart).length,18);
assert.equal(T.stages.find(x=>x.scene==='gate').durationTicks,1180);
for(const stage of T.stages){
 for(const id of [stage.checkpoint,...stage.route||[]].filter(Boolean)) assert(T.checkpoints.some(p=>p.id===id),id);
 for(const g of [...stage.groups||[],...(stage.waves||[]).flatMap(w=>w.groups)])assert(T.spawnPoints.some(p=>p.id===g.spawnPoint),g.spawnPoint);
}
const read=n=>readFileSync(new URL('../daily_events_bp/scripts/dungeons/'+n+'.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
const logs=[],tags=new Set(),props=new Map(),slots=[],scenes=[],jobs=[];
const bag={size:36,getItem:i=>slots[i],setItem:(i,v)=>slots[i]=v};
class ItemStack {constructor(id){this.typeId=id;}getLore(){return this.lines||[];}setLore(v){this.lines=v;}}
slots[0]=new ItemStack('test_gun:vector');
const userItem=slots[0];
class ActionFormData {title(){return this;} body(){return this;} button(){return this;} async show(){return {selection:1};}}
const system={currentTick:1,run:fn=>jobs.push(fn),runTimeout:()=>{}};
let bikes=0;
const dim={id:'minecraft:overworld',getEntities:()=>[],spawnParticle(){},spawnEntity(id,location){
 if(id==="ab_ve:motorcycle"){bikes++;return {id:"bike",location,addTag(){},isValid:()=>true};}
},getBlock:()=>({setPermutation(){}})};
const player={id:'tester',name:'tester',dimension:dim,location:{x:0,y:0,z:0},onScreenDisplay:{setTitle(){},setActionBar(){}},sendMessage:m=>logs.push(m),
 getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v),isValid:()=>true,getComponent:()=>({container:bag}),
 hasTag:k=>tags.has(k),addTag:k=>tags.add(k),removeTag:k=>tags.delete(k)};
let stop=false,rescues=0,retired=0;
const heldEnemy={location:{x:100109,y:251,z:101108},remove(){retired++;}};
const env={VALLEY_DEV:false,ValleyDebug:{update(){},error(){}},...templates,...story,system,ItemStack,ActionFormData,world:{getDimension:()=>dim},onlinePlayer:()=>player,isWeeklyArea:()=>false,isWeeklyExcluded:()=>false,
 ValleyAudio:{begin(){},tick(){},stop(){}},ValleyMusic:{begin(){},tick(){},stop(){}},
 BlockPermutation:{resolve:id=>({id})},ValleyGuide:{begin(i,s){if(s.scene)scenes.push(s.scene);},tick(){if(tags.has('apoc:downed'))rescues++;}},
 IntegrationBridge:{spawnDungeonMobs:()=>1,spawnDungeonBosses:()=>1}};
const load=(n,keys)=>Function(...Object.keys(env),read(n)+';return {'+keys+'}')( ...Object.values(env));
Object.assign(env,load('valleyRuntime','clearLoans,restoreChapter,saveChapter,valleyTick,holdReady,openStoryBox,finishValley,storyInspect,exploreBlock,recordValleyTalk'));
Object.assign(env,load('valleySchool','schoolTick,clearSchool,removeSchoolRadio,issue'));
const {DungeonManager:D}=load('DungeonManager','DungeonManager');
assert(!D.availableSlot('storm_rescue').valleyOnly);
const slot=D.availableSlot(T.id);
assert(slot.valleyOnly);
{
 const markers=[],probe={slot,templateId:T.id,participantIds:[],guide:{actor:{isValid:()=>true}}};
 const saved=dim.spawnParticle;
 dim.spawnParticle=(id,pos)=>markers.push([id,pos]);
 for(const stage of T.stages.filter(s=>s.evac||s.checkpoint==="extract"||s.checkpoint==="market_exit")){
  probe.lastGuideTick=-20;
  D.emitObjectiveGuide(probe,stage);
  D.emitObjectiveGuide(probe,stage);
  assert.equal(markers.length,8);
  assert(markers.every(([id])=>id==="apoc_extract:extraction_marker"));
  markers.length=0;
 }
 probe.lastGuideTick=-20;
 D.emitObjectiveGuide(probe,T.stages.find(s=>s.checkpoint==="clinic"));
 assert.equal(markers.length,0);
 dim.spawnParticle=saved;
}
const instance={instanceId:'x',tag:'x',state:'active',templateId:T.id,participantScores:{tester:0},ownerId:player.id,slot,participantIds:[player.id],startTick:1,lastPlayerTick:1};
props.set('daily:dungeon_player:v1',JSON.stringify({instanceId:'x'}));
D.active.set('x',instance);
D.finish=(i,ok,msg)=>{assert(ok,msg);stop=true;};
player.location=templates.absolutePoint(slot.origin,T.entryOffset);
D.beginStage(instance,0);
tags.add('apoc:downed');D.tickInstance(instance);tags.delete('apoc:downed');assert.equal(rescues,1);
const inspected=[],dialogues=new Set();
const school=T.stages.find(s=>s.search==='sketch');
assert(env.holdReady({stageData:{}},school,player),'school must remain accessible without the optional drawing');
const camp=T.stages.find(s=>s.campTalk);
const skip={stageData:{talks:{zhou:true,suhe:true,aqi:true}}};
assert(!env.holdReady(skip,camp,player));
assert(!env.holdReady(skip,camp,{isSneaking:true}));
assert(env.holdReady({stageData:{leaving:true}},camp,player));
for(let i=0;i<2500&&!stop;i++){
 const s=T.stages[instance.stageIndex];
 if(s.gateStand){
  dim.getEntities=opts=>opts.tags?.includes('daily_dungeon_enemy')?[heldEnemy]:[];
  assert(system.currentTick-instance.stageData.startedTick<1000);
 }else dim.getEntities=()=>[];
 const cp=D.objectiveCheckpoint(instance,s);
 if(cp)player.location=templates.absolutePoint(slot.origin,cp.offset);
 player.isSneaking=!!s.rescue;
 const d=instance.stageData;
 if(s.operation){
  player.location=templates.absolutePoint(slot.origin,T.checkpoints.find(c=>c.id==="school").offset);
  d.gathered=true;d.started=true;d.escort=!!d.secured;
 }
 if(s.guideTalk && !d.spoke){
  assert(!env.holdReady(instance,s,player,cp,()=>0));
  assert(env.recordValleyTalk(instance,player,'luyuan',s.guideTalk));
  assert(env.holdReady(instance,s,player,cp,()=>0));
 }
 if(s.explore==="street"&&!d.leaving){
  assert(!env.holdReady(instance,s,player));
  assert(env.recordValleyTalk(instance,player,'luyuan','radio'));
  assert(env.holdReady(instance,s,player));
 }
 if(s.campTalk&&!d.talks?.zhou){
  assert(!env.recordValleyTalk(instance,player,'zhou','medical'));
  for(const [key,choice] of [['xiaoman','sketch'],['aqi','market'],['suhe','medical'],['zhou','garage']]){
   assert(!env.holdReady(instance,s,player,cp));
   assert(env.recordValleyTalk(instance,player,key,choice));
   assert(!env.recordValleyTalk(instance,player,key,choice));
  }
  assert(!env.holdReady(instance,s,player,cp));
  assert(env.recordValleyTalk(instance,player,'luyuan','depart'));
  assert(env.holdReady(instance,s,player,cp));
 }
 if(s.search==="clinic"&&!d.accepted){
  assert(!env.holdReady(instance,s,player,cp));assert(!d.inspectAt);
  assert(env.recordValleyTalk(instance,player,"luyuan","triage"));
 }
 if(s.search&&d.inspectAt){
  const location=d.inspectAt,block={location,dimension:dim};
  player.location={...location,x:location.x+9};
  assert(!D.onBlockInteract({player,block}));
  player.location={...location,x:location.x-1};
  assert(!D.onBlockInteract({player,block:{...block,dimension:{id:'minecraft:nether'}}}));
  if(s.search==='sketch')player.isSneaking=true;
  else {
   assert(D.onBlockInteract({player,block}));
   assert(!D.onBlockInteract({player,block}));
  }
  inspected.push(s.search);
 }
 if(d.dialogue)dialogues.add(d.dialogue);
 if(s.rescue)instance.guide={extras:[{location:player.location}]};
 if(s.craft){
  instance.guide={actor:{location:player.location}};
  if(!instance.stageData.crafted){
   if(!slots.some(it=>it?.typeId==='test_gun:ak74u')){
    assert.deepEqual(slots.slice(1,5).map(x=>x.typeId),['test_gun:part_electronics','test_gun:part_barrel','test_gun:part_receiver','test_gun:part_stock']);
    slots.fill(undefined,1,5);slots[1]=new ItemStack('test_gun:ak74u');
   }
  }else assert(env.recordValleyTalk(instance,player,'luyuan','bridge'));
 }
 if(s.type==='interact'&&d.collected){
  assert(!d.crateLocation);
  assert(env.recordValleyTalk(instance,player,"luyuan","collected"));
 }else if(s.type==='interact'){
  if(s.checkpoint==="clinic")assert(!env.recordValleyTalk(instance,player,"luyuan","collected"));
  const block={typeId:'daily:loot_crate_'+s.crateTier,location:instance.stageData.crateLocation,dimension:dim,setType(){}};
  if(s.checkpoint==="clinic"){
   assert(s.spawnAsSpawner);
   block.typeId="minecraft:mob_spawner";
   block.setPermutation=perm=>{block.typeId=perm.id;};
   D.convertClinicSpawner(player,block);
   assert.equal(block.typeId,"daily:loot_crate_common");
   assert.match(d.tip,/再右键/);assert(!d.collected);
  }
  assert(D.onBlockInteract({player,block}));assert(D.onBlockInteract({player,block}));
  assert.equal(jobs.length,1);
  await jobs.shift()();
 }
 system.currentTick+=10;D.tickInstance(instance);
 if(s.chapter===15&&s.chapterStart){
  const fresh={participantScores:{}};
  assert.equal(T.stages[env.restoreChapter(fresh,player,T)].chapter,15);
  assert.equal(fresh.respawnOffset,T.checkpoints.find(c=>c.id==='wreck').offset);
  assert.equal(fresh.needLoan[0],'test_gun:vector');
  assert(fresh.sketchQuest&&fresh.sketchFound);
 }
}
assert(stop);assert.equal(bikes,1);assert.equal(retired,1);
assert.deepEqual(inspected,['clinic','clinic','sketch','power','power','radio','radio']);
assert([...dialogues].some(line=>line.includes('陆叔叔也要回家')));
assert.equal(instance.kills||0,0);
assert.equal(instance.boxes,4);
assert.equal(instance.trialChoice,1);
assert(scenes.includes('gate')&&scenes.includes('mist'));
assert(!logs.some(x=>x.includes('陆远：')));
assert(logs.some(x=>x.includes('撤离成功')));
env.clearLoans(player);
assert.equal(slots[0],userItem);assert.equal(slots[1].typeId,'test_gun:ak74u');assert(!tags.has('daily_valley_loan'));
console.log(T.stages.length,'stages passed: dialogue, optional drawing, seven clues, scenes, holds, crates, trial, chapter resume, slot isolation, evacuation and cleanup.');

