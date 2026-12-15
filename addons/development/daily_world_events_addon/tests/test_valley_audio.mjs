import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VALLEY_STAGES} from '../daily_events_bp/scripts/dungeons/valleyStory.js';

const source=readFileSync(new URL('../daily_events_bp/scripts/dungeons/valleyAudio.js',import.meta.url),'utf8');
const system={currentTick:0};
const audio=Function('system',source.replace(/^import .*$/m,'').replace('export const','const')+'\nreturn ValleyAudio;')(system);
const i={},log=[];
const p={location:{x:120,y:42,z:-7},playSound(id,options){
 log.push({t:system.currentTick,id,...options});
}};
function start(s){
 log.length=0;
 system.currentTick=0;
 i.stageData={startedTick:0,spawnedWaves:[]};
 audio.begin(i,s,p);
 audio.begin(i,s,p);
}
function advance(s,t){
 system.currentTick=t;
 audio.tick(i,s,p);
 audio.tick(i,s,p);
}
const chapters=new Set();
for(const s of VALLEY_STAGES){
 start(s);
 for(let t=10;t<(s.durationTicks||210);t+=10)advance(s,t);
 if(s.scene==='wreck'){
  assert.equal(log.filter(x=>x.id==='test_gun.flyby_engine').length,1);
  assert(!log.some(x=>x.id.includes('strafe')));
 }
 if(s.scene==='mist')assert.equal(log.length,0);
 else if(s.scene)assert(log.length>0,s.scene);
 if(s.scene==='cabin')assert(log.every(x=>x.t<510));
 if(s.scene==='gate')assert(log.every(x=>x.t<1500));
 if(s.scene==='crash')assert(log.every(x=>x.t>=s.cueTick(80)));
 if(s.scene==='crash')assert.equal(log.filter(x=>x.id==='hit.wood'&&x.t<s.cueTick(250)).length,3);
 if(s.scene==='extract')assert(log.every(x=>x.t<s.cueTick(340)));
 if(log.length)chapters.add(s.chapter);
 assert.equal(log.length,new Set(log.map(x=>x.t)).size);
 for(const x of log){
  assert(x.volume>0&&x.volume<=.65&&x.pitch>0&&x.pitch<=2,x.id);
  if(x.location)assert(Math.hypot(x.location.x-120,x.location.y-42,x.location.z+7)<10);
 }
}
assert.equal(chapters.size,18);
const camp=VALLEY_STAGES.find(s=>s.campTalk);
start(camp);
i.stageData.talks={zhou:true};
advance(camp,10);
advance(camp,20);
i.stageData.talks.xiaoman=true;
advance(camp,30);
assert.deepEqual(log.map(x=>x.id),['hit.chain','item.book.page_turn']);
const anomaly=VALLEY_STAGES.find(s=>s.scene==='anomaly');
start(anomaly);
advance(anomaly,anomaly.cueTick(300));
assert.equal(log.length,1,'missed events stay in the past');
advance(anomaly,anomaly.cueTick(310));
assert.equal(log.length,2);
audio.stop(i,p);
advance(anomaly,anomaly.cueTick(340));
assert.equal(log.length,2);
const defense=VALLEY_STAGES.find(s=>s.gateStand);
start(defense);
i.stageData.spawnedWaves.push(0);
advance(defense,10);
advance(defense,20);
assert.equal(log.length,1);
assert(log[0].location.x<120);
i.stageData.spawnedWaves.push(1);
advance(defense,30);
assert(log[1].location.x>120);
const rescue=VALLEY_STAGES.find(s=>s.rescue);
start(rescue);
i.stageData.holdStart=0;
advance(rescue,10);
advance(rescue,20);
advance(rescue,30);
assert.deepEqual(log.map(x=>x.id),['armor.equip_leather','mob.warden.heartbeat']);
for(const [k,id] of [['paper','item.book.page_turn'],['switch','xp_backrooms:switches.on'],['radio','random.fizz']]){
 start(rescue);
 i.stageData.cue=k;
 advance(rescue,10);
 advance(rescue,20);
 assert.equal(i.stageData.cue,undefined);
 assert.deepEqual(log.map(x=>x.id),[id]);
}
console.log('Valley audio: 18 chapters, cutscenes, quiet windows, spatial cues, holds, interactions and cleanup OK');
