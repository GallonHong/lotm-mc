import {GUNS} from '../test_guns_bp/scripts/data/guns.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=process.argv[2] || fileURLToPath(new URL('../../',import.meta.url));
const rp=join(root,'test_guns_2d_addon/test_guns_rp');
const json=f=>JSON.parse(readFileSync(f,'utf8'));
const controls=Object.assign({},...['sg_rs1ma','tg3d_native','tg3d_native_mp5','rx','ar7','tg3d_player_hands'].map(x=>json(join(rp,'render_controllers',x+'.render_controllers.json')).render_controllers));
const items={ak47:'ak47',glock:'glock18',scarh:'m7',arx:'g36c',p90:'p90',rpk:'rpk',pkm:'mk48',m1014_ward:'m1014',mgl:'m32mgl',mp5k_relay:'mp5',mp7:'mp7',qbz95:'qbz95'};
const prefix='controller.render.tg3d.';
const evaluate=(text,v,q,c={})=>Function('variable','v','query','q','c','return ('+text.replaceAll('(c.owning_entity -> v.tg3d_camera_supported)','v.tg3d_camera_supported')+')')(v,v,q,q,c);
let checks=0;
for(const path of [rp,join(root,'apocalypse_test_guns_pose_compatibility')]){
 const d=json(join(path,'entity/player.entity.json'))['minecraft:client_entity'].description;
 const active=Object.assign({},...d.render_controllers.filter(x=>typeof x==='object'));
 for(const {id} of GUNS.concat([{id:'minecraft:stick'}]))for(const off of ['','test_gun:riot_shield','test_gun:flash_shield'])for(const fp of [true,false]){
  const v={tg3d_has_entity:true,is_first_person:fp,carry_fp:fp};
  const q={is_alive:true,is_spectator:false,is_item_name_any:(slot,i,...ids)=>ids.includes(slot==='slot.weapon.offhand'?off:id),get_equipped_item_name:i=>i===0?id.split(':')[1]:off};
  for(const key of ['variable.tg3d_trio_held','variable.is_holding_liegui','variable.is_holding_rifle','variable.is_holding_pistol','variable.is_holding_gun','variable.tg3d_two_hand_fp','variable.tg3d_free_offhand','variable.tg3d_shield_off','v.hx_slot']){
   evaluate(d.scripts.pre_animation.find(t=>t.startsWith(key+' =')).slice(0,-1),v,q);
  }
  const both=fp&&id!=='minecraft:stick';
  assert.equal(!!v.tg3d_two_hand_fp,both,id);
  assert.equal(!!v.tg3d_free_offhand,both||!off,id);
  if(off){
   const shield=json(join(rp,'attachables',off.split(':')[1]+'.json'))['minecraft:attachable'].description;
   const gate=Object.values(shield.render_controllers[0])[0].replace('c.owning_entity -> ','');
   assert.equal(!!evaluate(gate,v,q,{is_first_person:fp,item_slot:'off_hand'}),!both);
  }
  if(id==='test_gun:echo_single'){
   assert.equal(v.hx_slot,fp?52:0);
   assert.equal(!!evaluate(active[prefix+'hx52_arms'],v,q),fp);
   assert.equal(d.geometry.hx52_arms,'geometry.sapi.echo_arms');
  }
 }
 for(const [id,name] of Object.entries(items)){
  const a=json(join(rp,'attachables',id+'.json'))['minecraft:attachable'].description;
  const gate=a.scripts.pre_animation.find(s=>s.startsWith('v.tg3d_camera_owns_item ='));
  assert(!gate.includes('off_hand'));
  const owner=gate.split(' = ')[1].slice(0,-1);
  const onHand=Object.values(a.render_controllers[0])[0];
  for(const mode of ['world','pvp'])for(const off of ['','minecraft:shield','test_gun:flash_shield','test_gun:riot_shield','minecraft:totem_of_undying'])
  for(const kind of [0,1,2,5])for(const view of ['fp','tp','vr','spectator']){
   const v={tg3d_has_entity:true,is_first_person:view!=='tp',is_using_vr:view==='vr',tg3d_camera_supported:view!=='vr',tg3d_gun:id==='scarh'?7:id==='rpk'?13:0,tg3d_kind:kind,is_holding_gun:true,carry_fp:view==='fp',tg3d_free_offhand:!off};
   const q={is_spectator:view==='spectator',is_item_name_any:(slot,i,...ids)=>ids.includes(slot==='slot.weapon.offhand'?off:'test_gun:'+id),get_equipped_item_name:()=>off,has_tag:t=>mode==='pvp'&&t==='pvp:participant'};
   for(const key of ['variable.tg3d_two_hand_fp','variable.tg3d_free_offhand','variable.tg3d_shield_off','variable.tg3d_native_fp','v.ar7_action','v.rx_slot']){
    const text=d.scripts.pre_animation.find(t=>t.startsWith(key+' ='));
    evaluate(text.slice(0,-1),v,q);
   }
   const c={is_first_person:v.is_first_person};
   v.tg3d_camera_owns_item=evaluate(owner,v,q,c);
   const visible=k=>!!evaluate(active[prefix+k],v,q,c);
   const body=id==='m1014_ward'?'sg_rs1ma':'native.'+name+'.weapon';
   const models=+visible(body)+(id==='scarh'?+visible('ar7_gun'):id==='rpk'?+visible('rx13_weapon'):0);
   assert.equal(models,Number(view==='fp'),id+' '+view);
   assert.equal(!!evaluate(onHand,v,q,c),view==='tp'||view==='vr',id+' fallback');
   if(view==='fp'){
    if(id==='m1014_ward')assert(!visible('native.m1014.arms'));
    const arms=id==='m1014_ward'?'sg_rs1ma_arms':v.ar7_action?'ar7_arms':v.rx_slot===13?'rx13_arms':'native.'+name+'.arms';
    const generic=visible('player_hands');
    assert.equal(generic,id==='qbz95'||(id==='scarh'&&!v.ar7_action));
    if(!generic){
     assert(visible(arms));
     const parts=Object.assign({},...controls[prefix+arms].part_visibility);
     const bone=v.ar7_action?'ar7_lefthand_pos':v.rx_slot===13?'rx13_lefthand_pos':name+'larm';
     assert.equal(!!evaluate(parts[bone],v,q),true);
    }
    assert(!visible('shield_arm'));assert(!v.tg3d_shield_off);
   }else assert(!visible('shield_arm'));
   checks++;
  }
 }
}
console.log(checks+' view, item, action and hand combinations passed');
