/**
 * 公益服单轨战令配置（40级，无典藏战令，无载具，无人机仅限普通/稀有，蓝图可重复获取）
 */
export const BATTLE_PASS_CONFIG = {
  seasonId: "S1",
  seasonName: "S1 · 明日重启",
  durationDays: 30,
  maxLevel: 40,
  expPerLevel: 1000,
  overflowStepExp: 1000,
  uiTitle: "§l§6幸存者通行证§r",
  /** 普通/稀有无人机蓝图池（严格低于高级） */
  lowTierDroneBlueprints: [
    { id: "ab_dr:blueprint_hummingbird", name: "蜂鸟无人机蓝图 (普通)" },
    { id: "ab_dr:blueprint_camel", name: "骆驼无人机蓝图 (稀有)" },
    { id: "ab_dr:blueprint_gale", name: "疾风无人机蓝图 (稀有)" },
    { id: "ab_dr:blueprint_lifeline", name: "生命线无人机蓝图 (稀有)" },
  ],
  /** 40级终极自选蓝图（可重复获取） */
  finalChoiceBlueprints: [
    {
      id: "test_gun:blueprint_arc",
      name: "特斯拉电弧发射器蓝图",
      icon: "textures/items/redraw/blueprint_arc",
      desc: "链式电弧群伤武器蓝图",
    },
    {
      id: "test_gun:blueprint_mgl",
      name: "M32 MGL 榴弹发射器蓝图",
      icon: "textures/items/redraw/blueprint_mgl",
      desc: "高爆连发榴弹发射器蓝图",
    },
    {
      id: "test_gun:blueprint_guts",
      name: "铁胆蓝图",
      icon: "textures/items/redraw/blueprint_guts",
      desc: "传说霰弹枪蓝图",
    },
  ],
  /** 满级后每 1000 EXP 溢出补给 */
  overflowReward: {
    name: "满级溢出补给",
    currency: 1500,
    items: [
      { id: "test_gun:part_circuit", amount: 1 },
      { id: "minecraft:golden_apple", amount: 2 },
      { id: "vol_arcade:core_ticket", amount: 5 },
    ],
  },
  /** 任务定义：日常联动（零重复）+ 公会/社交 + 周常 + 赛季里程碑 */
  tasks: [
    {id:"bp_field_100",category:"weekly",event:"wild_kill",title:"净化废土",desc:"在秋日森林或茅斯沼泽击败 100 名感染者",target:100,exp:500},
    {id:"bp_area_6",category:"weekly",event:"area_clear",title:"山林与渡口",desc:"完成 6 次区域委托",target:6,exp:500},
    // === 每日任务（零重复，联动 daily_events 与社交/公会） ===
    {
      id: "bp_daily_quest_link",
      category: "daily",
      event: "daily_quest_complete",
      title: "日常委托联动",
      desc: "完成任意 3 项委托，每项即时入账",
      target: 3,
      expPerStep: 300,
      expBonus: 0,
      stepMode: true,
    },
    {
      id: "bp_daily_activity_100",
      category: "daily",
      event: "daily_activity_100",
      title: "满活跃达人",
      desc: "每日日常活跃度达到 100",
      target: 1,
      exp: 400,
    },
    {
      id: "bp_daily_social_interact",
      category: "daily",
      event: "friend_interact",
      title: "废土同行",
      desc: "与好友互动 1 次（转账/私聊/组队）",
      target: 1,
      exp: 250,
    },
    {
      id: "bp_daily_guild_active",
      category: "daily",
      event: "guild_active",
      title: "公会日常贡献",
      desc: "参与 1 次公会活动（捐献/领取公会福利/建设）",
      target: 1,
      exp: 250,
    },

    // === 每周任务（公会/社交/PVE/撤离/街机） ===
    {
      id: "bp_weekly_guild_donate",
      category: "weekly",
      event: "guild_donate_amount",
      title: "公会建设者",
      desc: "本周累计向公会捐献 5,000 废土币",
      target: 5000,
      exp: 800,
    },
    {
      id: "bp_weekly_guild_war",
      category: "weekly",
      event: "guild_war_action",
      title: "公会宣战与荣耀",
      desc: "发起/应战公会宣战，或完成 1 次公会战击杀",
      target: 1,
      exp: 1200,
    },
    {
      id: "bp_weekly_friend_add",
      category: "weekly",
      event: "friend_add",
      title: "广结幸存者",
      desc: "本周新添加 1 位好友",
      target: 1,
      exp: 700,
    },
    {
      id: "bp_weekly_player_trade",
      category: "weekly",
      event: "player_trade",
      title: "幸存者贸易",
      desc: "在玩家市场或贩卖机完成 2 次交易",
      target: 2,
      exp: 700,
    },
    {
      id: "bp_weekly_boss_kill",
      category: "weekly",
      event: "boss_kill",
      title: "猎杀大世界首领",
      desc: "参与击杀 1 只大世界/都市传说 Boss",
      target: 1,
      exp: 1200,
    },
    {
      id: "bp_weekly_weekly_raid",
      category: "weekly",
      event: "weekly_raid_clear",
      title: "周本征服",
      desc: "通关 1 次周本挑战",
      target: 1,
      exp: 1500,
    },
    {
      id: "bp_weekly_dungeon_clear",
      category: "weekly",
      event: "dungeon_clear",
      title: "副本清剿",
      desc: "通关任意副本 2 次",
      target: 2,
      exp: 1200,
    },
    {
      id: "bp_weekly_extraction",
      category: "weekly",
      event: "extraction_success",
      title: "摸金安全撤离",
      desc: "在摸金都市成功撤离 2 次",
      target: 2,
      exp: 1200,
    },
    {
      id: "bp_weekly_arcade",
      category: "weekly",
      event: "arcade_play",
      title: "电玩城常客",
      desc: "游玩街机小游戏 3 次",
      target: 3,
      exp: 800,
    },
    {
      id: "bp_weekly_talent_upgrade",
      category: "weekly",
      event: "talent_upgrade",
      title: "潜能觉醒",
      desc: "本周升级个人天赋/战斗潜能 2 次",
      target: 2,
      exp: 800,
    },

    // === 赛季里程碑（整季有效） ===
    {
      id: "bp_season_daily_15",
      category: "season",
      event: "daily_quest_complete",
      title: "勤勉幸存者",
      desc: "本赛季累计完成 15 项日常委托",
      target: 15,
      exp: 2500,
    },
    {
      id: "bp_season_boss_5",
      category: "season",
      event: "boss_kill",
      title: "首领终结者",
      desc: "本赛季累计击杀 5 只 Boss",
      target: 5,
      exp: 3000,
    },
    {
      id: "bp_season_dungeon_5",
      category: "season",
      event: "dungeon_clear",
      title: "深渊行者",
      desc: "本赛季累计通关 5 次副本",
      target: 5,
      exp: 2500,
    },
    {
      id: "bp_season_extract_5",
      category: "season",
      event: "extraction_success",
      title: "都市摸金王",
      desc: "本赛季累计成功撤离 5 次",
      target: 5,
      exp: 2500,
    },
    {
      id: "bp_season_talent_10",
      category: "season",
      event: "talent_total_level",
      title: "千锤百炼",
      desc: "个人天赋总等级达到 10 级",
      target: 10,
      exp: 2500,
    },
  ],
};

