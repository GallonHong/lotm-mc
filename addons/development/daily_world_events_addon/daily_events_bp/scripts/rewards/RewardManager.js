import {regionalItem} from "../regionalSupply.js";
import { notice } from "./toast.js";
import { isPvpPlayer, isPvpArea, isPvpExcluded } from "../pvpIsolation.js";
import { world, ItemStack } from "@minecraft/server";
import { CONFIG } from "../config.js";
import { REWARD_REGISTRY, DUNGEON_TIER_REWARDS, DUNGEON_EPIC_BLUEPRINTS } from "./rewards.js";

function parse(value, fallback) {
 try { return typeof value === "string" ? JSON.parse(value) : fallback; } catch { return fallback; }
}

function getArray(entity, key) {
 const value = parse(entity.getDynamicProperty(key), []);
 return Array.isArray(value) ? value : [];
}

export class RewardManager {
 static hasClaimed(player, uniqueId) {
  return getArray(player, CONFIG.claimedRewardsKey).includes(uniqueId);
 }

 static reserve(player, uniqueId) {
  const claimed = getArray(player, CONFIG.claimedRewardsKey);
  if (claimed.includes(uniqueId)) return false;
  claimed.push(uniqueId);
  player.setDynamicProperty(CONFIG.claimedRewardsKey, JSON.stringify(claimed.slice(-300)));
  return true;
 }

 static getMoneyObjective() {
		try {
			return world.scoreboard.getObjective("money") || world.scoreboard.addObjective("money", "金币");
		} catch {
			return null;
		}
	}

	static recordCityCoins(player, amount) {
		try {
			if (player.dimension.id !== "apoc_extract:city" || !player.hasTag("apoc_extraction_active")) return;
			const ledger = world.scoreboard.getObjective("apoc_city_coins") ??
				world.scoreboard.addObjective("apoc_city_coins", "都市所得金币");
			const identity = player.scoreboardIdentity ?? player;
			ledger.setScore(identity, (ledger.getScore(identity) ?? 0) + amount);
		} catch (error) {
			console.warn(`[RewardManager] 都市金币记账失败: ${error}`);
		}
	}

	static addCoins(player, amount) {
		const value = Math.max(0, Math.floor(Number(amount) || 0));
		if (!value) return { sapi: true, amount: 0 };

		const obj = this.getMoneyObjective();
		if (obj) {
			try {
				let current = 0;
				try {
					const s = obj.getScore(player);
					if (typeof s === "number") current = s;
					else if (player.scoreboardIdentity) {
						const s2 = obj.getScore(player.scoreboardIdentity);
						if (typeof s2 === "number") current = s2;
					}
				} catch {}

				try {
					obj.setScore(player, current + value);
					this.recordCityCoins(player, value);
     notice(player,value);
					return { sapi: true, amount: value };
				} catch {
					if (player.scoreboardIdentity) {
						obj.setScore(player.scoreboardIdentity, current + value);
						this.recordCityCoins(player, value);
     notice(player,value);
						return { sapi: true, amount: value };
					}
				}
			} catch (e) {
				console.warn(`[RewardManager] Scoreboard setScore error: ${e}`);
			}
		}

		// 原版指令兜底：无论任何情况直接将金币加到玩家计分板账户，绝不折算成绿宝石虚假物资！
		try {
			if (!player.runCommand(`scoreboard players add @s money ${value}`)?.successCount) throw new Error("scoreboard rejected");
			this.recordCityCoins(player, value);
     notice(player,value);
			return { sapi: true, amount: value };
		} catch {}

		return { sapi: false, amount: 0 };
	}

 static makeStack(entry) {
  const stack = new ItemStack(entry.id, Math.max(1, Math.min(64, Math.floor(Number(entry.amount) || 1))));
  if (entry.name) stack.nameTag = String(entry.name).slice(0, 100);
  return stack;
 }

 static giveOrQueue(player, entry, tier = "") {
  if (isPvpPlayer(player)) { this.queue(player, entry); return false; }
  try {
   const container = player.getComponent("minecraft:inventory")?.container;
   if (!container) throw new Error("inventory unavailable");
   const stack=this.makeStack(entry);
   const count=stack.amount;
   const leftover = container.addItem(stack);
   notice(player,count-(leftover?.amount||0),entry,false,tier);
   if (!leftover) return true;
   this.queue(player, { id: leftover.typeId, amount: leftover.amount, name: leftover.nameTag || entry.name || "" });
   return false;
  } catch {
   this.queue(player, entry);
   return false;
  }
 }

 static queue(player, entry) {
  const pending = getArray(player, CONFIG.pendingRewardsKey);
  pending.push({ id: entry.id, amount: entry.amount, name: entry.name || "", queuedAt: Date.now() });
  player.setDynamicProperty(CONFIG.pendingRewardsKey, JSON.stringify(pending.slice(-100)));
 }

