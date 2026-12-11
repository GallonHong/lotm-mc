import { ORDINARY_MUZZLE_POSES, OCCUPIED_OFFHAND_POSES } from "../../data/ordinaryMuzzlePoses.js";

// Interpolate the rest-pose muzzle along the same ADS phase used by the RP.
export function ordinaryMuzzleOffset(gunId, adsPhase, offhandOccupied = false) {
 if (typeof gunId !== "string" || !gunId.startsWith("test_gun:")) return null;
 const name = gunId.slice(9);
 if (!Object.hasOwn(ORDINARY_MUZZLE_POSES, name)) return null;
 const poses = (offhandOccupied && OCCUPIED_OFFHAND_POSES[name]) || ORDINARY_MUZZLE_POSES[name];
 const phase = Number.isFinite(adsPhase) ? Math.max(0, Math.min(1, adsPhase)) : 0;
 const index = phase < 0.5 ? 0 : 1;
 const t = phase * 2 - index;
 const start = poses[index];
 const end = poses[index + 1];
 return {
  lateral: start[0] + (end[0] - start[0]) * t,
  vertical: start[1] + (end[1] - start[1]) * t,
  reach: start[2] + (end[2] - start[2]) * t,
 };
}
