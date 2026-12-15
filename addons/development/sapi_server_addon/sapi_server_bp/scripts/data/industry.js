// Pure material tables. No timers, inventory scans or changes to blueprint pity.
export const materialInfo = {
 "test_gun:part_barrel": {
  "id": "test_gun:part_barrel",
  "name": "标准精密枪管",
  "rarity": "common"
 },
 "test_gun:part_receiver": {
  "id": "test_gun:part_receiver",
  "name": "冲压击发机匣",
  "rarity": "common"
 },
 "test_gun:part_stock": {
  "id": "test_gun:part_stock",
  "name": "战术聚合物枪托",
  "rarity": "common"
 },
 "test_gun:part_fabric_rag": {
  "id": "test_gun:part_fabric_rag",
  "name": "粗制纤维布匹",
  "rarity": "common"
 },
 "test_gun:part_mechanical": {
  "id": "test_gun:part_mechanical",
  "name": "机械零件",
  "rarity": "common"
 },
 "test_gun:part_plastic": {
  "id": "test_gun:part_plastic",
  "name": "塑料",
  "rarity": "common"
 },
 "test_gun:part_sewing_kit": {
  "id": "test_gun:part_sewing_kit",
  "name": "战术针线包",
  "rarity": "uncommon"
 },
 "test_gun:part_drum_mag": {
  "id": "test_gun:part_drum_mag",
  "name": "高容量扩容弹筒",
  "rarity": "uncommon"
 },
 "test_gun:part_shield_frame": {
  "id": "test_gun:part_shield_frame",
  "name": "钛合金防暴骨架",
  "rarity": "uncommon"
 },
 "test_gun:part_nylon": {
  "id": "test_gun:part_nylon",
  "name": "尼龙布",
  "rarity": "uncommon"
 },
 "test_gun:part_tape": {
  "id": "test_gun:part_tape",
  "name": "工业胶带",
  "rarity": "uncommon"
 },
 "test_gun:part_electronics": {
  "id": "test_gun:part_electronics",
  "name": "电子元件",
  "rarity": "uncommon"
 },
 "test_gun:part_heavy_barrel": {
  "id": "test_gun:part_heavy_barrel",
  "name": "重型加固合金枪管",
  "rarity": "rare"
 },
 "test_gun:part_kevlar_sheet": {
  "id": "test_gun:part_kevlar_sheet",
  "name": "军规凯夫拉防弹纤维",
  "rarity": "rare"
 },
 "test_gun:part_ceramic_plate": {
  "id": "test_gun:part_ceramic_plate",
  "name": "复合陶瓷防弹插板",
  "rarity": "rare"
 },
 "test_gun:part_armor_plate": {
  "id": "test_gun:part_armor_plate",
  "name": "战术防弹插板",
  "rarity": "rare"
 },
 "test_gun:part_tungsten_bolt": {
  "id": "test_gun:part_tungsten_bolt",
  "name": "高纯度钨合金重型机心",
  "rarity": "rare"
 },
 "test_gun:part_military_fcu": {
  "id": "test_gun:part_military_fcu",
  "name": "军用数控火控核心",
  "rarity": "rare"
 },
 "test_gun:part_circuit": {
  "id": "test_gun:part_circuit",
  "name": "精密电路板",
  "rarity": "rare"
 },
 "test_gun:part_coating": {
  "id": "test_gun:part_coating",
  "name": "高分子涂层",
  "rarity": "rare"
 },
 "test_gun:part_mech_chip": {
  "id": "test_gun:part_mech_chip",
  "name": "机械数据芯片",
  "rarity": "epic"
 },
 "test_gun:part_tech_data": {
  "id": "test_gun:part_tech_data",
  "name": "电子科技资料",
  "rarity": "epic"
 },
 "test_gun:part_iit": {
  "id": "test_gun:part_iit",
  "name": "图像增强管 (IIT)",
  "rarity": "epic"
 },
 "test_gun:part_exo_core": {
  "id": "test_gun:part_exo_core",
  "name": "战术外骨骼伺服核心",
  "rarity": "epic"
 },
 "test_gun:part_plasma_core": {
  "id": "test_gun:part_plasma_core",
  "name": "聚能等离子磁约束核心",
  "rarity": "epic"
 },
 "test_gun:part_deflection_generator": {
  "id": "test_gun:part_deflection_generator",
  "name": "动能偏转偏振矩阵",
  "rarity": "epic"
 },
 "test_gun:part_ion_thruster": {
  "id": "test_gun:part_ion_thruster",
  "name": "超导离子推进矢量喷口",
  "rarity": "epic"
 },
 "test_gun:part_nano": {
  "id": "test_gun:part_nano",
  "name": "纳米复合材料",
  "rarity": "legendary"
 },
 "test_gun:part_superalloy": {
  "id": "test_gun:part_superalloy",
  "name": "超导合金",
  "rarity": "legendary"
 },
 "test_gun:part_quantum": {
  "id": "test_gun:part_quantum",
  "name": "量子运算核心",
  "rarity": "legendary"
 },
 "test_gun:part_biofiber": {
  "id": "test_gun:part_biofiber",
  "name": "生物仿生纤维",
  "rarity": "legendary"
 },
 "test_gun:part_dark_crystal": {
  "id": "test_gun:part_dark_crystal",
  "name": "暗物质结晶",
  "rarity": "mythic"
 },
 "test_gun:part_titan_core": {
  "id": "test_gun:part_titan_core",
  "name": "泰坦能源核心",
  "rarity": "mythic"
 },
 "test_gun:part_mutation": {
  "id": "test_gun:part_mutation",
  "name": "异变源质",
  "rarity": "mythic"
 }
};
// Percentage of a normal draw, split evenly among the parts of each grade.
// Keep the original absolute weights of all blueprints and pity targets.
const materialRates = {
 epic:      { legendary: 2, mythic: 0.3 },
 legendary: { legendary: 4, mythic: 0.6 },
 mythic:    { legendary: 6, mythic: 1.2 }
};
const highParts = ["legendary","mythic"].map(grade =>
 Object.values(materialInfo).filter(info => info.rarity === grade)
);
const weightOf = rows => rows.reduce((sum,row) => sum + row.weight, 0);

