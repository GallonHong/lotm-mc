import { MolangVariableMap, system } from "@minecraft/server";

const rounds = new Map();

function segment(dimension, from, to) {
 const x = to.x - from.x, y = to.y - from.y, z = to.z - from.z;
 const length = Math.hypot(x, y, z);
 if (length < 0.05 || !Number.isFinite(length)) return;
 const variables = new MolangVariableMap();
 variables.setVector3("variable.tracer_dir", { x: x / length, y: y / length, z: z / length });
 variables.setFloat("variable.half_length", length / 2);
 variables.setFloat("variable.half_width", 0.034);
 variables.setColorRGB("variable.tracer_color", { red: 1, green: 0.68, blue: 0.23 });
 dimension.spawnParticle("test_gun:directional_tracer", {
  x: from.x + x / 2, y: from.y + y / 2, z: from.z + z / 2
 }, variables);
}

// Trace only live patrol projectiles. No dimension scans or idle tick listener.
function advance() {
 for (const [id, shot] of rounds) {
  try {
   if (system.currentTick >= shot.expires) { rounds.delete(id); continue; }
   const next = shot.entity.location;
   segment(shot.entity.dimension, shot.last, next);
   shot.last = next;
  } catch { rounds.delete(id); } // despawned, unloaded or optional particle pack absent
 }
 if (rounds.size) system.run(advance);
}

export function startPatrolTracer({ entity }) {
 try {
  if (!entity.typeId.startsWith("apoc:imperial_round_")) return;
  if (!rounds.size) system.run(advance);
  rounds.set(entity.id, { entity, last: entity.location, expires: system.currentTick + 61 });
 } catch {}
}

export function finishPatrolTracer(event) {
 try {
  const id = event.projectile.id;
  const shot = rounds.get(id);
  if (!shot) return;
  rounds.delete(id);
  // The impact often falls between two ticks, including point-blank shots.
  segment(event.dimension, shot.last, event.location);
 } catch {}
}
