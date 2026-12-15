import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
const json = path => JSON.parse(read(path));
const visuals = read('test_guns_bp/scripts/feature/gunVisuals.js')
  .replace("import { system, EasingType } from '@minecraft/server';", 'const system = { currentTick: 0 };')
  .replace("import { GUNS } from '../data/guns.js';", 'const GUNS = [];');
const { GunVisuals } = await import('data:text/javascript,' + encodeURIComponent(visuals));
const properties = new Map([['test_gun:ads_phase', 0], ['test_gun:ads_active', false]]);
const player = { id: 'player', getProperty: k => properties.get(k), setProperty: (k, v) => properties.set(k, v) };
const phase = () => player.getProperty('test_gun:ads_phase');
// Holding the fire button while standing must not request the ADS pose.
const aimInput = read('test_guns_bp/scripts/main.js').match(/const aimRequested = (.+);/)[1];
const requestsAim = new Function('held', 'player', 'currentItemId', 'COMMANDER', 'ShootManager', 'return ' + aimInput);
const commander = 'test_gun:ak47_commander';
for (const firing of [false, true]) {
  for (const sneaking of [false, true]) {
    const shooter = { id: 'player', isSneaking: sneaking };
    const shooting = { playerShooting: new Map([[shooter.id, firing]]) };
    assert.equal(requestsAim(true, shooter, commander, commander, shooting), sneaking);
  }
}
const tick = (id, aim) => GunVisuals.updateAim(player, aim, id);
const guns = new Set([...read('test_guns_bp/scripts/data/guns.js').matchAll(/id:\s*['"](test_gun:\w+)['"]/g)].map(m => m[1]));
assert(guns.size > 30);
for (const id of guns) {
  for (let i = 0; i < 12; i++) tick(id, true);
  assert.equal(phase(), 12, id);
  tick(id, false);
  assert(phase() < 12);
  tick(id, true);
  assert.equal(phase(), 12);
  for (let i = 0; i < 12; i++) tick(id, false);
  assert.equal(phase(), 0);
}
tick('test_gun:vector', true);
tick(null, false);
assert.equal(phase(), 0);

const rp = 'test_guns_rp/';
const players = [rp, '../apocalypse_test_guns_pose_compatibility/']
  .map(pack => json(pack + 'entity/player.entity.json')['minecraft:client_entity'].description);
for (const d of players) {
  const scripts = d.scripts.pre_animation;
  const adsRequest = scripts.find(s => s.startsWith('v.tg3d_ads_requested ='));
  assert(adsRequest && !adsRequest.includes('is_using_item'), 'standing fire must use the hip pose');
  const phaseIndex = scripts.findIndex(x => x.startsWith('variable.tg3d_native_aim ='));
  assert(scripts[phaseIndex].includes('v.tg3d_ads_linear'));
  assert(scripts.some(x => x.includes('q.life_time') && x.startsWith('v.tg3d_ads_now =')));
  assert(!scripts.some(x => x.includes("q.property('test_gun:ads_phase')")));
  assert(scripts.indexOf('variable.tg3d_prism_ads = variable.tg3d_native_aim;') > phaseIndex);
  const native = scripts.find(x => x.startsWith('variable.tg3d_native_fp ='));
  const ids = new Set([...native.matchAll(/'test_gun:(\w+)'/g)].map(m => m[1]));
  for (const id of ids) {
    const a = json(rp + 'attachables/' + id + '.json')['minecraft:attachable'].description;
    if(['shotgun','m1014','m1897'].includes(id)){
     assert.equal(a.render_controllers[0]['controller.render.tg3d.original'],'!c.is_first_person || !(c.owning_entity -> v.tg3d_camera_supported)');
     assert(d.render_controllers.some(x=>x['controller.render.tg3d.hx'+(id==='shotgun'?3:id==='m1897'?4:12)]));
     continue;
    }
    assert.equal(a.render_controllers[0]['controller.render.tg3d.original'], '!v.tg3d_camera_owns_item', id);
    assert.deepEqual(a.scripts.animate.at(-1), { camera_hide_fallback: 'v.tg3d_camera_owns_item' });
    assert(a.scripts.pre_animation.some(x => x.startsWith('v.tg3d_camera_owns_item = c.is_first_person &&')));
  }
}
const clips = new Set();
for (const file of readdirSync(join(root, rp, 'animations')).filter(f => f.endsWith('.json'))) {
  for (const [id, clip] of Object.entries(json(rp + 'animations/' + file).animations ?? {})) {
    clips.add(id);
    for (const [name, bone] of Object.entries(clip.bones ?? {})) {
      const scale = bone.scale;
      if (!scale || Array.isArray(scale) || typeof scale !== 'object') continue;
      for (const [time, frame] of Object.entries(scale)) {
        assert(frame && typeof frame === 'object', id + ' ' + name + ' scale at ' + time);
      }
    }
    for (const events of Object.values(clip.particle_effects ?? {})) {
      for (const event of [events].flat()) assert.notEqual(event.bind_to_actor, true, id);
    }
    for (const bone of Object.values(clip.bones ?? {})) {
      for (const channel of Object.values(bone)) {
        if (!channel || typeof channel !== 'object' || Array.isArray(channel)) continue;
        for (const time of Object.keys(channel)) assert(!/^\.\d/.test(time), id + ' timestamp ' + time);
      }
    }
  }
}
for (const id of ['ak47_commander', 'kc17_creation', 'dualblade_saint']) {
  const a = json(rp + 'attachables/' + id + '.json')['minecraft:attachable'].description;
  for (const clip of Object.values(a.animations).filter(c => c.startsWith('animation.tg3d.'))) assert(clips.has(clip), clip);
}
console.log('ADS hold, release and reversal passed for ' + guns.size + ' guns. Camera bindings and legendary clips validated.');
