import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const json=file=>JSON.parse(readFileSync(new URL('../test_guns_rp/'+file+'.json',import.meta.url)));
const gates=Object.assign({},...json('animation_controllers/hx.controller').animation_controllers['controller.animation.tg3d.hx'].states.active.animations);
for(const pack of ['entity/player.entity','../../apocalypse_test_guns_pose_compatibility/entity/player.entity']){
 const d=json(pack)['minecraft:client_entity'].description;
 const step=Function('v','q','math',d.scripts.pre_animation.filter(x=>x.startsWith('v.hx_')).join('\n'));
 let held, v={hx_slot:0,hx_since:0,hx_last:0}, q={life_time:100,is_item_name_any:(_,__,id)=>id===held,has_property:()=>true,property:()=>false};
 const frame=(fp,act=0)=>{v.carry_fp=fp;v.tg3d_kind=act;step(v,q,Math)};
 for(const [item,id] of [['shotgun',3],['m1014',12],['deagle',10],['scrap_single',51],['echo_single',52]]){
  held='test_gun:'+item;v.tg3d_gun=id;
  const a=json('attachables/'+item)['minecraft:attachable'].description;
  assert(a.materials.enchanted&&a.textures.enchanted);
  const gate=key=>Function('v','return '+gates['hx'+id+'_'+key])(v);
  frame(true);assert(gate('static_idle'));assert(!gate('draw'));
  for(let i=0;i<45;i++){q.life_time+=1/30;frame(false);frame(true);}
  assert(gate('static_idle'));assert(!gate('draw'));
  for(const phase of [1,2,5]){
   frame(true,phase);assert(!gate('static_idle'));
   frame(false);frame(true);assert(gate('static_idle'));assert(!gate('draw'));
  }
  held='';frame(true);assert.equal(v.hx_slot,0);
  held='test_gun:'+item;frame(true);frame(true,1);frame(false);frame(true);
  assert(gate('static_idle'));
 }
}
console.log('Five viewmodels passed alternating first person/UI, re-equip, fire, reload and inspect recovery in both player layers.');
