import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GUNS } from '../test_guns_bp/scripts/data/guns.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
const json = path => JSON.parse(read(path));
const rp = 'test_guns_rp/';
const bp = 'test_guns_bp/';
const compat = '../apocalypse_test_guns_pose_compatibility/';
const poseFiles = ['gun_hold.animation.json', 'liegui_player_hands.animation.json'];
const properties = json(bp + 'entities/player.json')['minecraft:entity'].description.properties;
const phase = 'test_gun:ads_phase';
const ads = 'test_gun:ads_active';
for (const name of [phase, ads]) assert.equal(properties[name].client_sync, true, name);
const values = new Map(Object.entries(properties).map(([key, def]) => [key, def.default]));
const shooter = { id: 'remote-shooter', getProperty: k => values.get(k), setProperty: (k, v) => values.set(k, v) };
const visuals = read(bp + 'scripts/feature/gunVisuals.js')
 .replace("import { system, EasingType } from '@minecraft/server';", 'const system = { currentTick: 0 };')
 .replace("import { GUNS } from '../data/guns.js';", 'const GUNS = [];');
const { GunVisuals } = await import('data:text/javascript,' + encodeURIComponent(visuals));
const aimInput = new Function('held', 'player', 'return ' + read(bp + 'scripts/main.js').match(/const aimRequested = (.+);/)[1]);

// Compile only the arithmetic, query calls and boolean expressions used by the pose.
// The observer receives its own copy of the remote player's replicated state.
const compiled = new Map();
const math = { clamp: (x, lo, hi) => Math.min(hi, Math.max(lo, x)) };
function evaluate(expr, v, q, c = {}) {
 if (typeof expr !== 'string') return expr;
 if (!compiled.has(expr)) {
  const body = expr.replaceAll('query.', 'q.').replaceAll('variable.', 'v.').replaceAll('context.', 'c.');
  compiled.set(expr, new Function('v','q','c','math','return (' + body + ')'));
 }
 return compiled.get(expr)(v,q,c,math);
}
const inputs = new Set(['cyber_held','tg3d_has_entity','tg3d_ads_requested','tg3d_trio_held','is_holding_liegui',
 'is_holding_rifle','is_holding_pistol','is_holding_gun','tg3d_free_offhand','tg3d_ads_now','tg3d_ads_step','tg3d_ads_last_time','tg3d_ads_linear','tg3d_native_aim','tg3d_hand_aim','trio_action','tg3d_tp_aim','tg3d_tp_reload']);
const rootController = json(rp+'animation_controllers/player.animation_controllers.json').animation_controllers['controller.animation.tg3d.player.root'];
const holdAliases = ['gun_hold_tpp','liegui_hold_tpp','pistol_hold_tpp'];
const angleSamples = [[0,0], [-48,0], [52,0], [0,-37], [0,39], [28,-32]];
for (const pack of [rp, compat]) {
 const desc = json(pack+'entity/player.entity.json')['minecraft:client_entity'].description;
 const definitions = {};
 for (const file of poseFiles) {
  const override = readdirSync(join(root,pack,'animations')).includes(file);
  Object.assign(definitions, json((override ? pack : rp)+'animations/'+file).animations);
 }
 assert.equal(desc.animations.root,'controller.animation.tg3d.player.root');
 const bindings = desc.scripts.pre_animation.map(line => /^(?:v|variable)\.(\w+) = (.*);$/.exec(line))
  .filter(match => match && inputs.has(match[1]));
 let held = null, offhand = '';
 const q = {
  life_time:0, is_alive:true, is_in_ui:false, is_sneaking:false,
  is_item_name_any:(slot,index,...ids)=>slot==='slot.weapon.mainhand' && index===0 && ids.includes(held),
  get_equipped_item_name:slot=>slot==='off_hand'?offhand:(held?.split(':')[1] ?? ''),
  has_property:key=>values.has(key), property:key=>values.get(key),
 };
 const v = {is_first_person:0, tg3d_hand_kick:0, tg3d_hand_reload:0};
 const refresh = () => {for (const [,name,expr] of bindings) v[name]=evaluate(expr,v,q)};
 const state = rootController.states.third_person.animations;
 const conditions = Object.assign({},...state.filter(item=>typeof item==='object'));
 for (const gun of GUNS) {
  held = gun.id;
  const expected = gun.id==='test_gun:liegui'?'liegui_hold_tpp':gun.type==='pistol'?'pistol_hold_tpp':'gun_hold_tpp';
  for (const sneak of [false,true]) {
   shooter.isSneaking=q.is_sneaking=sneak;
   for (let i=0;i<13;i++) {
    GunVisuals.updateAim(shooter,aimInput(held,shooter),held);
    for (let frame=0;frame<3;frame++) {
     q.life_time += 1/60;
     refresh();
    }
   }
   assert.equal(values.get(ads),sneak);
   assert.equal(values.get(phase),sneak?12:0);
   for (offhand of ['','shield']) {
    refresh();
    assert.deepEqual(holdAliases.filter(name=>evaluate(conditions[name],v,q)),[expected],held+' '+pack);
    assert.equal(Boolean(evaluate(conditions.gun_support_tpp,v,q)), offhand==='');
    assert.equal(Boolean(evaluate(conditions['move.arms'],v,q)),false);
    assert.equal(Number(v.tg3d_tp_aim),sneak?1:0,held+' observer ADS '+pack);
    const hold=definitions[desc.animations[expected]];
    const support=definitions[desc.animations.gun_support_tpp];
    for (const [pitch,yaw] of angleSamples) {
     q.target_x_rotation=pitch; q.target_y_rotation=yaw;
     const rotation=hold.bones.rightArm.rotation.map(n=>evaluate(n,v,q));
     const reach=hold.bones.rightArm.position.map(n=>evaluate(n,v,q));
     assert.equal(reach.some(n=>Math.abs(n)>0.01),sneak,held+' ADS hand position');
     // Item-slot poses counter-rotate the arm by 85 degrees at level aim.
     assert.deepEqual(rotation,[pitch-85,yaw,0],held+' right arm '+pack);
     assert.equal(hold.bones.rightArm.relative_to.rotation,'entity');
     const left=support.bones.leftArm;
     assert.equal(left.relative_to.rotation,'entity');
     const neutral={...q,target_x_rotation:0,target_y_rotation:0};
     assert.equal(evaluate(left.rotation[0],v,q)-evaluate(left.rotation[0],v,neutral),pitch);
     assert.equal(evaluate(left.rotation[1],v,q)-evaluate(left.rotation[1],v,neutral),yaw);
    }
   }
  }
 }
 held=null; shooter.isSneaking=q.is_sneaking=true;
 GunVisuals.updateAim(shooter,aimInput(held,shooter),held);
 assert.equal(values.get(phase),0);
 refresh();
 assert.deepEqual(holdAliases.filter(name=>evaluate(conditions[name],v,q)),[]);
 assert.equal(Boolean(evaluate(conditions.gun_support_tpp,v,q)),false);
 assert.equal(Boolean(evaluate(conditions['move.arms'],v,q)),true);
}

