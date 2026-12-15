import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const rp = new URL("../test_guns_rp/", import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, rp), "utf8"));
const player = read("entity/player.entity.json");
assert.deepEqual(player, read("../../apocalypse_test_guns_pose_compatibility/entity/player.entity.json"));
const { animations, scripts } = player["minecraft:client_entity"].description;
const clips = read("animations/tg3d_rifle_feel.animation.json").animations;
const original = { ...read("animations/tg3d_native.animation.json").animations,
  ...read("animations/tg3d_native_m7.animation.json").animations };
const bound = new Set();
const peaks = {};
for (const gun of ["ak47", "p90", "scarh", "scarh_stripper"]) {
  const desc = read("attachables/" + gun + ".json")["minecraft:attachable"].description;
  const view = desc.animations.view_recoil;
  assert.ok(clips[view].bones.weapon.rotation[2].includes("tg3d_pose_run"));
  assert.ok(desc.scripts.animate.some(a => a.view_recoil === "context.is_first_person && !variable.tg3d_reloading"));
  bound.add(view);
  if (gun === "scarh_stripper") continue;
  const model = gun === "scarh" ? "m7" : gun;
  const run = "tg3d_feel_" + model + "_run";
  const gate = scripts.animate.find(a => a[run])[run];
  for (const part of ["tg3d_native_fp", "'test_gun:" + gun + "'", "tg3d_hand_run", "1 - v.tg3d_native_aim"]) assert.ok(gate.includes(part));
  assert.ok(clips[animations[run]].loop);
  bound.add(animations[run]);
  for (const mode of ["hip", "aim"]) {
    for (const alt of ["", "_alternate"]) {
      const suffix = "fire_" + mode + alt;
      const alias = "tg3d_native_" + model + "_" + suffix;
      const clip = clips[animations[alias]];
      bound.add(animations[alias]);
      const source = original["animation.tg3d.native." + model + "." + suffix];
      assert.deepEqual(clip.particle_effects, source.particle_effects);
      assert.deepEqual(Object.keys(clip.bones).sort(), Object.keys(source.bones).sort());
      assert.equal(clip.anim_time_update, "variable.tg3d_progress");
      const bone = clip.bones[model === "m7" ? "weapon" : "fakewaist"];
      for (const track of [bone.rotation, bone.position]) {
        const frames = Object.values(track);
        assert.deepEqual(frames[0], [0, 0, 0]);
        assert.deepEqual(frames.at(-1), [0, 0, 0]);
        assert.ok(frames.flat().every(Number.isFinite));
      }
      const peak = Math.max(...Object.values(bone.position).map(v => v[2]));
      if (mode === "hip") peaks[gun] = peak;
      else {
        assert.ok(peak > 0 && peak < peaks[gun] * 0.4);
        assert.ok(Object.values(bone.position).every(([x, y]) => !x && !y));
      }
    }
  }
}
assert.deepEqual(bound, new Set(Object.keys(clips)));
assert.ok(peaks.ak47 > peaks.scarh && peaks.scarh > peaks.p90);
console.log("Four item views and three native rigs verified across both player resources.");
