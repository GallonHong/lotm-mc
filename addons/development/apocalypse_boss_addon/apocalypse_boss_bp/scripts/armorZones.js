import { world } from "@minecraft/server";

/** Standalone read-only fallback. These presets match Mobs zones.js.
 * Dynamic properties belong to each behavior pack; do not read Mobs/SAPI keys.
 * With Mobs installed its earlier spawn observer owns dynamic-zone assignment.
 */
function dimensionMatches(a, b) {
 return String(a || "").replace("minecraft:", "") === String(b || "").replace("minecraft:", "");
}

function contains(region, dimensionId, location) {
 return dimensionMatches(region.dimension, dimensionId) &&
  location.x >= region.min.x && Math.floor(location.x) <= region.max.x &&
  location.y >= region.min.y && location.y <= region.max.y &&
  location.z >= region.min.z && Math.floor(location.z) <= region.max.z;
}

export const PRESET_ZONES = Object.freeze([
 { id: "apoc_zone_plan_1", name: "快乐101", type: "safe", dimension: "minecraft:overworld", min: { x: 2253, y: -64, z: 1753 }, max: { x: 2730, y: 320, z: 2118 }, priority: 500 },
 { id: "apoc_zone_plan_2", name: "营地", type: "safe", dimension: "minecraft:overworld", min: { x: 1934, y: -64, z: 1244 }, max: { x: 2107, y: 320, z: 1465 }, priority: 500 },
 { id: "apoc_zone_plan_3", name: "离岛", type: "law", dimension: "minecraft:overworld", min: { x: 1537, y: -64, z: 248 }, max: { x: 2535, y: 320, z: 1010 }, priority: 300 },
 { id: "apoc_zone_plan_4", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 1515, y: -64, z: 906 }, max: { x: 2741, y: 320, z: 2132 }, priority: 300 },
 { id: "apoc_zone_plan_5", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 2749, y: -64, z: 1048 }, max: { x: 3055, y: 320, z: 1820 }, priority: 300 },
 { id: "apoc_zone_plan_6", name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", min: { x: 1664, y: -64, z: 2127 }, max: { x: 2756, y: 320, z: 3319 }, priority: 300 },
 { id: "apoc_zone_plan_7", name: "秋日森林", type: "law", dimension: "minecraft:overworld", min: { x: 2751, y: -64, z: 1857 }, max: { x: 3871, y: 320, z: 3313 }, priority: 300 },
 { id: "apoc_zone_plan_8", name: "密斯卡大学", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2267, y: -64, z: 3333 }, max: { x: 2739, y: 320, z: 3881 }, priority: 200 },
 { id: "apoc_zone_plan_9", name: "远星城", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2757, y: -64, z: 3316 }, max: { x: 4251, y: 320, z: 4698 }, priority: 200 },
 { id: "apoc_zone_plan_10", name: "沙石堡", type: "outlaw", dimension: "minecraft:overworld", min: { x: 4, y: -64, z: 502 }, max: { x: 1524, y: 320, z: 2150 }, priority: 200 },
 { id: "apoc_zone_plan_11", name: "茅斯沼泽深腹", type: "outlaw", dimension: "minecraft:overworld", min: { x: 20, y: -64, z: 2146 }, max: { x: 1672, y: 320, z: 3354 }, priority: 200 },
 { id: "apoc_zone_plan_12", name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3072, y: -64, z: 1034 }, max: { x: 4460, y: 320, z: 1862 }, priority: 200 },
 { id: "apoc_zone_plan_13", name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3880, y: -64, z: 1858 }, max: { x: 4324, y: 320, z: 2894 }, priority: 200 },
 { id: "apoc_zone_plan_14", name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2552, y: -64, z: -2 }, max: { x: 4476, y: 320, z: 1022 }, priority: 200 },
 { id: "apoc_zone_plan_15", name: "快乐101", type: "safe", dimension: "minecraft:overworld", min: { x: 2253, y: -64, z: 2119 }, max: { x: 2730, y: 320, z: 2122 }, priority: 150 },
 { id: "apoc_zone_plan_16", name: "离岛", type: "law", dimension: "minecraft:overworld", min: { x: 2536, y: -64, z: 248 }, max: { x: 2543, y: 320, z: 1010 }, priority: 150 },
 { id: "apoc_zone_plan_17", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 2742, y: -64, z: 1048 }, max: { x: 2745, y: 320, z: 1820 }, priority: 150 },
 { id: "apoc_zone_plan_18", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 2746, y: -64, z: 1048 }, max: { x: 2748, y: 320, z: 1820 }, priority: 150 },
 { id: "apoc_zone_plan_19", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 2742, y: -64, z: 1857 }, max: { x: 2746, y: 320, z: 2132 }, priority: 150 },
 { id: "apoc_zone_plan_20", name: "秋日森林", type: "law", dimension: "minecraft:overworld", min: { x: 2747, y: -64, z: 1857 }, max: { x: 2750, y: 320, z: 2132 }, priority: 150 },
 { id: "apoc_zone_plan_21", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 3056, y: -64, z: 1048 }, max: { x: 3063, y: 320, z: 1820 }, priority: 150 },
 { id: "apoc_zone_plan_22", name: "秋日森林", type: "law", dimension: "minecraft:overworld", min: { x: 3872, y: -64, z: 1858 }, max: { x: 3875, y: 320, z: 2894 }, priority: 150 },
 { id: "apoc_zone_plan_23", name: "离岛", type: "law", dimension: "minecraft:overworld", min: { x: 1531, y: -64, z: 502 }, max: { x: 1536, y: 320, z: 1010 }, priority: 150 },
 { id: "apoc_zone_plan_24", name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", min: { x: 2253, y: -64, z: 2123 }, max: { x: 2730, y: 320, z: 2126 }, priority: 150 },
 { id: "apoc_zone_plan_25", name: "私人营地", type: "law", dimension: "minecraft:overworld", min: { x: 1515, y: -64, z: 2133 }, max: { x: 1672, y: 320, z: 2139 }, priority: 150 },
 { id: "apoc_zone_plan_26", name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", min: { x: 2267, y: -64, z: 3320 }, max: { x: 2739, y: 320, z: 3326 }, priority: 150 },
 { id: "apoc_zone_plan_27", name: "秋日森林", type: "law", dimension: "minecraft:overworld", min: { x: 2757, y: -64, z: 3314 }, max: { x: 3871, y: 320, z: 3314 }, priority: 150 },
 { id: "apoc_zone_plan_28", name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2544, y: -64, z: 248 }, max: { x: 2551, y: 320, z: 1010 }, priority: 50 },
 { id: "apoc_zone_plan_29", name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3064, y: -64, z: 1048 }, max: { x: 3071, y: 320, z: 1820 }, priority: 50 },
 { id: "apoc_zone_plan_30", name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3876, y: -64, z: 1858 }, max: { x: 3879, y: 320, z: 2894 }, priority: 50 },
 { id: "apoc_zone_plan_31", name: "沙石堡", type: "outlaw", dimension: "minecraft:overworld", min: { x: 1525, y: -64, z: 502 }, max: { x: 1530, y: 320, z: 1010 }, priority: 50 },
 { id: "apoc_zone_plan_32", name: "茅斯沼泽深腹", type: "outlaw", dimension: "minecraft:overworld", min: { x: 1515, y: -64, z: 2140 }, max: { x: 1672, y: 320, z: 2145 }, priority: 50 },
 { id: "apoc_zone_plan_33", name: "密斯卡大学", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2267, y: -64, z: 3327 }, max: { x: 2739, y: 320, z: 3332 }, priority: 50 },
 { id: "apoc_zone_plan_34", name: "远星城", type: "outlaw", dimension: "minecraft:overworld", min: { x: 2757, y: -64, z: 3315 }, max: { x: 3871, y: 320, z: 3315 }, priority: 50 },
 { id: "apoc_zone_plan_35", name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3072, y: -64, z: 1023 }, max: { x: 4460, y: 320, z: 1028 }, priority: 50 },
 { id: "apoc_zone_plan_36", name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", min: { x: 3072, y: -64, z: 1029 }, max: { x: 4460, y: 320, z: 1033 }, priority: 50 },
]);

export function resolveBossArmorZone(dimensionId, location) {
 const preset = PRESET_ZONES.filter(zone => contains(zone, dimensionId, location))
  .sort((a, b) => (b.priority || 0) - (a.priority || 0))[0];
 if (preset) return preset.type;
 if (dimensionMatches(dimensionId, "minecraft:overworld")) {
  let spawn;
  try { spawn = world.getDefaultSpawnLocation(); } catch { spawn = { x: 0, z: 0 }; }
  const dx = location.x - spawn.x;
  const dz = location.z - spawn.z;
  if (dx * dx + dz * dz <= 64 * 64) return "safe";
  return "severe";
 }
 return "outlaw";
}
