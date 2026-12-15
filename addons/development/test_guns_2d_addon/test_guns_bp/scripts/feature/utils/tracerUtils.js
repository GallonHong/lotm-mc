import { MolangVariableMap } from '@minecraft/server';

export function tracerStyle(red, green, blue, halfWidth = 0.035) {
 return { color: { red, green, blue }, halfWidth };
}

// The ray has already been clipped against cover. One stationary billboard
// spans its two endpoints, even when the target is moving or very close.
export function drawTracerSegment(dimension, start, end, style) {
 if (!dimension || !start || !end || !style) return 0;
 const dx = end.x - start.x;
 const dy = end.y - start.y;
 const dz = end.z - start.z;
 const length = Math.hypot(dx, dy, dz);
 if (!Number.isFinite(length) || length < 0.1) return 0;
 const center = { x: end.x - dx / 2, y: end.y - dy / 2, z: end.z - dz / 2 };
 try {
  const variables = new MolangVariableMap();
  variables.setVector3('variable.tracer_dir', { x: dx / length, y: dy / length, z: dz / length });
  variables.setFloat('variable.half_length', length / 2);
  variables.setFloat('variable.half_width', style.halfWidth);
  variables.setColorRGB('variable.tracer_color', style.color);
  dimension.spawnParticle(style.particle ?? 'test_gun:directional_tracer', center, variables);
  return 1;
 } catch {
  // Particles in unloaded chunks are optional feedback.
  return 0;
 }
}
