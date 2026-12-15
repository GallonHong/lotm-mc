import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUNS} from '../test_guns_bp/scripts/data/guns.js';
const read=name=>JSON.parse(readFileSync(new URL('../test_guns_rp/'+name+'.json',import.meta.url),'utf8'));
const clips=read('animations/tg3d_stride.animation').animations;
const p=read('entity/player.entity')['minecraft:client_entity'].description;
const prefix='animation.tg3d.stride.';
for(const [id,v] of Object.entries(clips)){
 assert.equal(v.animation_length,.8);
 assert.equal(v.loop,true);
 for(const b of Object.values(v.bones)) for(const frames of Object.values(b)){
  if(!frames['0.0'])continue;
  assert.deepEqual(frames['0.0'],frames['0.8'],id);
  assert.ok(Object.values(frames).every(x=>x.post.every(Number.isFinite)));
 }
}
const covered=[];
// Check the actual player override as well as the base first-person rig.
const override=JSON.parse(readFileSync(new URL('../../apocalypse_test_guns_pose_compatibility/entity/player.entity.json',import.meta.url),'utf8'))['minecraft:client_entity'].description;
for(const rig of [p,override]){
 const gate=rig.scripts.pre_animation.find(line=>line.startsWith('v.trio_run ='));
 assert.match(gate,/tg3d_trio_held == 39 \|\| q.life_time - v.tg3d_trio_equipped_at >= 0\.38/);
 const draw=Function('v','q',rig.scripts.pre_animation.find(s=>s.startsWith('v.scroll_draw ='))+'return !!v.scroll_draw;');
 const v={scroll_fp:true,tg3d_trio_prev:0,trio_action:0,tg3d_trio_equipped_at:0};
 const q={life_time:.01,is_sprinting:true};
 assert.equal(draw(v,q),false);
 v.tg3d_trio_prev=39;q.is_sprinting=false;
 assert.equal(draw(v,q),false);
 v.tg3d_trio_prev=0;
 assert.equal(draw(v,q),false); // Enter the held pose on the first frame.
 v.tg3d_trio_prev=39;q.life_time=.2;
 assert.equal(draw(v,q),false); // Enter the held pose on the first frame.
 q.is_sprinting=true;
 assert.equal(draw(v,q),false);
 q.is_sprinting=false;
 assert.equal(draw(v,q),false);
 v.tg3d_trio_prev=0;q.life_time=.8;
 assert.equal(draw(v,q),false);
 assert.match(gate,/v\.trio_ads < 0\.01/);
 assert(rig.scripts.animate.some(x=>x.tg_scroll_hold?.includes('!v.scroll_draw')));
}
for(const [name,pitch,drop] of [['scroll',3,.2],['ak47_commander',9,.85],['dualblade_saint',8,.7]]){
 const bone=Object.values(clips[prefix+name].bones)[0];
 for(const frame of Object.values(bone.rotation))assert(Math.abs(frame.post[0])<=pitch,name);
 for(const frame of Object.values(bone.position))assert(frame.post[1]>=-drop,name);
 if(name!=='scroll'){
  assert.deepEqual(clips[prefix+name+'_held'].bones.view_root,bone);
  const scripts=read('attachables/'+name)['minecraft:attachable'].description.scripts;
  assert(scripts.pre_animation.some(x=>x.startsWith('v.trio_run =')&&x.includes('v.art_item_age >= 0.38')));
 }
}
for(const g of GUNS){
 const name=g.id.slice(9);
 const a=read('attachables/'+name)['minecraft:attachable'].description;
 const refs=Object.values(a.animations).filter(x=>x.startsWith(prefix));
 if(['qbz95','vector'].includes(name)){assert.equal(refs.length,0);continue;}
 if(g.hxRig){
  const key='hx'+(g.visualIndex??GUNS.indexOf(g)+1)+'_stride';
  const steps=read('animation_controllers/hx.controller').animation_controllers['controller.animation.tg3d.hx'].states.active.animations;
  assert(steps.find(x=>x[key])[key].includes('q.is_sprinting'));
  for(const rig of [p,override])assert(rig.animations[key]);
  covered.push(name);continue;
 }
 if(g.cyberRig){
  const run='animation.tg3d.cyber_'+name+'.run';
  for(const rig of [p,override]){
   const key=Object.keys(rig.animations).find(k=>rig.animations[k]===run);
   assert(key && rig.scripts.animate.some(step=>step[key]),run);
  }
 } else if(name==='type19_scroll')assert.ok(clips[p.animations.tg_scroll_run]);
 else if(name==='dbss'){
  const shoulder=read('animations/dbss_shoulder.animation').animations[a.animations.stride_held];
  assert(shoulder.bones.weapon && shoulder.bones.pact_hand_left.scale<.01);
  const camera=read('animations/dbss_camera.animation').animations['animation.tg3d.bp24.stride_held'];
  assert.deepEqual(camera.bones.bp24_weapon,shoulder.bones.weapon);
  assert.deepEqual(camera.bones.bp24_pact_hand_left,shoulder.bones.pact_hand_left);
  for(const rig of [p,override])assert(rig.scripts.animate.some(x=>x.judge_shoulder_run));
 }
 else if(['python_finale','baizhan','night_owl'].includes(name)){
  const index={python_finale:7,baizhan:8,night_owl:9}[name];
  const key='ea'+index+'_stride';
  const steps=read('animation_controllers/ea.animation_controllers').animation_controllers['controller.animation.tg3d.ea'].states.active.animations;
  const gate=steps.find(x=>x[key])[key];
  assert(gate.includes('v.ea_slot == '+index)&&gate.includes('q.is_sprinting')&&gate.includes('!v.tg3d_ads_requested'));
  for(const rig of [p,override]){
   const clip=read('animations/ea_'+name+'.animation').animations[rig.animations[key]];
   assert(clip.loop && clip.bones['ea'+index+'_wrapper'].rotation.some(x=>String(x).includes('math.sin')));
  }
 }
 else if(name==='m79'){
  const tracks=read('animation_controllers/hx.controller').animation_controllers['controller.animation.tg3d.hx'].states.active.animations;
  assert(tracks.find(x=>x.rx14_stride).rx14_stride.includes('q.is_sprinting'));
  for(const rig of [p,override])assert(read('animations/rx.animation').animations[rig.animations.rx14_stride].bones.rx14_wrapper);
 }
 else assert.ok(refs.length && refs.every(x=>clips[x]),name);
 if(a.animations.stride_held){
  const gate=a.scripts.animate.find(x=>x.stride_held).stride_held;
  assert.match(gate,/is_first_person.*!v.tg3d_valid.*!v.tg3d_sneaking.*!v.tg3d_using/);
  if(a.animations.camera_hide_fallback)assert.ok(a.scripts.animate.at(-1).camera_hide_fallback);
 }
 covered.push(name);
}
assert.equal(covered.length,GUNS.length-2);
const gates=p.scripts.animate.filter(x=>Object.keys(x)[0].startsWith('stride_'));
for(const [key,ref] of Object.entries(p.animations))if(ref.startsWith(prefix))assert.ok(clips[ref],key);
for(const g of covered){
 const hip=p.scripts.animate.some(x=>/^tg3d_native_.*_hip$/.test(Object.keys(x)[0]) && String(Object.values(x)[0]).includes("'test_gun:"+g+"'"));
 if(hip&&g!=='usas12')assert.equal(gates.filter(x=>Object.values(x)[0].includes("'test_gun:"+g+"'")).length,1,g);
}
console.log('37 sprint routes, native gates, first-person fallback order and seamless loops passed.');