export function withMaterials(pool) {
 const rates = materialRates[pool.presetCategory];
 if (!rates || pool.materialRates) return pool;
 const items = pool.items.map(row => {
  const info = materialInfo[row.id];
  return info ? {...row, name:info.name + (row.amount > 1 ? " ×" + row.amount : ""), rarity:info.rarity} : {...row};
 });
 const available = items.filter(i => !i.isPityTarget && (!pool.pityPrizeKey || i.key !== pool.pityPrizeKey)
  && !i.id.includes("blueprint_") && i.weight >= 2);
 let fillers = available.filter(i => i.rarity === "common");
 // Some mythic pools start at rare. In those, use only ordinary vanilla resources.
 if (!fillers.length) fillers = available.filter(i => i.id.startsWith("minecraft:") && i.rarity === "rare");
 const budget = weightOf(fillers);
 const unit = weightOf(items) / 100;
 const additions = [];
 function add(info, weight) {
  additions.push({...info, key:"bonus_material_" + info.id.slice(14), amount:1, weight});
 }
 // Preserve the three existing lower-tier material weights.
 add(materialInfo["test_gun:part_coating"], budget * .24 * .39);
 add(materialInfo["test_gun:part_circuit"], budget * .24 * .34);
 add(materialInfo["test_gun:part_mech_chip"], budget * .24 * .20);
 for (const group of highParts) {
  for (const info of group) add(info, unit * rates[info.rarity] / group.length);
 }
 const cost = weightOf(additions);
 if (cost >= budget) return pool;
 for (const item of fillers) item.weight *= (budget - cost) / budget;
 return {...pool, materialRates:rates, items:items.concat(additions)};
}
