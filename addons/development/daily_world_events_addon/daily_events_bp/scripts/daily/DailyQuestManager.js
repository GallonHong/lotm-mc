import { isPvpPlayer, isPvpArea } from "../pvpIsolation.js";
import { CONFIG, ACTIVITY_MILESTONES, COLLECT_GROUPS, MOB_TARGETS, CRAFT_GROUPS } from "../config.js";
import { DAILY_QUEST_REGISTRY, QUEST_POOLS } from "./dailyQuests.js";
import { RewardManager } from "../rewards/RewardManager.js";
import { IntegrationBridge } from "../integration/IntegrationBridge.js";

function parse(raw, fallback) {
 try { return typeof raw === "string" ? JSON.parse(raw) : fallback; } catch { return fallback; }
}

function pick(values) { return values[Math.floor(Math.random() * values.length)]; }
function questRewardKey(dayKey, id) { return `daily:${dayKey}:quest:${id}`; }

// One daily sample serves both the journal and the cross-pack quest tracker.
const lastSent=new Map();
const stamp=()=>Math.floor((Date.now()+CONFIG.timezoneOffsetHours*3600000)/86400000);
function emit(p,event,text){
 try{p.runCommand("scriptevent "+event+" "+text);}catch{}
}
function syncSummary(player,state,force=false){
 const count=Math.min(4,state.quests.filter(q=>q.completed).length);
 const q=state.quests.find(q=>q.id===state.pin && !q.completed)??state.quests.find(q=>!q.completed);
 const text=JSON.stringify([state.dayKey,state.activity,q?[q.title,q.progress,q.required]:null]);
 if(!force && lastSent.get(player.id)===text)return;
 lastSent.set(player.id,text);
 emit(player,"hope:daily",encodeURIComponent(text));
 if(count)emit(player,"sapi:quest","daily|"+count+"|"+stamp());
}
function fieldCredit(player,action,location=player.location){
 if(!location || player.dimension?.id!=="minecraft:overworld" || player.hasTag?.("daily_in_dungeon") ||
   player.hasTag?.("weekly:participant") || player.hasTag?.("hope_trial_active") || isPvpPlayer(player))return;
 let zone;
 try{zone=IntegrationBridge.resolveZone(player.dimension.id,location).name;}catch{return;}
 const area=zone==="秋日森林"?"forest":zone==="茅斯沼泽"?"swamp":"";
 if(!area)return;
 emit(player,"hope:field",area+" "+action);
 if(action==="kill"||action==="elite")emit(player,"sapi:quest","field|wild_kill");
}

export class DailyQuestManager {
 static forget(playerId){lastSent.delete(playerId);}
 static sync(player,state,force=false){syncSummary(player,state,force);}
 static track(player,id){
  const state=this.ensureState(player);
  if(!state.quests.some(q=>q.id===id && !q.completed))return;
  state.pin=id;this.saveState(player,state);
 }
 static craftAvailable = false;

 static comprehensivePool() {
  return this.craftAvailable ? QUEST_POOLS.comprehensive :
   QUEST_POOLS.comprehensive.filter(key => DAILY_QUEST_REGISTRY[key].type !== "craft_group");
 }

 static getDayKey() {
  const shifted = new Date(Date.now() + CONFIG.timezoneOffsetHours * 3600000);
  return shifted.toISOString().slice(0, 10);
 }

 static getHistory(player) {
  return parse(player.getDynamicProperty(CONFIG.playerHistoryKey), { totalKills: 0, eliteKills: 0, daysCompleted: 0, questsCompleted: 0 });
 }

 static saveHistory(player, history) {
  player.setDynamicProperty(CONFIG.playerHistoryKey, JSON.stringify(history));
 }

 static makeQuest(key, dayKey) {
  const definition = DAILY_QUEST_REGISTRY[key];
  return {
   id: `${dayKey}:${key}`,
   registryId: key,
   type: definition.type,
   title: definition.title,
   targetId: definition.targetId,
   required: definition.required,
   progress: 0,
   completed: false,
   claimed: false,
   activity: definition.activity,
   activityAwarded: false,
   rewardId: definition.rewardId
  };
 }

 static generate(player) {
  const dayKey = this.getDayKey();
  const exploring=player.hasTag?.("hope_exploring")||player.hasTag?.("hope_forest_visit")||player.hasTag?.("hope_swamp_visit");
  const keys=[exploring?"collect_logs_48":"collect_logs_32","kill_hostile","open_crates",
   this.craftAvailable?"make_parts":"obtain_parts","world_event",
   exploring?"complete_dungeon":pick(["complete_dungeon","play_arcade","vending_buy"])];
  return {
   dayKey,
   quests: keys.map(key => this.makeQuest(key, dayKey)),
   activity: 0,
   activityClaims: [],
   finalRewardClaimed: false,
   salesSeen: IntegrationBridge.getSalesTotal(player.name),
   generatedAt: Date.now()
  };
 }

