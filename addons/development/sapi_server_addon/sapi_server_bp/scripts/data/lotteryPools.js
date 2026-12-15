export const LOTTERY_RARITIES = Object.freeze({
 uncommon: { name:"优良", color:"§a", broadcast:false },
 common: { name: "§8普通", color: "§8", broadcast: false },
 rare: { name: "§9稀有", color: "§9", broadcast: false },
 epic: { name: "§5史诗", color: "§5", broadcast: true },
 legendary: { name: "§6传说", color: "§6", broadcast: true },
 mythic: { name: "§l§c神话限定", color: "§c", broadcast: true },
});

export const LEGENDARY_FEATURED_CANDIDATES = Object.freeze([
 { key: "legendary_mp7", id: "test_gun:blueprint_mp7", amount: 1, name: "§6M7 棱镜「暴走狂潮」核心设计图", rarity: "legendary" },
 { key: "legendary_m134", id: "test_gun:blueprint_m134", amount: 1, name: "§6M134「火神加特林」设计图 [传说]", rarity: "legendary" },
 { key: "legendary_javelin", id: "test_gun:blueprint_javelin", amount: 1, name: "§6Javelin「标枪导弹」设计图 [传说]", rarity: "legendary" },
 { key: "legendary_mgl", id: "test_gun:blueprint_mgl", amount: 1, name: "§6M32 MGL 自动榴弹炮核心设计图", rarity: "legendary" },
 { key: "legendary_arc", id: "test_gun:blueprint_arc", amount: 1, name: "§6特斯拉高能电弧风暴核心图纸", rarity: "legendary" },
 { key: "legendary_jetpack", id: "test_gun:blueprint_jetpack", amount: 1, name: "§6战术离子喷气背包结构图", rarity: "legendary" },
 { key: "legendary_commander", id: "test_gun:blueprint_ak47_commander", amount: 1, name: "§6AKM「群星」设计图", rarity: "legendary" },
]);

const LIMITED_EPIC_BLUEPRINTS = [
 { key: "epic_pkm", id: "test_gun:blueprint_pkm", amount: 1, name: "§5Mk 48 烈焰重机枪设计图", weight: 1, rarity: "epic", isPityTarget: true },
 { key: "epic_usas12", id: "test_gun:blueprint_usas12", amount: 1, name: "§5AA-12 嗜血狂潮设计图", weight: 1, rarity: "epic", isPityTarget: true },
 { key: "epic_m1014_ward", id: "test_gun:blueprint_m1014_ward", amount: 1, name: "§5RS1-MA「铁幕」设计图", weight: 1, rarity: "epic", isPityTarget: true },
 { key: "epic_mp7_new", id: "test_gun:blueprint_mp7_epic", amount: 1, name: "§5MP7「潜行突击」设计图 [史诗]", weight: 1, rarity: "epic", isPityTarget: true },
 { key: "epic_flash_shield", id: "test_gun:blueprint_flash_shield", amount: 1, name: "§5G52 战术闪光盾图纸", weight: 1, rarity: "epic", isPityTarget: true },
 { key: "epic_titan", id: "test_gun:blueprint_titan_chest", amount: 1, name: "§5泰坦动力外骨骼装甲蓝图", weight: 1, rarity: "epic", isPityTarget: true },
];

function armoredPool(model, title, price, threshold, chance, rarity = chance === 5 ? "epic" : "legendary") {
 const blueprint = { key: model + "_blueprint", id: "survival_vehicle:blueprint_" + model, amount: 1,
  name: title + "制造蓝图", rarity, weight: chance, isPityTarget: true };
 return {
  presetCategory: blueprint.rarity, adCopy: title + "制造蓝图限时开放。",
  id: "armor_vehicle_" + model, name: title + "补给", icon: "textures/items/armored/" + model,
  description: title + "完整蓝图 " + chance + "%，最多 " + threshold + " 抽。",
  singleCost: price, tenCost: price * 10, pityThreshold: threshold, pityMode: "random_target",
  items: [blueprint,
   { id: "survival_vehicle:scrap_metal", amount: 4, name: "废金属", weight: 45, rarity: "common" },
   { id: "survival_vehicle:vehicle_tire", amount: 2, name: "轮胎", weight: 25, rarity: "common" },
   { id: "ab_ve:armor_plate", amount: 1, name: "装甲板", weight: 15, rarity: "rare" },
   { id: "survival_vehicle:vehicle_engine", amount: 1, name: "发动机", weight: 15 - chance, rarity: "rare" }]
 };
}

export const KA52_POOL = armoredPool("ka52","§c神话·Ka-52 武装直升机",4000,40,2,"mythic");

export const ARMORED_VEHICLE_POOLS = [
 armoredPool("tigr_m","Tigr-M 装甲巡逻车",1200,20,5),
 armoredPool("btr4e","BTR-4E 装甲输送车",2000,30,2),
];

