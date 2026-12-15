import { rewardNotice } from "./rewardToast.js";
import { allowOrdinaryAction, isMatchLocked } from "./match_access.js";
import { world } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { Config } from "../config.js";
import { Utils } from "../utils.js";
import { EconomyManager } from "./economy.js";
import { Integration } from "./integration.js";
import { WantedManager } from "./wanted.js";
import { TICKET_SHOP_TIERS, TICKET_SHOP_ITEMS } from "../data/ticketShopConfig.js";

/**
 * 商店系统管理器
 * 支持分类浏览、批量购买、单项出售、全背包一键回收与游戏券兑换
 */
const PART_CAP=5000;
const weeklyParts=new Map(TICKET_SHOP_ITEMS.weekly.filter(i=>i.key.startsWith("industry_")).map(i=>[i.id,i]));
const goldPlans=new Set(["mgl","arc","guts"].map(id=>"test_gun:blueprint_"+id));
const legendaryPlans=new Set(["ak47_commander","mp7","mgl","arc","liegui","m134","javelin","kc17_creation","dualblade_saint","type19_scroll","malorian_3516","overwatch","guts"].map(id=>"test_gun:blueprint_"+id));
export class ShopManager {
 static lesson(p,text){
  if(p.hasTag?.("hope_orientation"))try{p.runCommand("scriptevent hope:lesson "+text);}catch{}
 }
 static canPurchase(id,tickets=false){
  if(legendaryPlans.has(id))return tickets && goldPlans.has(id);
  return !["quantum","biofiber","titan_core","mutation"].some(k=>id==="test_gun:part_"+k);
 }
 // Reserve the shared quota before granting. Restore it on failed delivery.
 static deliver(player,id,amount){
  const rule=weeklyParts.get(id);
  if(!rule)return Utils.giveItem(player,id,amount);
  const state=this.getTicketShopState(player);
  if(!Number.isInteger(amount)||amount<1||amount>this.getTicketItemRemaining(state,rule))return false;
  const old=Number(state.weekly[rule.key]||0);
  state.weekly[rule.key]=old+amount;
  try{player.setDynamicProperty(this.ticketStateKey,JSON.stringify(state));}catch{return false;}
  if(Utils.giveItem(player,id,amount))return true;
  state.weekly[rule.key]=old;
  this.saveTicketShopState(player,state);
  return false;
 }
 static chooseMaterial(player,item,onBack){
  const form=new ActionFormData().title("§r§l"+item.name).body("选择一种半成品，再确认兑换数量。所有选项共享该档额度。");
  for(const opt of item.choices)form.button(opt.name,opt.icon);
  Utils.showForm(player,form,res=>{
   if(!allowOrdinaryAction(player))return;
   const pick=item.choices[res.selection];
   if(res.canceled||!pick)return onBack?.();
   this.openTicketRedeemUI(player,{...item,...pick,choices:null,name:pick.name+" ×"+item.bundleAmount},onBack);
  });
 }

	static dailyStateKey = "sapi:shop:daily:v1";
	static ticketStateKey = "sapi:ticket_shop:state:v1";

	// Navigation items must never be consumed by official NPC recycling,
	// even if an old/custom merchant configuration still gives them a price.
	static canRecycle(item) {
		const id = item?.id;
		return !!id && !["minecraft:compass", "sapi:menu_compass",
			Config.system?.menuItem, Config.system?.fallbackMenuItem].includes(id)
			&& Number.isFinite(Number(item.sellPrice)) && Number(item.sellPrice) > 0;
	}

	static dayKey() {
		const offset = Number(Config.operations.timezoneOffsetMinutes || 0) * 60000;
		return new Date(Date.now() + offset).toISOString().slice(0, 10);
	}

	static getDailyState(player) {
		try {
			const parsed = JSON.parse(player.getDynamicProperty(this.dailyStateKey) || "{}");
			if (parsed.dayKey === this.dayKey()) {
				parsed.vanillaSoldCoins = Math.max(0, Number(parsed.vanillaSoldCoins || 0));
				if (!parsed.purchases || typeof parsed.purchases !== "object") parsed.purchases = {};
				return parsed;
			}
		} catch {}
		return { dayKey: this.dayKey(), vanillaSoldCoins: 0, purchases: {} };
	}

	static saveDailyState(player, state) {
		try { player.setDynamicProperty(this.dailyStateKey, JSON.stringify(state)); } catch {}
	}

	static weekKey() {
		const offset = Number(Config.operations.timezoneOffsetMinutes || 0) * 60000;
		const d = new Date(Date.now() + offset);
		const day = d.getUTCDay() || 7;
		d.setUTCDate(d.getUTCDate() + 1 - day);
		return d.toISOString().slice(0, 10);
	}

