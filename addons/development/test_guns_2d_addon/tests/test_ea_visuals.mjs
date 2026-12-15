import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read = file => readFileSync(new URL('../test_guns_rp/'+file,import.meta.url));
const json = file => JSON.parse(read(file));
const player = json('entity/player.entity.json')['minecraft:client_entity'].description;
assert.deepEqual(player, json('../../apocalypse_test_guns_pose_compatibility/entity/player.entity.json')['minecraft:client_entity'].description);
const render = json('render_controllers/ea.render_controllers.json').render_controllers;
const controller = json('animation_controllers/ea.animation_controllers.json').animation_controllers[player.animations.ea_driver];
const clips = controller.states.active.animations;
assert(player.scripts.animate.length < 256);
for (const rc of ['controller.render.player.first_person','controller.render.tg3d.player_hands']) {
  assert.match(player.render_controllers.find(x=>x[rc])[rc],/!v\.ea_slot/);
}
for (const [i,id] of [[7,'python_finale'],[8,'baizhan'],[9,'night_owl']]) {
  const get = suffix => json('models/entity/ea/ea_'+id+suffix+'.geo.json')['minecraft:geometry'][0];
  const weapon = get(''), skin = get('_arms'), third = get('_tp');
  const names = new Set([...weapon.bones,...skin.bones].map(b=>b.name));
  const handCubes = skin.bones.filter(b=>b.cubes?.length);
  assert.equal(handCubes.length,2);
  assert.equal(skin.description.texture_width,64);
  assert.equal(skin.description.texture_height,64);
  assert(!weapon.bones.some(b=>b.name.endsWith('hand_pos') && b.cubes?.length));
  for (const geo of [weapon,skin,third]) {
    const bones = new Map(geo.bones.map(b=>[b.name,b]));
    assert.equal(bones.size,geo.bones.length);
    for (const bone of geo.bones) if (bone.parent) assert(bones.has(bone.parent));
    const key = geo.description.identifier.split('.').at(-1);
    const rc = 'controller.render.tg3d.'+key;
    assert(render[rc]);
    if(geo!==third) {
      assert.equal(player.geometry[key],geo.description.identifier);
      assert(player.render_controllers.find(x=>x[rc])[rc].includes('v.ea_slot == '+i));
    }
  }
  for (const bone of skin.bones) {
    const same = weapon.bones.find(b=>b.name===bone.name);
    if(same) {
      assert.deepEqual(same.pivot,bone.pivot);
      assert.equal(same.parent,bone.parent);
    }
  }
  const animations=json('animations/ea_'+id+'.animation.json').animations;
  for (const entry of clips) {
    const [key] = Object.keys(entry);
    if(!key.startsWith('ea'+i+'_'))continue;
    const anim = animations[player.animations[key]];
    assert(anim,key);
    for(const bone of Object.keys(anim.bones))assert(names.has(bone),bone);
  }
  const clip = key=>animations[player.animations['ea'+i+'_'+key]];
  for (const action of ['space','hold','draw','stride'])assert(clip(action));
  if(i===7){
    assert(clip('shoot_left_1').bones.ea7_lag);
    assert(clip('shoot_right_1').bones.ea7_rag);
    assert(clip('reload_all').bones.ea7_rgun_mag && clip('reload_all').bones.ea7_lgun_mag);
    assert.equal(third.bones.filter(b=>b.binding).length,2);
  }else if(i===8){
    assert(clip('shoot_upper').bones.ea8_root && clip('shoot_lower').bones.ea8_root);
    assert(clip('reload').bones.ea8_righthand && clip('inspect').bones.ea8_lefthand);
  }else{
    assert.match(clip('pull_in').anim_time_update,/v\.tg3d_elapsed\/0\.85/);
    assert(clip('pull_in').bones.ea9_arrow && clip('shoot').bones.ea9_arrow);
    assert.match(clip('inspect').anim_time_update,/v\.tg3d_progress/);
  }
  assert(read('textures/items/ea_'+id+'.png').length>64);
}
const sounds=json('sounds/sound_definitions.json').sound_definitions;
for(const cue of ['pull','draw','bolt_collapse','bolt_move','shoot']){
  for(const path of sounds['test_gun.night_owl.'+cue].sounds)assert.equal(read(path+'.ogg').toString('ascii',0,4),'OggS');
}
console.log('Dual pistols, twin rig, bow animation clocks, skin layers, arm hierarchy, audio and RP bridge passed.');