const STANDARD_LOTTERY_POOLS = [
 {
  id: "epic_armory",
  name: "§5高级军备箱",
  icon: "textures/items/amethyst_shard",
  description: "完整限定 Epic 蓝图合计 5%；第 20 抽必出随机限定 Epic 蓝图。",
  singleCost: 1200,
  tenCost: 12000,
  pityThreshold: 20,
  pityMode: "random_target",
  items: [
   ...LIMITED_EPIC_BLUEPRINTS,
   { id: "test_gun:part_heavy_barrel", amount: 1, name: "重型加固合金枪管", weight: 3, rarity: "rare" },
   { id: "test_gun:part_ceramic_plate", amount: 1, name: "复合陶瓷插板", weight: 3, rarity: "rare" },
   { id: "test_gun:part_kevlar_sheet", amount: 2, name: "军规凯夫拉", weight: 3, rarity: "rare" },
   { id: "test_gun:part_plasma_core", amount: 1, name: "特殊等离子核心", weight: 3, rarity: "rare" },
   { id: "test_gun:part_barrel", amount: 2, name: "枪管 x2", weight: 5, rarity: "common" },
   { id: "test_gun:part_receiver", amount: 2, name: "机匣 x2", weight: 5, rarity: "common" },
   { id: "test_gun:part_stock", amount: 2, name: "枪托 x2", weight: 5, rarity: "common" },
   { id: "test_gun:part_drum_mag", amount: 1, name: "弹鼓", weight: 4, rarity: "common" },
   { id: "test_gun:part_shield_frame", amount: 1, name: "盾牌框架", weight: 4, rarity: "common" },
   { id: "test_gun:ammo_rifle", amount: 30, name: "步枪弹药包 x30", weight: 5, rarity: "common" },
   { id: "test_gun:ammo_45acp", amount: 50, name: "冲锋枪弹药包 x50", weight: 5, rarity: "common" },
   { id: "test_gun:ammo_shotgun", amount: 12, name: "霰弹药包 x12", weight: 5, rarity: "common" },
   { id: "test_gun:ammo_50cal", amount: 10, name: ".50 弹药包 x10", weight: 5, rarity: "rare" },
   { id: "test_gun:ammo_battery", amount: 20, name: "能量电池 x20", weight: 5, rarity: "rare" },
   { id: "minecraft:iron_ingot", amount: 12, name: "铁锭 x12", weight: 2, rarity: "common" },
   { id: "minecraft:gold_ingot", amount: 6, name: "金锭 x6", weight: 2, rarity: "common" },
   { id: "minecraft:copper_ingot", amount: 16, name: "铜锭 x16", weight: 2, rarity: "common" },
   { id: "minecraft:redstone", amount: 16, name: "红石 x16", weight: 2, rarity: "common" },
   { id: "minecraft:emerald", amount: 6, name: "绿宝石 x6", weight: 2, rarity: "rare" },
   { id: "minecraft:diamond", amount: 2, name: "钻石 x2", weight: 2, rarity: "rare" },
   { id: "minecraft:amethyst_shard", amount: 12, name: "紫水晶碎片 x12", weight: 2, rarity: "rare" },
   { id: "minecraft:obsidian", amount: 8, name: "黑曜石 x8", weight: 2, rarity: "rare" },
   { id: "minecraft:blaze_rod", amount: 4, name: "烈焰棒 x4", weight: 2, rarity: "rare" },
   { id: "minecraft:ender_pearl", amount: 4, name: "末影珍珠 x4", weight: 2, rarity: "rare" },
   { id: "test_gun:blueprint_scarh", amount: 1, name: "M7 哨戒突击步枪蓝图", weight: 1, rarity: "rare" },
   { id: "test_gun:blueprint_svd", amount: 1, name: "Mk 14 EBR Rare 蓝图", weight: 1, rarity: "rare" },
   { id: "test_gun:blueprint_p90", amount: 1, name: "P90 Rare 蓝图", weight: 1, rarity: "rare" },
   { id: "test_gun:blueprint_m1014", amount: 1, name: "AUTO-5 蓝图", weight: 1, rarity: "rare" },
   { id: "test_gun:blueprint_arx", amount: 1, name: "G36C Rare 蓝图", weight: 1, rarity: "rare" },
   { id: "survival_vehicle:vehicle_engine", amount: 1, name: "载具引擎", weight: 2, rarity: "rare" },
   { id: "survival_vehicle:vehicle_battery", amount: 1, name: "载具电池", weight: 2, rarity: "rare" },
   { id: "survival_vehicle:vehicle_tire", amount: 2, name: "载具轮胎 x2", weight: 2, rarity: "rare" },
   { id: "survival_vehicle:scrap_metal", amount: 4, name: "高级载具金属 x4", weight: 2, rarity: "rare" },
   { id: "daily:mythic_supply_key", amount: 1, name: "§d神话补给密钥", weight: 2, rarity: "epic" },
  ],
 },
 {
  id: "legendary_featured",
  name: "§6限定军备箱·第一期",
  icon: "textures/items/nether_star",
  description: "当期 Legendary 蓝图基础概率 2%；第 30 抽必出当前 UP 蓝图。",
  singleCost: 2000,
  tenCost: 20000,
  pityThreshold: 30,
  pityMode: "featured",
  featuredWeight: 2,
  defaultFeaturedKey: "legendary_mp7",
  featuredCandidates: LEGENDARY_FEATURED_CANDIDATES,
  items: [
   { id: "test_gun:blueprint_pkm", amount: 1, name: "Mk 48 限定 Epic 蓝图", weight: 2, rarity: "epic" },
   { id: "test_gun:blueprint_usas12", amount: 1, name: "AA-12 限定 Epic 蓝图", weight: 2, rarity: "epic" },
   { id: "test_gun:blueprint_m1014_ward", amount: 1, name: "RS1-MA「铁幕」限定 Epic 蓝图", weight: 2, rarity: "epic" },
   { id: "test_gun:blueprint_flash_shield", amount: 1, name: "G52 限定 Epic 蓝图", weight: 1, rarity: "epic" },
   { id: "test_gun:blueprint_titan_chest", amount: 1, name: "泰坦外骨骼限定 Epic 蓝图", weight: 1, rarity: "epic" },
   { id: "test_gun:part_plasma_core", amount: 1, name: "等离子核心", weight: 3, rarity: "epic" },
   { id: "test_gun:part_exo_core", amount: 1, name: "外骨骼核心", weight: 3, rarity: "epic" },
   { id: "test_gun:part_ion_thruster", amount: 1, name: "离子推进器", weight: 3, rarity: "epic" },
   { id: "test_gun:part_deflection_generator", amount: 1, name: "偏转发生器", weight: 3, rarity: "epic" },
   { id: "daily:mythic_supply_key", amount: 1, name: "§d神话补给密钥", weight: 3, rarity: "epic" },
   { id: "test_gun:part_heavy_barrel", amount: 2, name: "重型枪管 x2", weight: 4, rarity: "rare" },
   { id: "test_gun:part_ceramic_plate", amount: 2, name: "陶瓷插板 x2", weight: 4, rarity: "rare" },
   { id: "test_gun:part_kevlar_sheet", amount: 3, name: "军规凯夫拉 x3", weight: 4, rarity: "rare" },
   { id: "test_gun:part_military_fcu", amount: 1, name: "军规火控单元", weight: 4, rarity: "epic" },
   { id: "test_gun:part_tungsten_bolt", amount: 1, name: "钨合金枪机", weight: 4, rarity: "epic" },
   { id: "test_gun:ammo_belt_100", amount: 2, name: "机枪弹链 x2", weight: 5, rarity: "rare" },
   { id: "test_gun:ammo_50cal", amount: 20, name: ".50 弹药 x20", weight: 5, rarity: "rare" },
   { id: "test_gun:ammo_battery", amount: 32, name: "能量电池 x32", weight: 5, rarity: "rare" },
   { id: "test_gun:ammo_40mm", amount: 8, name: "40mm 榴弹 x8", weight: 5, rarity: "epic" },
   { id: "minecraft:iron_block", amount: 3, name: "铁块 x3", weight: 4, rarity: "rare" },
   { id: "minecraft:diamond", amount: 5, name: "钻石 x5", weight: 4, rarity: "rare" },
   { id: "minecraft:emerald_block", amount: 2, name: "绿宝石块 x2", weight: 4, rarity: "rare" },
   { id: "minecraft:netherite_scrap", amount: 2, name: "下界合金碎片 x2", weight: 4, rarity: "epic" },
   { id: "minecraft:amethyst_shard", amount: 24, name: "紫水晶碎片 x24", weight: 4, rarity: "rare" },
   { id: "survival_vehicle:vehicle_engine", amount: 2, name: "高级载具引擎 x2", weight: 2, rarity: "epic" },
   { id: "survival_vehicle:vehicle_battery", amount: 2, name: "高级载具电池 x2", weight: 2, rarity: "epic" },
   { id: "survival_vehicle:vehicle_chassis", amount: 1, name: "载具底盘", weight: 2, rarity: "epic" },
   { id: "survival_vehicle:heli_rotor", amount: 1, name: "直升机旋翼", weight: 2, rarity: "epic" },
   { id: "survival_vehicle:medical_box_module", amount: 1, name: "医疗舱模块", weight: 2, rarity: "epic" },
   { id: "test_gun:blueprint_scarh", amount: 1, name: "M7 哨戒突击步枪蓝图", weight: 1, rarity: "rare" },
   { id: "test_gun:blueprint_svd", amount: 1, name: "Mk 14 EBR Rare 蓝图", weight: 1, rarity: "rare" },
   { id: "test_gun:blueprint_p90", amount: 1, name: "P90 Rare 蓝图", weight: 1, rarity: "rare" },
   { id: "test_gun:blueprint_m1014", amount: 1, name: "AUTO-5 蓝图", weight: 1, rarity: "rare" },
   { id: "test_gun:blueprint_arx", amount: 1, name: "G36C Rare 蓝图", weight: 1, rarity: "rare" },
  ],
 },
];