	static getTicketShopState(player) {
		const dk = this.dayKey();
		const wk = this.weekKey();
		let parsed = {};
		try {
			parsed = JSON.parse(player.getDynamicProperty(this.ticketStateKey) || "{}");
		} catch {}
		return {
			dayKey: dk,
			daily: parsed.dayKey === dk && parsed.daily && typeof parsed.daily === "object" ? parsed.daily : {},
			weekKey: wk,
			weekly: parsed.weekKey === wk && parsed.weekly && typeof parsed.weekly === "object" ? parsed.weekly : {},
		};
	}

	static saveTicketShopState(player, state) {
		try { player.setDynamicProperty(this.ticketStateKey, JSON.stringify(state)); } catch {}
	}

	static getTicketItemRemaining(state, item) {
		if (!item || item.limitType === "unlimited" || !item.limit) return Infinity;
		const bucket = item.limitType === "weekly" ? state.weekly : state.daily;
		const used = Math.max(0, Number(bucket?.[item.key] || 0));
		return Math.max(0, Number(item.limit) - used);
	}

	static getVisibleCategories() {
		return Config.shop.categories;
	}

	/**
	 * 获取指定分类或全部配置中的所有可出售物资
	 * @param {object|Array} [categoryOrItems]
	 * @returns {Array<object>}
	 */
	static getAllSellableItems(categoryOrItems = null) {
		const sellable = [];
		const collect = (list) => {
			if (!Array.isArray(list)) return;
			for (const item of list) {
				if (this.canRecycle(item)) {
					sellable.push(item);
				}
			}
		};

		if (categoryOrItems) {
			if (Array.isArray(categoryOrItems)) {
				collect(categoryOrItems);
			} else if (categoryOrItems.items) {
				collect(categoryOrItems.items);
			} else if (categoryOrItems.subcategories) {
				for (const sub of categoryOrItems.subcategories) {
					collect(sub.items);
				}
			}
		} else {
			for (const cat of this.getVisibleCategories()) {
				if (cat.items) collect(cat.items);
				if (cat.subcategories) {
					for (const sub of cat.subcategories) {
						collect(sub.items);
					}
				}
			}
		}
		return sellable;
	}

	/**
	 * 构建可出售物资映射表 (以最高售价为准去重)
	 * @param {object|Array} [categoryOrItems]
	 * @returns {Map<string, object>}
	 */
	static getSellableMap(categoryOrItems = null) {
		const items = this.getAllSellableItems(categoryOrItems);
		const map = new Map();
		for (const item of items) {
			const existing = map.get(item.id);
			if (!existing || Number(item.sellPrice || 0) > Number(existing.sellPrice || 0)) {
				map.set(item.id, item);
			}
		}
		return map;
	}

	/**
	 * 扫描玩家背包中所有可回收物资
	 * @param {import("@minecraft/server").Player} player
	 * @param {Map<string, object>} sellableMap
	 * @returns {Array<{ def: object, totalAmount: number }>}
	 */
	static scanPlayerRecyclables(player, sellableMap) {
		const inventory = player.getComponent("inventory");
		if (!inventory || !inventory.container) return [];

		const container = inventory.container;
		const foundMap = new Map();

		for (let i = 0; i < container.size; i++) {
			const item = container.getItem(i);
			if (!item) continue;
			const def = sellableMap.get(item.typeId);
			if (!def || !this.canRecycle(def) || def.id !== item.typeId) continue;

			const entry = foundMap.get(item.typeId);
			if (entry) {
				entry.totalAmount += item.amount;
			} else {
				foundMap.set(item.typeId, {
					def: def,
					totalAmount: item.amount
				});
			}
		}

		return Array.from(foundMap.values());
	}

