import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const rp = resolve(root, 'test_guns_rp');
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const player = (path) => read(path)['minecraft:client_entity'].description;
const players = [
  player(resolve(rp, 'entity/player.entity.json')),
  player(resolve(root, '../apocalypse_test_guns_pose_compatibility/entity/player.entity.json')),
];
const donors = {
  bizon: 'tmp', usas12: 'aa12', arx: 'g36c', m82: 'gm6lynx',
  mgl: 'm32mgl', svd: 'mk14ebr', pkm: 'mk48', rpk: 'rpk',
};

// A fallback may omit hidden attachments. Every visible cube must still sample
// the same atlas faces as a cube in the replacement first-person model.
function faces(cube) {
  if (Array.isArray(cube.uv)) return JSON.stringify(cube.uv);
  return JSON.stringify(Object.keys(cube.uv).sort().map(side => {
    const face = cube.uv[side];
    return [side, face.uv, face.uv_size, face.uv_rotation ?? 0];
  }));
}
function cubes(geometry) {
  return geometry.bones.flatMap(bone => bone.cubes ?? []);
}

for (const [item, donor] of Object.entries(donors)) {
  const held = read(resolve(rp, 'attachables', item + '.json'))['minecraft:attachable'].description;
  const mesh = (kind) => read(item==='rpk' ? resolve(rp,'models/entity/mx',kind==='weapon'?'rpk_fp.geo.json':'rpk.geo.json') : resolve(rp, 'models/entity/tg3d_native', donor + '.' + kind + '.geo.json'))['minecraft:geometry'][0];
  const full = mesh('weapon');
  const fallback = mesh('lod');
  assert.equal(held.geometry.default, fallback.description.identifier, item + ' fallback mesh');
  for (const description of players) {
    assert.equal(description.geometry['tg3d_native_' + donor + '_weapon'], full.description.identifier);
    assert.equal(description.textures['tg3d_native_' + donor], held.textures.default, item + ' atlas');
    const key = 'controller.render.tg3d.native.' + donor + '.weapon';
    assert(description.render_controllers.some(entry => entry[key]?.includes("'" + held.identifier + "'")), item + ' camera route');
  }
  const available = new Map();
  for (const cube of cubes(full)) {
    const face = faces(cube);
    available.set(face, (available.get(face) ?? 0) + 1);
  }
  const visible = cubes(fallback);
  assert(visible.length > 0, item + ' empty fallback');
  for (const cube of visible) {
    const face = faces(cube);
    assert(available.get(face) > 0, item + ' fallback cube missing from replacement atlas');
    available.set(face, available.get(face) - 1);
  }
}
console.log('Replacement camera and fallback models match for all eight repaired weapons.');