// 独立常驻裂轨奖池：不占用旧传说 UP，不进入其他补给/商店奖励来源。
export const LIEGUI_LOTTERY_POOL = Object.freeze({
 id: "legendary_liegui",
 name: "§6限定军备箱·裂轨",
 icon: "textures/items/nether_star",
 description: "裂轨传说蓝图仅限本池抽奖获得，基础概率 2%；最多 30 抽必出，抽中后保底重置。",
 singleCost: 2000,
 tenCost: 20000,
 pityThreshold: 30,
 pityPrizeKey: "legendary_liegui_blueprint",
 items: [
  { key: "legendary_liegui_blueprint", id: "test_gun:blueprint_liegui", amount: 1, name: "§6裂轨设计图 [传说]", weight: 2, rarity: "legendary", isPityTarget: true },
  // 将旧池的 13 权重载具/日常联动奖励换成原版材料，避免缺少那些包时概率被重算。
  ...STANDARD_LOTTERY_POOLS.find(pool => pool.id === "legendary_featured").items
   .filter(item => item.id.startsWith("minecraft:") || item.id.startsWith("test_gun:")),
  { id: "minecraft:copper_block", amount: 8, name: "铜块 x8", weight: 13, rarity: "rare" },
 ],
});

// 百战升级为神话限定奖池。
export const BAIZHAN_LOTTERY_POOL = Object.freeze({
 ...LIEGUI_LOTTERY_POOL,
 id: "legendary_baizhan",
 icon: "textures/items/redraw/blueprint_baizhan",
 singleCost:4000, tenCost:40000,
 name: "§l§c神话军备箱·百战",
 description: "百战神话蓝图仅限本池抽奖获得，基础概率 2%；最多 30 抽必出，抽中后保底重置。",
 pityPrizeKey: "legendary_baizhan_blueprint",
 items: [
  { key: "legendary_baizhan_blueprint", id: "test_gun:blueprint_baizhan", amount: 1, name: "§c百战设计图 [神话]", weight: 2, rarity: "mythic", isPityTarget: true },
  ...LIEGUI_LOTTERY_POOL.items.filter(item => item.key !== LIEGUI_LOTTERY_POOL.pityPrizeKey),
 ],
});

// Match Baizhan's mythic pricing, filler weights and pity threshold.
export const DBSS_MYTHIC_PRESET = Object.freeze({
 ...BAIZHAN_LOTTERY_POOL,
 id: "preset_mythic_dbss",
 presetCategory: "mythic",
 name: "§l§c神话军备箱·DBSS 裁决者",
 icon: "textures/items/redraw/blueprint_dbss",
 description: "裁决者神话蓝图基础概率 2%，最多 30 抽必出。抽中蓝图后保底重置。",
 pityPrizeKey: "mythic_dbss_blueprint",
 items: [
  { key: "mythic_dbss_blueprint", id: "test_gun:blueprint_dbss", amount: 1, name: "§cDBSS 裁决者设计图 [神话]", weight: 2, rarity: "mythic", isPityTarget: true },
  ...BAIZHAN_LOTTERY_POOL.items.filter(item => !item.isPityTarget),
 ],
});

// 深渊机械神话限定奖池：神话外骨骼蓝图仅限抽奖获得（不可合成），第 40 抽必出。
export const OCTO_MYTHIC_LOTTERY_POOL = Object.freeze({
 id: "mythic_octo",
 name: "§l§c神话军备箱·深渊机械",
 icon: "textures/items/nether_star",
 description: "深渊·四臂机械外骨骼神话蓝图仅限本池抽奖获得（不可合成）；第 40 抽必出。",
 singleCost: 4000,
 tenCost: 40000,
 pityThreshold: 40,
 pityMode: "random_target",
 items: [
  { key: "mythic_octo_arreio", id: "test_gun:blueprint_octo_arreio", amount: 1, name: "§c深渊·四臂机械外骨骼设计图 [神话·限定]", weight: 2, rarity: "mythic", isPityTarget: true },
  ...LIEGUI_LOTTERY_POOL.items.filter(item => item.key !== LIEGUI_LOTTERY_POOL.pityPrizeKey),
 ],
});