const attachments = GUNS.map(gun => json(rp+'attachables/'+gun.id.split(':')[1]+'.json')['minecraft:attachable'].description);
const requiredGeometry = new Set(attachments.map(a=>a.geometry.default));
const geometryRoots = new Map();
for (const rel of readdirSync(join(root,rp,'models'), {recursive:true})) {
 if (!rel.endsWith('.geo.json')) continue;
 const source = read(rp+'models/'+rel);
 if (!source.includes('item_slot_to_bone_name')) continue;
 for (const geometry of JSON.parse(source)['minecraft:geometry'] ?? []) {
  const id = geometry.description.identifier;
  if (!requiredGeometry.has(id)) continue;
  const slot = geometry.bones.filter(b=>b.binding?.includes('item_slot_to_bone_name'));
  if(id==='geometry.tg3d.ea_python_finale_tp'){
   assert.equal(slot.length,2);
   assert.equal(slot[1].binding,"q.item_slot_to_bone_name('slot.weapon.offhand')");
   assert(slot[0].binding.includes('context.item_slot'));
  }else assert.equal(slot.length,1,id+' must use one hand slot');
  geometryRoots.set(id,slot[0].name);
 }
}
const attachAnimations = Object.assign({}, ...[
 ...['webley','auto5','m1887','m1897','arc_rifle','one_barrel','martinihenry'].map(x=>'hx_'+x+'.animation.json'),
 'ea_baizhan.animation.json','ea_python_finale.animation.json','ea_night_owl.animation.json',
 ...GUNS.filter(g=>g.cyberRig).map(g=>'cyber_'+g.id.slice(9)+'.animation.json'),
 'tg3d.animation.json','tg3d_cyber_grip.animation.json','tg3d_scroll.animation.json','tg3d_trio_ak47_commander.animation.json',
 'tg3d_trio_dualblade_saint.animation.json','tg3d_trio_kc17_creation.animation.json',
].map(file=>json(rp+'animations/'+file).animations));
for (const desc of attachments) {
 const slot = geometryRoots.get(desc.geometry.default);
 assert(slot,desc.identifier+' must bind the rendered gun to the hand slot');
 const alias = desc.animations.tp_hold ? 'tp_hold' : 'hold_third';
 const animation = attachAnimations[desc.animations[alias]];
 const hand = animation?.bones?.[slot];
 if(desc.identifier==='test_gun:malorian_3516'){
  assert.equal(desc.animations.fallback,'animation.tg3d.hold_third');
  assert.equal(desc.animations[alias],'animation.tg3d.silver_slot');
  assert.equal(slot,'root');
  const reference = attachAnimations[attachments.find(x=>x.identifier==='test_gun:qbz95').animations.hold_third].bones.root;
  assert.deepEqual(hand.rotation,reference.rotation);
  assert.deepEqual(hand.position,reference.position);
  assert.equal(hand.scale,1.05);
  assert.deepEqual(animation.bones.weapon.position,[0,-0.2,-0.7]);
  for(const folder of ['tg3d_cyber','night']){
   const parts=json(rp+'models/entity/'+folder+'/cyber_malorian_3516_tp.geo.json')['minecraft:geometry'][0].bones;
   assert.equal(parts[1].name,'weapon');assert.equal(parts[1].parent,slot);
   assert(parts.slice(2).every(b=>b.parent==='weapon'&&b.cubes?.length));
   assert(!parts.some(b=>b.rotation||b.name==='cy40_wrapper'||b.name==='cy40_root'));
  }
  for(const pack of [rp,compat]){
   const player=json(pack+'entity/player.entity.json')['minecraft:client_entity'].description;
   assert(!JSON.stringify(player.scripts.animate).match(/(silver|cyber)_grip_/));
   assert(!Object.keys(player.animations).some(k=>/^(silver|cyber)_grip_/.test(k)));
  }
 }else assert.deepEqual(hand?.rotation,[85,0,0],desc.identifier+' weapon axis correction at the actual hand slot');
 const condition = desc.scripts.animate.find(entry=>typeof entry==='object' && alias in entry)[alias];
 assert(evaluate(condition,{}, {}, {is_first_person:0}),desc.identifier);
 assert(!evaluate(condition,{}, {}, {is_first_person:1}),desc.identifier);
}

console.log('Remote pose checks passed for '+GUNS.length+' guns, both RP configurations, ADS, offhand, pitch/yaw and unequip.');
