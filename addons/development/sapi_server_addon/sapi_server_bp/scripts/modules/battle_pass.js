import { world, system, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BATTLE_PASS_CONFIG, BATTLE_PASS_LEVELS } from "../data/battlePassConfig.js";
import { EconomyManager } from "./economy.js";
import { Config } from "../config.js";

const BP_PLAYER_KEY = "sapi_bp_v1";
const BP_SEASON_KEY = "sapi_bp_season_v1";
const DAY_MS = 86400000;
const TZ_OFFSET_MS = 8 * 3600000;

function getLocalDayStamp(now = Date.now()) {
  return Math.floor((now + TZ_OFFSET_MS) / DAY_MS);
}

function getLocalWeekStamp(now = Date.now()) {
  const localDays = getLocalDayStamp(now);
  return Math.floor((localDays + 3) / 7);
}

function formatDayCountdown(ms) {
  if (ms <= 0) return "已到期";
  const days = Math.floor(ms / DAY_MS);
  const hours = Math.floor((ms % DAY_MS) / 3600000);
  return `${days}天${hours}小时`;
}

export class BattlePassManager {
  static _seasonCache = null;
  static _playerStateCache = new Map();

  static getSeasonState() {
    const now = Date.now();
    if (this._seasonCache && this._seasonCache.seasonId === BATTLE_PASS_CONFIG.seasonId && this._seasonCache.endAt > now) {
      return this._seasonCache;
    }
    const raw = world.getDynamicProperty(BP_SEASON_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.seasonId === BATTLE_PASS_CONFIG.seasonId && parsed.endAt > now) {
          this._seasonCache = parsed;
          return parsed;
        }
      } catch {}
    }
    const fresh = {
      seasonId: BATTLE_PASS_CONFIG.seasonId,
      startAt: now,
      endAt: now + BATTLE_PASS_CONFIG.durationDays * DAY_MS,
    };
    this._seasonCache = fresh;
    world.setDynamicProperty(BP_SEASON_KEY, JSON.stringify(fresh));
    return fresh;
  }

  static getPlayerState(player) {
    const season = this.getSeasonState();
    const today = getLocalDayStamp();
    const thisWeek = getLocalWeekStamp();

    let state = this._playerStateCache.get(player.id) || null;
    if (!state) {
      const raw = player.getDynamicProperty(BP_PLAYER_KEY);
      if (raw) {
        try {
          state = JSON.parse(raw);
        } catch {}
      }
    }

    if (!state || state.seasonId !== season.seasonId) {
      state = {
        seasonId: season.seasonId,
        exp: 0,
        claimedLevels: [],
        overflowClaimed: 0,
        dayStamp: today,
        weekStamp: thisWeek,
        dailyProgress: {},
        dailyDone: {},
        weeklyProgress: {},
        weeklyDone: {},
        seasonProgress: {},
        seasonDone: {},
      };
    }

    if (state.dayStamp !== today) {
      state.dayStamp = today;
      state.dailyProgress = {};
      state.dailyDone = {};
    }
    if (state.weekStamp !== thisWeek) {
      state.weekStamp = thisWeek;
      state.weeklyProgress = {};
      state.weeklyDone = {};
    }

    this._playerStateCache.set(player.id, state);
    return state;
  }

  static savePlayerState(player, state) {
    this._playerStateCache.set(player.id, state);
    player.setDynamicProperty(BP_PLAYER_KEY, JSON.stringify(state));
  }

  static getLevel(exp) {
    const rawLevel = Math.floor(exp / BATTLE_PASS_CONFIG.expPerLevel) + 1;
    return Math.min(BATTLE_PASS_CONFIG.maxLevel, Math.max(1, rawLevel));
  }

  static getOverflowAvailable(state) {
    const maxCapExp = BATTLE_PASS_CONFIG.maxLevel * BATTLE_PASS_CONFIG.expPerLevel;
    if (state.exp <= maxCapExp) return 0;
    const totalEarned = Math.floor((state.exp - maxCapExp) / BATTLE_PASS_CONFIG.overflowStepExp);
    return Math.max(0, totalEarned - (state.overflowClaimed || 0));
  }

  static giveItems(player, items) {
    const inv = player.getComponent("minecraft:inventory")?.container;
    for (const entry of items) {
      let remaining = entry.amount;
      while (remaining > 0) {
        const stackSize = Math.min(64, remaining);
        try {
          const item = new ItemStack(entry.id, stackSize);
          if (inv) {
            const leftover = inv.addItem(item);
            if (leftover) {
              player.dimension.spawnItem(leftover, player.location);
            }
          } else {
            player.dimension.spawnItem(item, player.location);
          }
        } catch (err) {
          console.warn(`[BattlePass] Invalid reward item '${entry.id}': ${err}`);
          break;
        }
        remaining -= stackSize;
      }
    }
  }

  static addExp(player, amount, reason = "") {
    if (!amount || amount <= 0) return;
    const state = this.getPlayerState(player);
    const oldLevel = this.getLevel(state.exp);
    state.exp += amount;
    const newLevel = this.getLevel(state.exp);
    this.savePlayerState(player, state);

    player.sendMessage(
      `§6[通行证] §f+${amount} 经验${reason ? ` §f(${reason})` : ""} §f| §eLv.${newLevel}`
    );
    if (newLevel > oldLevel) {
      player.sendMessage(
        `§6[通行证升级] §a恭喜升至 §eLv.${newLevel}§a！输入 §b!bp §a或前往更多菜单领取补给`
      );
      try {
        player.playSound("random.levelup");
      } catch {}
    }
  }

  /**
   * 统一记录战令任务事件（日常联动 / 公会 / 社交 / PVE / 撤离 / 街机）
   */
  static recordEvent(player, eventKey, amount = 1) {
    if (!player || !eventKey || amount <= 0) return 0;
    const state = this.getPlayerState(player);
    let gainedExp = 0;
    const completedNames = [];

    for (const task of BATTLE_PASS_CONFIG.tasks) {
      if (task.event !== eventKey) continue;

      const progMap =
        task.category === "daily"
          ? state.dailyProgress
          : task.category === "weekly"
          ? state.weeklyProgress
          : state.seasonProgress;
      const doneMap =
        task.category === "daily"
          ? state.dailyDone
          : task.category === "weekly"
          ? state.weeklyDone
          : state.seasonDone;

      if (doneMap[task.id]) continue;

      const prev = progMap[task.id] || 0;
      const next = Math.min(task.target, prev + amount);
      progMap[task.id] = next;

      if (task.stepMode && next > prev) {
        const delta = next - prev;
        gainedExp += delta * (task.expPerStep || 0);
        if (next >= task.target) {
          doneMap[task.id] = true;
          if (task.expBonus) gainedExp += task.expBonus;
          completedNames.push(task.title);
        }
      } else if (next >= task.target) {
        doneMap[task.id] = true;
        gainedExp += task.exp || 0;
        completedNames.push(task.title);
      }
    }

    this.savePlayerState(player, state);

    if (gainedExp > 0) {
      const label = completedNames.length > 0 ? completedNames.join("、") : eventKey;
      this.addExp(player, gainedExp, label);
    }
    return gainedExp;
  }

  /**
   * 同步绝对进度（如个人天赋总等级）
   */
  static syncProgress(player, eventKey, currentValue) {
    if (!player || !eventKey || currentValue <= 0) return 0;
    const state = this.getPlayerState(player);
    let gainedExp = 0;
    const completedNames = [];

    for (const task of BATTLE_PASS_CONFIG.tasks) {
      if (task.event !== eventKey) continue;
      const progMap =
        task.category === "daily"
          ? state.dailyProgress
          : task.category === "weekly"
          ? state.weeklyProgress
          : state.seasonProgress;
      const doneMap =
        task.category === "daily"
          ? state.dailyDone
          : task.category === "weekly"
          ? state.weeklyDone
          : state.seasonDone;

      if (doneMap[task.id]) continue;
      const next = Math.min(task.target, Math.max(progMap[task.id] || 0, Math.floor(currentValue)));
      progMap[task.id] = next;
      if (next >= task.target) {
        doneMap[task.id] = true;
        gainedExp += task.exp || 0;
        completedNames.push(task.title);
      }
    }

    this.savePlayerState(player, state);
    if (gainedExp > 0) {
      this.addExp(player, gainedExp, completedNames.join("、") || eventKey);
    }
    return gainedExp;
  }

  static grantLevelReward(player, state, reward, chosenFinalId = null) {
    if (reward.currency) {
      EconomyManager.addBalance(player, reward.currency);
    }
    if (reward.items && reward.items.length > 0) {
      this.giveItems(player, reward.items);
    }
    if (reward.randomLowDroneBlueprint) {
      const pool = BATTLE_PASS_CONFIG.lowTierDroneBlueprints;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      this.giveItems(player, [{ id: picked.id, amount: 1 }]);
      player.sendMessage(`§d[战令] §f获得随机低阶无人机蓝图: §b${picked.name}`);
    }
    if (reward.finalBlueprintChoice) {
      const picked =
        BATTLE_PASS_CONFIG.finalChoiceBlueprints.find((b) => b.id === chosenFinalId) ||
        BATTLE_PASS_CONFIG.finalChoiceBlueprints[0];
      this.giveItems(player, [{ id: picked.id, amount: 1 }]);
      player.sendMessage(`§6[战令终极大奖] §e已领取: §b${picked.name} §f(可重复获取)`);
    }

    if (!state.claimedLevels.includes(reward.level)) {
      state.claimedLevels.push(reward.level);
    }
  }

  static async claimFinalChoice(player, state, reward) {
    const form = new ActionFormData()
      .title("§l§6Lv.40 终极武器蓝图自选")
      .body(
        "§f恭喜达成 §e40 级满级战令§f！\n§f蓝图支持重复获取，请选择你本次要领取的终极武器蓝图："
      );

    for (const bp of BATTLE_PASS_CONFIG.finalChoiceBlueprints) {
      form.button(`§l§b${bp.name}\n§r§f${bp.desc}`, bp.icon);
    }
    form.button("§f暂不领取");

    const res = await form.show(player);
    if (res.canceled || res.selection >= BATTLE_PASS_CONFIG.finalChoiceBlueprints.length) {
      return false;
    }

    const picked = BATTLE_PASS_CONFIG.finalChoiceBlueprints[res.selection];
    this.grantLevelReward(player, state, reward, picked.id);
    this.savePlayerState(player, state);
    try {
      player.playSound("random.levelup");
    } catch {}
    return true;
  }

  static async claimAll(player) {
    const state = this.getPlayerState(player);
    const curLevel = this.getLevel(state.exp);
    let count = 0;
    let needsFinalChoice = null;

    for (const reward of BATTLE_PASS_LEVELS) {
      if (reward.level > curLevel) break;
      if (state.claimedLevels.includes(reward.level)) continue;
      if (reward.finalBlueprintChoice) {
        needsFinalChoice = reward;
        continue;
      }
      this.grantLevelReward(player, state, reward);
      count++;
    }

    const overflowCount = this.getOverflowAvailable(state);
    if (overflowCount > 0) {
      const ov = BATTLE_PASS_CONFIG.overflowReward;
      EconomyManager.addBalance(player, ov.currency * overflowCount);
      for (let i = 0; i < overflowCount; i++) {
        this.giveItems(player, ov.items);
      }
      state.overflowClaimed = (state.overflowClaimed || 0) + overflowCount;
      count += overflowCount;
    }

    this.savePlayerState(player, state);

    if (count > 0) {
      player.sendMessage(`§d[战令] §a成功一键领取 §e${count} §a项战令奖励！`);
      try {
        player.playSound("random.orb");
      } catch {}
    }

    if (needsFinalChoice) {
      await this.claimFinalChoice(player, state, needsFinalChoice);
    } else if (count === 0) {
      player.sendMessage("§f[战令] 当前暂无可领取的等级奖励");
    }
  }

  static async openMenu(player, tab = "rewards", page = null) {
    const season = this.getSeasonState();
    const state = this.getPlayerState(player);
    const curLevel = this.getLevel(state.exp);
    const maxExp = BATTLE_PASS_CONFIG.maxLevel * BATTLE_PASS_CONFIG.expPerLevel;
    const expInLevel =
      curLevel >= BATTLE_PASS_CONFIG.maxLevel
        ? state.exp - maxExp
        : state.exp % BATTLE_PASS_CONFIG.expPerLevel;
    const claimableCount = BATTLE_PASS_LEVELS.filter(
      (r) => r.level <= curLevel && !state.claimedLevels.includes(r.level)
    ).length;
    const overflowCount = this.getOverflowAvailable(state);
    const timeLeft = formatDayCountdown(season.endAt - Date.now());

    const barFilled =
      curLevel >= BATTLE_PASS_CONFIG.maxLevel
        ? 10
        : Math.floor((expInLevel / BATTLE_PASS_CONFIG.expPerLevel) * 10);
    const progressBar = "§a" + "■".repeat(barFilled) + "§f" + "□".repeat(10 - barFilled);

    const header =
      `§6【${BATTLE_PASS_CONFIG.seasonName}】 §f剩余 §e${timeLeft}\n` +
      `§f当前等级: §eLv.${curLevel}/${BATTLE_PASS_CONFIG.maxLevel}  ${progressBar} §f(${expInLevel}/${BATTLE_PASS_CONFIG.expPerLevel})\n` +
      `§f待领补给: §b${claimableCount + overflowCount} 项`;

    const isRewards = tab === "rewards";
    const totalPages = Math.ceil(BATTLE_PASS_LEVELS.length / 5);
    let currentPage = page;
    if (currentPage === null || currentPage === undefined) {
      const firstUnclaimed = BATTLE_PASS_LEVELS.find((r) => r.level <= curLevel && !state.claimedLevels.includes(r.level));
      const focusLv = firstUnclaimed ? firstUnclaimed.level : curLevel;
      currentPage = Math.max(0, Math.min(totalPages - 1, Math.floor((focusLv - 1) / 5)));
    } else {
      currentPage = Math.max(0, Math.min(totalPages - 1, currentPage));
    }

    const form = new ActionFormData()
      .title(isRewards ? BATTLE_PASS_CONFIG.uiTitle : "§l§6幸存者通行证 · 任务§r")
      .body(header);

    const actions = [];
    const addBtn = (label, icon, fn) => {
      form.button(label, icon);
      actions.push(fn);
    };

    // 顶部固定 4 个功能按钮（index 0..3）
    addBtn(
      `§l§a一键领取 (${claimableCount + overflowCount})`,
      "textures/items/emerald",
      async () => {
        await this.claimAll(player);
        await this.openMenu(player, tab, currentPage);
      }
    );
    addBtn(
      isRewards ? "§l§e[通行证奖励]" : "§f通行证奖励",
      "textures/ui/gift_square",
      () => this.openMenu(player, "rewards", currentPage)
    );
    addBtn(
      tab === "tasks" ? "§l§b[每日/每周任务]" : "§f每日/每周任务",
      "textures/ui/icon_book_writable",
      () => this.openMenu(player, "tasks")
    );
    addBtn(
      tab === "season" ? "§l§d[赛季挑战]" : "§f赛季挑战",
      "textures/items/nether_star",
      () => this.openMenu(player, "season")
    );

    if (isRewards) {
      const startIdx = currentPage * 5;
      const slice = BATTLE_PASS_LEVELS.slice(startIdx, startIdx + 5);
      // 5 个横向铁轨节点（index 4..8）
      for (const reward of slice) {
        const unlocked = reward.level <= curLevel;
        const claimed = state.claimedLevels.includes(reward.level);
        const statusTag = claimed ? "§f已领" : unlocked ? "§a可领" : "§f未解锁";
        const currencyStr = reward.currency ? `${reward.currency}币` : "";
        addBtn(
          `§eLv.${reward.level} §r${statusTag}\n§f${reward.name}\n§f${currencyStr}`,
          reward.icon || "textures/items/diamond",
          async () => {
            if (!unlocked) {
              player.sendMessage(`§c[通行证] 尚未达到 Lv.${reward.level}`);
            } else if (claimed) {
              player.sendMessage(`§f[通行证] Lv.${reward.level} 补给已领取`);
            } else if (reward.finalBlueprintChoice) {
              await this.claimFinalChoice(player, state, reward);
            } else {
              this.grantLevelReward(player, state, reward);
              this.savePlayerState(player, state);
              player.sendMessage(`§6[通行证] §a已领取 Lv.${reward.level} ${reward.name}`);
              try {
                player.playSound("random.orb");
              } catch {}
            }
            await this.openMenu(player, "rewards", currentPage);
          }
        );
      }

      // 翻页与溢出补给（index 9..11）
      addBtn(
        currentPage > 0 ? `§l§f◀ 上5级 (${startIdx - 4}-${startIdx})` : "§f◀ 已是第一页",
        "textures/ui/undo",
        () => this.openMenu(player, "rewards", Math.max(0, currentPage - 1))
      );
      addBtn(
        currentPage < totalPages - 1 ? `§l§f下5级 (${startIdx + 6}-${Math.min(40, startIdx + 10)}) ▶` : "§f已是最后一页 ▶",
        "textures/items/paper",
        () => this.openMenu(player, "rewards", Math.min(totalPages - 1, currentPage + 1))
      );
      if (overflowCount > 0) {
        addBtn(
          `§l§6满级溢出补给 x${overflowCount}`,
          "textures/items/diamond",
          async () => {
            await this.claimAll(player);
            await this.openMenu(player, "rewards", currentPage);
          }
        );
      }
    } else {
      const targetCats = tab === "tasks" ? ["daily", "weekly"] : ["season"];
      const filtered = BATTLE_PASS_CONFIG.tasks.filter((t) => targetCats.includes(t.category));
      for (const task of filtered) {
        const progMap =
          task.category === "daily"
            ? state.dailyProgress
            : task.category === "weekly"
            ? state.weeklyProgress
            : state.seasonProgress;
        const doneMap =
          task.category === "daily"
            ? state.dailyDone
            : task.category === "weekly"
            ? state.weeklyDone
            : state.seasonDone;

        const prog = progMap[task.id] || 0;
        const done = !!doneMap[task.id];
        const catTag =
          task.category === "daily"
            ? "§b[每日]"
            : task.category === "weekly"
            ? "§e[每周]"
            : "§d[赛季]";
        const expStr = task.stepMode
          ? `每次+${task.expPerStep} EXP`
          : `+${task.exp} EXP`;
        const status = done ? "§a已完成" : `§f${prog}/${task.target}`;

        addBtn(
          `${catTag} §f${task.title} §f(${status})\n§f${task.desc} §f| §e${expStr}`,
          done ? "textures/items/emerald" : "textures/items/paper",
          () => this.openMenu(player, tab)
        );
      }
    }

    const res = await form.show(player);
    if (res.canceled || res.selection === undefined) return;
    const fn = actions[res.selection];
    if (fn) await fn();
  }

  static setMaxLevel(player) {
    const state = this.getPlayerState(player);
    const maxCapExp = BATTLE_PASS_CONFIG.maxLevel * BATTLE_PASS_CONFIG.expPerLevel;
    state.exp = Math.max(state.exp, maxCapExp);
    this.savePlayerState(player, state);
    player.sendMessage(`§6[通行证] §a管理员已将你的通行证直接设为满级 §eLv.${BATTLE_PASS_CONFIG.maxLevel}§a！`);
    try {
      player.playSound("random.levelup");
    } catch {}
  }
}