/**
 * 构建 1~40 级单轨奖励表（绝不包含载具或高级以上无人机）
 */
const seasonParts=[
  ["mechanical","plastic","fabric_rag","receiver","barrel","stock","tape","nylon","sewing_kit","electronics"],
  ["drum_mag","shield_frame","electronics","coating","kevlar_sheet","ceramic_plate","heavy_barrel","armor_plate","tungsten_bolt","circuit"],
  ["military_fcu","coating","circuit","tech_data","exo_core","mech_chip","iit","ion_thruster","deflection_generator","plasma_core"],
  ["iit","mech_chip","tech_data","plasma_core","nano","exo_core","ion_thruster","deflection_generator","superalloy","dark_crystal"]
].flat();
export const BATTLE_PASS_LEVELS = (() => {
  const levels = [];
  for (let lv = 1; lv <= 40; lv++) {
    let reward;
    if (lv === 1) {
      reward = {
        name: "启程物资",
        icon: "textures/items/emerald",
        currency: 2000,
        items: [
          { id: "minecraft:golden_apple", amount: 2 },
          { id: "test_gun:ammo_45acp", amount: 64 },
        ],
      };
    } else if (lv === 5) {
      reward = {
        name: "街机狂欢礼",
        icon: "textures/ui/gift_square",
        currency: 2500,
        items: [
          { id: "vol_arcade:core_ticket", amount: 10 },

        ],
      };
    } else if (lv === 10) {
      reward = {
        name: "精良零件补给",
        icon: "textures/items/iron_ingot",
        currency: 3500,
        items: [
          { id: "minecraft:diamond", amount: 4 },



        ],
      };
    } else if (lv === 15) {
      reward = {
        name: "护甲与重型弹药",
        icon: "textures/ui/strength_effect",
        currency: 4000,
        items: [
          { id: "test_gun:ammo_rifle", amount: 64 },
          { id: "vol_arcade:core_ticket", amount: 10 },
        ],
      };
    } else if (lv === 20) {
      reward = {
        name: "普通/稀有无人机随机蓝图",
        icon: "textures/drones/items/crossbow_drone",
        currency: 5000,
        randomLowDroneBlueprint: true,
        items: [{ id: "minecraft:diamond", amount: 4 }],
      };
    } else if (lv === 25) {
      reward = {
        name: "进阶军备材料",
        icon: "textures/items/gold_ingot",
        currency: 6000,
        items: [

          { id: "test_gun:ammo_50cal", amount: 32 },
        ],
      };
    } else if (lv === 30) {
      reward = {
        name: "史诗战备物资",
        icon: "textures/items/nether_star",
        currency: 8000,
        items: [
          { id: "minecraft:diamond", amount: 6 },
          { id: "vol_arcade:core_ticket", amount: 15 },

        ],
      };
    } else if (lv === 35) {
      reward = {
        name: "特种武器补给",
        icon: "textures/items/gold_ingot",
        currency: 10000,
        items: [
          { id: "test_gun:ammo_40mm", amount: 12 },
          { id: "test_gun:ammo_battery", amount: 8 },
        ],
      };
    } else if (lv === 40) {
      reward = {
        name: "终极蓝图三选一 · 特斯拉 / MGL / 铁胆",
        icon: "textures/items/redraw/blueprint_arc",
        currency: 15000,
        finalBlueprintChoice: true,
        items: [
          { id: "minecraft:diamond", amount: 8 },
          { id: "minecraft:golden_apple", amount: 4 },
        ],
      };
    } else if (lv % 4 === 0) {
      reward = {
        name: "战术零件包",
        icon: "textures/items/iron_ingot",
        currency: 2000,
        items: [
          { id: "vol_arcade:core_ticket", amount: 4 },
        ],
      };
    } else if (lv % 2 === 0) {
      reward = {
        name: "废土弹药箱",
        icon: "textures/items/apple_golden",
        currency: 1600,
        items: [
          { id: "test_gun:ammo_rifle", amount: 32 },
          { id: "test_gun:ammo_shotgun", amount: 24 },
          { id: "minecraft:golden_apple", amount: 2 },
        ],
      };
    } else {
      reward = {
        name: "幸存者日常补给",
        icon: "textures/items/diamond",
        currency: 1200,
        items: [
          { id: "minecraft:diamond", amount: 2 },
          { id: "minecraft:emerald", amount: 4 },
        ],
      };
    }
    const material = seasonParts[lv-1];
    const amount = lv <= 6 ? 4 : lv <= 13 ? 3 : lv <= 23 ? 2 : 1;
    reward.items.push({ id: "test_gun:part_"+material, amount });
    levels.push({ level: lv, ...reward });
  }
  return levels;
})();