 static ensureState(player, force = false) {
  let state = parse(player.getDynamicProperty(CONFIG.playerStateKey), null);
  const dayKey = this.getDayKey();
  if (force || !state || state.dayKey !== dayKey || !Array.isArray(state.quests) || state.quests.length !== CONFIG.taskCount) {
   if (!force && state?.dayKey && state.dayKey !== dayKey && state?.activity>=100) {
    const history = this.getHistory(player);
    history.daysCompleted = Number(history.daysCompleted || 0) + 1;
    this.saveHistory(player, history);
   }
   state = this.generate(player);
   this.saveState(player, state);
  } else if (!this.craftAvailable) {
   // Repair only unfinished assignments. The claim ledger may already contain
   // a reservation if the server restarted between granting and saving state.
   let changed = false;
   for (let index = 0; index < state.quests.length; index++) {
    const quest = state.quests[index];
    if (quest.type !== "craft_group" || quest.completed || quest.claimed || quest.activityAwarded) continue;
    if (RewardManager.hasClaimed(player, questRewardKey(dayKey, quest.id))) continue;
    const key = this.comprehensivePool().find(key => {
     const def = DAILY_QUEST_REGISTRY[key];
     return def.activity === quest.activity && def.rewardId === quest.rewardId &&
      !state.quests.some(other => other.registryId === key) &&
      !RewardManager.hasClaimed(player, questRewardKey(dayKey, `${dayKey}:${key}`));
    });
    if (!key) continue;
    state.quests[index] = this.makeQuest(key, dayKey);
    changed = true;
   }
   if (changed) this.saveState(player, state);
  }
  return state;
 }

 static saveState(player, state) {
  player.setDynamicProperty(CONFIG.playerStateKey, JSON.stringify(state));
  syncSummary(player,state);
 }

 static matchesTarget(quest, value) {
  if (quest.type === "inventory") return (COLLECT_GROUPS[quest.targetId] || []).includes(value);
  if (quest.type === "kill") return (MOB_TARGETS[quest.targetId] || []).includes(value);
  if (quest.type==="craft_group" && quest.targetId==="parts")return value?.startsWith("test_gun:part_");
  if (quest.type === "craft_group") return (CRAFT_GROUPS[quest.targetId] || []).includes(value);
  return quest.targetId === "any" || quest.targetId === value;
 }

 static advance(player, matcher, amount = 1, label = "", state = null) {
  if (isPvpPlayer(player)) return false;
  state??=this.ensureState(player);
  let changed = false;
  for (const quest of state.quests) {
   if (quest.completed || !matcher(quest)) continue;
   const before = quest.progress;
   quest.progress = Math.min(quest.required, quest.progress + Math.max(0, Number(amount) || 0));
   if (quest.progress === before) continue;
   changed = true;
   if (quest.progress >= quest.required) {
    quest.completed = true;
    if(state.activity>=100){
     quest.bonusOnly=true;quest.claimed=true;
     continue;
    }
    if (!quest.activityAwarded) {
     quest.activityAwarded = true;
     state.activity = Math.min(100, Number(state.activity || 0) + Number(quest.activity || 0));
     const history = this.getHistory(player);
     history.questsCompleted = Number(history.questsCompleted || 0) + 1;
     this.saveHistory(player, history);
    }

   }
  }
  if (changed) this.saveState(player, state);
  return changed;
 }

 static onBlockCollected(player, typeId) {
  // 采集类统一由背包正增量统计，避免破坏方块与拾取事件重复计数。
 }

 static pollInventory(player, state = null) {
  if (isPvpPlayer(player)) return false;
  state??=this.ensureState(player);
  const pending=state.quests.filter(q=>!q.completed&&q.type==="inventory");
  if(!pending.length)return false;
  const counts=new Map();
  try {
   const container = player.getComponent("minecraft:inventory")?.container;
   if(!container)return false;
   for (let slot = 0, size=container.size; slot < size; slot++) {
    const item = container.getItem(slot);
    if(item)counts.set(item.typeId,(counts.get(item.typeId)||0)+item.amount);
   }
  } catch { return false; } // An unreadable inventory is not an empty one.
  const gains = [];
  let changed = false;
  for (const quest of pending) {
   const current=(COLLECT_GROUPS[quest.targetId]||[]).reduce((sum,id)=>sum+(counts.get(id)||0),0);
   if (!Number.isFinite(Number(quest.inventorySeen))) {
    quest.inventorySeen = current;
    changed = true;
    continue;
   }
   const previous = Number(quest.inventorySeen || 0);
   if(current===previous)continue;
   quest.inventorySeen = current;
   changed = true;
   const gained = Math.max(0, current - previous);
   if (gained > 0) gains.push({ id: quest.id, amount: gained, title: quest.title });
  }
  if (changed) this.saveState(player, state);
  for (const gain of gains) this.advance(player, value => value.id === gain.id, gain.amount, gain.title,state);
 }

 static onKillCredit(player, typeId, location, personal=true) {
  if(personal && typeId.startsWith("apoc:infected_"))fieldCredit(player,(MOB_TARGETS.elite||[]).includes(typeId)?"elite":"kill",location);
  const history = this.getHistory(player);
  history.totalKills = Number(history.totalKills || 0) + 1;
  if ((MOB_TARGETS.elite || []).includes(typeId)) history.eliteKills = Number(history.eliteKills || 0) + 1;
  this.saveHistory(player, history);
  this.advance(player, quest => quest.type === "kill" && this.matchesTarget(quest, typeId), 1);
 }

