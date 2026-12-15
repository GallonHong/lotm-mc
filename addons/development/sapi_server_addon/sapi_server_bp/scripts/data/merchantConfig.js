export const VANILLA_DAILY_SELL_CAP = 8000;

export const MERCHANT_CATEGORIES = Object.freeze([
 {
  "id": "industry",
  "name": "§b工业物资商",
  "description": "白绿常备 · 蓝紫每日限购 · 金红与游戏券共享周限额",
  "icon": "textures/items/industry/mechanical",
  "items": [
    {
      "id": "test_gun:part_barrel",
      "name": "§f标准精密枪管 §r§f[普通]§r",
      "icon": "textures/parts/part_barrel",
      "buyPrice": 180,
      "sellPrice": 18,
      "sellGroup": "industry"
    },
    {
      "id": "test_gun:part_receiver",
      "name": "§f冲压击发机匣 §r§f[普通]§r",
      "icon": "textures/parts/part_receiver",
      "buyPrice": 220,
      "sellPrice": 22,
      "sellGroup": "industry"
    },
    {
      "id": "test_gun:part_stock",
      "name": "§f战术聚合物枪托 §r§f[普通]§r",
      "icon": "textures/parts/part_stock",
      "buyPrice": 140,
      "sellPrice": 7,
      "sellGroup": "industry"
    },
    {
      "id": "test_gun:part_fabric_rag",
      "name": "§f粗制纤维布匹 §r§f[普通]§r",
      "icon": "textures/parts/part_fabric_rag",
      "buyPrice": 80,
      "sellPrice": 2,
      "sellGroup": "industry"
    },
    {
      "id": "test_gun:part_mechanical",
      "name": "§f机械零件 §r§f[普通]§r",
      "icon": "textures/items/industry/mechanical",
      "buyPrice": 120,
      "sellPrice": 24,
      "sellGroup": "industry"
    },
    {
      "id": "test_gun:part_plastic",
      "name": "§f塑料 §r§f[普通]§r",
      "icon": "textures/items/industry/plastic",
      "buyPrice": 100,
      "sellPrice": 14,
      "sellGroup": "industry"
    },
    {
      "id": "test_gun:part_sewing_kit",
      "name": "§a战术针线包 §r§a[优良]§r",
      "icon": "textures/parts/part_sewing_kit",
      "buyPrice": 70,
      "sellPrice": 8,
      "sellGroup": "industry"
    },
    {
      "id": "test_gun:part_drum_mag",
      "name": "§a高容量扩容弹筒 §r§a[优良]§r",
      "icon": "textures/parts/drum_mag_inventory_generated",
      "buyPrice": 260,
      "sellPrice": 32,
      "sellGroup": "industry"
    },
    {
      "id": "test_gun:part_shield_frame",
      "name": "§a钛合金防暴骨架 §r§a[优良]§r",
      "icon": "textures/parts/part_shield_frame",
      "buyPrice": 780,
      "sellPrice": 90,
      "sellGroup": "industry"
    },
    {
      "id": "test_gun:part_nylon",
      "name": "§a尼龙布 §r§a[优良]§r",
      "icon": "textures/items/industry/nylon",
      "buyPrice": 350,
      "sellPrice": 20,
      "sellGroup": "industry"
    },
    {
      "id": "test_gun:part_tape",
      "name": "§a工业胶带 §r§a[优良]§r",
      "icon": "textures/items/industry/tape",
      "buyPrice": 300,
      "sellPrice": 35,
      "sellGroup": "industry"
    },
    {
      "id": "test_gun:part_electronics",
      "name": "§a电子元件 §r§a[优良]§r",
      "icon": "textures/items/industry/electronics",
      "buyPrice": 280,
      "sellPrice": 28,
      "sellGroup": "industry"
    },
    {
      "id": "test_gun:part_ceramic_plate",
      "name": "§9复合陶瓷防弹插板 §r§9[稀有]§r",
      "icon": "textures/parts/part_ceramic_plate",
      "buyPrice": 1200,
      "sellPrice": 20,
      "sellGroup": "industry",
      "dailyLimit": 5
    },
    {
      "id": "test_gun:part_kevlar_sheet",
      "name": "§9军规凯夫拉防弹纤维 §r§9[稀有]§r",
      "icon": "textures/parts/part_kevlar_sheet",
      "buyPrice": 1000,
      "sellPrice": 10,
      "sellGroup": "industry",
      "dailyLimit": 5
    },
    {
      "id": "test_gun:part_heavy_barrel",
      "name": "§9重型加固合金枪管 §r§9[稀有]§r",
      "icon": "textures/parts/part_heavy_barrel",
      "buyPrice": 1500,
      "sellPrice": 160,
      "sellGroup": "industry",
      "dailyLimit": 3
    },
    {
      "id": "test_gun:part_circuit",
      "name": "§9精密电路板 §r§9[稀有]§r",
      "icon": "textures/items/industry/circuit",
      "buyPrice": 1200,
      "sellPrice": 95,
      "sellGroup": "industry",
      "dailyLimit": 5
    },
    {
      "id": "test_gun:part_coating",
      "name": "§9高分子涂层 §r§9[稀有]§r",
      "icon": "textures/items/industry/coating",
      "buyPrice": 1500,
      "sellPrice": 100,
      "sellGroup": "industry",
      "dailyLimit": 5
    },
    {
      "id": "test_gun:part_tech_data",
      "name": "§d电子科技资料 §r§d[史诗]§r",
      "icon": "textures/items/part_tech_data",
      "buyPrice": 4500,
      "sellPrice": 15,
      "sellGroup": "industry",
      "dailyLimit": 2
    },
    {
      "id": "test_gun:part_mech_chip",
      "name": "§d机械数据芯片 §r§d[史诗]§r",
      "icon": "textures/items/part_mech_chip",
      "buyPrice": 5000,
      "sellPrice": 250,
      "sellGroup": "industry",
      "dailyLimit": 2
    },
    {
      "id": "test_gun:part_nano",
      "name": "§6纳米复合材料 §r§6[传说]§r",
      "icon": "textures/items/industry/nano",
      "buyPrice": 12800,
      "limitType": "weekly",
      "limit": 3,
      "key": "industry_nano"
    },
    {
      "id": "test_gun:part_superalloy",
      "name": "§6超导合金 §r§6[传说]§r",
      "icon": "textures/items/industry/superalloy",
      "buyPrice": 16800,
      "limitType": "weekly",
      "limit": 3,
      "key": "industry_superalloy"
    },
    {
      "id": "test_gun:part_dark_crystal",
      "name": "§c暗物质结晶 §r§c[神话]§r",
      "icon": "textures/items/industry/dark_crystal",
      "buyPrice": 58888,
      "limitType": "weekly",
      "limit": 1,
      "key": "industry_dark_crystal"
    }
  ]
},
 {
  id: "supplies", name: "§a杂货商", icon: "textures/items/apple", description: "按用途购买合成材料、食物、医疗品并回收原版物资。",
  subcategories: [
   {
    id: "crafting", name: "§e纸张与基础合成", icon: "textures/items/paper", description: "图纸、布料、容器和通用工作台材料。",
    items: [
     { id: "minecraft:paper", name: "纸", buyPrice: 4, sellPrice: 2, sellGroup: "vanilla" },
     { id: "minecraft:ink_sac", name: "墨囊", buyPrice: 10, sellPrice: 5, sellGroup: "vanilla" },
     { id: "minecraft:black_dye", name: "黑色染料", buyPrice: 10, sellPrice: 5, sellGroup: "vanilla" },
     { id: "minecraft:blue_dye", name: "蓝色染料", buyPrice: 10, sellPrice: 5, sellGroup: "vanilla" },
     { id: "minecraft:red_dye", name: "红色染料", buyPrice: 10, sellPrice: 5, sellGroup: "vanilla" },
     { id: "minecraft:glass_bottle", name: "玻璃瓶", buyPrice: 6, sellPrice: 2, sellGroup: "vanilla" },
     { id: "minecraft:glass", name: "玻璃", buyPrice: 5, sellPrice: 2, sellGroup: "vanilla" },
     { id: "minecraft:clay_ball", name: "黏土球", buyPrice: 6, sellPrice: 2, sellGroup: "vanilla" },
     { id: "minecraft:stick", name: "木棍", buyPrice: 2, sellPrice: 1, sellGroup: "vanilla" },
     { id: "minecraft:string", name: "线", buyPrice: 8, sellPrice: 5, sellGroup: "vanilla" },
     { id: "minecraft:leather", name: "皮革", buyPrice: 12, sellPrice: 8, sellGroup: "vanilla" },
     { id: "minecraft:white_wool", name: "白色羊毛", buyPrice: 14, sellPrice: 7, sellGroup: "vanilla" },
     { id: "minecraft:oak_log", name: "橡木原木", buyPrice: 10, sellPrice: 4, sellGroup: "vanilla" },
     { id: "minecraft:oak_planks", name: "橡木木板", buyPrice: 3, sellPrice: 1, sellGroup: "vanilla" },
     { id: "minecraft:oak_leaves", name: "橡树树叶", buyPrice: 4, sellPrice: 1, sellGroup: "vanilla" },
     { id: "minecraft:oak_boat", name: "橡木船", buyPrice: 20, sellPrice: 8, sellGroup: "vanilla" },
     { id: "minecraft:chest", name: "箱子", buyPrice: 24, sellPrice: 10, sellGroup: "vanilla" },
    ],
   },
   {
    id: "metals", name: "§6金属与能源材料", icon: "textures/items/iron_ingot", description: "枪械、护甲、载具和高级组件常用资源。",
    items: [
     { id: "minecraft:coal", name: "煤炭", buyPrice: 8, sellPrice: 4, sellGroup: "vanilla" },
     { id: "minecraft:charcoal", name: "木炭", buyPrice: 8, sellPrice: 4, sellGroup: "vanilla" },
     { id: "minecraft:copper_ingot", name: "铜锭", buyPrice: 16, sellPrice: 10, sellGroup: "vanilla" },
     { id: "minecraft:copper_block", name: "铜块", buyPrice: 144, sellPrice: 88, sellGroup: "vanilla" },
     { id: "minecraft:iron_nugget", name: "铁粒", buyPrice: 3, sellPrice: 1, sellGroup: "vanilla" },
     { id: "minecraft:iron_ingot", name: "铁锭", buyPrice: 24, sellPrice: 15, sellGroup: "vanilla" },
     { id: "minecraft:iron_block", name: "铁块", buyPrice: 216, sellPrice: 130, sellGroup: "vanilla" },
     { id: "minecraft:smooth_stone", name: "平滑石头", buyPrice: 6, sellPrice: 2, sellGroup: "vanilla" },
     { id: "minecraft:gold_nugget", name: "金粒", buyPrice: 4, sellPrice: 2, sellGroup: "vanilla" },
     { id: "minecraft:gold_ingot", name: "金锭", buyPrice: 36, sellPrice: 22, sellGroup: "vanilla" },
     { id: "minecraft:gold_block", name: "金块", buyPrice: 324, sellPrice: 195, sellGroup: "vanilla" },
     { id: "minecraft:redstone", name: "红石", buyPrice: 9, sellPrice: 5, sellGroup: "vanilla" },
     { id: "minecraft:redstone_block", name: "红石块", buyPrice: 81, sellPrice: 45, sellGroup: "vanilla" },
     { id: "minecraft:quartz", name: "下界石英", buyPrice: 18, sellPrice: 9, sellGroup: "vanilla" },
     { id: "minecraft:amethyst_shard", name: "紫水晶碎片", buyPrice: 30, sellPrice: 15, sellGroup: "vanilla" },
     { id: "minecraft:emerald", name: "绿宝石", buyPrice: 60, sellPrice: 35, sellGroup: "vanilla" },
     { id: "minecraft:diamond", name: "钻石", buyPrice: 160, sellPrice: 100, sellGroup: "vanilla" },
     { id: "minecraft:diamond_block", name: "钻石块", buyPrice: 1440, sellPrice: 880, sellGroup: "vanilla" },
     { id: "minecraft:obsidian", name: "黑曜石", buyPrice: 48, sellPrice: 24, sellGroup: "vanilla" },
     { id: "minecraft:netherite_scrap", name: "下界合金碎片", buyPrice: 500, sellPrice: 260, sellGroup: "vanilla" },
     { id: "minecraft:netherite_ingot", name: "下界合金锭", buyPrice: 2200, sellPrice: 1100, sellGroup: "vanilla" },
    ],
   },
   {
    id: "mechanical", name: "§b机械与功能组件", icon: "textures/items/compass_item", description: "载具、瞄具、电子设备及特殊武器配方材料。",
    items: [
     { id: "minecraft:iron_bars", name: "铁栏杆", buyPrice: 10, sellPrice: 5, sellGroup: "vanilla" },
     { id: "minecraft:lever", name: "拉杆", buyPrice: 6, sellPrice: 2, sellGroup: "vanilla" },
     { id: "minecraft:piston", name: "活塞", buyPrice: 45, sellPrice: 20, sellGroup: "vanilla" },
     { id: "minecraft:compass", name: "指南针", buyPrice: 70, sellGroup: "vanilla" },
     { id: "minecraft:spyglass", name: "望远镜", buyPrice: 60, sellPrice: 25, sellGroup: "vanilla" },
     { id: "minecraft:lightning_rod", name: "避雷针", buyPrice: 35, sellPrice: 15, sellGroup: "vanilla" },
     { id: "minecraft:tnt", name: "TNT", buyPrice: 120, sellPrice: 50, sellGroup: "vanilla" },
     { id: "minecraft:flint", name: "燧石", buyPrice: 8, sellPrice: 4, sellGroup: "vanilla" },
     { id: "minecraft:firework_rocket", name: "烟花火箭", buyPrice: 18, sellPrice: 7, sellGroup: "vanilla" },
    ],
   },
   {
    id: "food", name: "§a食物与农作物", icon: "textures/items/bread", description: "日常补给及罐头、药品配方所需食材。",
    items: [
     { id: "minecraft:bread", name: "面包", buyPrice: 8, sellPrice: 3, sellGroup: "vanilla" },
     { id: "minecraft:cooked_beef", name: "熟牛肉", buyPrice: 18, sellPrice: 7, sellGroup: "vanilla" },
     { id: "minecraft:apple", name: "苹果", buyPrice: 10, sellPrice: 4, sellGroup: "vanilla" },
     { id: "minecraft:beef", name: "生牛肉", buyPrice: 10, sellPrice: 4, sellGroup: "vanilla" },
     { id: "minecraft:porkchop", name: "生猪排", buyPrice: 10, sellPrice: 4, sellGroup: "vanilla" },
     { id: "minecraft:chicken", name: "生鸡肉", buyPrice: 8, sellPrice: 3, sellGroup: "vanilla" },
     { id: "minecraft:cod", name: "生鳕鱼", buyPrice: 8, sellPrice: 3, sellGroup: "vanilla" },
     { id: "minecraft:salmon", name: "生鲑鱼", buyPrice: 10, sellPrice: 4, sellGroup: "vanilla" },
     { id: "minecraft:wheat", name: "小麦", buyPrice: 5, sellPrice: 2, sellGroup: "vanilla" },
     { id: "minecraft:beetroot", name: "甜菜根", buyPrice: 5, sellPrice: 2, sellGroup: "vanilla" },
     { id: "minecraft:sugar", name: "糖", buyPrice: 5, sellPrice: 2, sellGroup: "vanilla" },
     { id: "minecraft:carrot", name: "胡萝卜", buyPrice: 6, sellPrice: 2, sellGroup: "vanilla" },
     { id: "minecraft:baked_potato", name: "烤马铃薯", buyPrice: 8, sellPrice: 3, sellGroup: "vanilla" },
     { id: "minecraft:sweet_berries", name: "甜浆果", buyPrice: 6, sellPrice: 2, sellGroup: "vanilla" },
     { id: "minecraft:dried_kelp", name: "干海带", buyPrice: 4, sellPrice: 1, sellGroup: "vanilla" },
     { id: "minecraft:honey_bottle", name: "蜂蜜瓶", buyPrice: 22, sellPrice: 8, sellGroup: "vanilla" },
     { id: "minecraft:cocoa_beans", name: "可可豆", buyPrice: 8, sellPrice: 3, sellGroup: "vanilla" },
     { id: "minecraft:brown_mushroom", name: "棕色蘑菇", buyPrice: 9, sellPrice: 3, sellGroup: "vanilla" },
    ],
   },
   {
    id: "mob_loot", name: "§c怪物与炼药材料", icon: "textures/items/spider_eye", description: "火药、骨头、黏液以及下界掉落物。",
    items: [
     { id: "minecraft:rotten_flesh", name: "腐肉", buyPrice: 5, sellPrice: 3, sellGroup: "vanilla" },
     { id: "minecraft:bone", name: "骨头", buyPrice: 7, sellPrice: 4, sellGroup: "vanilla" },
     { id: "minecraft:slime_ball", name: "黏液球", buyPrice: 16, sellPrice: 10, sellGroup: "vanilla" },
     { id: "minecraft:gunpowder", name: "火药", buyPrice: 12, sellPrice: 8, sellGroup: "vanilla" },
     { id: "minecraft:spider_eye", name: "蜘蛛眼", buyPrice: 12, sellPrice: 5, sellGroup: "vanilla" },
     { id: "minecraft:glistering_melon_slice", name: "闪烁的西瓜片", buyPrice: 40, sellPrice: 16, sellGroup: "vanilla" },
     { id: "minecraft:glowstone_dust", name: "荧石粉", buyPrice: 24, sellPrice: 10, sellGroup: "vanilla" },
     { id: "minecraft:blaze_powder", name: "烈焰粉", buyPrice: 32, sellPrice: 14, sellGroup: "vanilla" },
     { id: "minecraft:blaze_rod", name: "烈焰棒", buyPrice: 55, sellPrice: 24, sellGroup: "vanilla" },
     { id: "minecraft:ender_pearl", name: "末影珍珠", buyPrice: 65, sellPrice: 28, sellGroup: "vanilla" },
     { id: "minecraft:feather", name: "羽毛", buyPrice: 6, sellPrice: 2, sellGroup: "vanilla" },
    ],
   },
   {
    id: "medical", name: "§d医疗与生存用品", icon: "textures/items/potion_bottle_heal", description: "载具 Addon 的饮水、止痛和急救用品。",
    items: [
     { id: "ab_ve:bottle_water", name: "瓶装水", buyPrice: 18, sellPrice: 0 },
     { id: "ab_ve:bandage", name: "绷带", buyPrice: 80, sellPrice: 0 },
     { id: "ab_ve:painkiller", name: "止痛药", buyPrice: 140, sellPrice: 0 },
     { id: "ab_ve:splint", name: "夹板", buyPrice: 120, sellPrice: 0 },
     { id: "ab_ve:antidote", name: "解毒剂", buyPrice: 220, sellPrice: 0 },
     { id: "ab_ve:first_aid", name: "急救包", buyPrice: 320, sellPrice: 0 },
     { id: "ab_ve:adrenaline", name: "肾上腺素", buyPrice: 380, sellPrice: 0 },
    ],
   },
  ],
 },
 {
  id: "armory", name: "§c军火商", icon: "textures/items/iron_sword", description: "弹药和稀有蓝图，半成品请前往工业物资商。",
  items: [
   { id: "test_gun:ammo_45acp", name: "手枪/冲锋枪弹 ×50", buyPrice: 180, bundleAmount: 50 },
   { id: "test_gun:ammo_rifle", name: "步枪弹 ×30", buyPrice: 180, bundleAmount: 30 },
   { id: "test_gun:ammo_shotgun", name: "霰弹 ×12", buyPrice: 220, bundleAmount: 12 },
   { id: "test_gun:ammo_belt_100", name: "机枪弹链 ×100", buyPrice: 700, bundleAmount: 1 },
   { id: "test_gun:ammo_50cal", name: ".50 ×10", buyPrice: 400, bundleAmount: 10 },
   { id: "test_gun:ammo_battery", name: "电池 ×20", buyPrice: 350, bundleAmount: 20 },
   { id: "test_gun:ammo_40mm", name: "40mm ×4", buyPrice: 1200, bundleAmount: 4 },
   { id: "test_gun:ammo_rocket", name: "火箭 ×1", buyPrice: 800, bundleAmount: 1 },




   { id: "test_gun:blueprint_scarh", name: "M7 哨戒突击步枪蓝图", buyPrice: 1200 },
   { id: "test_gun:blueprint_svd", name: "Mk 14 EBR Rare 蓝图", buyPrice: 1800 },
   { id: "test_gun:blueprint_p90", name: "P90 Rare 蓝图", buyPrice: 1000 },
  ],
 },
 {
  id: "advanced_armory", name: "§5高级军备商", icon: "textures/items/nether_star", description: "限定装备蓝图，半成品请前往工业物资商。",
  items: [
   { id: "test_gun:zu23", name: "ZU-23-2 双管机炮 · 成品", icon: "textures/items/redraw/zu23", buyPrice: 120000, sellPrice: 0 },
   { id: "test_gun:m777", name: "M777 榴弹炮 · 成品", icon: "textures/items/redraw/m777", buyPrice: 160000, sellPrice: 0 },
   { id: "test_gun:blueprint_flash_shield", name: "G52 闪光盾蓝图", buyPrice: 26000, dailyLimit: 1 },
   { id: "test_gun:blueprint_wa2000", name: "WA2000「精密连狙」蓝图", buyPrice: 28000, dailyLimit: 1 },





  ],
 },
 {
  id: "vehicles", name: "§6载具与生活商", icon: "textures/items/minecart_normal", description: "载具蓝图、保险箱、贩卖机、零件与末日生活设施。",
  items: [
   { id: "sapi:secure_safe_deployer", name: "加固密码保险箱", icon: "textures/items/secure_safe", buyPrice: 15000, sellPrice: 0, dailyLimit: 1 },
   { id: "sapi:player_vending_machine_deployer", name: "玩家实体贩卖机", icon: "textures/items/player_vending_machine", buyPrice: 15000, sellPrice: 0, dailyLimit: 1 },
   { id: "xypiano:piano_item", name: "钢琴", icon: "textures/items/piano_item", buyPrice: 20000, sellPrice: 0 },
   { id: "vol_arcade:cartridge_dino", name: "街机·慢跑比利", icon: "textures/volcano/arcade/ui/guide/games/cartridge_dino", buyPrice: 10000, sellPrice: 0 },
   { id: "vol_arcade:cartridge_dance", name: "街机·节拍冲刺", icon: "textures/volcano/arcade/ui/guide/games/cartridge_dance", buyPrice: 10000, sellPrice: 0 },
   { id: "vol_arcade:cartridge_bonk", name: "街机·敲地鼠", icon: "textures/volcano/arcade/ui/guide/games/cartridge_bonk", buyPrice: 10000, sellPrice: 0 },
   { id: "vol_arcade:cartridge_memory", name: "街机·记忆", icon: "textures/volcano/arcade/ui/guide/games/cartridge_memory", buyPrice: 10000, sellPrice: 0 },
   { id: "vol_arcade:cartridge_balldrop", name: "街机·落球", icon: "textures/volcano/arcade/ui/guide/games/cartridge_ball_drop", buyPrice: 10000, sellPrice: 0 },
   { id: "vol_arcade:cartridge_claw", name: "街机·抓娃娃机", icon: "textures/volcano/arcade/ui/guide/games/cartridge_claw", buyPrice: 50000, sellPrice: 0 },
   { id: "ab_ve:medical_station_spawner", name: "联盟医疗站", icon: "textures/items/medic/first_aid", buyPrice: 12000, sellPrice: 0 },
   { id: "ab_ve:training_target_spawner", name: "枪械训练靶", icon: "textures/blocks/target_side", buyPrice: 5000, sellPrice: 0 },
   { id: "survival_vehicle:blueprint_truck", name: "皮卡蓝图", buyPrice: 25000, dailyLimit: 1 },
   { id: "survival_vehicle:blueprint_ambulance", name: "救护车蓝图", buyPrice: 40000, dailyLimit: 1 },
   { id: "survival_vehicle:blueprint_helicopter", name: "军用直升机蓝图", buyPrice: 80000, dailyLimit: 1 },
   { id: "survival_vehicle:vehicle_engine", name: "载具引擎", buyPrice: 1800, sellPrice: 700, sellGroup: "controlled" },
   { id: "survival_vehicle:vehicle_battery", name: "载具电池", buyPrice: 1200, sellPrice: 450, sellGroup: "controlled" },
   { id: "survival_vehicle:vehicle_tire", name: "载具轮胎", buyPrice: 600, sellPrice: 220, sellGroup: "controlled" },
   { id: "survival_vehicle:vehicle_chassis", name: "载具底盘", buyPrice: 3000, sellPrice: 1000, sellGroup: "controlled" },
   { id: "survival_vehicle:heli_rotor", name: "直升机旋翼", buyPrice: 5000, sellPrice: 1800, sellGroup: "controlled" },
  ],
 },
 {
  id: "drones",
  name: "§b战术无人机商",
  icon: "textures/drones/items/laser_drone",
  description: "战术无人机图纸、控制元件与高能电池",
  items: [
   { id: "ab_dr:battery", name: "无人机高能锂电池", buyPrice: 600, sellPrice: 28, sellGroup: "industry" },
   { id: "ab_dr:frame", name: "无人机机架", buyPrice: 800, sellPrice: 40, sellGroup: "industry" },
   { id: "ab_dr:rotor_motor", name: "高转速旋翼电机", buyPrice: 500, sellPrice: 30, sellGroup: "industry" },
   { id: "ab_dr:chip_t1", name: "T1 基础火控芯片", buyPrice: 1200, sellPrice: 70, sellGroup: "industry" },
   { id: "ab_dr:chip_t2", name: "T2 高级火控芯片", buyPrice: 3500, sellPrice: 180, sellGroup: "industry" },
   { id: "ab_dr:chip_t3", name: "T3 典藏矩阵芯片", buyPrice: 9000, sellPrice: 480, sellGroup: "industry" },
   { id: "ab_dr:blueprint_lifeline", name: "「生命线」急救机蓝图", buyPrice: 8000, dailyLimit: 1 },
   { id: "ab_dr:blueprint_punisher", name: "「惩戒者」突击机蓝图", buyPrice: 8000, dailyLimit: 1 },
   { id: "ab_dr:blueprint_specter", name: "「幽灵」激光机蓝图", buyPrice: 8000, dailyLimit: 1 },
   { id: "ab_dr:blueprint_kamikaze", name: "「神风」自爆机蓝图", buyPrice: 8000, dailyLimit: 1 },
   { id: "ab_dr:blueprint_gale", name: "「疾风」增幅机蓝图", buyPrice: 15000, dailyLimit: 1 },
  ],
 },
]);
