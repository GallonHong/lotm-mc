import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VALLEY_STAGES} from '../daily_events_bp/scripts/dungeons/valleyStory.js';
import {VALLEY_MAP} from '../daily_events_bp/scripts/dungeons/valleyMap.js';
const code=readFileSync(new URL('../daily_events_bp/scripts/dungeons/valleyGuide.js',import.meta.url),'utf8');
let queue=[],now=1;
const system={get currentTick(){return now;},runTimeout(fn,t){queue.push({fn,t:now+t})}};
function run(t){while(t--){now++;const due=queue.filter(j=>j.t===now);queue=queue.filter(j=>j.t!==now);for(const j of due)j.fn();}}
class Vars{setVector3(){}setFloat(){}setColorRGB(){}}
const guide=Function('system','VALLEY_MAP','EntityDamageCause','MolangVariableMap',code.replace(/^import .*$/gm,'').replace('export const','const')+';return ValleyGuide')(system,VALLEY_MAP,{},Vars);
const entities=new Set(),commands=[],messages=[],audio=[],tags=new Set(),actors=[],views=[];
const titles=[],gestures=[],gifts=[],particles=[];
const dim={id:'minecraft:overworld',getBlock:v=>({isAir:v.y>250}),getEntities:()=>[],spawnParticle(id){particles.push(id);},spawnEntity(kind,location){
 const e={kind,location,addTag(){},isValid:()=>entities.has(e),runCommand:c=>commands.push(c),remove:()=>entities.delete(e),teleport(v){this.location=v;},playAnimation(k){gestures.push(k);},setProperty(k,v){if(k==="daily:gift")gifts.push(v);}};
 entities.add(e);actors.push(kind);return e;
}};
const p={dimension:dim,teleport(at){this.location=at;},location:{x:100010,y:251,z:101038},isValid:()=>true,addTag:k=>tags.add(k),removeTag:k=>tags.delete(k),hasTag:k=>tags.has(k),camera:{clear(){},setCamera(_,o){views.push(o);},fade(){}},onScreenDisplay:{setTitle(t){titles.push(t)}},sendMessage:m=>messages.push(m),playSound:k=>audio.push(k),runCommand:c=>commands.push(c)};
const i={tag:'daily_dng_123',slot:{dimension:dim.id,origin:{x:100000,y:250,z:101024}}};
for(const stage of VALLEY_STAGES){
 i.stageData={set dialogue(v){messages.push(v)}};const previous=views.length;guide.begin(i,stage,p);
 if(stage.scene){
  const n=views.length;run(stage.durationTicks);
  assert(n>previous);assert(i.stageData.cut>=2,stage.scene);assert(!tags.size,stage.scene);
  if(stage.scene==='evacRun'){
   assert.equal(actors.filter(x=>x==='daily:evac_horde').length,11);
   assert.equal(actors.filter(x=>x==='test_gun:flyby').length,2);
   assert(!i.guide.flyby && !entities.size);
   assert(particles.includes('test_gun:directional_tracer'));
   assert(particles.includes('test_gun:air_plume'));
   assert(i.stageData.cut>=8);
  }
  if(stage.scene==='gate'){
   assert(!entities.size);
   assert(i.stageData.cut>=30);
   assert(views.slice(previous).every(v=>v.location.x>100090),'no cut into an unloaded cabin');
  }
  if(stage.scene==='wreck'){
   assert.equal(actors.filter(a=>a==='test_gun:flyby').length,1);
   assert(!i.guide.flyby);
   assert.deepEqual(i.guide.cargo.location,{x:100083.5,y:251,z:101103.5});
   assert(i.stageData.cut>=5);
  }
 }else guide.tick(i,stage,p);
}
assert.equal(titles.filter(t=>t.includes("明日世界")).length,2);
assert.deepEqual(gifts.filter(Boolean),[1,2]);
assert(actors.includes('daily:valley_shutter'));
assert.equal(audio.filter(id=>id==='daily.valley_gate_fall').length,1);
for(const k of ['glare','fire','soot','cinder','dust'])assert(particles.includes('daily:gate_'+k));
for(const name of ['wave','give','kneel','sit','hurt','radio','listen','speak','farewell'])assert(gestures.includes('animation.daily.valley.'+name),name);
assert.deepEqual(audio.filter(k=>k.includes('siren')),['daily.valley_siren']);
assert(!actors.some(k=>k.includes('siren')));
assert(messages.some(m=>m.includes('不知道'))&&messages.some(m=>m.includes('喇叭'))&&!messages.some(m=>/后室|backrooms?/i.test(m)));
assert(commands.some(c=>c.includes('qbz95')));
assert(commands.includes('fog @s remove valley_story_mist'));
assert.equal(actors.filter(a=>a==='daily:valley_extra').length,12);
assert.equal(gestures.filter(x=>x.endsWith('.rise')).length,4);
guide.stop(i,p);
assert(!entities.size);
const previousBlock=dim.getBlock;
dim.getBlock=v=>Math.floor(v.x)===100030&&Math.floor(v.z)===101064?{typeId:"minecraft:glowstone"}:previousBlock(v);
guide.begin(i,VALLEY_STAGES.find(s=>s.scene==='gate'),p);
run(455);assert.equal(views.at(-1).facingLocation.x,100030.5);
run(45);assert.equal(views.at(-1).facingLocation.x,100034.5);
guide.stop(i,p);const count=views.length;run(1000);
assert.equal(views.length,count);assert(!tags.size&&!entities.size);
dim.getBlock=previousBlock;
guide.begin(i,VALLEY_STAGES.find(s=>s.scene==='wreck'),p);run(57);
assert(i.guide.flyby&&i.guide.cargo);
guide.stop(i,p);run(300);assert(!tags.size&&!entities.size);
guide.begin(i,VALLEY_STAGES.find(s=>s.scene==='evacRun'),p);run(91);
assert(i.guide.flyby && entities.size>1);
guide.stop(i,p);const cut=views.length,fx=particles.length;run(240);
assert.equal(cut,views.length);assert.equal(fx,particles.length);assert(!entities.size&&!tags.size);
guide.begin(i,VALLEY_STAGES.find(s=>s.scene==='mist'),p);run(10);
guide.stop(i,p);const played=audio.length;run(500);
assert.equal(audio.length,played);assert(!tags.size&&!entities.size);
console.log('Valley scene timeline, mist without boss, cast and interrupted camera cleanup passed.');
