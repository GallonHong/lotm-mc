import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUNS} from '../test_guns_bp/scripts/data/guns.js';
const read=f=>JSON.parse(readFileSync(new URL('../test_guns_rp/'+f,import.meta.url)));
const desc=read('entity/player.entity.json')['minecraft:client_entity'].description;
const vars=desc.scripts.pre_animation.filter(x=>/^(v\.ob_|v\.cyber_held =|variable\.tg3d_trio_held =|v\.trio_action =)/.test(x))
 .map(x=>x.replaceAll('variable.','v.').replaceAll('query.','q.'));
const math={sin:x=>Math.sin(x*Math.PI/180),cos:x=>Math.cos(x*Math.PI/180),lerp:(a,b,x)=>a+(b-a)*x,hermite_blend:x=>x*x*(3-2*x),clamp:(x,l,h)=>Math.min(h,Math.max(l,x)),min:Math.min,max:Math.max};
const run=new Function('v','q','math',vars.join('\n'));
const state=read('animation_controllers/player.animation_controllers.json').animation_controllers['controller.animation.tg3d.player.root'].states.third_person.animations;
const gates=Object.assign({},...state.filter(x=>typeof x==='object'));
const obs=read('animations/tg3d_observer.animation.json').animations;
const poses=['right','left'].map(s=>{
 const alias='observer_'+s,bone=obs[desc.animations[alias]].bones[s+'Arm'];
 return new Function('v','q','math','return ('+gates[alias]+') ? ['+[...bone.rotation,...bone.position].join(',')+'] : null;');
});
for(const [index,gun] of GUNS.entries()){
 const q={is_item_name_any:(_s,_n,...ids)=>ids.includes(gun.id),delta_time:1/60,modified_distance_moved:3};
 const v={tg3d_has_entity:true,tg3d_gun:gun.visualIndex??index+1,tg3d_tp_aim:0,is_holding_gun:1,tg3d_free_offhand:1,ob_ready:0,ob_run:0,is_holding_pistol:gun.type==='pistol'};
 const play=(kind,t=.4)=>{v.tg3d_kind=kind;v.tg3d_progress=t;run(v,q,math);return poses.map(f=>f(v,q,math))};
 const idle=play(0);assert(idle[0][0]>0);
 v.tg3d_tp_aim=1;const aim=play(0);assert.equal(aim[0][0],0);assert.equal(aim[0][1],0);
 const fire=play(1,.17);assert(fire[0][5]>.6,gun.id);assert.equal(fire[0][0],0);
 const reload=play(2);assert(reload[1][0]>30);
 const inspect=play(5,.33);assert(inspect[0][0]<0);assert(Math.abs(inspect[0][2])>15);
 for(const a of [idle,aim,fire,reload,inspect])assert(a.flat().every(Number.isFinite));
 v.tg3d_free_offhand=0;assert.equal(play(2)[1],null);
 q.is_sprinting=true;v.tg3d_tp_aim=0;for(let i=0;i<25;i++)play(0);assert(play(0)[0][0]>20);
 v.tg3d_gun=v.tg3d_gun%GUNS.length+1;play(2);assert.equal(v.ob_kind,0);
 v.is_first_person=1;assert.deepEqual(play(1),[null,null]);
}
const clips=read('animations/tg3d_response.animation.json').animations;
assert.equal(Object.keys(clips).length,64);
for(const [name,a] of Object.entries(clips)){
 assert(!name.includes('qbz95'));
 if(!a.bones.fakewaist)continue;
 assert(Object.values(desc.animations).includes(name));
 for(const track of Object.values(a.bones.fakewaist)){
  const t=Object.keys(track).map(Number).sort((x,y)=>x-y);
  assert.equal(t.at(-1),a.animation_length);
  for(const k of [0,a.animation_length])assert(track[k].every(x=>x===0));
 }
}
console.log(GUNS.length,'observer action paths and 64 first-person response clips passed.');