export const BUILT_IN_LOTTERY_POOLS = Object.freeze([...STANDARD_LOTTERY_POOLS, LIEGUI_LOTTERY_POOL, BAIZHAN_LOTTERY_POOL, DBSS_MYTHIC_PRESET, OCTO_MYTHIC_LOTTERY_POOL]);

// 战术无人机限定奖池定义 (默认未开启，需管理员在控制台手动开)
export const DRONE_EPIC_LIMITED_POOL = Object.freeze({
 id: "drone_epic_limited",
 name: "§5限定军备·高级战术无人机",
 icon: "textures/drones/items/healing_drone",
 description: "高级战术无人机限定卡池：守护天使、毁灭者、死神；第 20 抽必出随机高级无人机蓝图。",
 singleCost: 1500,
 tenCost: 15000,
 pityThreshold: 20,
 pityMode: "random_target",
 items: [
  { key: "epic_guardian_angel", id: "ab_dr:blueprint_guardian_angel", amount: 1, name: "§5「守护天使」特战医疗机蓝图", weight: 1, rarity: "epic", isPityTarget: true },
  { key: "epic_destroyer", id: "ab_dr:blueprint_destroyer", amount: 1, name: "§5「毁灭者」重装突击机蓝图", weight: 1, rarity: "epic", isPityTarget: true },
  { key: "epic_reaper", id: "ab_dr:blueprint_reaper", amount: 1, name: "§5「死神」腐蚀自爆机蓝图", weight: 1, rarity: "epic", isPityTarget: true },
  { id: "ab_dr:chip_t2", amount: 1, name: "T2 高级火控芯片", weight: 4, rarity: "rare" },
  { id: "ab_dr:chip_t1", amount: 2, name: "T1 基础火控芯片 x2", weight: 5, rarity: "rare" },
  { id: "ab_dr:battery", amount: 2, name: "无人机高能锂电池 x2", weight: 6, rarity: "common" },
  { id: "ab_dr:rotor_motor", amount: 2, name: "高转速旋翼电机 x2", weight: 6, rarity: "common" },
  { id: "ab_dr:frame", amount: 1, name: "无人机碳纤维机架", weight: 5, rarity: "common" },
  { id: "minecraft:iron_block", amount: 2, name: "铁块 x2", weight: 4, rarity: "common" },
  { id: "minecraft:gold_block", amount: 2, name: "金块 x2", weight: 3, rarity: "common" },
  { id: "minecraft:diamond", amount: 3, name: "钻石 x3", weight: 3, rarity: "rare" },
  { id: "minecraft:amethyst_shard", amount: 12, name: "紫水晶碎片 x12", weight: 4, rarity: "rare" },
  { id: "daily:mythic_supply_key", amount: 1, name: "§d神话补给密钥", weight: 2, rarity: "epic" }
 ]
});

export const DRONE_LEGENDARY_FEATURED_CANDIDATES = Object.freeze([
 { key: "drone_aurora", id: "ab_dr:blueprint_aurora", amount: 1, name: "§6「极光天灾」典藏战术母机蓝图", rarity: "legendary" },
 { key: "drone_abyssal", id: "ab_dr:blueprint_abyssal", amount: 1, name: "§6「深渊主宰」典藏战术矩阵蓝图", rarity: "legendary" }
]);

export const DRONE_LEGENDARY_LIMITED_POOL = Object.freeze({
 id: "drone_legendary_limited",
 name: "§6限定军备·典藏战术母机",
 icon: "textures/drones/items/laser_drone",
 description: "限定典藏战术母机蓝图；第 30 抽必出当期 UP 典藏无人机蓝图。",
 singleCost: 2500,
 tenCost: 25000,
 pityThreshold: 30,
 pityMode: "featured",
 featuredWeight: 2,
 defaultFeaturedKey: "drone_aurora",
 featuredCandidates: DRONE_LEGENDARY_FEATURED_CANDIDATES,
 items: [
  { id: "ab_dr:blueprint_guardian_angel", amount: 1, name: "「守护天使」特战医疗机蓝图", weight: 1, rarity: "epic" },
  { id: "ab_dr:blueprint_destroyer", amount: 1, name: "「毁灭者」重装突击机蓝图", weight: 1, rarity: "epic" },
  { id: "ab_dr:blueprint_reaper", amount: 1, name: "「死神」腐蚀自爆机蓝图", weight: 1, rarity: "epic" },
  { id: "ab_dr:chip_t3", amount: 1, name: "T3 典藏矩阵芯片", weight: 3, rarity: "epic" },
  { id: "ab_dr:chip_t2", amount: 2, name: "T2 高级火控芯片 x2", weight: 5, rarity: "rare" },
  { id: "ab_dr:battery", amount: 4, name: "无人机高能锂电池 x4", weight: 6, rarity: "rare" },
  { id: "ab_dr:frame", amount: 2, name: "无人机碳纤维机架 x2", weight: 6, rarity: "common" },
  { id: "ab_dr:rotor_motor", amount: 4, name: "高转速旋翼电机 x4", weight: 6, rarity: "common" },
  { id: "minecraft:netherite_scrap", amount: 2, name: "下界合金碎片 x2", weight: 3, rarity: "epic" },
  { id: "minecraft:diamond", amount: 6, name: "钻石 x6", weight: 4, rarity: "rare" },
  { id: "minecraft:emerald_block", amount: 3, name: "绿宝石块 x3", weight: 4, rarity: "rare" },
  { id: "daily:mythic_supply_key", amount: 2, name: "§d神话补给密钥 x2", weight: 3, rarity: "epic" }
 ]
});

const FILLERS_HEAVY_GUN = [
 { id: "test_gun:part_heavy_barrel", amount: 1, name: "重型加固合金枪管", weight: 3, rarity: "rare" },
 { id: "test_gun:part_drum_mag", amount: 1, name: "大容量弹鼓", weight: 4, rarity: "rare" },
 { id: "test_gun:ammo_rifle", amount: 48, name: "步枪弹药 x48", weight: 7, rarity: "common" },
 { id: "test_gun:ammo_50cal", amount: 16, name: ".50 重型弹药 x16", weight: 5, rarity: "rare" },
 { id: "test_gun:part_barrel", amount: 2, name: "枪管 x2", weight: 6, rarity: "common" },
 { id: "test_gun:part_receiver", amount: 2, name: "机匣 x2", weight: 6, rarity: "common" },
 { id: "minecraft:iron_ingot", amount: 16, name: "铁锭 x16", weight: 5, rarity: "common" },
 { id: "minecraft:diamond", amount: 3, name: "钻石 x3", weight: 4, rarity: "rare" },
];

