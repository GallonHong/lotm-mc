/**
 * 独立自然灾害高级配置。修改后重新构建并导入 Add-on。
 * 本包不读取 SAPI、怪物包或摸金都市的任何状态。
 */
export const STANDALONE_CONFIG = Object.freeze({
 enabled: true,
 autoEnabled: true,
 extractionCityEnabled: true,
 protectSpawn: false,
 blockDamage: false,

 warningSeconds: 0,
 disasterSeconds: 30,
 cooldownSeconds: 120,
 emptyRegionRetryMinutes: 1,
 difficulty: 2,
 manualRadius: 96,
 automaticRadius: 96,

 // 主世界首场适用，后续按 regionLevels 的分级区间。
 firstSurfaceMinutes: Object.freeze([2,4]),
 intervalMinutes: Object.freeze({
  city: Object.freeze({ min: 20, max: 40 }),
 }),

 weights: Object.freeze({
  tornado: 20,
  meteors: 20,
  lightning: 20,
 }),

 // 安全区永远不会成为自动灾害目标。
 safeRegions: Object.freeze([
  Object.freeze({ id: "apoc_zone_plan_1", name: "快乐101", type: "safe", dimension: "minecraft:overworld", minX: 2253, minZ: 1753, maxX: 2730, maxZ: 2118, priority: 500 }),
  Object.freeze({ id: "apoc_zone_plan_2", name: "营地", type: "safe", dimension: "minecraft:overworld", minX: 1934, minZ: 1244, maxX: 2107, maxZ: 1465, priority: 500 }),
  Object.freeze({ id: "apoc_zone_plan_15", name: "快乐101", type: "safe", dimension: "minecraft:overworld", minX: 2253, minZ: 2119, maxX: 2730, maxZ: 2122, priority: 150 }),
 ]),

 // 下列固定区域按法制区计时；主世界其余非安全区按非法制区计时。
 autoRegions: Object.freeze([
  Object.freeze({ id: "law_zone_1", name: "离岛", type: "law", dimension: "minecraft:overworld", minX: 1537, minZ: 248, maxX: 2535, maxZ: 1010, priority: 300 }),
  Object.freeze({ id: "law_zone_2", name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 1515, minZ: 906, maxX: 2741, maxZ: 2132, priority: 300 }),
  Object.freeze({ id: "law_zone_3", name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 2749, minZ: 1048, maxX: 3055, maxZ: 1820, priority: 300 }),
  Object.freeze({ id: "law_zone_4", name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", minX: 1664, minZ: 2127, maxX: 2756, maxZ: 3319, priority: 300 }),
  Object.freeze({ id: "law_zone_5", name: "秋日森林", type: "law", dimension: "minecraft:overworld", minX: 2751, minZ: 1857, maxX: 3871, maxZ: 3313, priority: 300 }),
  Object.freeze({ id: "law_zone_6", name: "离岛", type: "law", dimension: "minecraft:overworld", minX: 2536, minZ: 248, maxX: 2543, maxZ: 1010, priority: 150 }),
  Object.freeze({ id: "law_zone_7", name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 2742, minZ: 1048, maxX: 2745, maxZ: 1820, priority: 150 }),
  Object.freeze({ id: "law_zone_8", name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 2746, minZ: 1048, maxX: 2748, maxZ: 1820, priority: 150 }),
  Object.freeze({ id: "law_zone_9", name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 2742, minZ: 1857, maxX: 2746, maxZ: 2132, priority: 150 }),
  Object.freeze({ id: "law_zone_10", name: "秋日森林", type: "law", dimension: "minecraft:overworld", minX: 2747, minZ: 1857, maxX: 2750, maxZ: 2132, priority: 150 }),
  Object.freeze({ id: "law_zone_11", name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 3056, minZ: 1048, maxX: 3063, maxZ: 1820, priority: 150 }),
  Object.freeze({ id: "law_zone_12", name: "秋日森林", type: "law", dimension: "minecraft:overworld", minX: 3872, minZ: 1858, maxX: 3875, maxZ: 2894, priority: 150 }),
  Object.freeze({ id: "law_zone_13", name: "离岛", type: "law", dimension: "minecraft:overworld", minX: 1531, minZ: 502, maxX: 1536, maxZ: 1010, priority: 150 }),
  Object.freeze({ id: "law_zone_14", name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", minX: 2253, minZ: 2123, maxX: 2730, maxZ: 2126, priority: 150 }),
  Object.freeze({ id: "law_zone_15", name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 1515, minZ: 2133, maxX: 1672, maxZ: 2139, priority: 150 }),
  Object.freeze({ id: "law_zone_16", name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", minX: 2267, minZ: 3320, maxX: 2739, maxZ: 3326, priority: 150 }),
  Object.freeze({ id: "law_zone_17", name: "秋日森林", type: "law", dimension: "minecraft:overworld", minX: 2757, minZ: 3314, maxX: 3871, maxZ: 3314, priority: 150 }),
 ]),
});
