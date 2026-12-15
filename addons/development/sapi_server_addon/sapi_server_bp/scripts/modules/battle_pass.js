import { rewardNotice } from "./rewardToast.js";
import { world, system, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BATTLE_PASS_CONFIG, BATTLE_PASS_LEVELS } from "../data/battlePassConfig.js";
import { EconomyManager } from "./economy.js";
import { SocialStore } from "../data/socialStore.js";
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

// Resolve simultaneous quest, chapter and level notifications to one audible cue.
const notices=new Map();
const cues=["task","region","chapter","level"];
function cue(p,priority){
 const id=p.id,prev=notices.get(id);
 if(prev){
  if(priority>prev.priority)prev.priority=priority;
  return;
 }
 const row={priority};
 notices.set(id,row);
 system.runTimeout(()=>{
  try{p.playSound("sapi.quest."+cues[row.priority],{volume:.62});}catch{}
  const heard=row.priority;
  system.runTimeout(()=>{
   notices.delete(id);
   if(row.priority>heard)cue(p,row.priority);
  },55);
 },5);
}
const unlocks={
 purchase:[100,"第一次采购"],street:[200,"第四个位置"],
 valley:[500,"曙光谷"],chapter1:[800,"空着的座位"],chapter2:[1200,"未抵达的末班车"],chapter3:[1500,"第十八个人"],
 forest:[200,"初访秋日森林"],swamp:[200,"初访茅斯沼泽"],armor:[300,"第一件绿色防具"],
 blue:[500,"首次制造蓝色装备"],harbor:[500,"灰港防线"],records:[500,"收录五份档案"],area:[200,"首次完成区域委托"]
};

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
      state.linkedDaily = 0;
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
            const delivered=stackSize-(leftover?.amount||0);
            if(delivered>0)rewardNotice(player,"item",delivered,entry.id,entry.name);
            if(leftover)rewardNotice(player,"item",leftover.amount,entry.id,entry.name,"",true);
          } else {
            player.dimension.spawnItem(item, player.location);
            rewardNotice(player,"item",stackSize,entry.id,entry.name,"",true);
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

    rewardNotice(player, "xp", amount);
    if (newLevel > oldLevel) { rewardNotice(player, "level", newLevel, oldLevel); cue(player,3); }
  }

  /**
   * 统一记录战令任务事件（日常联动 / 公会 / 社交 / PVE / 撤离 / 街机）
   */
  static questSignal(player,raw){
    const [action,value,stamp]=String(raw??"").split("|");
    if(action==="bonus" && ["side","pages","title"].includes(value)){
      const key="sapi:quest_bonus_"+value;
      if(player.getDynamicProperty(key))return;
      if(value==="side")EconomyManager.addBalance(player,500);
      if(value==="pages")EconomyManager.addTicketBalance(player,30);
      if(value==="title"){
        const profile=SocialStore.getProfile(player.name,true);
        profile.title="废土记录者";
        if(!SocialStore.saveProfile(profile))return player.sendMessage("§e称号保存失败，请重新领取。");
      }
      player.setDynamicProperty(key,true);
      player.sendMessage("§6"+({side:"金币 +500",pages:"游戏券 +30",title:"获得称号 · 废土记录者"})[value]);
      cue(player,1);return;
    }
    if(action==="sound"){
      if(["task","region","chapter"].includes(value))cue(player,cues.indexOf(value));
      return;
    }
    if(action==="tickets" && stamp===String(getLocalDayStamp()) && value==="10"){
      if(player.getDynamicProperty("sapi:active_tickets_day")===stamp)return;
      EconomyManager.addTicketBalance(player,10);
      player.setDynamicProperty("sapi:active_tickets_day",stamp);
      player.sendMessage("§6游戏券 +10");return;
    }
    if(action==="daily"){
      const total=Number(value);
      if(stamp!==String(getLocalDayStamp()) || !Number.isInteger(total) || total<1 || total>4)return;
      const state=this.getPlayerState(player);
      // Credit the absolute number, including claims made before this update.
      const before=Math.max(state.dailyProgress.bp_daily_quest_link||0,state.linkedDaily||0);
      if(total>before){
        state.linkedDaily=total;
        this.recordEvent(player,"daily_quest_complete",total-before);
        if(total===4)this.recordEvent(player,"daily_activity_100");
        if(total===4)cue(player,0);
      }
      return;
    }
    if(action==="field" && ["area_clear","wild_kill"].includes(value)){
      this.recordEvent(player,value);
      return;
    }
    if(action!=="first" || !Object.prototype.hasOwnProperty.call(unlocks,value))return;
    if(value==="street"&&(!player.hasTag("hope_pvp_intro")||player.hasTag("hope_trial_active")||!player.hasTag("pvp:active")))return;
    const prop="sapi:quest_first_v1";
    const earned=JSON.parse(player.getDynamicProperty(prop)||"{}");
    if(earned[value])return;
    const [amount,label]=unlocks[value];
    earned[value]=true;
    player.setDynamicProperty(prop,JSON.stringify(earned));
    this.addExp(player,amount,label);
    if(value.startsWith("chapter"))cue(player,2);
  }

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
      rewardNotice(player,"coin",reward.currency);
    }
    if (reward.items && reward.items.length > 0) {
      this.giveItems(player, reward.items);
    }
    if (reward.randomLowDroneBlueprint) {
      const pool = BATTLE_PASS_CONFIG.lowTierDroneBlueprints;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      this.giveItems(player, [{ id: picked.id, name:picked.name, amount: 1 }]);
    }
    if (reward.finalBlueprintChoice) {
      const picked =
        BATTLE_PASS_CONFIG.finalChoiceBlueprints.find((b) => b.id === chosenFinalId) ||
        BATTLE_PASS_CONFIG.finalChoiceBlueprints[0];
      this.giveItems(player, [{ id: picked.id, name:picked.name, amount: 1 }]);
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
      rewardNotice(player,"coin",ov.currency * overflowCount);
      for (let i = 0; i < overflowCount; i++) {
        this.giveItems(player, ov.items);
      }
      state.overflowClaimed = (state.overflowClaimed || 0) + overflowCount;
      count += overflowCount;
    }

    this.savePlayerState(player, state);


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

    const tasks = isRewards ? [] : BATTLE_PASS_CONFIG.tasks.filter(t =>
      tab === "tasks" ? ["daily", "weekly"].includes(t.category) : t.category === "season");
    const pages = Math.max(1, Math.ceil(tasks.length / 4));
    const taskPage = Math.min(pages-1, Math.max(0, page ?? 0));
    const form = new ActionFormData()
      .title(isRewards ? BATTLE_PASS_CONFIG.uiTitle : "§l§6幸存者通行证 · 任务§r")
      .body(isRewards ? header : `§fLv.${curLevel}   §7剩余 §e${timeLeft}   §f${taskPage+1} / ${pages}`);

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
        await this.openMenu(player, tab, isRewards ? currentPage : taskPage);
      }
    );
    addBtn(
      isRewards ? "§l§e[通行证奖励]" : "§f通行证奖励",
      "textures/ui/gift_square",
      () => this.openMenu(player, "rewards", isRewards ? currentPage : null)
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
      for (const task of tasks.slice(taskPage*4, taskPage*4+4)) {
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
          `${catTag} §f${task.title}  ${status}\n§7${task.desc}\n§e${expStr}`,
          done ? "textures/items/emerald" : "textures/items/paper",
          () => this.openMenu(player, tab, taskPage)
        );
      }
      while (actions.length < 8) addBtn("§8—", "textures/ui/apocalypse/highlight", () => this.openMenu(player, tab, taskPage));
      addBtn(taskPage ? "上一页" : "§7已是首页", "textures/ui/undo", () => this.openMenu(player, tab, taskPage-1));
      addBtn(taskPage+1 < pages ? "下一页" : "§7已是末页", "textures/items/paper", () => this.openMenu(player, tab, taskPage+1));
      addBtn("关闭", "textures/ui/cancel", () => {});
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
  }
}
