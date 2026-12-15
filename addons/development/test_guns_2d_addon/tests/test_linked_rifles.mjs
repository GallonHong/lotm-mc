import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>JSON.parse(readFileSync(new URL('../test_guns_rp/'+path,import.meta.url),'utf8'));
const rigs=read('models/entity/linked_rifles.geo.json')['minecraft:geometry'];
const clips=read('animations/linked_rifles.animation.json').animations;
const rc=read('render_controllers/linked_rifles.render_controllers.json').render_controllers;
for(const [id,name] of [[27,'scarh_stripper'],[31,'ump45']]){
 const key='link'+id;
 const arms=rigs.find(x=>x.description.identifier==='geometry.tg3d.'+key+'_arms');
 const body=read('models/entity/mx/'+(id===27?'scar':'ump')+'_fp.geo.json')['minecraft:geometry'][0];
 for(const rig of [body,arms]){
  const names=new Set(rig.bones.map(b=>b.name));
  assert.equal(names.size,rig.bones.length);
  for(const b of rig.bones)if(b.parent)assert(names.has(b.parent),b.name);
 }
 for(const [weapon,skin] of [['root','skin_root'],['weapon','skin_pose']]){
  const track=clips['animation.tg3d.'+key+'_carry'].bones;
  assert.deepEqual(track[key+'_'+weapon],track[key+'_'+skin]);
  assert.deepEqual(body.bones.find(b=>b.name===key+'_'+weapon).pivot,arms.bones.find(b=>b.name===key+'_'+skin).pivot);
 }
 const all=new Set([...body.bones,...arms.bones].map(b=>b.name));
 for(const [n,clip] of Object.entries(clips))if(n.includes(key))
  for(const bone of Object.keys(clip.bones??{}))assert(all.has(bone),bone);
 const reload=clips['animation.tg3d.'+key+'_reload'].bones;
 const left=reload[key+'_support_hand'].position,mag=reload[key+'_magazine'].position;
 for(const time of ['0.20','0.38','0.55','0.73','0.8']){
  for(let i=0;i<3;i++)assert(Math.abs(left[time][i]-mag[time][i]-left['0.20'][i])<.0001);
 }
 assert.deepEqual(left['1.0'],[0,0,0]);
 assert.equal(rc['controller.render.tg3d.'+key+'_arms'].textures[0],'Texture.default');
 const attach=read('attachables/'+name+'.json')['minecraft:attachable'].description;
 assert.match(attach.render_controllers[0]['controller.render.tg3d.original'],/!c.is_first_person.*linked_gun/);
 for(const path of ['entity/player.entity.json','../../apocalypse_test_guns_pose_compatibility/entity/player.entity.json']){
  const p=read(path)['minecraft:client_entity'].description;
  const gates=Object.assign({},...p.render_controllers);
  assert.equal(gates['controller.render.tg3d.'+key],gates['controller.render.tg3d.'+key+'_arms']);
  assert.equal(gates['controller.render.tg3d.'+key],(Number(id) === 27 ? '(v.linked_gun == 27) && !v.sc27_action' : '!v.rx_slot && (v.linked_gun == '+id+')'));
  assert(gates['controller.render.tg3d.player_hands'].includes('!v.linked_gun'));
  assert(p.scripts.pre_animation.some(l=>l.startsWith('v.carry_id = ')&&l.includes('test_gun:'+name)));
  assert(p.particle_effects.tg3d_native_muzzle);
 }
}
const driver=read('animation_controllers/player.animation_controllers.json').animation_controllers['controller.animation.tg3d.carry_driver'];
assert.equal(driver.states.held.animations.length,12);
const player=read('entity/player.entity.json')['minecraft:client_entity'].description;
const scripts=player.scripts;
assert.equal(player.animations.carry_driver,'controller.animation.tg3d.carry_driver');
assert(scripts.animate.some(x=>x.carry_driver));
assert(scripts.animate.length<256);
const step=Function('v','q','math',scripts.pre_animation.filter(l=>/^v\.(carry_|bz_(fp |draw_clock |action )|linked_)/.test(l)).join('\n'));
const v={carry_at:0,carry_id:0,tg3d_camera_supported:1,tg3d_has_entity:1,is_first_person:1,tg3d_gun:0,tg3d_kind:0,tg3d_native_aim:0,tg3d_hand_run:0};
let held;
const q={life_time:10,delta_time:0,is_item_name_any:(_s,_i,id)=>id===held};
const math={max:Math.max,min:Math.min,hermite_blend:x=>x*x*(3-2*x)};
for(const [id,item] of [[27,'scarh_stripper'],[31,'ump45'],[26,'baizhan']]){
 held='test_gun:'+item;
 step(v,q,math);
 assert.equal(v.carry_id,id);
 assert.equal(id===26?v.bz_draw_clock:v.linked_draw,1);
 for(let frame=1;frame<=45;frame++){
  q.life_time+=1/60;
  v.is_paperdoll=1;v.is_first_person=0;step(v,q,math);
  assert.equal(v.linked_gun,0);
  v.is_first_person=1;v.is_paperdoll=0;step(v,q,math);
 }
 assert.equal(id===26?v.bz_draw_clock:v.linked_draw,1);
 assert.equal(v.linked_lift,0);
 assert.equal(v.linked_gun,id===26?0:id);
}
console.log('Two player packs, linked rigs, skin visibility and magazine tracking passed');
