import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as weekly from '../apocalypse_boss_bp/scripts/weeklyRaid.js';
const read=name=>readFileSync(new URL('../apocalypse_boss_'+name,import.meta.url),'utf8');
const json=name=>JSON.parse(read(name));
const d=json('rp/entity/sandworm.entity.json')['minecraft:client_entity'].description;
const b=json('bp/entities/sandworm.json')['minecraft:entity'];
assert.equal(b.description.properties['apoc_boss:weekly_instance'].client_sync,true);
for(const flag of [false,true]){
 const selected=d.scripts.animate.flatMap(e=>Object.entries(e).filter(([,v])=>
  Function('q','return '+v)({property:key=>key==='apoc_boss:weekly_instance'&&flag})).map(([k])=>k));
 assert.deepEqual(selected,[flag?'weekly_controller':'ac_sandworm']);
}
const base=json('rp/animations/sandworm.animation.json').animations;
const light=json('rp/animations/weekly_sirok.animation.json').animations;
const ac=json('rp/animation_controllers/sandworm.json').animation_controllers[d.animations.ac_sandworm];
const room=json('rp/animation_controllers/weekly_sirok.json').animation_controllers[d.animations.weekly_controller];
for(const [key,state] of Object.entries(room.states)){
 const old=ac.states[key];
 assert.deepEqual({...state,animations:old.animations},old);
 const {particle_effects,...motion}=base[d.animations[old.animations[0]]];
 const id=d.animations[state.animations[0]];
 assert.deepEqual(light[id]??base[id],motion,key);
}
const counts={};
for(const id of ['weekly_sand_rock','weekly_earthquake_splash']){
 const c=json('rp/particles/bf/bossesrise/sandworm/'+id+'.particle.json').particle_effect.components;
 assert(!c['minecraft:particle_motion_collision']);
 assert(c['minecraft:particle_lifetime_expression'].max_lifetime<.6);
 counts['bf_bossesrise:'+id]=c['minecraft:emitter_rate_steady'].max_particles;
}
function simulate(skill,room){
 const jobs=[],events=[],hits=[];
 const system={currentTick:0,runTimeout:(fn,t)=>jobs.push({fn,at:system.currentTick+t}),
  runInterval(fn,dt){const job={fn,at:system.currentTick+dt,dt};jobs.push(job);return job;},
  clearRun(job){job.cancelled=true;}};
 const pos={x:0,y:1,z:0};
 const dim={id:'minecraft:overworld',getEntities:()=>actors,spawnParticle:(id)=>events.push(id),playSound(){}};
 function actor(tags,typeId='minecraft:player'){
  return {isValid:true,typeId,dimension:dim,location:pos,hasTag:t=>tags.includes(t),getTags:()=>tags,
   getComponent:()=>({currentValue:100}),setProperty(){},teleport(){},applyKnockback(){},addEffect(){},
   applyDamage(dmg){hits.push([system.currentTick,dmg]);}};
 }
 const worm=actor(room?['weekly:boss','weekly:room:sirok']:[],'apoc_boss:sandworm');
 const actors=Array.from({length:8},()=>actor(room?['weekly:participant','weekly:room:sirok']:[]));
 if(room)actors.push(actor(['weekly:participant','weekly:room:mogathul']),actor([]));
 const env={...weekly,system,world:{},bossSkillTargets:()=>actors,isCombatExcluded:()=>false};
 const methods=Function(...Object.keys(env),read('bp/scripts/raidBosses.js').replace(/^import .*$/gm,'').replace(/^export .*$/gm,'')+
  ';return {sandwormEarthquake,sandwormDive,sandwormScreech};')(...Object.values(env));
 const entry={weeklyWorm:room,tier:room ? 0 : 1};
 if(skill==='sandwormDive')methods[skill](worm,actors[0],entry);else methods[skill](worm,entry);
 for(system.currentTick=1;system.currentTick<=150;system.currentTick++)for(const j of jobs){
  if(j.cancelled||j.at!==system.currentTick)continue;
  if(j.dt)j.at+=j.dt;
  j.fn();
 }
 return {events,hits};
}
for(const [name,times,damage] of [['sandwormEarthquake',[30,50,70],[95,140]],['sandwormDive',[24],[70,105]],['sandwormScreech',[14],[40,60]]]){
 for(const weekly of [false,true]){
  const {events,hits}=simulate(name,weekly);
  assert.deepEqual(hits,times.flatMap(t=>Array.from({length:8},()=>[t,damage[weekly ? 0 : 1]])));
  if(name==='sandwormEarthquake'){
   assert.equal(events.filter(e=>e.endsWith('earthquake_warning')).length,1);
   assert.equal(events.length,weekly?19:55);
   if(weekly)assert.equal(events.reduce((n,e)=>n+(counts[e]??0),0),60);
  }
  if(weekly)assert(!events.some(s=>/:(sandworm_dive[123]|sand_rock|earthquake_splash)$/.test(s)));
 }
}
console.log('Weekly Sirok: animation parity, zero duplicate client emitters, 60 debris cap, 8-player timing and room isolation passed.');
