import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=(path,pack='test_guns_rp')=>JSON.parse(readFileSync(new URL('../'+pack+'/'+path+'.json',import.meta.url)));
const [gun,skin,...layers]=read('models/entity/showcase/dbss_camera.geo')['minecraft:geometry'];
const fxBones=new Set(layers.flatMap(g=>g.bones.map(b=>b.name)));
const main=read('render_controllers/dbss_camera.render_controllers').render_controllers;
const fx=read('render_controllers/dbss_inspection_fx.render_controllers').render_controllers;
const ids=keys=>keys.map(k=>'controller.render.tg3d.bp24_'+k);
assert.deepEqual(Object.keys(main).sort(),ids(['arms','body']));
assert.deepEqual(Object.keys(fx).sort(),ids(['kindle','kindle_back','omens','reversal','sunshaft']));
const rc={...main,...fx};
const clips=read('animations/dbss_camera.animation').animations;
const locators=new Set(gun.bones.flatMap(b=>Object.keys(b.locators??{})));
const rite=clips['animation.tg3d.bp24.cinema'];
assert(!Object.keys(rite.bones).some(n=>/pyre_|shaft_|lick_/.test(n)));
assert.equal([...fxBones].filter(k=>k.startsWith('bp24_fire_')).length,15);
assert.deepEqual(clips['animation.tg3d.bp24.plant_fp'].bones.bp24_action_root.rotation['0.267'],[90,-7,0]);
// The hands leave the stage before the stock clears the frame. Their gates
// must not cut the floating model in half when entering or leaving inspection.
const visible=Object.assign({},...main['controller.render.tg3d.bp24_body'].part_visibility);
assert(!('bp24_pact_grip' in visible));
for(const k of ['bp24_wood_stock','bp24_stock_pad','bp24_pact_stock']){
 const show=Function('v','return '+visible[k]);
 for(const t of [0,.035,.083,.94,.951,.98,1]){
  assert(show({bp24_dbss_first:true,bp24_cinema:true,bp24_display:false,tg3d_progress:t}));
 }
 assert(!show({bp24_dbss_first:true,bp24_cinema:false,bp24_cast:false}));
}
assert(!Object.values(rite.particle_effects).flat().some(e=>e.effect==='bp24_wildfire'));
for(const [id,pass] of Object.entries(fx)){
 if(id.endsWith('omens')){
  assert.equal(pass.materials[0]['*'],'Material.bp24_jewel');
  for(const [name,count] of [['mark_',12],['pinion_',18],['dial_',2],['down_',8],['shard_',14]]){
   assert.equal([...fxBones].filter(n=>n.startsWith('bp24_jd_'+name)).length,count);
  }
  continue;
 }
 const rear=id.endsWith('kindle_back');
 assert.equal(pass.materials[0]['*'],rear?'Material.octo':'Material.render');
 const layer=layers.find(g=>g.description.identifier===pass.geometry.toLowerCase().replace('geometry.','geometry.tg3d.'));
 assert(layer,id);
 const cards=layer.bones.flatMap(b=>b.cubes??[]);
 assert.equal(cards.length,/sunshaft|reversal/.test(id)?1:15);
 for(const card of cards){
  assert.deepEqual(Object.keys(card.uv).sort(),['east','west']);
  assert(rear?card.origin[0]<-1.75:card.origin[0]>1.65);
 }
}
const coverage=Function('v','math','return '+fx['controller.render.tg3d.bp24_kindle'].color.a);
for(let i=0;i<150;i++){
 const alpha=coverage({tg3d_elapsed:i/20},Math);
 assert(alpha>.38 && alpha<.55);
}
const hands=Object.fromEntries(skin.bones.map(b=>[b.name,b]));
const body=new Set(gun.bones.map(b=>b.name));
// The old side glow rendered as an opaque red quad over the silver setting.
for(const [model,prefix] of [[gun,'bp24_'],[read('models/entity/showcase/dbss.geo')['minecraft:geometry'][0],'']]){
 assert(!model.bones.some(b=>b.name===prefix+'pact_bloom'));
 const ruby=model.bones.find(b=>b.name===prefix+'pact_ruby');
 assert(ruby?.cubes.length>0);
 assert(ruby.cubes.every(c=>Object.keys(c.uv).length===6));
}
assert.equal(skin.description.texture_width,64);
assert.equal(skin.description.texture_height,64);
for(const [name,x,y] of [['hand_right',40,16],['sleeve_right',40,32],['hand_left',32,48],['sleeve_left',48,48]]){
 const bone=hands['bp24_pact_'+name];
 assert(!body.has(bone.name));
 assert.deepEqual(bone.cubes[0].uv.north.uv,[x+4,y+4]);
 assert.equal(bone.cubes[0].size.length,3);
}
for(const b of skin.bones.filter(b=>!b.cubes)){
 const ref=gun.bones.find(n=>n.name===b.name);
 assert.deepEqual(ref.pivot,b.pivot);
 assert.equal(ref.parent,b.parent);
}
const observer='animation.tg3d.bp24.observer_veil';
assert.deepEqual(clips[observer].bones,{root:{scale:0.001}});
for(const [id,clip] of Object.entries(clips)){
 if(id===observer)continue;
 if(id==='animation.tg3d.bp24.kneel'){
  assert.deepEqual(Object.keys(clip.bones).sort(),['body','bp24_root','head','leftArm','leftLeg','rightArm','rightLeg']);
  continue;
 }
 for (const name in clip.bones)assert(body.has(name)||name in hands||fxBones.has(name),name);
}
const driver=read('animation_controllers/dbss_camera.animation_controllers').animation_controllers;
for(const set of [rc,read('render_controllers/dbss.render_controllers').render_controllers]){
 for(const [id,pass] of Object.entries(set)){
  if(!('part_visibility' in pass))continue;
  assert(Array.isArray(pass.part_visibility) && pass.part_visibility.length>0,id+' invalid part_visibility');
  for(const part of pass.part_visibility)assert(part && Object.keys(part).length===1,id);
  assert(!/\b(c|context)\./.test(JSON.stringify(pass.part_visibility)));
 }
}
for(const ghost of ['']){
 const arms=rc['controller.render.tg3d.bp24_arms'+ghost];
 assert.deepEqual(arms.textures,['Texture.default']);
 assert.equal(Object.assign({},...arms.part_visibility).bp24_pact_hand_left,'!v.bp24_display && v.tg3d_free_offhand');
 const mesh=rc['controller.render.tg3d.bp24_body'+ghost];
 if(ghost)assert.deepEqual(mesh.color,arms.color);
 else for(const pass of [mesh,arms])assert(pass.color.g.includes('v.bp24_dbss_demon'));
}
for(const pack of ['test_guns_rp','../apocalypse_test_guns_pose_compatibility']){
 const d=read('entity/player.entity',pack)['minecraft:client_entity'].description;
 for(const key of Object.keys(clips)) assert(Object.values(d.animations).includes(key));
 assert.equal(d.particle_effects.bp24_flash,'test_gun:dbss_corona');
 assert.equal(d.materials.render,'entity_alphablend');
 assert.equal(d.materials.octo,'entity_alphatest');
 assert.equal(d.textures.bp24_kindle_back,'textures/blocks/fire_1_dd');
 assert.equal(d.textures.bp24_kindle,'textures/blocks/fire_0_dd');
 for(const c of [rite,clips['animation.tg3d.bp24.judgement'],clips['animation.tg3d.bp24.plant_fp']]){
  for(const event of Object.values(c.particle_effects).flat()){
   assert(locators.has(event.locator),event.locator);
   assert(d.particle_effects[event.effect]?.startsWith('test_gun:dbss_cine_'));
  }
 }
 for(const k of ['pillar','ring','flare']){
  const p=read('particles/dbss_cine_'+k+'.particle').particle_effect.description;
  assert.equal(p.identifier,d.particle_effects['bp24_'+k]);
  assert.equal(p.basic_render_parameters.material,'particles_add');
  assert(p.basic_render_parameters.texture.startsWith('textures/particle/stellar_'));
 }
 const motion=driver[d.animations.bp24_driver].states.held.animations;
 const gates=Object.assign({},...motion,...d.scripts.animate.filter(e=>typeof e==='object'),...d.render_controllers);
 assert.equal(gates.bp24_driver,'v.bp24_on');
 const select=(k,v)=>Function('v','math','return ('+gates[k]+')')(v,{mod:(a,b)=>a%b});
 assert.equal(d.animations.bp24_veil,observer);
 const setup=Function('v','q',d.scripts.pre_animation.filter(s=>
  /^v\.bp24_(on|veil|owner_gun|owner_kind|valid|duration|reloading|dbss_rite|dbss_prey|dbss_self|dbss_inspecting|dbss_debt|dbss_full_inspect|cast|plant|cinema|display|finale) =/.test(s)).join('\n'));
 const third=Function('variable','v','return '+gates['controller.render.player.third_person']);
 // Switch perspectives mid-reload, cancel, inspect and change slot. Evaluate
 // the actual player conditions instead of substituting a precomputed gate.
 for(const rite of [0,1,3])for(const first of [true,false])for(const kind of [2,0,5])for(const held of [true,false]){
  const v={is_first_person:first,tg3d_has_entity:true,tg3d_camera_supported:true,tg3d_gun:24,tg3d_kind:kind};
  setup(v,{is_item_name_any:()=>held,has_property:()=>true,property:()=>rite,is_spectator:false});
  const reload=held && kind===2;
  assert.equal(!!select('bp24_veil',v),!first && reload);
  assert.equal(third(v,v),!first && !reload);
  for(const k of Object.keys(rc))assert.equal(!!select(k,v),first && held && /bp24_(body|arms)$/.test(k));
  assert.equal(!!select('bp24_dbss_pledge',v),first && reload && rite===0);
  assert.equal(!!select('bp24_dbss_receive',v),first && reload && rite!==0);
 }
 for(const first of [true,false])for(const [kind,duration,rite] of [[5,7.2,0],[5,8,0],[5,6,2],[6,1.5,0],[0,0,0]]){
  const v={is_first_person:first,tg3d_has_entity:true,tg3d_camera_supported:true,tg3d_gun:24,tg3d_kind:kind,tg3d_duration:duration,tg3d_progress:.55};
  setup(v,{is_item_name_any:()=>true,has_property:()=>true,property:()=>rite,is_spectator:false});
  assert.equal(!!select('bp24_cinema',v),first && kind===5 && duration===7.2);
  assert.equal(!!select('bp24_judgement',v),first && kind===5 && duration===8);
  assert.equal(!!select('controller.render.tg3d.bp24_omens',v),first && kind===5 && duration===8);
  assert.equal(!!select('bp24_dbss_inspect',v),first && kind===5 && duration===6);
  assert.equal(!!select('bp24_kneel',v),!first && kind===6);
  assert.equal(!!select('bp24_plant_fp',v),first && kind===6);
  assert.equal(!!select('bp24_brand',v),kind===6);
  assert.equal(!!select('controller.render.tg3d.bp24_body',v),first || kind===6);
 }
 for(const [progress,expected] of [[0,[]],[.42,['kindle','kindle_back']],[.76,['kindle','kindle_back','sunshaft']],[.85,['sunshaft']],[1,[]]]){
  const v={bp24_on:true,bp24_cinema:true,tg3d_progress:progress};
  assert.deepEqual(Object.keys(main).filter(k=>select(k,v)).sort(),ids(['arms','body']));
  assert.deepEqual(Object.keys(fx).filter(k=>select(k,v)).sort(),ids(expected));
 }
 for(const [t,white,red] of [[.32,false,false],[.5,true,false],[.62,true,true],[.68,false,true],[.79,false,false]]){
  const v={bp24_on:true,bp24_cinema:true,bp24_finale:true,tg3d_progress:t};
  assert.equal(!!select('controller.render.tg3d.bp24_sunshaft',v),white);
  assert.equal(!!select('controller.render.tg3d.bp24_reversal',v),red);
 }
 for(const on of [0,1])for(const reloading of [0,1]){
  const v={bp24_on:on,bp24_reloading:reloading,bp24_fire_pulse:1,bp24_shot:3};
  assert.equal(Object.keys(rc).filter(k=>select(k,v)).length,2*on);
  assert.equal(['bp24_tg3d_muzzle_direct','bp24_tg3d_muzzle_second'].filter(k=>select(k,v)).length,on);
 }
 assert(select('bp24_dbss_inspect',{bp24_on:1,bp24_dbss_inspecting:1}));
 assert(!select('bp24_dbss_inspect',{bp24_on:0,bp24_dbss_inspecting:1}));
}
console.log('DBSS player skin: shared pivots, arm and overlay UVs, reload perspective, observer veil, inspection, offhand and flash gates passed.');
