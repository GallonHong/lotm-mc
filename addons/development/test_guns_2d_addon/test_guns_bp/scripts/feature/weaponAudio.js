// Sound follows successful shots. No timers, repeating gunfire samples or cooldown writes.
// M7 and SCAR-H share a sample set but not timing, tuning or burst state.
const profiles = new Map([
 ['test_gun:ak47',           { key:'ak47',           pitch:0.98, variation:.018, body:1.14, tail:.63 }],
 ['test_gun:scarh',          { key:'scarh',          pitch:1.03, variation:.012, body:1.19, tail:.60 }],
 ['test_gun:scarh_stripper', { key:'scarh',          pitch:0.94, variation:.016, body:1.16, tail:.70 }],
 ['test_gun:p90',            { key:'p90',            pitch:1.02, variation:.026, body:.91,  tail:.56 }],
 ['test_gun:ak47_commander', { key:'ak47_commander', pitch:1.00, variation:.012, body:1.16, tail:.94 }],
 ['test_gun:m134',           { key:'m134',           pitch:1.00, variation:.009, body:.86,  tail:.72 }]
]);
const bursts = new Map();
const accents = [0, -.65, .42, -.18, .91, -.86, .15, .56, -.4, .73, -.12];

function emit(player, profile, part, volume, pitch) {
 player.dimension.playSound('test_gun.feel_' + profile.key + '_' + part, player.location, {volume, pitch});
}

export function finishWeaponAudio(player, audible = true) {
 const id = typeof player === 'string' ? player : player.id;
 const burst = bursts.get(id);
 if (!burst) return;
 bursts.delete(id);
 // One tap already has its own natural decay. Never play an extra shot on release.
 if (!audible || typeof player === 'string' || burst.count < 2) return;
 const p = burst.profile;
 try { emit(player, p, 'end', p.tail, p.pitch); } catch {}
}

export function playWeaponAudio(player, gun, tick) {
 const profile = profiles.get(gun.id);
 if (!profile) return false;
 let burst = bursts.get(player.id);
 if (!burst || burst.id !== gun.id || tick - burst.last > gun.fireRate + 3) {
  burst = {id:gun.id, profile, count:0, last:tick};
  bursts.set(player.id, burst);
 }
 burst.last = tick;
 const i = burst.count++;
 const pitch = profile.pitch + accents[i % accents.length] * profile.variation;
 try {
  emit(player, profile, i === 0 ? 'start' : 'body', i === 0 ? 1.10 : profile.body, pitch);
 } catch {
  bursts.delete(player.id);
  return false;
 }
 // Only the motor layer spans several ticks. It contains no further shots.
 if (profile.key === 'm134' && i % 6 === 0) {
  try { emit(player, profile, 'spin', .48, 1); } catch {}
 }
 return true;
}
