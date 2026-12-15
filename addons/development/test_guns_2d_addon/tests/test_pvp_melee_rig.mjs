import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SURVIVAL_MELEE} from '../test_guns_bp/scripts/data/survivalMelee.js';

const read=f=>JSON.parse(readFileSync(new URL('../test_guns_rp/'+f,import.meta.url),'utf8'));
const meshes=read('models/entity/sapi_melee_slots.geo.json')['minecraft:geometry'];
const poses=read('animations/sapi_melee_slots.animation.json').animations;
const actions={...poses,...read('animations/ea_melee.animation.json').animations};
const controllers=read('render_controllers/ea_melee.render_controllers.json').render_controllers;
const used=new Set();
for(const id of Object.keys(SURVIVAL_MELEE)){
 const name=id.split(':')[1],a=read('attachables/'+name+'.json')['minecraft:attachable'].description;
 assert.equal(a.identifier,id);
 const mesh=meshes.find(g=>g.description.identifier===a.geometry.default);
 assert(mesh&&!used.has(mesh),id);
 used.add(mesh);
 const short=mesh.description.identifier.match(/^geometry\.sapi\.(eam\d+)_held$/)[1];
 const control='controller.render.tg3d.'+short+'_tp';
 assert.equal(controllers[control].geometry,'Geometry.default');
 assert.match(a.render_controllers[0][control],/!c\.is_first_person/);
 const base=read('models/entity/ea_melee/'+short+'_tp.geo.json')['minecraft:geometry'][0];
 const bones=new Map(mesh.bones.map(b=>[b.name,b]));
 const roots=mesh.bones.filter(b=>b.binding);
 const two=['tactical_axe','combat_knife'].includes(name);
 assert.equal(roots.length,two?2:1);
 assert.equal(roots[0].binding,'q.item_slot_to_bone_name(c.item_slot)');
 if(two)assert.equal(roots[1].binding,name==='tactical_axe'?"'leftitem'":"q.item_slot_to_bone_name('slot.weapon.offhand')");
 const counts=new Map();
 for(const b of mesh.bones){
  const seen=new Set();
  let root=b;
  while(root.parent){
   assert(!seen.has(root.name),'cyclic rig '+name);
   seen.add(root.name);root=bones.get(root.parent);
   assert(root);
  }
  assert(root.binding);
  const orig=base.bones.find(x=>x.name===b.name);
  assert.deepEqual(b.cubes?.map(c=>[c.size,c.uv]),orig?.cubes?.map(c=>[c.size,c.uv]),name);
  counts.set(root.name,(counts.get(root.name)||0)+(b.cubes?.length||0));
 }
 for(const root of roots){
  assert(counts.get(root.name)>0);
  assert.deepEqual(root.pivot,[0,0,0]);
  const pose=poses[a.animations.grip].bones[root.name];
  assert.deepEqual(pose.position,[0,24,2]);
  assert(pose.scale>0&&pose.scale<1);
  if(name==='tactical_axe'&&root===roots[1]){
   const arm=read('animations/shield_player.animation.json').animations['animation.tg_shield.player_off_tpp'].bones.leftArm;
   for(const guard of [0,.5,1]){
    const armPitch=Function('v','return '+arm.rotation[0])({tg3d_guard:guard});
    assert.equal(armPitch+Function('v','return '+pose.rotation[0].replace('c.owning_entity -> ',''))({tg3d_guard:guard}),0);
   }
  }else assert(pose.rotation.every(Number.isFinite));
 }
 for(const action of ['slash','heavy']){
  const clip=actions[a.animations[action]];
  assert(clip&&clip.bones[roots[0].name]);
  if(name==='combat_knife')assert(clip.bones[roots[1].name]);
  if(name==='tactical_axe')assert(!clip.bones[roots[1].name]);
  for(const k of Object.keys(clip.bones))assert(bones.has(k));
 }
}
assert.equal(used.size,9);
assert.equal(used.size,meshes.length);
const components=read('../test_guns_bp/items/chainsaw.json')['minecraft:item'].components;
assert.equal(components['minecraft:use_modifiers'].movement_modifier,1);
console.log('Nine held meshes, original UVs and cube counts, pose anchors, paired hands and action clips OK.');

