export const MathUtils = {
 add(a, b) {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
 },
 subtract(a, b) {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
 },
 scale(v, factor) {
  return { x: v.x * factor, y: v.y * factor, z: v.z * factor };
 },
 length(v) {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
 },
 normalize(v) {
  const len = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
  if (len < 1e-6) return { x: 0, y: 0, z: 0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
 },
 distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
 }
};

/**
 * Cross-version entity validity check (works on both @minecraft/server 1.x and 2.x).
 */
export function isEntityValid(entity) {
 try {
  return !!entity && (typeof entity.isValid === 'function' ? entity.isValid() : entity.isValid === true);
 } catch {
  return false;
 }
}

/**
 * Applies horizontal + vertical knockback compatible with both @minecraft/server 1.x and 2.x.
 */
export function applyKnockback2D(entity, dx, dz, horizontalStrength, verticalStrength) {
 if (!isEntityValid(entity) || entity.hasTag?.("daily:boss_steady")) return;
 const len = Math.hypot(dx, dz);
 const ux = len > 1e-6 ? dx / len : 0;
 const uz = len > 1e-6 ? dz / len : 0;
 try {
  if (entity.applyKnockback.length >= 3) {
   entity.applyKnockback(ux * horizontalStrength, uz * horizontalStrength, horizontalStrength, verticalStrength);
  } else {
   entity.applyKnockback({ x: ux * horizontalStrength, z: uz * horizontalStrength }, verticalStrength);
  }
 } catch {}
}