 static onWorldEventSuccess(player, templateId) {
  this.advance(player, quest => quest.type === "world_event" && (quest.targetId === "any" || quest.targetId === templateId), 1, "完成动态事件");
 }

 static onDungeonSuccess(player, templateId) {
  this.advance(player, quest => quest.type === "dungeon" && (quest.targetId === "any" || quest.targetId === templateId), 1, "完成副本");
 }

 static onLootCrateOpened(player, tier, location) {
  fieldCredit(player,"box",location);
  this.advance(player, quest => quest.type === "loot_crate" && (quest.targetId === "any" || quest.targetId === tier), 1, "开启物资箱");
 }

 static onBossKill(player, typeId) {
  this.advance(player, quest => quest.type === "boss_kill", 1, "击杀 Boss");
 }

 static onCraft(player, itemId, amount = 1) {
  this.advance(player, quest => quest.type === "craft_group" && this.matchesTarget(quest, itemId), amount);
 }

 static onArcadePlayed(player) {
  this.advance(player, quest => quest.type === "arcade_play", 1, "游玩游乐机");
  try { player.runCommand("scriptevent sapi:bp_event arcade_play"); } catch {}
 }

 static onVendingBuy(player) {
  this.advance(player, quest => quest.type === "vending_buy", 1, "贩卖机购物");
 }

 static pollSales(player, state = null) {
  if (isPvpPlayer(player)) return false;
  state??=this.ensureState(player);
  if(!state.quests.some(q=>q.type==="sell"&&!q.completed))return false;
  const total = IntegrationBridge.getSalesTotal(player.name);
  const delta = Math.max(0, total - Number(state.salesSeen || 0));
  if (!delta) return;
  state.salesSeen = total;
  this.saveState(player, state);
  this.advance(player, quest => quest.type === "sell", delta, "出售资源",state);
 }

 static claimCompleted(player) {
  if (isPvpPlayer(player)) return false;
  const state = this.ensureState(player);
  let claimed = 0;
  for (const quest of state.quests) {
   if (!quest.completed || quest.claimed) continue;
   const uniqueId = questRewardKey(state.dayKey, quest.id);
   if (RewardManager.grant(player, quest.rewardId, uniqueId, `daily:${quest.registryId}`)) {
    quest.claimed = true;
    claimed++;
   } else if (RewardManager.hasClaimed(player, uniqueId)) quest.claimed = true;
  }
  this.saveState(player, state);

  return claimed;
 }

 static claimActivity(player, value, choice=0) {
  if (isPvpPlayer(player)) return false;
  const state = this.ensureState(player);
  if (!Array.isArray(state.activityClaims)) state.activityClaims = [];
  const milestone = ACTIVITY_MILESTONES.find(entry => entry.value === value);
  if (!milestone || state.activity < value || state.activityClaims.includes(value)) return false;
  const uniqueId = `daily:${state.dayKey}:activity:${value}`;
  if(value===75){
   const part=["nylon","tape","electronics"][choice];if(!part)return false;
   if(!RewardManager.grantBundle(player,{id:"activity_75",coins:1000,items:[{id:"test_gun:part_"+part,amount:1}]},uniqueId,"daily_activity"))return false;
  }else if(!RewardManager.grant(player,milestone.rewardId,uniqueId,"daily_activity"))return false;
  state.activityClaims.push(value);
  if (value === 100) {
   state.finalRewardClaimed = true;
   emit(player,"sapi:quest","tickets|10|"+stamp());
  }
  this.saveState(player, state);
  return true;
 }

 static removeItem(player, typeId, amount) {
  if (isPvpPlayer(player)) return false;
  try {
   const container = player.getComponent("minecraft:inventory")?.container;
   let available = 0;
   for (let slot = 0; container && slot < container.size; slot++) {
    const item = container.getItem(slot);
    if (item?.typeId === typeId) available += item.amount;
   }
   if (available < amount) return false;
   let remaining = amount;
   for (let slot = 0; container && slot < container.size && remaining > 0; slot++) {
    const item = container.getItem(slot);
    if (!item || item.typeId !== typeId) continue;
    const take = Math.min(remaining, item.amount);
    remaining -= take;
    if (take === item.amount) container.setItem(slot, undefined);
    else { item.amount -= take; container.setItem(slot, item); }
   }
   return remaining === 0;
  } catch { return false; }
 }

 static submitCraftPlaceholder(player) {
  const quest = this.ensureState(player).quests.find(entry => entry.type === "craft_group" && !entry.completed);
  if (!quest) return { ok: false, message: "今日没有待完成的制造任务。" };
  return { ok: false, message: "制造任务会从接取后自动统计，不能用背包存量提交。" };
 }

 static summary(player) {
  const state = this.ensureState(player);
  const complete = state.quests.filter(quest => quest.completed).length;
  return { state, complete, pending: RewardManager.pendingCount(player) };
 }
}
