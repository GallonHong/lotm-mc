export const bulletBlockFilter = { excludeTypes: ['minecraft:short_grass', 'minecraft:tall_grass'] };

const colors = 'white orange magenta light_blue yellow lime pink gray light_gray cyan purple blue brown green red black'.split(' ');
const precisionFilter = { excludeTypes: [
 ...bulletBlockFilter.excludeTypes, 'minecraft:glass', 'minecraft:glass_pane', 'minecraft:tinted_glass',
 ...colors.flatMap(c => ['minecraft:' + c + '_stained_glass', 'minecraft:' + c + '_stained_glass_pane'])
] };
// A bare grate carries players and blocks melee. Only active arena hitscan ignores it.
const districtFilter={excludeTypes:[...bulletBlockFilter.excludeTypes,'sapi:front_grate']};
export function bulletFilterFor(gun,player) {
 if(player?.hasTag?.('pvp:active'))return districtFilter;
 return gun.type === 'sniper' || gun.type === 'marksman' || gun.type === 'dmr' ? precisionFilter : bulletBlockFilter;
}

const blockFaceNormals = {
 up: { x: 0, y: 1, z: 0 }, down: { x: 0, y: -1, z: 0 },
 east: { x: 1, y: 0, z: 0 }, west: { x: -1, y: 0, z: 0 },
 south: { x: 0, y: 0, z: 1 }, north: { x: 0, y: 0, z: -1 }
};

// Particle-only contact. Keep the original ray endpoint for gameplay and tracers.
// At an integer seam a boundary can be reported as 0 on either side of a block.
// Use the entered face AND the incoming direction, never the sign of world X/Z.
const axes = ['x','y','z'];
const numericFaces = ['down','up','north','south','west','east'];
function particleContact(blockHit, blockLocation, local, surface, ray) {
 const raw = String(blockHit.face ?? '').toLowerCase();
 const face = blockFaceNormals[numericFaces[raw] ?? raw.split('.').pop()];
 const epsilon = 0.001;
 const hasLocal = local && Number.isFinite(local.x) && Number.isFinite(local.y) && Number.isFinite(local.z);
 let axis = face && axes.find(k => face[k] && Math.abs(ray[k]) > 1e-8);
 if (!axis) {
  // At a corner choose the most head-on of the candidate planes. A missing
  // face on a partial block falls back to the largest incoming component.
  let best = -1;
  for (const k of axes) {
   const component = Math.abs(ray[k]);
   if (component < 1e-8) continue;
   const boundary = hasLocal && (Math.abs(local[k]) < epsilon || Math.abs(local[k]-1) < epsilon);
   const score = component + (boundary ? 2 : 0);
   if (score > best) { best = score; axis = k; }
  }
 }
 if (!axis) axis = (face && axes.find(k => face[k])) || 'y';
 const sign = -Math.sign(ray[axis]) || face?.[axis] || 1;
 const faceNormal = { x:0, y:0, z:0 };
 faceNormal[axis] = sign;
 const effectOrigin = {...surface};
 // Preserve inset faces (slabs, steps etc.). Only repair ambiguous outer seams.
 if (!hasLocal || Math.abs(local[axis]) <= epsilon || Math.abs(local[axis]-1) <= epsilon)
  effectOrigin[axis] = Number(blockLocation[axis]) + (sign > 0 ? 1 : 0);
 effectOrigin[axis] += sign * 0.105;
 // Retreat slightly towards the viewer too, so a grazing shot at an inside
 // corner doesn't emit inside the adjoining block.
 for (const k of axes) effectOrigin[k] -= ray[k] * 0.025;
 return { faceNormal, effectOrigin };
}

/** 将 BlockRaycastHit 的方块局部命中坐标转换为世界坐标。 */
export function resolveBlockRaycastHit(blockHit, direction, visualOffset = 0.03) {
 const blockLocation = blockHit?.block?.location;
 if (!blockLocation) return null;

 const dx = Number(direction?.x) || 0;
 const dy = Number(direction?.y) || 0;
 const dz = Number(direction?.z) || 0;
 const length = Math.hypot(dx, dy, dz) || 1;
 const normal = { x: dx / length, y: dy / length, z: dz / length };
 const local = blockHit.faceLocation;

 let surface;
 if (local && Number.isFinite(local.x) && Number.isFinite(local.y) && Number.isFinite(local.z)) {
  // faceLocation 以命中方块的西北下角为原点，并非世界坐标。
  surface = {
   x: Number(blockLocation.x) + Number(local.x),
   y: Number(blockLocation.y) + Number(local.y),
   z: Number(blockLocation.z) + Number(local.z)
  };
 } else {
  // 极旧 API 没有 faceLocation 时，从方块中心沿射线反方向求一个近似表面点。
  const maxAxis = Math.max(Math.abs(normal.x), Math.abs(normal.y), Math.abs(normal.z), 1e-6);
  const toFace = 0.5 / maxAxis;
  surface = {
   x: Number(blockLocation.x) + 0.5 - normal.x * toFace,
   y: Number(blockLocation.y) + 0.5 - normal.y * toFace,
   z: Number(blockLocation.z) + 0.5 - normal.z * toFace
  };
 }

 const { faceNormal, effectOrigin } = particleContact(blockHit, blockLocation, local, surface, normal);
 const offset = Math.max(0, Number(visualOffset) || 0);
 return {
  surface,
  faceNormal, effectOrigin,
  // Original trajectory endpoint, deliberately independent from particle correction.
  visual: {
   x: surface.x - normal.x * offset,
   y: surface.y - normal.y * offset,
   z: surface.z - normal.z * offset
  }
 };
}