const FILLERS_SHOTGUN = [
 { id: "test_gun:ammo_shotgun", amount: 24, name: "霰弹药包 x24", weight: 7, rarity: "common" },
 { id: "test_gun:part_drum_mag", amount: 1, name: "连发弹鼓", weight: 4, rarity: "rare" },
 { id: "test_gun:part_barrel", amount: 2, name: "加厚枪管 x2", weight: 6, rarity: "common" },
 { id: "test_gun:part_stock", amount: 2, name: "防震枪托 x2", weight: 6, rarity: "common" },
 { id: "test_gun:part_kevlar_sheet", amount: 2, name: "军规凯夫拉 x2", weight: 4, rarity: "rare" },
 { id: "minecraft:golden_apple", amount: 2, name: "金苹果 x2", weight: 4, rarity: "rare" },
 { id: "minecraft:emerald", amount: 6, name: "绿宝石 x6", weight: 5, rarity: "rare" },
];

const FILLERS_SMG = [
 { id: "test_gun:ammo_45acp", amount: 64, name: "冲锋枪弹药 x64", weight: 7, rarity: "common" },
 { id: "test_gun:part_receiver", amount: 2, name: "精密机匣 x2", weight: 6, rarity: "common" },
 { id: "test_gun:part_stock", amount: 2, name: "折叠枪托 x2", weight: 6, rarity: "common" },
 { id: "test_gun:part_military_fcu", amount: 1, name: "军规火控芯片", weight: 3, rarity: "epic" },
 { id: "test_gun:part_tungsten_bolt", amount: 1, name: "钨钢枪机", weight: 3, rarity: "epic" },
 { id: "minecraft:emerald", amount: 8, name: "绿宝石 x8", weight: 5, rarity: "rare" },
 { id: "minecraft:diamond", amount: 3, name: "钻石 x3", weight: 4, rarity: "rare" },
];

const FILLERS_ENERGY = [
 { id: "test_gun:ammo_battery", amount: 24, name: "高能电池 x24", weight: 6, rarity: "rare" },
 { id: "test_gun:high_pressure_fuel", amount: 6, name: "高压燃料罐 x6", weight: 5, rarity: "rare" },
 { id: "test_gun:part_plasma_core", amount: 1, name: "特殊等离子核心", weight: 4, rarity: "rare" },
 { id: "minecraft:blaze_rod", amount: 6, name: "烈焰棒 x6", weight: 5, rarity: "rare" },
 { id: "minecraft:amethyst_shard", amount: 12, name: "紫水晶碎片 x12", weight: 6, rarity: "common" },
 { id: "minecraft:obsidian", amount: 8, name: "黑曜石 x8", weight: 5, rarity: "common" },
 { id: "minecraft:redstone", amount: 16, name: "红石 x16", weight: 6, rarity: "common" },
];

const FILLERS_SHIELD_ARMOR = [
 { id: "test_gun:part_ceramic_plate", amount: 2, name: "复合陶瓷插板 x2", weight: 5, rarity: "rare" },
 { id: "test_gun:part_kevlar_sheet", amount: 3, name: "军规凯夫拉 x3", weight: 5, rarity: "rare" },
 { id: "test_gun:part_shield_frame", amount: 2, name: "防暴盾牌框架 x2", weight: 6, rarity: "common" },
 { id: "minecraft:iron_block", amount: 2, name: "铁块 x2", weight: 5, rarity: "common" },
 { id: "minecraft:netherite_scrap", amount: 1, name: "下界合金碎片", weight: 3, rarity: "epic" },
 { id: "minecraft:golden_apple", amount: 2, name: "金苹果 x2", weight: 4, rarity: "rare" },
 { id: "minecraft:diamond", amount: 4, name: "钻石 x4", weight: 4, rarity: "rare" },
];

const PRESET_COMMON_FILLERS = FILLERS_HEAVY_GUN;

function makeEpicSinglePool(id, name, icon, adCopy, targetItem, fillers = FILLERS_HEAVY_GUN) {
 return {
  id,
  presetCategory: "epic",
  name,
  icon,
  adCopy,
  description: `单目标史诗限定池（${targetItem.name.replace(/§./g, "")}）；第 20 抽必出。`,
  singleCost: 1200,
  tenCost: 12000,
  pityThreshold: 20,
  pityMode: "random_target",
  items: [{ ...targetItem, weight: 2, rarity: "epic", isPityTarget: true }, ...fillers],
 };
}

function makeLegSinglePool(id, name, icon, adCopy, targetItems, desc, extraFillers = [], baseFillers = FILLERS_HEAVY_GUN) {
 return {
  id,
  presetCategory: "legendary",
  name,
  icon,
  adCopy,
  description: desc,
  singleCost: 2000,
  tenCost: 20000,
  pityThreshold: 30,
  pityMode: "random_target",
  items: [
   ...targetItems.map(t => ({ ...t, weight: 2, rarity: t.rarity ?? "legendary", isPityTarget: true })),
   ...extraFillers,
   ...baseFillers,
  ],
 };
}

