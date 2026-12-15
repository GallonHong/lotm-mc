import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>JSON.parse(readFileSync(new URL('../test_guns_rp/'+f+'.json',import.meta.url),'utf8'));
const player=read('entity/player.entity')['minecraft:client_entity'].description;
const gates=Object.assign({},...player.render_controllers);
const geo=read('models/entity/mx/rx.geo')['minecraft:geometry'];
const sound=read('sounds/sound_definitions').sound_definitions;
const clips=read('animations/rx.animation').animations;
const drivers=Object.assign({},...read('animation_controllers/hx.controller').animation_controllers['controller.animation.tg3d.hx'].states.active.animations);
for (const id of [13,14,31]){
 const prefix='rx'+id+'_';
 const bones=new Set();
 for(const model of geo.filter(x=>x.description.identifier.startsWith('geometry.tg3d.'+prefix))){
  const names=new Set(model.bones.map(b=>b.name));
  for(const bone of model.bones){assert(!bone.parent||names.has(bone.parent));bones.add(bone.name);}
 }
 for(const layer of ['arms','weapon'])assert.equal(gates['controller.render.tg3d.'+prefix+layer],'v.rx_slot == '+id);
 for(const [kind,empty,name] of [[0,false,'static_idle'],[1,false,'shoot'],[2,false,'reload_tactical'],[2,true,'reload_empty'],[5,false,'inspect'],[5,true,'inspect_empty']]){
  const active=Object.entries(drivers).filter(([k,q])=>k.startsWith(prefix)&&Function('v','q','return '+q)({rx_slot:id,rx_act:kind,rx_empty:empty},{is_sprinting:false})).map(([k])=>k);
  assert.deepEqual(active,[prefix+'space',prefix+name]);
  const clip=clips[player.animations[prefix+name]];
  for(const key of Object.keys(clip.bones))assert(bones.has(key),key);
  for(const arm of ['lefthand','righthand'])assert(clip.bones[prefix+arm]);
  if(kind===2||kind===5)for(const cue of Object.values(clip.sound_effects))assert(sound[player.sound_effects[cue.effect]]);
 }
}
for(const tag of ['rx','ar7','scar_action','ea_baizhan','hx_auto5','hx_m1887','hx_webley','hx_one_barrel','hx_martinihenry']){
 for(const [name,clip] of Object.entries(read('animations/'+tag+'.animation').animations)){
  if(!/reload|inspect/.test(name))continue;
  for(const [bone,track] of Object.entries(clip.bones)){
   if(!bone.endsWith('hand'))continue;
   for(const k of ['rotation','position']){
    const t=track[k];if(!t||Array.isArray(t))continue;
    assert(Math.max(...Object.keys(t).map(Number))>=clip.animation_length,name+' '+bone);
   }
  }
 }
}
console.log('RPK, UMP45, M79 controller, audio, bones and hand end keys passed');

for (const slot of [51,52]) for(const empty of [true,false]) {
 const enabled=Function('v','return '+drivers['hx'+slot+'_reload_empty']);
 assert(enabled({hx_slot:slot,hx_act:2,hx_empty:empty}));
}

for (const side of ['lefthand','righthand']){
 const bone='rx13_'+side;
 assert.deepEqual(clips['animation.tg3d.rx13_shoot'].bones[bone],clips['animation.tg3d.rx13_static_idle'].bones[bone]);
}
const m79=read('attachables/m79')['minecraft:attachable'].description;
assert.equal(m79.render_controllers[0]['controller.render.tg3d.original'],'!context.is_first_person');
assert(!m79.scripts.animate.some(a=>a.view_reload||a.hold_first||a.view_pose));
const rc=read('render_controllers/rx.render_controllers').render_controllers;
assert.equal(rc['controller.render.tg3d.rx31_weapon'].textures[0],'Texture.rx31_csg');
assert.notEqual(player.textures.rx31_csg,player.textures.link31);

const heat=read('attachables/flamethrower')['minecraft:attachable'].description;
const gate=heat.render_controllers[0]['controller.render.tg3d.original'];
const original=Function('context','v','return '+gate);
assert(!heat.scripts.animate.some(a=>a.view_reload));
assert(gates['controller.render.tg3d.heat30']==='v.heat_action > 0');
for(const first of [false,true])for(const kind of [0,1,2,5]){
 const originalShown=original({is_first_person:first},{tg3d_owner_gun:30,tg3d_owner_kind:kind});
 const animated=first && [2,5].includes(kind);
 assert.equal(Number(originalShown)+Number(animated),1);
}
console.log('Heat model gates: exactly one visible for idle, fire, reload and inspect in either perspective.');
