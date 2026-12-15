import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=path=>JSON.parse(readFileSync(new URL('../test_guns_rp/'+path,import.meta.url),'utf8'));
const geo=read('models/entity/linked_rifles.geo.json')['minecraft:geometry'];
const animations=read('animations/linked_rifles.animation.json').animations;
const render=read('render_controllers/linked_rifles.render_controllers.json').render_controllers;
for(const filename of ['entity/player.entity.json','../../apocalypse_test_guns_pose_compatibility/entity/player.entity.json']){
 const player=read(filename)['minecraft:client_entity'].description;
 for(const id of [27,31]){
  const tag='link'+id;
  const arms=geo.find(g=>g.description.identifier===player.geometry[tag+'_arms']);
  const weapon=read('models/entity/mx/'+(id===27?'scar':'ump')+'_fp.geo.json')['minecraft:geometry'].find(g=>g.description.identifier===player.geometry[tag]);
  const names=new Set(arms.bones.map(b=>b.name));
  assert(!weapon.bones.some(b=>names.has(b.name)));
  assert(arms.bones.every(b=>!b.parent||names.has(b.parent)));
  const ctrl='controller.render.tg3d.'+tag+'_arms';
  assert(player.render_controllers.some(x=>x[ctrl]===(Number(id) === 27 ? '(v.linked_gun == 27) && !v.sc27_action' : '!v.rx_slot && (v.linked_gun == '+id+')')));
  assert.deepEqual(render[ctrl].textures,['Texture.default']);
  assert.deepEqual(render[ctrl].part_visibility[0],{'*':true});
  for(const pose of ['carry','reload']){
   if (Number(id) === 27 && pose === 'reload') {
    assert.equal(player.animations.link27_reload,'controller.animation.tg3d.scar_action');
    const gates=Object.assign({},...player.render_controllers);
    assert.equal(gates['controller.render.tg3d.scar27_action'],'v.sc27_action');
    assert.equal(gates['controller.render.tg3d.scar27_hands'],'v.sc27_action');
    continue;
   }
   const track=animations[player.animations[tag+'_'+pose]].bones;
   assert(track[tag+'_skin_pose']);
   assert.deepEqual(track[tag+'_skin_pose'],track[tag+'_weapon']);
   if(pose==='carry')assert.deepEqual(track[tag+'_skin_root'],track[tag+'_root']);
   else assert(track[tag+'_support_hand'].position);
  }
  for(const side of ['grip','support']){
   const name=tag+'_'+side+'_hand';
   assert.equal(arms.bones.find(b=>b.name===name).parent,tag+'_skin_pose');
   const arm=arms.bones.find(b=>b.parent===name);
   assert.equal(arm.cubes.length,2);
   for(const cube of arm.cubes)for(const {uv,uv_size} of Object.values(cube.uv)){
    for(let i=0;i<2;i++)assert(uv[i]>=0&&uv[i]<=64&&uv[i]+uv_size[i]>=0&&uv[i]+uv_size[i]<=64);
   }
  }
 }
}
console.log('SCAR-H and UMP45: independent skin rigs, matching draw/ADS/reload transforms, player and bridge bindings passed.');
