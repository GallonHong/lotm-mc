import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createTeslaSkill} from '../test_guns_bp/scripts/feature/teslaSkill.js';
const read=x=>readFileSync(new URL('../test_guns_rp/'+x,import.meta.url));
const parse=x=>JSON.parse(read(x));
const a=parse('attachables/arc_emitter.json')['minecraft:attachable'].description;
const an=parse('animations/hx_arc_rifle.animation.json').animations;
const rig=parse('entity/player.entity.json')['minecraft:client_entity'].description;
const rc=parse('render_controllers/hx.render_controllers.json').render_controllers;
const defs=parse('sounds/sound_definitions.json').sound_definitions;
const all=new Set();
for(const key of ['hx23','hx23_arms','hx23_tp']){
 const model=parse(key==='hx23_arms'?'models/entity/sapi_hx23_arms.geo.json':'models/entity/hx/'+key+'.geo.json')['minecraft:geometry'][0];
 const names=new Set(model.bones.map(b=>b.name));
 assert.equal(names.size,model.bones.length);
 for(const b of model.bones){
  if (b.parent)assert(names.has(b.parent));
  for(const c of b.cubes||[]){assert(c.origin.every(Number.isFinite));assert(c.size.every(x=>Number.isFinite(x)&&x>=0));}
  all.add(b.name);
 }
 if(key==='hx23_tp')assert.equal(model.description.identifier,a.geometry.default);
 else {
  assert.equal(model.description.identifier,rig.geometry[key]);
  assert(rc['controller.render.tg3d.'+key]);
 }
}
assert.equal(a.textures.default,'textures/entity/hx/arc_rifle');
assert.equal(rig.materials.hx23_glow,'entity_emissive_alpha');
assert.equal(parse('textures/item_texture.json').texture_data.test_gun_arc_emitter.textures,'textures/items/redraw/arc_emitter');
for(const [key,c] of Object.entries(an)){
 for(const b of Object.keys(c.bones))assert(all.has(b),key+' '+b);
 for(const cue of Object.values(c.sound_effects||{})){
  const file=defs[rig.sound_effects[cue.effect]].sounds[0];
  assert.equal(read(file+'.ogg').toString('ascii',0,4),'OggS');
 }
}
for(const name of ['static_idle','reload','shoot','inspect']){
 const b=an['animation.tg3d.hx23.'+name].bones;
 assert(b.hx23_lefthand && b.hx23_righthand);
}
const controller=parse('animation_controllers/hx.controller.json').animation_controllers['controller.animation.tg3d.hx'];
const gates=Object.assign({},...controller.states.active.animations);
for (const slot of [0,4,23])for(const kind of [0,1,2,3,4,5]){
 const v={hx_slot:slot,tg3d_gun:slot,tg3d_kind:kind,hx_act:[1,2,5].includes(kind)?kind:0};
 const on=k=>!!Function('v','return '+gates['hx23_'+k])(v);
 assert.equal(['static_idle','shoot','reload','inspect'].filter(on).length,Number(slot===23));
 assert.equal(on("electric"),slot===23&&[1,3,4].includes(kind));
 assert.equal(on("quiet"),slot===23&&![1,3,4].includes(kind));
}
for(const name of ['tesla_cage','tesla_reverse'])assert.equal(parse('particles/test_gun_'+name+'.particle.json').particle_effect.description.identifier,'test_gun:'+name);
let clock=100,queries=0,actors=[],hits=[],pulls=[];
const origin={x:0,y:1,z:0},player={},s={},gun={};
const skill=createTeslaSkill({now:()=>clock,targets:()=>{queries++;return actors.map(e=>({e}))},valid:(_,e)=>!e.dead,hit:(_,g,e,d)=>hits.push([e.id,d]),fx(){},bolt(){},sound(){},clipSegment:(_,a,b)=>({blocked:b.blocked})});
const step=n=>{for(let i=0;i<n;i++){clock++;skill.tick(player,s)}};
function actor(id,rank){
 return {id,typeId:rank?'apoc_boss:test':'apoc:infected_runner',location:{x:2,y:0,z:0},hasTag:()=>false,getProperty:()=>rank===2,
 getHeadLocation(){return {...this.location,y:1,blocked:this.wall}},addEffect(k,t,opt){this[k]=opt.amplifier},applyImpulse(v){assert(v.x<0);pulls.push(this.id)}}
}
const cast=()=>skill.start(player,s,gun,origin);
assert(!cast());
actors=[actor('regular'),actor('mini',1),actor('weekly',2),actor('wall'),actor('dead')];
assert(cast());assert.equal(actors[0].slowness,7);assert.equal(actors[1].slowness,3);assert.equal(actors[2].slowness,0);
assert(skill.blocks(actors[0]));assert(!skill.blocks(actors[1]));assert(!skill.reverse(player,s));
actors[3].wall=true;actors[4].dead=true;step(6);
assert(skill.reverse(player,s));assert(!skill.reverse(player,s));step(9);assert.equal(hits.length,0);step(1);
assert.deepEqual(hits,[['regular',100],['mini',100],['weekly',100]]);assert.deepEqual([...new Set(pulls)],['regular']);assert.equal(s.storm,null);
actors=Array.from({length:20},(_,i)=>actor(i));assert(cast());assert.equal(s.storm.locked.size,12);
step(80);assert.equal(s.storm,null);assert(!skill.blocks(actors[0]));assert.equal(hits.length,3);assert.equal(queries,3);
console.log('Tesla model, light masks, animation bindings, stasis, reversal, barrier, cap, boss tiers and expiry passed.');