	/**
	 * 打开一键回收确认界面
	 * @param {import("@minecraft/server").Player} player 
	 * @param {object|Array} [categoryOrItems] 
	 * @param {Function} [onBack] 
	 */
	static openRecycleConfirmUI(player, categoryOrItems = null, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
		if (!WantedManager.requireOfficialTrade(player)) return onBack?.();

		const sellableMap = this.getSellableMap(categoryOrItems);
		if (sellableMap.size === 0) {
			Utils.tell(player, "§c当前分类未配置任何可回收物资！");
			Utils.sound.fail(player);
			return onBack?.();
		}

		const scanned = this.scanPlayerRecyclables(player, sellableMap);
		if (scanned.length === 0) {
			Utils.hint(player, "§e背包中暂无可回收的有效物资。");
			Utils.sound.fail(player);
			return onBack?.();
		}

		// 高单价物资优先变现，避免低价物资占满今日原版额度
		scanned.sort((a, b) => Number(b.def.sellPrice || 0) - Number(a.def.sellPrice || 0));

		const daily = this.getDailyState(player);
		const cap = Math.max(0, Number(Config.shop.vanillaDailySellCap || 0));
		let partsLeft=Math.max(0,PART_CAP-(daily.partsSold||0));
  let remainingVanillaCap = Math.max(0, cap - Number(daily.vanillaSoldCoins || 0));

		let totalCoins = 0;
		let totalCount = 0;
		let vanillaEarn = 0;
		let heldBackVanillaCount = 0;

		const previewLines = [];

		for (const entry of scanned) {
			let countToSell = entry.totalAmount;
   if(entry.def.sellGroup==="industry"){
    countToSell=Math.min(countToSell,Math.floor(partsLeft/entry.def.sellPrice));
    partsLeft-=countToSell*entry.def.sellPrice;
   }
			if (entry.def.sellGroup === "vanilla") {
				if (remainingVanillaCap <= 0) {
					countToSell = 0;
				} else {
					const unitPrice = Math.max(1, Number(entry.def.sellPrice || 0));
					const maxAffordable = Math.floor(remainingVanillaCap / unitPrice);
					countToSell = Math.min(countToSell, maxAffordable);
				}
			}

			entry.sellAmount = countToSell;
			const earned = countToSell * Number(entry.def.sellPrice || 0);
			entry.earnedCoins = earned;

			if (entry.def.sellGroup === "vanilla") {
				vanillaEarn += earned;
				remainingVanillaCap = Math.max(0, remainingVanillaCap - earned);
				if (countToSell < entry.totalAmount) {
					heldBackVanillaCount += (entry.totalAmount - countToSell);
				}
			}

			if (countToSell > 0) {
				totalCoins += earned;
				totalCount += countToSell;
				previewLines.push(`§f• §e${entry.def.name} §f×${countToSell} §6(单价: ${entry.def.sellPrice} -> 共 ${Utils.formatCurrency(earned)})`);
			} else {
				previewLines.push(`§c• §f${entry.def.name} §c×${entry.totalAmount} (回收额度不足，保留)`);
			}
		}

		if (totalCount === 0) {
			Utils.hint(player, `§e今日对应回收额度不足，物品已保留。`);
			Utils.sound.fail(player);
			return onBack?.();
		}

		let body = `§6═════════════════════════\n` +
		           `§e共扫描到 §b${scanned.length} §e种可回收物资，本次可出售 §b${totalCount} §e件：\n\n` +
		           previewLines.slice(0, 12).join("\n");
		if (previewLines.length > 12) {
			body += `\n§f...以及其余 ${previewLines.length - 12} 种物资`;
		}
		body += `\n\n§6═════════════════════════\n` +
		        `§e预计回收总收益: §6${Utils.formatCurrency(totalCoins)}\n` +
		        `§e今日原版回收: §6${daily.vanillaSoldCoins + vanillaEarn} / ${cap} 金币\n`;
		if (heldBackVanillaCount > 0) {
			body += `§c提示: 因回收限额，有 ${heldBackVanillaCount} 件原版物资将被妥善保留在背包中。\n`;
		}
		body += `§6═════════════════════════\n` +
		        `§f请确认是否立即回收？`;

		const form = new ActionFormData()
			.title("§l§6一键回收确认")
			.body(body)
			.button("§l§a确认回收全部\n§r§f立即清空并变现金币", "textures/items/gold_ingot")
			.button("§l§c取消\n§r§f返回上一级界面", "textures/ui/cancel");

		Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
			if (res.canceled || res.selection !== 0) {
				return onBack?.();
			}

			if (!WantedManager.requireOfficialTrade(player)) return;

			// 再次核实并执行背包扣除与收益结算
			const currentDaily = this.getDailyState(player);
			let currentRemainingCap = Math.max(0, cap - Number(currentDaily.vanillaSoldCoins || 0));

			let partsBalance=Math.max(0,PART_CAP-(currentDaily.partsSold||0));
   let actualSoldTypes = 0;
			let actualSoldTotal = 0;
			let actualTotalEarn = 0;
			let actualVanillaEarn = 0;

			for (const entry of scanned) {
				if (entry.sellAmount <= 0 || !this.canRecycle(entry.def)) continue;
				const currentInBag = Utils.countItem(player, entry.def.id);
				if (currentInBag <= 0) continue;

				let qty = Math.min(entry.sellAmount, currentInBag);
    if(entry.def.sellGroup==="industry"){
     qty=Math.min(qty,Math.floor(partsBalance/entry.def.sellPrice));
     if(qty<1)continue;
    }
				if (entry.def.sellGroup === "vanilla") {
					const unitP = Math.max(1, Number(entry.def.sellPrice || 0));
					const maxAffordable = Math.floor(currentRemainingCap / unitP);
					qty = Math.min(qty, maxAffordable);
					if (qty <= 0) continue;
				}

				const removed = Utils.removeItem(player, entry.def.id, qty);
				if (removed) {
					const earned = qty * Number(entry.def.sellPrice || 0);
					actualSoldTypes++;
					actualSoldTotal += qty;
					actualTotalEarn += earned;
     if(entry.def.sellGroup==="industry"){
      partsBalance-=earned;
      currentDaily.partsSold=(currentDaily.partsSold||0)+earned;
     }
					if (entry.def.sellGroup === "vanilla") {
						actualVanillaEarn += earned;
						currentRemainingCap = Math.max(0, currentRemainingCap - earned);
					}
				}
			}

			if (actualTotalEarn > 0) {
				EconomyManager.addBalance(player, actualTotalEarn);
				if (actualVanillaEarn > 0) {
					currentDaily.vanillaSoldCoins = Number(currentDaily.vanillaSoldCoins || 0) + actualVanillaEarn;
					}
    this.saveDailyState(player,currentDaily);
				Integration.recordDailySale(player.name, actualTotalEarn);
				rewardNotice(player,"coin",actualTotalEarn);
    if(actualVanillaEarn>0)this.lesson(player,"recycle "+actualVanillaEarn);
				if (heldBackVanillaCount > 0) {
					Utils.tell(player, `§e部分原版物资受今日回收上限限制已保留在背包。`);
				}
			} else {
				Utils.tell(player, "§c未能回收任何物品，请检查背包物品是否发生变动。");
				Utils.sound.fail(player);
			}

			if (onBack) onBack();
		});
	}

	static openCategoryById(player, categoryId, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
		if (!WantedManager.requireOfficialTrade(player)) return onBack?.();
		const id = String(categoryId || "").trim().toLowerCase();
		if (!id || id === "all") return this.openShopCategoryUI(player, onBack);
		const category = this.getVisibleCategories().find(value => value.id === id);
		if (!category) {
			Utils.tell(player, `§c商店分类 ${id} 不存在或当前未启用。`);
			return this.openShopCategoryUI(player, onBack);
		}
		this.openCategoryUI(player, category, () => this.openShopCategoryUI(player, onBack));
	}

	static openCategoryUI(player, category, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
		if (Array.isArray(category.subcategories) && category.subcategories.length) {
			return this.openSubcategoryUI(player, category, onBack);
		}
		return this.openCategoryItemsUI(player, category, onBack);
	}

	static openSubcategoryUI(player, category, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
		const balance = EconomyManager.getBalance(player);
		const daily = this.getDailyState(player);
		const groups = category.subcategories || [];
		const form = new ActionFormData()
			.title(`§r§l${category.name} · 商品分类`)
			.body(
				`§6═════════════════════════\n` +
				`§e当前资产: ${Utils.formatCurrency(balance)}\n` +
				`§e今日半成品回收 §6${daily.partsSold||0} / 5000 金币\n§e今日原版物资回收: §6${daily.vanillaSoldCoins} / ${Config.shop.vanillaDailySellCap} 金币\n` +
				`§6═════════════════════════\n` +
				`§f请选择需要购买或回收的物资类别：`
			);

		// 一键回收当前商人/分类下所有物品
		form.button(`§l§e【一键回收】${category.name}相关物资\n§r§f一键出售背包中所有属于本分类的可回收物`, "textures/items/gold_ingot");

		for (const group of groups) {
			form.button(`${group.name}\n§r§f${group.description}`, group.icon);
		}
		form.button("§l§c返回商场\n§r§f选择其他商人", "textures/ui/cancel");

		Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
			if (res.canceled) return;
			if (res.selection === 0) {
				this.openRecycleConfirmUI(player, category, () => this.openSubcategoryUI(player, category, onBack));
				return;
			}
			const groupIndex = res.selection - 1;
			if (groupIndex < groups.length) {
				const group = groups[groupIndex];
				this.openCategoryItemsUI(player, group, () => this.openSubcategoryUI(player, category, onBack));
			} else if (onBack) {
				onBack();
			}
		});
	}

	/**
	 * 打开商店分类主界面
	 * @param {import("@minecraft/server").Player} player 
	 * @param {Function} [onBack] 
	 */
	static openShopCategoryUI(player, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
		if (!WantedManager.requireOfficialTrade(player)) return onBack?.();
		const balance = EconomyManager.getBalance(player);
		const ticketBalance = EconomyManager.getTicketBalance(player);
		const daily = this.getDailyState(player);
		const categories = this.getVisibleCategories();
        const standardCatalog = categories.map(c=>c.id).join(",") === "industry,supplies,armory,advanced_armory,vehicles,drones";
        const form = new ActionFormData()
			.title(standardCatalog ? "§l§6全球综合商店" : "§r§l全球综合商店")
			.body(`§6${Utils.formatCurrency(balance)}  §f·  §b${ticketBalance.toLocaleString()} 券\n§7今日回收   工业 §f${daily.partsSold||0}/5000   §7原版 §f${daily.vanillaSoldCoins}/${Config.shop.vanillaDailySellCap}`);

		// 置顶一键回收全背包物资按钮
		form.button("§l§e一键回收\n§r§f扫描全背包可回收物并一键变现金币", "textures/items/gold_ingot");

		
		for (const cat of categories) {
			form.button(`${cat.name}\n§r§f${cat.description}`, cat.icon);
		}

		// 菜单最下方固定入口：霓虹游戏券兑换商城
		form.button(
			"§l§6游戏券商城\n§r§7每日精选 · 每周限量 · 常驻兑换",
			"textures/volcano/arcade/items/core_ticket"
		);

		form.button(onBack ? "§f返回上级" : "§f关闭", "textures/ui/cancel");

		Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
			if (res.canceled) return;
			if (res.selection === 0) {
				this.openRecycleConfirmUI(player, null, () => this.openShopCategoryUI(player, onBack));
				return;
			}
			const catIndex = res.selection - 1;
			if (catIndex < categories.length) {
				const selectedCat = categories[catIndex];
				this.openCategoryUI(player, selectedCat, () => this.openShopCategoryUI(player, onBack));
			} else if (catIndex === categories.length) {
				this.openTicketShopUI(player, () => this.openShopCategoryUI(player, onBack));
			} else if (onBack) {
				onBack();
			}
		});
	}

	/**
	 * 打开游戏券兑换总览界面（每日限量 / 每周限量 / 不限量）
	 */
	static openTicketShopUI(player, onBack = null) {
		if (!allowOrdinaryAction(player)) return false;
		if (!WantedManager.requireOfficialTrade(player)) return onBack?.();
		const ticketBalance = EconomyManager.getTicketBalance(player);
		const coinBalance = EconomyManager.getBalance(player);
		const state = this.getTicketShopState(player);
		const form = new ActionFormData()
			.title("§l§6游戏券商城")
			.body(`§b${ticketBalance.toLocaleString()} 游戏券  §f·  §6${Utils.formatCurrency(coinBalance)}\n§7手持游戏券长按存入一组，潜行长按全部存入。`);

		for (const tier of TICKET_SHOP_TIERS) {
			const list = TICKET_SHOP_ITEMS[tier.id] || [];
			const availableKinds = list.filter(it => this.getTicketItemRemaining(state, it) > 0).length;
			const statusBadge = tier.id === "unlimited"
				? `§a${list.length}种常驻开放`
				: (availableKinds > 0 ? `§e可兑 ${availableKinds}/${list.length} 项` : `§c全部已兑完`);
			const section = {daily:"每日限量",weekly:"每周限量",unlimited:"常驻兑换"}[tier.id];
			form.button(`§f${section}\n${statusBadge}`, tier.icon);
		}
		form.button(onBack ? "返回综合商店" : "关闭", "textures/ui/cancel");

		Utils.showForm(player, form, (res) => {
			if (!allowOrdinaryAction(player)) return;
			if (res.canceled) return;
			if (res.selection < TICKET_SHOP_TIERS.length) {
				const selectedTier = TICKET_SHOP_TIERS[res.selection];
				this.openTicketTierUI(player, selectedTier, () => this.openTicketShopUI(player, onBack));
			} else if (onBack) {
				onBack();
			}
		});
	}

	/**
	 * 打开游戏券兑换分区商品列表
	 */
	static openTicketTierUI(player, tier, onBack = null) {
		if (!allowOrdinaryAction(player)) return false;
		if (!WantedManager.requireOfficialTrade(player)) return onBack?.();
		const ticketBalance = EconomyManager.getTicketBalance(player);
		const state = this.getTicketShopState(player);
		const items = TICKET_SHOP_ITEMS[tier.id] || [];

		const form = new ActionFormData()
			.title(`§r§l${tier.name}`)
			.body(
				`§d╔═══════════════════════════╗\n` +
				`§b◈ §f账户游戏券余额: §l§d${ticketBalance.toLocaleString()} 张§r\n` +
				`${tier.banner || `§e${tier.description}`}\n` +
				`§d╚═══════════════════════════╝`
			);

		for (const item of items) {
			const remaining = this.getTicketItemRemaining(state, item);
			const afford = ticketBalance >= item.ticketCost;
			let limitLabel = "§b♾ 不限量";
			if (item.limitType === "daily") {
				limitLabel = remaining > 0 ? `§e☀ 今日 ${remaining}/${item.limit}` : `§c⛔ 今日兑完`;
			} else if (item.limitType === "weekly") {
				limitLabel = remaining > 0 ? `§d★ 本周 ${remaining}/${item.limit}` : `§c⛔ 本周兑完`;
			}
			const stateLight = remaining <= 0
				? "§8[已罄]"
				: (afford ? "§a✔ 可兑" : `§c✖ 缺${item.ticketCost - ticketBalance}券`);
			form.button(`${item.name}\n§d✦ ${item.ticketCost} 券 §7| ${limitLabel} §7| ${stateLight}`, item.icon);
		}

		form.button("§l§c◀ 返回霓虹兑奖大厅\n§r§f切换其他限时档位", "textures/ui/cancel");

		Utils.showForm(player, form, (res) => {
			if (!allowOrdinaryAction(player)) return;
			if (res.canceled) return;
			if (res.selection < items.length) {
				this.openTicketRedeemUI(player, items[res.selection], () => this.openTicketTierUI(player, tier, onBack));
			} else if (onBack) {
				onBack();
			}
		});
	}

	/**
	 * 打开单个游戏券奖励的确认/数量选择界面
	 */
	static openTicketRedeemUI(player, item, onBack = null) {
		if (!allowOrdinaryAction(player)) return false;
		if (!WantedManager.requireOfficialTrade(player)) return onBack?.();
		if(item.choices)return this.chooseMaterial(player,item,onBack);
  if(!this.canPurchase(item.itemId||item.id,true))return;
  const ticketBalance = EconomyManager.getTicketBalance(player);
		const state = this.getTicketShopState(player);
		const remaining = this.getTicketItemRemaining(state, item);

		if (remaining <= 0) {
			const limitName = item.limitType === "weekly" ? "本周" : "今日";
			Utils.hint(player, `§c${item.name} §c的${limitName}兑换次数已用完！`);
			Utils.sound.fail(player);
			return onBack?.();
		}

		const maxSlider = Number.isFinite(remaining) ? Math.max(1, Math.min(64, remaining)) : 64;
		const limitInfo = Number.isFinite(remaining)
			? `§e★ ${item.limitType === "weekly" ? "本周" : "今日"}限购剩余: §b${remaining} / ${item.limit} 份`
			: "§b♾ 常驻不限量兑换";
		const affordHint = ticketBalance >= item.ticketCost
			? `§a✔ 余额充足（兑后余 ${ticketBalance - item.ticketCost} 张起步）`
			: `§c✖ 余额不足（还差 ${item.ticketCost - ticketBalance} 张）`;
		const header =
			`§d═══════════════════════════\n` +
			`§b◈ 账户游戏券: §l§e${ticketBalance.toLocaleString()} 张§r\n` +
			`§d✦ 单份消耗: §l§d${item.ticketCost} 张游戏券§r\n` +
			`${limitInfo}\n` +
			`${affordHint}\n` +
			`§7${item.description || ""}\n` +
			`§d═══════════════════════════`;

		const form = new ModalFormData().title(`§l§d✦ §e兑奖确认 §d| §r${item.name}`);
		if (maxSlider > 1) {
			form.slider(`${header}\n\n§e▶ 滑动选择兑换份数 (1 - ${maxSlider}):`, 1, maxSlider, 1);
		} else {
			form.toggle(`${header}\n\n§a▶ 确认花费 §d${item.ticketCost} §a张游戏券兑换 1 份？`, true);
		}

		Utils.showForm(player, form, (res) => {
			if (!allowOrdinaryAction(player)) return;
			if (res.canceled) return onBack?.();
			if (!WantedManager.requireOfficialTrade(player)) return;

			let count = 1;
			if (maxSlider > 1) {
				count = Math.floor(Number(res.formValues[0]) || 0);
			} else {
				if (!res.formValues[0]) return onBack?.();
				count = 1;
			}
			if (count <= 0) return;

			const latestState = this.getTicketShopState(player);
			const latestRemaining = this.getTicketItemRemaining(latestState, item);
			if (Number.isFinite(latestRemaining)) {
				if (latestRemaining <= 0) {
					Utils.tell(player, "§c该奖励的限时兑换次数已经用完！");
					Utils.sound.fail(player);
					return onBack?.();
				}
				count = Math.min(count, latestRemaining);
			}

			const totalTickets = item.ticketCost * count;
			if (!EconomyManager.hasTicketBalance(player, totalTickets)) {
				const latestTickets = EconomyManager.getTicketBalance(player);
				Utils.hint(player, `§e还差 ${totalTickets-latestTickets} 张游戏券。`);
				Utils.sound.fail(player);
				return onBack?.();
			}

			if (item.rewardType === "coins") {
				const totalCoins = Math.max(1, Math.floor(item.coins || 0)) * count;
				EconomyManager.addBalance(player, totalCoins);
				EconomyManager.removeTicketBalance(player, totalTickets);
				if (item.limitType === "daily") {
					latestState.daily[item.key] = Math.max(0, Number(latestState.daily[item.key] || 0)) + count;
					this.saveTicketShopState(player, latestState);
				} else if (item.limitType === "weekly") {
					latestState.weekly[item.key] = Math.max(0, Number(latestState.weekly[item.key] || 0)) + count;
					this.saveTicketShopState(player, latestState);
				}
				rewardNotice(player,"coin",totalCoins,"","","",false,totalTickets,"游戏券");
    this.lesson(player,"redeem");
				return onBack?.();
			}

			const giveAmount = Math.max(1, Number(item.bundleAmount || 1)) * count;
			const targetItemId = item.itemId || item.id;
			if (!this.deliver(player, targetItemId, giveAmount)) {
				Utils.tell(player, "§c物品发放失败，未扣除游戏券。请确认相关 Addon 已启用。");
				Utils.sound.fail(player);
				return onBack?.();
			}

			EconomyManager.removeTicketBalance(player, totalTickets);
			if (item.limitType === "daily") {
				latestState.daily[item.key] = Math.max(0, Number(latestState.daily[item.key] || 0)) + count;
				this.saveTicketShopState(player, latestState);
			} else if (item.limitType === "weekly" && !weeklyParts.has(targetItemId)) {
				latestState.weekly[item.key] = Math.max(0, Number(latestState.weekly[item.key] || 0)) + count;
				this.saveTicketShopState(player, latestState);
			}
			rewardNotice(player,"item",giveAmount,targetItemId,"","",false,totalTickets,"游戏券");
   this.lesson(player,"redeem");
			Utils.sound.buy(player);
			if (onBack) onBack();
		});
	}

	/**
	 * 打开特定分类下的商品列表
	 * @param {import("@minecraft/server").Player} player 
	 * @param {object} category 
	 * @param {Function} [onBack] 
	 */
	static openCategoryItemsUI(player, category, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
		const balance = EconomyManager.getBalance(player);
		const daily = this.getDailyState(player);
		const form = new ActionFormData()
			.title(`§r§l${category.name}`)
			.body(`§6${Utils.formatCurrency(balance)}  §7·  选择商品进行买卖\n§7今日回收   工业 §f${daily.partsSold||0}/5000   §7原版 §f${daily.vanillaSoldCoins}/${Config.shop.vanillaDailySellCap}`);

		// 置顶一键回收当前专区物资按钮
		form.button("§l§e回收本类物资\n§r§f一键出售背包中属于当前专区的可回收物", "textures/items/gold_ingot");

		const items = category.items;
  const quota=this.getTicketShopState(player);
		for (const item of items) {
			const bought = Number(daily.purchases?.[item.id] || 0);
			const limitText = weeklyParts.has(item.id) ? " §6(本周剩余 "+this.getTicketItemRemaining(quota,item)+"，游戏券共享)" : item.dailyLimit ? ` §6(${bought}/${item.dailyLimit})` : "";
			const buyText = item.buyPrice ? `§a买: §e${item.buyPrice}${limitText}` : "§c不可买";
			const sellText = this.canRecycle(item) ? `§c卖: §e${item.sellPrice}` : "§c不可卖";
			form.button(`${item.name}\n${buyText} §6| ${sellText}`, item.icon);
		}

		form.button("§l§c返回分类\n§r§f选择其他商品专区", "textures/ui/cancel");

		Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
			if (res.canceled) return;
			if (res.selection === 0) {
				this.openRecycleConfirmUI(player, items, () => this.openCategoryItemsUI(player, category, onBack));
				return;
			}
			const itemIndex = res.selection - 1;
			if (itemIndex < items.length) {
				const item = items[itemIndex];
				this.openItemTradeUI(player, item, () => this.openCategoryItemsUI(player, category, onBack));
			} else if (onBack) {
				onBack();
			}
		});
	}

	/**
	 * 打开单个商品的买卖交互弹窗
	 * @param {import("@minecraft/server").Player} player 
	 * @param {object} item 
	 * @param {Function} [onBack] 
	 */
	static openItemTradeUI(player, item, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
		if (!WantedManager.requireOfficialTrade(player)) return onBack?.();
		const balance = EconomyManager.getBalance(player);
		const bagCount = Utils.countItem(player, item.id);
		const daily = this.getDailyState(player);

		const tradeOptions = [];
		if (item.buyPrice) tradeOptions.push(`§a购买 (单价: ${item.buyPrice} 金币)`);
		if (this.canRecycle(item)) tradeOptions.push(`§c出售 (单价: ${item.sellPrice} 金币)`);

		if (tradeOptions.length === 0) {
			Utils.hint(player, "§c此物品暂不支持交易！");
			if (onBack) onBack();
			return;
		}

		const form = new ModalFormData()
			.title(`§l交易: ${item.name}`)
			.dropdown(`§e你的金币: ${Utils.formatCurrency(balance)}\n§e背包库存: §b${bagCount} §e个\n\n§f请选择交易类型:`, tradeOptions)
			.slider("§e交易数量 (1 - 64):", 1, 64, 1);

		Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
			if (res.canceled) {
				if (onBack) onBack();
				return;
			}

			const daily=this.getDailyState(player);
   const [typeIndex, quantity] = res.formValues;
			const selectedText = tradeOptions[typeIndex];
			if (typeof selectedText !== "string") return;
			const isBuy = selectedText.includes("购买");

			let count = Math.floor(quantity);
			if (count <= 0) return;

			if (isBuy) {
    if(!this.canPurchase(item.id))return;
    if(weeklyParts.has(item.id)){
     const left=this.getTicketItemRemaining(this.getTicketShopState(player),weeklyParts.get(item.id));
     if(count>left)return Utils.hint(player,"§e与游戏券共用限额，本周还可购买 "+left+" 件。");
    }
				if (!WantedManager.requireOfficialTrade(player)) return;
				if (item.dailyLimit) {
					const bought = Math.max(0, Number(daily.purchases[item.id] || 0));
					const remaining = Math.max(0, Number(item.dailyLimit) - bought);
					if (!remaining) {
						Utils.hint(player, "§c该商品今日购买次数已经用完。");
						Utils.sound.fail(player);
						return;
					}
					count = Math.min(count, remaining);
				}
				// 执行购买
				const totalCost = (item.buyPrice || 0) * count;
				if (!EconomyManager.hasBalance(player, totalCost)) {
					Utils.hint(player, `§e还差 ${totalCost-balance} 金币。`);
					Utils.sound.fail(player);
					return;
				}

				const amount = count * Math.max(1, Number(item.bundleAmount || 1));
				if (!this.deliver(player, item.id, amount)) {
					Utils.tell(player, "§c物品发放失败，未扣除金币。请确认相关 Addon 已启用。");
					Utils.sound.fail(player);
					return;
				}
				const paid = EconomyManager.removeBalance(player, totalCost);
				if (item.dailyLimit) {
					daily.purchases[item.id] = Math.max(0, Number(daily.purchases[item.id] || 0)) + count;
					this.saveDailyState(player, daily);
				}
				rewardNotice(player,"item",amount,item.id,"","",false,paid?totalCost:0);
    if (paid && totalCost > 0 && !player.hasTag("hope_trial_active") && !player.hasTag("hope_shopped")) {
     try { player.runCommand("scriptevent hope:purchase paid"); } catch {}
    }
				Utils.sound.buy(player);
			} else {
				if (!this.canRecycle(item)) return;
    if(item.sellGroup==="industry"){
     const free=Math.floor((PART_CAP-(daily.partsSold||0))/item.sellPrice);
     if(free<=0)return Utils.hint(player,"§e今日半成品回收额度不足。");
     count=Math.min(count,free);
    }
				if (!WantedManager.requireOfficialTrade(player)) return;
				if (item.sellGroup === "vanilla") {
					const cap = Math.max(0, Number(Config.shop.vanillaDailySellCap || 0));
					const remainingCoins = Math.max(0, cap - Number(daily.vanillaSoldCoins || 0));
					const maxCount = Math.floor(remainingCoins / Math.max(1, Number(item.sellPrice || 0)));
					if (maxCount <= 0) {
						Utils.hint(player, `§e今日原版物资回收额度 ${cap} 金币已用完。`);
						return;
					}
					if (count > maxCount) {
						count = maxCount;
						Utils.hint(player, `§e受今日回收额度限制，本次自动调整为出售 ${count} 个。`);
					}
				}
				// 执行出售
				const actualInBag = Utils.countItem(player, item.id);
				if (actualInBag < count) {
					Utils.hint(player, `§c出售失败！你背包中只有 §e${actualInBag} §c个 ${item.name}，不足以出售 §e${count} §c个。`);
					Utils.sound.fail(player);
					return;
				}

				const totalEarn = (item.sellPrice || 0) * count;
				const removed = Utils.removeItem(player, item.id, count);
				if (!removed) {
					Utils.tell(player, "§c扣除背包物品失败，请重试！");
					Utils.sound.fail(player);
					return;
				}

				EconomyManager.addBalance(player, totalEarn);
    if(item.sellGroup==="industry"){
     daily.partsSold=(daily.partsSold||0)+totalEarn;
     this.saveDailyState(player,daily);
    }
				if (item.sellGroup === "vanilla") {
					daily.vanillaSoldCoins = Number(daily.vanillaSoldCoins || 0) + totalEarn;
					this.saveDailyState(player, daily);
				}
				Integration.recordDailySale(player.name, totalEarn);
				rewardNotice(player,"coin",totalEarn);
    if(item.sellGroup==="vanilla")this.lesson(player,"recycle "+totalEarn);
			}

			// 交易完成后刷新
			if (onBack) onBack();
		});
	}
}
