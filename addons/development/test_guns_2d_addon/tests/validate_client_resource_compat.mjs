import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>JSON.parse(readFileSync(new URL('../test_guns_rp/'+path,import.meta.url),'utf8'));
for(const id of ['ak47_commander','dualblade_saint','kc17']){
 const {animations}=read('animations/tg3d_camera_'+id+'.animation.json');
 const reload=animations['animation.tg3d.camera.'+id+'.reload'];
 if(id==='ak47_commander'){
  assert(!reload.bones.leftarm);
  const bones=read('models/entity/tg3d_trio/camera_ak47_commander.arms.geo.json')['minecraft:geometry'][0].bones;
  assert.equal(bones.find(b=>b.name==='starfp_constellation_support_hand').parent,'starfp_magazine');
  assert.equal(bones.find(b=>b.name==='starfp_constellation_grip_hand').parent,'starfp_view_root');
  assert(reload.bones.starfp_magazine && reload.bones.starfp_constellation_support_hand);
  for(const path of ['entity/player.entity.json','../../apocalypse_test_guns_pose_compatibility/entity/player.entity.json']){
   const rc=Object.assign({},...read(path)['minecraft:client_entity'].description.render_controllers);
   assert.equal(rc['controller.render.tg3d.camera.starfp_skin_arms'],'v.trio_camera && v.tg3d_trio_held == 20');
   for(const key of ['controller.render.tg3d.trio.hands','controller.render.tg3d.player_hands'])
    assert(rc[key].includes('!(v.trio_camera && v.tg3d_trio_held == 20)'));
  }
 }else{
 const left=reload.bones.leftarm.position;
 assert.equal(Object.keys(left).length,7,id);
 for(const key of Object.values(left)){
  assert.equal(key.lerp_mode,'linear',id);
  assert.equal(key.post.length,3);
  for(const value of key.post)assert.match(value,/^v\.tg3d_free_offhand \* -?\d+(?:\.\d+)?$/);
 }
 }
 // Bedrock precomputes the entire cubic channel, including neighboring keys.
 for(const [name,clip] of Object.entries(animations)){
  for(const [bone,channels] of Object.entries(clip.bones??{})){
   for(const [axis,track] of Object.entries(channels)){
    if(!track||typeof track!=='object'||Array.isArray(track))continue;
    const frames=Object.values(track);
    if(!frames.some(f=>f.lerp_mode==='catmullrom'))continue;
    for(const f of frames){
     const values=Array.isArray(f)||typeof f!=='object'?[f]:[f.pre,f.post].filter(v=>v!==undefined);
     assert(values.length&&values.flat().every(Number.isFinite),name+' '+bone+'.'+axis);
    }
   }
  }
 }
}
const material=read('textures/entity/baizhan_fort.texture_set.json')['minecraft:texture_set'];
assert.equal(material.color,'baizhan_fort');
assert.deepEqual(material.metalness_emissive_roughness,[.58,0,.36].map(v=>Math.round(v*255)));
for(const id of ['halo','ripple','warning']){
 const {components}=read('particles/test_gun_stellar_'+id+'.particle.json').particle_effect;
 const billboard=components['minecraft:particle_appearance_billboard'];
 assert.equal(billboard.facing_camera_mode,'direction_z');
 assert.deepEqual(billboard.direction,{mode:'custom',custom_direction:[0,1,0]});
}
console.log('Camera cubic channels, dynamic offhand tracks, MER bytes and stellar ring directions passed.');