 static claimPending(player) {
  if (isPvpPlayer(player)) return 0;
  const pending = getArray(player, CONFIG.pendingRewardsKey);
  if (!pending.length) return 0;
  const remaining = [];
  let delivered = 0;
  for (const entry of pending) {
   try {
    const container = player.getComponent("minecraft:inventory")?.container;
    const stack=this.makeStack(entry);
    const count=stack.amount;
    const leftover = container?.addItem(stack);
    if(container)notice(player,count-(leftover?.amount||0),entry);
    if (!container) remaining.push(entry);
    else if (leftover) remaining.push({ id: leftover.typeId, amount: leftover.amount, name: leftover.nameTag || entry.name || "", queuedAt: entry.queuedAt });
    else delivered++;
   } catch { remaining.push(entry); }
  }
  player.setDynamicProperty(CONFIG.pendingRewardsKey, JSON.stringify(remaining));
  return delivered;
 }

 static grant(player, rewardId, uniqueId, source = "unknown", level=0) {
  const base = REWARD_REGISTRY[rewardId];
  if (!base || !this.reserve(player, uniqueId)) return false;
  const reward=level?{...base,coins:Math.round((base.coins||0)*[1,.65,.85,1,1.15,1.35,1.6][level]),
    items:[...(base.items||[]),{id:regionalItem(level),amount:1}]}:base;
  const coinResult = this.addCoins(player, reward.coins || 0);
  for (const item of reward.items || []) this.giveOrQueue(player, item);
  this.log(player, uniqueId, rewardId, source, coinResult);
  if(coinResult?.sapi===false)player.sendMessage("§c金币入账失败，请联系管理员。");
  return true;
 }

 static grantBundle(player, bundle, uniqueId, source = "dynamic") {
  if (!bundle || !this.reserve(player, uniqueId)) return false;
  const coins = Math.max(0, Math.floor(Number(bundle.coins) || 0));
  const items = Array.isArray(bundle.items) ? bundle.items : [];
  const coinResult = this.addCoins(player, coins);
  for (const item of items) this.giveOrQueue(player, item,source.split(":")[1]||"");
  this.log(player, uniqueId, bundle.id || "custom_bundle", source, coinResult);
  if(coinResult?.sapi===false)player.sendMessage("§c金币入账失败，请联系管理员。");
  return true;
 }

 static grantDungeon(player, rewardId, uniqueId, tier = "normal", firstClear = false, multiplier = 1, receipt = null) {
  const reward = REWARD_REGISTRY[rewardId];
  const rule = DUNGEON_TIER_REWARDS[tier] || DUNGEON_TIER_REWARDS.normal;
  if (!reward || !this.reserve(player, uniqueId)) return false;
  const rewardMultiplier = Math.max(0, Number(multiplier) || 0);
  const baseCoins = firstClear ? (reward.firstCoins ?? rule.firstCoins) : (reward.coins ?? rule.repeatCoins);
  const coins = Math.min(15000, Math.max(1200, Math.floor(baseCoins * (firstClear ? 1 : rewardMultiplier))));
  const items = (reward.items || []).map(item => ({
   ...item,
   amount: Math.max(1, Math.floor(Math.max(1, Number(item.amount) || 1) * rewardMultiplier))
  }));
  // Bonus slots are independent from original blueprint entitlements.
  if(rewardMultiplier>0 && tier==="hard")items.push({id:regionalItem(4),amount:1});
  if(rewardMultiplier>0 && tier==="nightmare"){
   items.push({id:regionalItem(5),amount:1});
   if(Math.random()<0.04*rewardMultiplier)items.push({id:"test_gun:part_mutation",amount:1});
  }
  if (Math.random() < Number(rule.epicBlueprintChance || 0) * rewardMultiplier) {
   items.push(DUNGEON_EPIC_BLUEPRINTS[Math.floor(Math.random() * DUNGEON_EPIC_BLUEPRINTS.length)]);
  }
  const coinResult = this.addCoins(player, coins);
  for (const item of items) this.giveOrQueue(player, item);
  if(receipt)Object.assign(receipt,{coins:coinResult?.amount??coins,items:items.length,firstClear});
  this.log(player, uniqueId, `${rewardId}:${tier}`, "dungeon", coinResult);
  if(coinResult?.sapi===false)player.sendMessage("§c金币入账失败，请联系管理员。");
  return true;
 }

 static log(player, uniqueId, rewardId, source, coinResult) {
  try {
   const raw = world.getDynamicProperty(CONFIG.rewardLogKey);
   const log = parse(raw, []);
   log.push({ time: Date.now(), player: player.name, playerId: player.id, uniqueId, rewardId, source, sapiCoins: coinResult.sapi });
   world.setDynamicProperty(CONFIG.rewardLogKey, JSON.stringify(log.slice(-100)));
  } catch {}
 }

 static pendingCount(player) {
  return getArray(player, CONFIG.pendingRewardsKey).length;
 }
}
