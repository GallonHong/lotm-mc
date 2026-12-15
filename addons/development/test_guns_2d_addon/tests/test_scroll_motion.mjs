import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const json=n=>JSON.parse(readFileSync(new URL('../test_guns_rp/'+n+'.json',import.meta.url),'utf8'));
const tracks=json('animations/tg3d_ink_motion.animation').animations['animation.tg3d.scroll.ink_motion'].bones;
const math={sin:a=>Math.sin(a*Math.PI/180),mod:(a,b)=>a%b,max:Math.max,min:Math.min};
const compile=expr=>Function('q','math','v={trio_action:5}','return ('+expr+')');
for(const [name,t] of Object.entries(tracks)){
 assert(!['pa_wrapper','pa_root','pa_sight','pa_righthand','pa_lefthand','pa_magazine'].includes(name));
 for(const [channel,raw] of Object.entries(t))for(const expr of [raw].flat()){
  const run=compile(expr);
  for(let i=0;i<=720;i++){
   const value=run({life_time:i/60},math);
   assert(Number.isFinite(value),name);
   if(channel==='scale')assert(value>=-1e-5&&value<1.3,name);
  }
 }
}
for(const action of [0,1,2,3,4,5]){
 assert.equal(compile(tracks.ink_air.scale)({},math,{trio_action:action}),Number(action===5));
}
const tp=json('attachables/type19_scroll')['minecraft:attachable'].description.animations.tg_ink_motion;
assert.equal(tp,'animation.tg3d.scroll.ink_motion_tp');
assert.equal(json('animations/tg3d_ink_motion.animation').animations[tp].bones.ink_air.scale,1);
for(const suffix of ['','_tp']){
 const geo=n=>json('models/entity/tg3d_trio/'+n+'.geo')['minecraft:geometry'][0];
 const base=geo('scroll'+suffix),overlay=geo('scroll_drift'+suffix);
 const all=new Set([...base.bones,...overlay.bones].map(b=>b.name));
 for(const key of Object.keys(tracks))assert(all.has(key),key);
 assert.equal(overlay.bones.find(b=>b.name==='ink_heart_near').parent,'pa_bone6');
 assert.equal(overlay.bones.find(b=>b.name==='ink_heart_far').parent,'pa_bone21');
 const names=new Set(overlay.bones.map(b=>b.name));
 for(const b of overlay.bones)if(b.parent)assert(names.has(b.parent),b.name);
 assert(overlay.bones.reduce((sum,b)=>sum+(b.cubes?.length||0),0)<=100);
}
const player=json('entity/player.entity')['minecraft:client_entity'].description;
assert.deepEqual(player,json('../../apocalypse_test_guns_pose_compatibility/entity/player.entity')['minecraft:client_entity'].description);
const cond=player.render_controllers.find(x=>x['controller.render.tg3d.scroll_drift'])['controller.render.tg3d.scroll_drift'];
const visible=Function('v','return '+cond);
assert(visible({scroll_fp:true,trio_ads:0}));
assert(!visible({scroll_fp:true,trio_ads:1}));
assert(!visible({scroll_fp:false,trio_ads:0}));
console.log('Type19 ornament tracks, 12s sampling, both rigs, ADS and pose bindings passed.');
