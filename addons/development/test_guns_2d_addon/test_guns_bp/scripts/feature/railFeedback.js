import { RAIL } from './utils/railRules.js';
import { getMuzzle } from './utils/muzzleUtils.js';
import { MolangVariableMap } from '@minecraft/server';

// Short, finite mechanical samples: cancel/release never leaves a looping sound.
// Feedback is cosmetic and each emitter is isolated from the damage state machine.
function particle(dimension, id, location, variables) {
 try { dimension.spawnParticle(id, location, variables); } catch {}
}
function blastVariables(radius) {
 try { const vars=new MolangVariableMap();vars.setFloat('variable.rail_radius',radius);return vars; } catch { return undefined; }
}
function sound(player, id, location, volume, pitch = 1) {
 try { player.dimension.playSound(id, location, { volume, pitch }); } catch {}
}
function muzzle(player, gun) {
 try { return getMuzzle(player, gun).location; } catch { return player.location; }
}

export const RailFeedback = {
 begin(player, gun) {
  const location = muzzle(player, gun);
  sound(player, 'test_gun.liegui_charge_start', location, 1.0);
  particle(player.dimension, 'minecraft:electric_spark_particle', location);
 },
 charge(player, gun, ticks) {
  const interval = ticks >= RAIL.fullCharge ? 6 : 8;
  const pulse = ticks > 0 && ticks % interval === 0;
  const stage = [RAIL.minCharge, RAIL.midCharge, RAIL.fullCharge].includes(ticks);
  if (!pulse && !stage) return;
  const location = muzzle(player, gun);
  if (pulse && !stage) sound(player, 'test_gun.liegui_charge_pulse', location,
   0.65 + Math.min(ticks / RAIL.fullCharge, 1) * 0.25,
   0.85 + Math.min(ticks / RAIL.fullCharge, 1) * 0.35);
  if (stage) sound(player, ticks === RAIL.fullCharge ? 'test_gun.liegui_charge_ready' : 'test_gun.liegui_charge_latch', location, 1.05,
   ticks === RAIL.midCharge ? 1.15 : 1);
  if (stage) {
   particle(player.dimension, ticks === RAIL.fullCharge ? 'minecraft:critical_hit_emitter' : 'minecraft:electric_spark_particle', location);
  } else if (ticks % 6 === 0) {
   particle(player.dimension, 'minecraft:electric_spark_particle', location);
  }
 },
 fire(player, location) {
  particle(player.dimension, 'test_gun:liegui_muzzle', location);
  particle(player.dimension, 'test_gun:liegui_smoke', location);
 },
 trail(dimension, start, end) {
  const dx = end.x - start.x, dy = end.y - start.y, dz = end.z - start.z;
  const length = Math.hypot(dx, dy, dz);
  if (!Number.isFinite(length) || length < 0.001) return;
  const count = Math.min(3, Math.max(1, Math.ceil(length / 1.2)));
  for (let i = 1; i <= count; i++) {
   const t = i / count;
   particle(dimension, 'test_gun:liegui_tracer', { x: start.x + dx*t, y: start.y + dy*t, z: start.z + dz*t });
  }
 },
 impact(dimension, location, {surface=false,radius=3.5,slow=false}={}) {
  if(!location||!['x','y','z'].every(axis=>Number.isFinite(location[axis])))return;
  const r=Math.max(0.5,Math.min(8,Number(radius)||3.5)),vars=blastVariables(r);
  particle(dimension, 'test_gun:liegui_blast', location,vars);
  particle(dimension, 'test_gun:liegui_shockwave', location,vars);
  particle(dimension, 'test_gun:liegui_blast_sparks', location,vars);
  particle(dimension, 'minecraft:sonic_explosion', location);
  particle(dimension, 'minecraft:huge_explosion_emitter', location);
  particle(dimension, 'minecraft:critical_hit_emitter', { x: location.x, y: location.y + 0.6, z: location.z });
  if(slow)particle(dimension,'test_gun:liegui_slow_ring',location,vars);
  if(surface){
   for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    const px = location.x + Math.cos(angle) * r;
    const pz = location.z + Math.sin(angle) * r;
    particle(dimension,'test_gun:liegui_ground_spark',{x:px,y:location.y+.08,z:pz});
    if(i%2===0)particle(dimension,'minecraft:lava_particle',{x:px*0.5+location.x*0.5,y:location.y+0.4,z:pz*0.5+location.z*0.5});
   }
  }
  try {
   dimension.playSound('firework.large_blast', location, { volume:1.3, pitch:0.75 });
   dimension.playSound('ambient.weather.thunder', location, { volume:0.7, pitch:1.4 });
  } catch {}
 },
 skillWave(dimension,location) {
  particle(dimension,'test_gun:liegui_sonic_ring',location,blastVariables(RAIL.skillRadius));
  particle(dimension,'minecraft:sonic_explosion',location);
  particle(dimension,'test_gun:liegui_impact',location);
 },
 vent(player, location) {
  particle(player.dimension, 'test_gun:liegui_vent', location);
  sound(player, 'test_gun.liegui_vent', location, 1.0);
 }
};
