import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {GUNS,getGunById} from '../test_guns_bp/scripts/data/guns.js';
const file=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const json=(f,pack='test_guns_rp')=>JSON.parse(file(pack+'/'+f+'.json'));
const actions=json('animations/hx_webley.animation').animations;
const steps=json('animation_controllers/hx.controller').animation_controllers['controller.animation.tg3d.hx'].states.active.animations;
const gates=Object.assign({},...steps);
for(const pack of ['test_guns_rp','../apocalypse_test_guns_pose_compatibility']){
 const d=json('entity/player.entity',pack)['minecraft:client_entity'].description;
 for(const [id,model] of [[10,'webley'],[12,'auto5'],[3,'m1887'],[51,'one_barrel'],[52,'martinihenry']]){
  const names=new Set();
  for(const suffix of ['','_arms']){
   const alias='hx'+id+suffix;
   const geo=json(alias==='hx52_arms'?'models/entity/sapi_echo_arms.geo':suffix?'models/entity/sapi_'+alias+'.geo':'models/entity/hx/'+alias+'.geo')['minecraft:geometry'][0];
   assert.equal(geo.description.identifier,d.geometry[alias]);
   for(const b of geo.bones)names.add(b.name);
  }
  const clips=json('animations/hx_'+model+'.animation').animations;
  for(const [k,clip] of Object.entries(clips))if(!k.endsWith('.third')){
   for(const b in clip.bones)assert(names.has(b),b);
  }
  for(const empty of [false,true])for(const slot of [0,id])for(const kind of [1,2,5,0]){
   for(const variant of ['inspect','inspect_empty']){
    const alias='hx'+id+'_'+variant;
    const active=Function('v','return '+gates[alias])({hx_slot:slot,hx_act:kind,hx_empty:empty});
    assert.equal(active,slot===id&&kind===5&&empty===variant.endsWith('empty'));
    const track=clips[d.animations[alias]];
    assert(track.anim_time_update.includes('tg3d_progress'));
    for(const hand of ['left','right'])assert(track.bones['hx'+id+'_'+hand+'hand']);
   }
  }
 }
}
for(const clip of Object.values(actions))if(clip.bones.hx10_lefthand){
 assert.deepEqual(clip.bones.hx10_lefthand.scale,[1,1.5,1]);
 assert.equal(clip.bones.hx10_lefthand_pos?.scale??1,1);
}
console.log('Live inspection and skin tracks checked on both player layers.');