/** 史诗预设奖池（一武器/一装备一个奖池，仅含非副本产出的 Epic 物品，一次只开放一个） */
export const EPIC_PRESET_POOLS = Object.freeze([
 makeEpicSinglePool(
  "preset_epic_pkm", "§5史诗限定·Mk 48 烈焰重机枪", "textures/items/redraw/blueprint_pkm",
  "101商会重火力配给！Mk 48 烈焰重机枪史诗蓝图独立卡池限时开放，20抽必得！",
  { key: "epic_pkm", id: "test_gun:blueprint_pkm", amount: 1, name: "§5Mk 48 烈焰重机枪设计图 [史诗]" },
  FILLERS_HEAVY_GUN
 ),
 makeEpicSinglePool(
  "preset_epic_usas12", "§5史诗限定·AA-12 嗜血狂潮", "textures/items/redraw/blueprint_usas12",
  "近战清潮神器！AA-12 嗜血狂潮全自动霰弹史诗蓝图独立卡池开放，20抽必得！",
  { key: "epic_usas12", id: "test_gun:blueprint_usas12", amount: 1, name: "§5AA-12 嗜血狂潮设计图 [史诗]" },
  FILLERS_SHOTGUN
 ),
 makeEpicSinglePool(
  "preset_epic_m1014_ward", "§5史诗限定·RS1-MA「铁幕」", "textures/items/redraw/blueprint_m1014_ward",
  "重装护甲联动增伤！RS1-MA「铁幕」史诗蓝图限时开放，20抽必得！",
  { key: "epic_m1014_ward", id: "test_gun:blueprint_m1014_ward", amount: 1, name: "§5RS1-MA「铁幕」设计图 [史诗]" },
  FILLERS_SHOTGUN
 ),
 makeEpicSinglePool(
  "preset_epic_flamethrower", "§5史诗限定·喷火器「热蚀」", "textures/items/redraw/blueprint_flamethrower",
  "地下通道清剿利器！喷火器「热蚀」史诗蓝图独立卡池限时开启，20抽必得！",
  { key: "epic_flamethrower", id: "test_gun:blueprint_flamethrower", amount: 1, name: "§5喷火器「热蚀」蓝图 [史诗]" },
  FILLERS_ENERGY
 ),
 makeEpicSinglePool(
  "preset_epic_flash_shield", "§5史诗限定·G52 战术闪光盾", "textures/items/redraw/blueprint_flash_shield",
  "突击破点必备！G52 战术闪光盾史诗图纸独立卡池限时开放，20抽必得！",
  { key: "epic_flash_shield", id: "test_gun:blueprint_flash_shield", amount: 1, name: "§5G52 战术闪光盾图纸 [史诗]" },
  FILLERS_SHIELD_ARMOR
 ),
 makeEpicSinglePool(
  "preset_epic_riot_shield", "§5史诗限定·战术反甲防暴盾", "textures/items/redraw/blueprint_riot_shield",
  "前排坚盾配给！战术反甲防暴盾史诗结构图限时开放，20抽必得！",
  { key: "epic_riot_shield", id: "test_gun:blueprint_riot_shield", amount: 1, name: "§5战术反甲防暴盾结构图 [史诗]" },
  FILLERS_SHIELD_ARMOR
 ),
 makeEpicSinglePool(
  "preset_epic_titan", "§5史诗限定·泰坦动力外骨骼", "textures/items/iron_chestplate",
  "动力防护升级！泰坦动力外骨骼装甲史诗蓝图独立卡池限时开放，20抽必得！",
  { key: "epic_titan", id: "test_gun:blueprint_titan_chest", amount: 1, name: "§5泰坦动力外骨骼装甲蓝图 [史诗]" },
  FILLERS_SHIELD_ARMOR
 ),
 {
  id: "preset_epic_armor_tac",
  presetCategory: "epic",
  name: "§5史诗限定·特战夜视护甲套",
  icon: "textures/items/iron_chestplate",
  adCopy: "特战夜视与战术背心！MICH 2000、AirFrame 夜视盔与 JPC 2.0 史诗蓝图限时开放，20抽保底！",
  description: "非副本产出 Epic 特战护甲蓝图；第 20 抽必出其中之一。",
  singleCost: 1200,
  tenCost: 12000,
  pityThreshold: 20,
  pityMode: "random_target",
  items: [
   { key: "epic_mch_fc", id: "test_gun:blueprint_armor_mch_fc", amount: 1, name: "§5MICH 2000 防弹面罩头盔图纸 [史诗]", weight: 1, rarity: "epic", isPityTarget: true },
   { key: "epic_ca_pvs31", id: "test_gun:blueprint_armor_ca_pvs31", amount: 1, name: "§5Crye AirFrame 双目夜视盔图纸 [史诗]", weight: 1, rarity: "epic", isPityTarget: true },
   { key: "epic_jpc_2", id: "test_gun:blueprint_armor_jpc_2", amount: 1, name: "§5Crye JPC 2.0 战术背心图纸 [史诗]", weight: 1, rarity: "epic", isPityTarget: true },
   ...FILLERS_SHIELD_ARMOR,
  ],
 },
 makeEpicSinglePool(
  "preset_epic_drone_guardian", "§5高级无人机·守护天使", "textures/drones/items/healing_drone",
  "战地医疗伴飞！高级无人机「守护天使」蓝图独立卡池开放，20抽必得！",
  { key: "epic_guardian_angel", id: "ab_dr:blueprint_guardian_angel", amount: 1, name: "§5「守护天使」特战医疗机蓝图 [高级]" },
  DRONE_EPIC_LIMITED_POOL.items.filter(i => i.rarity !== "epic")
 ),
 makeEpicSinglePool(
  "preset_epic_drone_destroyer", "§5高级无人机·毁灭者", "textures/drones/items/crossbow_drone",
  "重装火力僚机！高级无人机「毁灭者」蓝图独立卡池开放，20抽必得！",
  { key: "epic_destroyer", id: "ab_dr:blueprint_destroyer", amount: 1, name: "§5「毁灭者」重装突击机蓝图 [高级]" },
  DRONE_EPIC_LIMITED_POOL.items.filter(i => i.rarity !== "epic")
 ),
 makeEpicSinglePool(
  "preset_epic_drone_reaper", "§5高级无人机·死神", "textures/drones/items/poison_drone",
  "腐蚀自爆支援！高级无人机「死神」蓝图独立卡池开放，20抽必得！",
  { key: "epic_reaper", id: "ab_dr:blueprint_reaper", amount: 1, name: "§5「死神」腐蚀自爆机蓝图 [高级]" },
  DRONE_EPIC_LIMITED_POOL.items.filter(i => i.rarity !== "epic")
 ),
 makeEpicSinglePool(
  "preset_epic_yinglong", "§5史诗限定·G-58「应龙」", "textures/items/redraw/blueprint_yinglong",
  "G-58「应龙」史诗蓝图已开放。每20抽内至少获得1张本池专属蓝图。",
  { key: "epic_yinglong", id: "test_gun:blueprint_yinglong", amount: 1, name: "§5G-58「应龙」设计图 [史诗]" }
 ),
 makeEpicSinglePool(
  "preset_epic_night_owl", "§5史诗限定·Tactical Bow · 夜枭", "textures/items/redraw/blueprint_night_owl",
  "夜枭史诗蓝图已开放。每20抽内至少获得1张本池专属蓝图。",
  { key: "epic_night_owl", id: "test_gun:blueprint_night_owl", amount: 1, name: "§5Tactical Bow · 夜枭设计图 [史诗]" }
 ),
 ARMORED_VEHICLE_POOLS[0],
]);

/** 传说预设奖池（一武器/一装备一个奖池，严格排除特斯拉与 MGL，一次只开放一个） */
export const LEGENDARY_PRESET_POOLS = Object.freeze([
 makeLegSinglePool(
  "preset_leg_mp7", "§6传说限定·M7 棱镜「暴走狂潮」", "textures/items/redraw/blueprint_mp7",
  "极速狂潮冲锋！M7 棱镜「暴走狂潮」传说蓝图独立卡池限时开启，30抽必出！",
  [{ key: "leg_mp7", id: "test_gun:blueprint_mp7", amount: 1, name: "§6M7 棱镜「暴走狂潮」核心设计图 [传说]" }],
  "单目标传说池（M7 棱镜）；第 30 抽必出。",
  [{ id: "test_gun:part_tungsten_bolt", amount: 2, name: "钨钢枪机 x2", weight: 4, rarity: "epic" }],
  FILLERS_SMG
 ),
 makeLegSinglePool(
  "preset_leg_commander", "§6传说限定·AKM「群星」", "textures/items/redraw/blueprint_ak47_commander",
  "战场统帅降临！AKM「群星」传说蓝图独立卡池限时开启，30抽必出！",
  [{ key: "leg_commander", id: "test_gun:blueprint_ak47_commander", amount: 1, name: "§6AKM「群星」设计图 [传说]" }],
  "单目标传说池（AKM「群星」）；第 30 抽必出。",
  [{ id: "test_gun:part_military_fcu", amount: 2, name: "军规火控芯片 x2", weight: 4, rarity: "epic" }],
  FILLERS_HEAVY_GUN
 ),
 makeLegSinglePool(
  "preset_leg_kc17_creation", "§6传说限定·KC17「造物纪元」", "textures/items/redraw/blueprint_kc17_creation",
  "KC17「造物纪元」传说蓝图已开放。每30抽内至少获得1张本池专属蓝图。",
  [{ key: "leg_kc17_creation", id: "test_gun:blueprint_kc17_creation", amount: 1, name: "§6KC17「造物纪元」设计图 [传说]" }],
  "本池唯一传说保底为KC17「造物纪元」设计图，抽中后重新计数。"
 ),
 makeLegSinglePool(
  "preset_leg_dualblade_saint", "§6传说限定·双刃剑圣", "textures/items/redraw/blueprint_dualblade_saint",
  "双刃剑圣传说蓝图已开放。每30抽内至少获得1张本池专属蓝图。",
  [{ key: "leg_dualblade_saint", id: "test_gun:blueprint_dualblade_saint", amount: 1, name: "§6双刃剑圣设计图 [传说]" }],
  "本池唯一传说保底为双刃剑圣设计图，抽中后重新计数。"
 ),
 makeLegSinglePool(
  "preset_leg_type19_scroll", "§6传说限定·TYPE-19「丹青万壑」", "textures/items/redraw/blueprint_type19_scroll",
  "TYPE-19「丹青万壑」传说蓝图已开放。每30抽内至少获得1张本池专属蓝图。",
  [{ key: "leg_type19_scroll", id: "test_gun:blueprint_type19_scroll", amount: 1, name: "§6TYPE-19「丹青万壑」设计图 [传说]" }],
  "本池唯一传说保底为TYPE-19「丹青万壑」设计图，抽中后重新计数。"
 ),
 makeLegSinglePool(
  "preset_leg_liegui", "§6传说限定·裂轨 电磁重炮", "textures/items/redraw/blueprint_liegui",
  "高能电磁破甲！裂轨电磁重炮传说蓝图独立卡池限时开启，30抽必出！",
  [{ key: "leg_liegui", id: "test_gun:blueprint_liegui", amount: 1, name: "§6裂轨 电磁重炮设计图 [传说]" }],
  "单目标传说池（裂轨）；第 30 抽必出。",
  [{ id: "test_gun:part_plasma_core", amount: 2, name: "特殊等离子核心 x2", weight: 4, rarity: "epic" }],
  FILLERS_ENERGY
 ),
 makeLegSinglePool(
  "preset_leg_jetpack", "§6传说限定·战术离子喷气背包", "textures/items/nether_star",
  "立体机动制空！战术离子喷气背包传说蓝图独立卡池限时开启，30抽必出！",
  [{ key: "leg_jetpack", id: "test_gun:blueprint_jetpack", amount: 1, name: "§6战术离子喷气背包结构图 [传说]" }],
  "单目标传说池（离子喷气背包）；第 30 抽必出。",
  [],
  FILLERS_ENERGY
 ),
 makeLegSinglePool(
  "preset_leg_hg2", "§6传说限定·军用科技 HG2 重甲", "textures/items/diamond_chestplate",
  "绝对防御降临！军用科技 HG2 全身重甲传说蓝图独立卡池开启，30抽必出！",
  [{ key: "leg_hg2", id: "test_gun:blueprint_armor_mlt_hg2", amount: 1, name: "§6军用科技 HG2 全身重甲图纸 [传说]" }],
  "单目标传说池（HG2 重甲）；第 30 抽必出。",
  [],
  FILLERS_SHIELD_ARMOR
 ),
 makeLegSinglePool(
  "preset_leg_killa", "§6传说限定·6B13「基拉」防弹衣", "textures/items/diamond_chestplate",
  "突击重甲配给！6B13「基拉」突击防弹衣传说蓝图独立卡池开启，30抽必出！",
  [{ key: "leg_killa", id: "test_gun:blueprint_armor_killa_6b13", amount: 1, name: "§66B13「基拉」突击防弹衣图纸 [传说]" }],
  "单目标传说池（6B13 基拉）；第 30 抽必出。",
  [],
  FILLERS_SHIELD_ARMOR
 ),
 makeLegSinglePool(
  "preset_leg_gpnvg", "§6传说限定·Ops-Core 四目夜视盔", "textures/items/diamond_helmet",
  "夜间全域视野！Ops-Core 四目全景夜视盔传说蓝图独立卡池开启，30抽必出！",
  [{ key: "leg_gpnvg", id: "test_gun:blueprint_armor_ocf_gpnvg18", amount: 1, name: "§6Ops-Core FAST 四目全景夜视盔图纸 [传说]" }],
  "单目标传说池（四目夜视盔）；第 30 抽必出。",
  [],
  FILLERS_SHIELD_ARMOR
 ),
 makeLegSinglePool(
  "preset_leg_fortress", "§6传说限定·堡垒重型防暴套装", "textures/items/diamond_chestplate",
  "重装堡垒防线！堡垒重型防暴护甲套装传说蓝图限时开启，30抽必出！",
  [
   { key: "leg_mob_chest", id: "test_gun:blueprint_armor_mob_chest", amount: 1, name: "§6堡垒重型防暴护甲设计图 [传说]" },
   { key: "leg_mob_pants", id: "test_gun:blueprint_armor_mob_pants", amount: 1, name: "§6堡垒重型防暴腿甲设计图 [传说]" },
   { key: "leg_mob_mask", id: "test_gun:blueprint_armor_mob_mask", amount: 1, name: "§6堡垒重装全覆式头盔设计图 [传说]" },
  ],
  "堡垒重型防暴套装传说池；第 30 抽必出。",
  [],
  FILLERS_SHIELD_ARMOR
 ),
 makeLegSinglePool(
  "preset_leg_drone_aurora", "§6典藏无人机·极光天灾", "textures/drones/items/laser_drone",
  "典藏母机巡航！极光天灾典藏无人机蓝图独立卡池限时开启，30抽必出！",
  [{ key: "drone_aurora", id: "ab_dr:blueprint_aurora", amount: 1, name: "§6「极光天灾」典藏战术母机蓝图 [典藏]" }],
  "单目标典藏无人机池（极光天灾）；第 30 抽必出。",
  DRONE_LEGENDARY_LIMITED_POOL.items.filter(i => i.rarity !== "legendary"),
  []
 ),
 makeLegSinglePool(
  "preset_leg_drone_abyssal", "§6典藏无人机·深渊主宰", "textures/drones/items/laser_drone",
  "深渊矩阵降临！深渊主宰典藏无人机蓝图独立卡池限时开启，30抽必出！",
  [{ key: "drone_abyssal", id: "ab_dr:blueprint_abyssal", amount: 1, name: "§6「深渊主宰」典藏战术矩阵蓝图 [典藏]" }],
  "单目标典藏无人机池（深渊主宰）；第 30 抽必出。",
  DRONE_LEGENDARY_LIMITED_POOL.items.filter(i => i.rarity !== "legendary"),
  []
 ),
 makeLegSinglePool(
  "preset_leg_m134", "§6传说限定·M134 火神加特林", "textures/items/redraw/blueprint_m134",
  "200发重型弹链！主动技能强化后50发子弹 100%暴击 + 10%吸血 + 20%伤害，30抽必出！",
  [{ key: "leg_m134", id: "test_gun:blueprint_m134", amount: 1, name: "§6M134「火神加特林」设计图 [传说]" }],
  "单目标传说池（M134 火神加特林）；第 30 抽必出。"
 ),
 makeLegSinglePool(
  "preset_leg_javelin", "§6传说限定·Javelin 标枪导弹", "textures/items/redraw/blueprint_javelin",
  "潜行锁定自瞄！高爆穿甲追踪导弹（不破坏地形），30抽必出！",
  [{ key: "leg_javelin", id: "test_gun:blueprint_javelin", amount: 1, name: "§6Javelin「标枪导弹」设计图 [传说]" }],
  "单目标传说池（Javelin 标枪导弹）；第 30 抽必出。"
 ),
 makeLegSinglePool(
  "preset_leg_guts", "§6传说限定·Carnage「铁胆」", "textures/items/redraw/blueprint_guts",
  "Carnage「铁胆」传说蓝图已开放。每30抽内至少获得1张本池专属蓝图。",
  [{ key: "leg_guts", id: "test_gun:blueprint_guts", amount: 1, name: "§6Carnage「铁胆」设计图 [传说]" }],
  "本池唯一传说保底为Carnage「铁胆」设计图，抽中后重新计数。"
 ),
 makeLegSinglePool(
  "preset_leg_malorian_3516", "§6传说限定·马洛里安 3516「银手」", "textures/items/redraw/blueprint_malorian_3516",
  "马洛里安 3516「银手」传说蓝图已开放。每30抽内至少获得1张本池专属蓝图。",
  [{ key: "leg_malorian_3516", id: "test_gun:blueprint_malorian_3516", amount: 1, name: "§6马洛里安 3516「银手」设计图 [传说]" }],
  "本池唯一传说保底为马洛里安 3516「银手」设计图，抽中后重新计数。"
 ),
 makeLegSinglePool(
  "preset_leg_overwatch", "§6传说限定·SPT32「守望」", "textures/items/redraw/blueprint_overwatch",
  "SPT32「守望」传说蓝图已开放。每30抽内至少获得1张本池专属蓝图。",
  [{ key: "leg_overwatch", id: "test_gun:blueprint_overwatch", amount: 1, name: "§6SPT32「守望」设计图 [传说]" }],
  "本池唯一传说保底为SPT32「守望」设计图，抽中后重新计数。"
 ),
 ARMORED_VEHICLE_POOLS[1],
]);

/** 神话限定奖池（章鱼博士，由管理员手动开启/关闭） */
export const MYTHIC_PRESET_POOL = Object.freeze({
 ...OCTO_MYTHIC_LOTTERY_POOL,
 id: "preset_mythic_octo",
 presetCategory: "mythic",
 name: "§l§c神话限定·章鱼博士深渊机械",
 adCopy: "【全服通告·神话降临】章鱼博士四臂机械外骨骼神话限定卡池已由管理员手动开启！40抽必出唯一神话蓝图！",
});

// Keep the existing pool ID so previously accumulated pity still applies.
export const BAIZHAN_MYTHIC_PRESET = {...BAIZHAN_LOTTERY_POOL,id:"preset_leg_baizhan",presetCategory:"mythic"};
