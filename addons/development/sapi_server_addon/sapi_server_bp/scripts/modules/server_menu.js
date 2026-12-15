import { statusSnapshot } from "./player_status.js";
import { onlinePlayers } from "../runtime/online.js";
import { PvPManager } from "./pvp.js";
import { allowOrdinaryAction, isBackroomsLocked, isExtractionLocked, isMatchLocked, isWeeklyLocked } from "./match_access.js";
import { world, system } from "@minecraft/server";
import { ActionFormData, ModalFormData, MessageFormData } from "@minecraft/server-ui";
import { Config } from "../config.js";
import { Utils } from "../utils.js";
import { EconomyManager } from "./economy.js";
import { ShopManager } from "./shop.js";
import { LandManager } from "./land.js";
import { Manors } from "./manor.js";
import { LotteryManager } from "./lottery.js";
import { MarketManager } from "./market.js";
import { Integration } from "./integration.js";
import { TeleportManager } from "./teleport.js";
import { RegionManager } from "./region.js";
import { AuditManager } from "./audit.js";
import { OperationsManager } from "./operations.js";
import { ItemCleanupManager } from "./item_cleanup.js";
import { SocialManager } from "./social.js";
import { WantedManager } from "./wanted.js";
import { CombatAttributesManager } from "./combat_attributes.js";
import { BattlePassManager } from "./battle_pass.js";

/** 服务器 Add-on 菜单。LOTM 功能只通过跨包事件调用，不直接导入 LOTM 源码。 */
export class ServerMenuManager {
 static seasonDisplay = "等待时令同步";
 static menuRequests = new Map();

 static clearPendingMenu(playerId) {
  this.menuRequests.delete(playerId);
 }

 static menuContext(player) {
  return [player.dimension.id, player.hasTag("pvp:participant"),
   player.hasTag("pvp:admission"), player.hasTag("extract:admission"),
   player.hasTag("weekly:admission"), player.hasTag("weekly:participant")].join("|");
 }

 // A form waiting on UserBusy must not outlive a teleport, admission, newer
 // compass request or disconnect. Rebuild from current state, never replay it.
 static menuGuard(player, reopen) {
  const request = { context: this.menuContext(player) };
  this.menuRequests.set(player.id, request);
  return (refreshWhenStale = true) => {
   if (!Utils.isValid(player) || this.menuRequests.get(player.id) !== request) return false;
   if (this.menuContext(player) === request.context) return true;
   if (!refreshWhenStale) return false;
   system.run(() => {
    if (!Utils.isValid(player) || this.menuRequests.get(player.id) !== request) return;
    this.clearPendingMenu(player.id);
    reopen();
   });
   return false;
  };
 }

 static openMainMenu(player) {
  if (!Utils.isValid(player)) return;
  // Extraction also owns pvp:admission while loading. A transaction lock is
  // not evidence that this player joined PvP; only its participant tag is.
  if (PvPManager.isParticipant(player)) {
   this.clearPendingMenu(player.id);
   return PvPManager.openMenu(player);
  }
  if (isWeeklyLocked(player)) {
   this.clearPendingMenu(player.id);
   return Integration.send(player, "daily:weekly");
  }
  if (isExtractionLocked(player)) {
   this.clearPendingMenu(player.id);
   if (player.hasTag("extract:admission")) return allowOrdinaryAction(player, true);
   return Integration.send(player, "extract:menu");
  }
  if (isBackroomsLocked(player)) {
   this.clearPendingMenu(player.id);
   return this.openBackroomsMenu(player);
  }
  const isCurrent = this.menuGuard(player, () => this.openMainMenu(player));
  const preparing = isMatchLocked(player);
  if (!preparing) EconomyManager.redeemLegacyCoinItems(player);
  const balance = EconomyManager.getBalance(player);
  const currentZone = Integration.resolveCurrentZone(player.dimension.id, player.location);
  let zoneDisplay = "";
  if (currentZone.type === "safe") {
   zoneDisplay = `§a安全区 · ${currentZone.name}§r`;
  } else if (currentZone.type === "law") {
   zoneDisplay = `§e法制区 · ${currentZone.name}§r`;
  } else {
   zoneDisplay = `§c危险区 · ${currentZone.name}§r`;
  }

  const actions = [];
  // Keep this title stable: the optional Apocalypse UI resource pack uses
  // it as a JSON UI skin gate. Without that pack this remains a normal,
  // fully functional ActionForm.
  const seasonDisplay = this.seasonDisplay;

  const form = new ActionFormData()
   .title("§l§2幸存者联盟§r")
   .body("§f" + player.name + "   §6" + Utils.formatCurrency(balance) +
    "\n" + (preparing ? "§e正在准备入场，部分功能暂停" : zoneDisplay + "  §7/  §f" + seasonDisplay));

  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };
  add("§l§b公共传送点\n§r§f前往主城与公共区域（免费）", "textures/ui/World", () => TeleportManager.openWarpMenu(player, () => this.openMainMenu(player)));
  add("§l§a个人传送\n§r§fHome、TPA 与死亡返回（免费）", "textures/ui/icon_recipe_nature", () => TeleportManager.openPlayerMenu(player, () => this.openMainMenu(player)));
  add("§l§e每日福利\n§r§f签到、兑换码与待领取奖励", "textures/ui/gift_square", () => OperationsManager.openPlayerMenu(player, () => this.openMainMenu(player)));
  add("§l§6幸存者联盟委托\n§r§f日常任务、活跃度与世界事件", "textures/ui/achievements", () => Integration.send(player, "daily:menu"));
  add("§l§c副本行动\n§r§f单人进入或由队长发起全队 Ready", "textures/ui/warning_alex", () => SocialManager.openDungeon(player));
  add("§l§4战斗玩法\n§r§f城市摸金 · 废土争夺战 · 突变体周本", "textures/ui/warning_alex", () => this.openBattleMenu(player));
  add("§l§6个人银行\n§r§f资产查询与玩家转账", "textures/items/gold_ingot", () => EconomyManager.openBankUI(player, () => this.openMainMenu(player)));
  add("§l§a全球商店\n§r§f物资买卖与一键物品回收", "textures/items/emerald", () => ShopManager.openShopCategoryUI(player, () => this.openMainMenu(player)));
  add("§l§2地皮领地\n§r§f快乐101住宅、营地与离岛庄园、野外地皮", "textures/ui/village_hero_effect", () => LandManager.openPlotMainUI(player, () => this.openMainMenu(player)));
  add("§l§d幸运抽奖\n§r§f按已安装内容动态生成奖池", "textures/ui/gift_square", () => LotteryManager.openLotteryMainUI(player, () => this.openMainMenu(player)));
  add("§l§6玩家寄卖行\n§r§f自由定价交易，成交收取10%费率", "textures/items/gold_ingot", () => MarketManager.openMainUI(player, () => this.openMainMenu(player)));
  add("§l§b社交\n§r§f好友、在线玩家、队伍与公会", "textures/ui/FriendsIcon", () => SocialManager.openSocialMenu(player, () => this.openMainMenu(player)));
  // Keep the original 0–12 indexes for older resource packs.
  add("§l§6便携终端\n§r§f末日载具、潜能强化与管理", "textures/ui/settings_glyph_color_2x", () => this.openMoreMenu(player));

  add("§l§6幸存者战令\n§r§f赛季挑战与等级奖励", "textures/items/nether_star", () => BattlePassManager.openMenu(player));
  add("§l§b玩家状态\n§r§f护甲、暴击与当前增益", "textures/ui/strength_effect", () => this.openPlayerStatus(player));
  add("§f关闭", "textures/ui/cancel", () => {});
  const book=(player.getTags?.()||[]).find(t=>/^hope_book_[123]_\d+_\d+$/.test(t));
  const [chapter,done,total]=book?book.split("_").slice(2).map(Number):[1,0,28];
  const chapterName=["","空着的座位","未抵达的末班车","第十八个人"][chapter];
  const caption=chapter===3&&done===total?"主线已完成":"第"+["","一","二","三"][chapter]+"章  "+done+"/"+total;
  add("§l"+chapterName+"\n§r§f"+caption,"textures/ui/apocalypse/"+(chapter===2?"extraction":"world_event"),()=>{
   if(player.hasTag("daily_in_dungeon")||player.hasTag("weekly:participant")||player.hasTag("pvp:participant")||player.dimension.id!=="minecraft:overworld")
    return player.sendMessage("§e回到主世界后再打开幸存者手记。");
   player.runCommand("scriptevent hope:book open");
  });

  Utils.showForm(player, form, (res) => {
   if (!res.canceled) system.run(() => { if (isCurrent() && allowOrdinaryAction(player)) actions[res.selection]?.(); });
  }, 5, isCurrent);
 }

 static openPlayerStatus(player, preferredId) {
  if (!Utils.isValid(player) || !allowOrdinaryAction(player)) return;
  const current = this.menuGuard(player, () => this.openMainMenu(player));
  const info = statusSnapshot(player, preferredId);
  const form = new ActionFormData().title("§l§b玩家状态§r")
   .body("§f参考  §e"+info.name+"§r  §7· 基础暴击 5%  · 不含临时技能");
  for (const line of info.rows) form.button(line);
  form.button(info.next ? "切换参考武器" : "重读快捷栏");
  form.button("刷新状态");
  form.button("战斗潜能");
  form.button("返回首页");
  Utils.showForm(player, form, res => {
   if (res.canceled) return;
   system.run(() => {
    if (!current() || !allowOrdinaryAction(player)) return;
    const action = res.selection - info.rows.length;
    if (action === 3) return this.openMainMenu(player);
    if (action === 2) return CombatAttributesManager.openMenu(player, () => this.openPlayerStatus(player,info.id));
    this.openPlayerStatus(player,action === 0 ? info.next : info.id);
   });
  }, 5, current);
 }

 static openBackroomsMenu(player) {
  if (!Utils.isValid(player)) return;
  const isCurrent = this.menuGuard(player, () => this.openBackroomsMenu(player));
  const form = new ActionFormData()
   .title("§l§e后室 · 空间信标")
   .body("§d理智 §f消耗至零时进入死亡层级。杏仁水恢复25点，组队同行、整套防化服可降低消耗。\n§6噪音 §f奔跑、开柜和射击会引来实体。遵守异常广播可获得游戏券。\n§7这里禁止玩家互伤和外部传送。\n§f如需撤离，请启动空间信标并在原地坚守 §e10 秒§f（或寻找死亡层级跑酷出口）。")
   .button("§b启动空间信标撤离（10秒）", "textures/ui/portal")
   .button("§7关闭", "textures/ui/cancel");
  Utils.showForm(player, form, res => {
   if (res.canceled || res.selection !== 0) return;
   system.run(() => {
    if (!isCurrent()) return;
    try { player.runCommand("scriptevent apoc_backrooms:extract"); } catch {}
   });
  }, 5, isCurrent);
 }

 static openBattleMenu(player) {
  if (!Utils.isValid(player)) return;
  if (PvPManager.isParticipant(player)) {
   this.clearPendingMenu(player.id);
   return PvPManager.openMenu(player);
  }
  if (isWeeklyLocked(player)) {
   this.clearPendingMenu(player.id);
   return Integration.send(player, "daily:weekly");
  }
  if (isExtractionLocked(player)) {
   this.clearPendingMenu(player.id);
   if (player.hasTag("extract:admission")) return allowOrdinaryAction(player, true);
   return Integration.send(player, "extract:menu");
  }
  if (isBackroomsLocked(player)) {
   this.clearPendingMenu(player.id);
   return this.openBackroomsMenu(player);
  }
  const isCurrent = this.menuGuard(player, () => this.openBattleMenu(player));
  const brUnlocked = player.hasTag("apoc_backrooms:unlocked") || Boolean(player.getDynamicProperty("apoc_backrooms:unlocked"));
  const brInside = player.hasTag("apoc_backrooms:in_backrooms");
  const brLabel = !brUnlocked
   ? "§7？？？\n§r§7未知频段 · 尚未解锁"
   : brInside
    ? "§b启动空间信标撤离\n§r§7原地读条 10 秒返回主世界"
    : "§e后室探险 · Level 0\n§r§7合作探索 · 异常广播";
  const brIcon = !brUnlocked ? "textures/ui/lock_color" : "textures/ui/apocalypse/battle_corridor";
  const form = new ActionFormData().title("§l§4战斗玩法")
   .body("§f城市摸金：搜集物资并撤离。\n§f废土争夺战：系统补给，死亡保留本局装备。\n§e突变体周本：两位顶级 Boss，1–8 人独立候场，全员准备后开战。\n§6动荡之城 · 庄园攻防与渡口哨所挑战。")
   .button("§6城市摸金", "textures/ui/apocalypse/battle_extract")
   .button("§c废土争夺战", "textures/ui/apocalypse/battle_duel")
   .button("§5围剿顶级突变体 · 周本", "textures/ui/apocalypse/battle_mutant")
   .button(brLabel, brIcon)
   .button("§6动荡之城", "textures/ui/apocalypse/battle_outpost")
   .button("§2返回", "textures/ui/undo");
  Utils.showForm(player, form, res => {
   if (res.canceled) return;
   system.run(() => {
    if (!isCurrent()) return;
    if (res.selection === 5) return this.openMainMenu(player);
    if (!allowOrdinaryAction(player)) return;
    if (res.selection === 4) return Manors.open(player, () => this.openBattleMenu(player));
    if (res.selection === 1) return PvPManager.openMenu(player, () => this.openBattleMenu(player));
    if (res.selection === 0) Integration.openExtractionMenu(player);
    if (res.selection === 2) SocialManager.openWeeklyRaid(player);
    if (res.selection === 3) {
     if (!brUnlocked) {
      player.sendMessage("§8[？？？] §7未知空间频段尚未解锁，需先在世界中切入一次后室后方可从菜单进入。");
      return;
     }
     try {
      player.runCommand(brInside ? "scriptevent apoc_backrooms:extract" : "scriptevent apoc_backrooms:enter");
     } catch {}
    }
   });
  }, 5, isCurrent);
 }

 static openMoreMenu(player) {
  if (!allowOrdinaryAction(player)) return;
  if (!Utils.isValid(player)) return;
  const actions = [];
  const seasonDisplay = this.seasonDisplay;

  const admin = Utils.isAdmin(player);
  const title = admin ? "§l§6便携终端 · 管理" : "§l§6便携终端";
  const form = new ActionFormData().title(title).body(`§f${seasonDisplay}   §7/   通缉值 §e${WantedManager.points(player)}`);
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };

  add("§l§6末日载具\n§r§f召唤、召回、改装、加油与维修", "textures/items/blueprints/blueprint_truck", () => {
   Integration.send(player, "vehicle:open_garage");
  });
  add("§l§b战术无人机\n§r§f伴飞僚机、遥控开火、改装与充能", "textures/drones/items/crossbow_drone", () => {
   Integration.send(player, "drone:open_hangar");
  });
  add("§l§c战斗潜能强化\n§r§f暴击、伤害、生命与免伤升级", "textures/ui/strength_effect", () => {
   CombatAttributesManager.openMenu(player, () => this.openMoreMenu(player));
  });
  add("§l§e财富排行\n§r§f查看服务器富豪排行榜", "textures/ui/achievements", () => EconomyManager.openLeaderboardUI(player, () => this.openMoreMenu(player)));
  add("§l§c通缉与保释", "textures/ui/warning_alex", () => WantedManager.openPlayerMenu(player, () => this.openMoreMenu(player)));
  if (admin) {
   add("§c管理员控制台", "textures/ui/op", () => this.openAdminPanel(player, () => this.openMoreMenu(player)));
  }
  add("§f返回首页", "textures/ui/undo", () => this.openMainMenu(player));
  add("§7关闭", "textures/ui/cancel", () => {});
  Utils.showForm(player, form, (res) => actions[res.selection]?.());
 }

 static openAdminPanel(player, onBack = null) {
  if (!Utils.isAdmin(player)) return;
  const dailyEventsReady = Integration.isDailyEventsAvailable();
  const actions = [];
  const form = new ActionFormData()
   .title("§l§c服务器管理员控制台")
   .body(`§e在线玩家: §e${onlinePlayers().length}\n§fLOTM 联动: ${Integration.isLotmAvailable() ? "§a已连接" : "§c未连接"}\n§f日常事件联动: ${dailyEventsReady ? "§a已连接" : "§c未连接（突发事件入口仍保留）"}`);
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };
  add(`§l§6发布每日突发事件\n§r§f${dailyEventsReady ? "分类发布 · 每日排期" : "需要启用 Daily Events BP"}`, "textures/ui/infobulb", () => {
   if (!Integration.isDailyEventsAvailable()) return Utils.tell(player, "§cDaily Events 未连接。请启用最新 Survival Daily & World Events BP，并退出世界后重新进入。");
   Integration.send(player, "daily:news_admin");
  });
  add("§l§6后室设置\n§r§f世界、视觉与音频", "textures/ui/settings_glyph_color_2x", () => Integration.send(player, "apoc_backrooms:admin_settings"));
  add("§l§b公共传送点管理", "textures/ui/World", () => TeleportManager.openAdminMenu(player, () => this.openAdminPanel(player, onBack)));
  add("§l§6主城与保护区管理", "textures/ui/village_hero_effect", () => RegionManager.openAdminMenu(player, () => this.openAdminPanel(player, onBack)));
  add("§l§e管理与审计日志", "textures/ui/achievements", () => AuditManager.openAdminUI(player, () => this.openAdminPanel(player, onBack)));
  add("§l§c掉落物清理管理\n§r§f十分钟自动清理、开关与立即清理", "textures/ui/trash", () => ItemCleanupManager.openAdminMenu(player, () => this.openAdminPanel(player, onBack)));
  add("§l§d服务器运营管理", "textures/ui/op", () => OperationsManager.openAdminMenu(player, () => this.openAdminPanel(player, onBack)));
  add("§l§c打开灾害控制器\n§r§f直接进入独立灾害管理页面", "textures/ui/warning_alex", () => this.openDisasterController(player));
  add("§l§6获取灾害遥控器物品\n§r§f页面无法打开时的备用入口", "textures/ui/op", () => this.giveDisasterController(player, () => this.openAdminPanel(player, onBack)));
  add("§l§6玩家金币管理", "textures/ui/Trade2", () => this.openPlayerMoneyAdmin(player, onBack));
  add("§l§4通缉与黑名单管理\n§r§f清除通缉或一键拉黑高危玩家", "textures/ui/cancel", () => WantedManager.openAdminMenu(player, () => this.openAdminPanel(player, onBack)));
  add("§l§4强制删除当前地皮", "textures/ui/trash", () => this.forceDeleteCurrentPlot(player, onBack));
  add("§l§e发布全服公告", "textures/ui/accessibility_glyph_color", () => this.openBroadcastModal(player, onBack));
  add("§l§a全服发放福利金币", "textures/ui/gift_square", () => this.openGiftAllModal(player, onBack));
  add("§l§d自定义奖池与保底", "textures/ui/gift_square", () => LotteryManager.openAdminPoolManager(player, () => this.openAdminPanel(player, onBack)));
  add("§l§6一键战令满级\n§r§f将自己设为 Lv.40 满级通行证（测试用）", "textures/items/nether_star", () => {
   BattlePassManager.setMaxLevel(player);
   this.openAdminPanel(player, onBack);
  });
  if (Integration.isLotmAvailable()) {
   add("§l§5LOTM 调试控制台", "textures/items/potion_magician", () => Integration.send(player, "lotm:admin"));
  }
  add(`§l§6日常、希望报与事件管理\n§r§f${dailyEventsReady ? "已连接" : "需要启用 Daily Events BP"}`, "textures/ui/achievements", () => {
   if (!Integration.isDailyEventsAvailable()) return Utils.tell(player, "§cDaily Events 未连接。请启用最新 Survival Daily & World Events BP，并退出世界后重新进入。");
   Integration.send(player, "daily:admin");
  });
  add("§l§2返回", "textures/ui/undo", () => onBack?.());
  Utils.showForm(player, form, (res) => actions[res.selection]?.());
 }

 static openDisasterController(player) {
  Utils.tell(player, "§e正在打开独立灾害控制器……若没有出现页面，请确认独立灾害行为包已启用，或返回后领取遥控器物品。");
  Integration.send(player, "sando_standalone:menu");
 }

 static giveDisasterController(player, onBack = null) {
  try {
   player.runCommand("give @s sando_standalone:disaster_controller 1");
   Utils.tell(player, "§a已发放独立自然灾害遥控器。手持后右键/长按打开控制器。");
   AuditManager.log("admin_item_give", player, player.name, "sando_standalone:disaster_controller x1");
  } catch (error) {
   Utils.tell(player, "§c发放失败：请先在当前世界启用 Natural Disasters Standalone BP v1.3.1。也可输入 /give @p sando_standalone:disaster_controller。");
   console.warn(`[SAPI] Failed to give disaster controller: ${error}`);
  }
  onBack?.();
 }

 static openPlayerMoneyAdmin(player, onBack = null) {
  const players = onlinePlayers();
  const form = new ModalFormData()
   .title("§l§6玩家金币调控")
   .dropdown("§e选择玩家", players.map(p => p.name))
   .dropdown("§e操作", ["§e增加", "§e扣除", "§e设定"])
   .textField("§e金额", "1000");
  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   if (res.canceled) return onBack?.();
   const [playerIndex, operation, rawAmount] = res.formValues;
   const target = players[playerIndex];
   const amount = Math.floor(Number(rawAmount));
   if (!Utils.isValid(target) || !Number.isFinite(amount) || amount < 0) {
    Utils.tell(player, "§c玩家或金额无效。");
   } else {
    if (operation === 0) EconomyManager.addBalance(target, amount);
    else if (operation === 1) EconomyManager.removeBalance(target, amount);
    else EconomyManager.setBalance(target, amount);
    AuditManager.log("admin_money", player, target.name, `${["增加", "扣除", "设定"][operation]} ${amount}`);
   }
   onBack?.();
  });
 }

 static forceDeleteCurrentPlot(player, onBack = null) {
  const { chunkX, chunkZ } = Utils.getChunkCoords(player.location);
  const dimension = player.dimension.id;
  const plot = LandManager.getPlot(dimension, chunkX, chunkZ);
  if (!plot) {
   Utils.tell(player, "§e当前区块没有地皮。");
   return onBack?.();
  }
  const form = new MessageFormData().title("§l§4确认删除地皮").body(`§e${plot.name}\n§f[${chunkX}, ${chunkZ}]`).button1("§4删除").button2("§a取消");
  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   if (res.selection === 0) {
    LandManager.deletePlot(dimension, chunkX, chunkZ);
    AuditManager.log("admin_plot_delete", player, plot.ownerName, `${dimension} [${chunkX},${chunkZ}] ${plot.name}`);
   }
   onBack?.();
  });
 }

 static openBroadcastModal(player, onBack = null) {
  const form = new ModalFormData().title("§l§e发布公告").textField("§e内容", "服务器公告");
  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   const content = res.formValues?.[0]?.trim();
   if (content) {
    Utils.broadcast(`§e[管理员 ${player.name}] §e${content}`);
    AuditManager.log("admin_broadcast", player, "all", content);
   }
   onBack?.();
  });
 }

 static openGiftAllModal(player, onBack = null) {
  const form = new ModalFormData().title("§l§a全服福利").textField("§e每人金币", "1000");
  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   const amount = Math.floor(Number(res.formValues?.[0]));
   if (Number.isFinite(amount) && amount > 0) {
    for (const target of onlinePlayers()) EconomyManager.addBalance(target, amount);
    Utils.broadcast(`§a管理员发放了每人 ${Utils.formatCurrency(amount)} 的福利。`);
    AuditManager.log("admin_gift", player, "all", `每人 ${amount}，在线 ${onlinePlayers().length} 人`);
   }
   onBack?.();
  });
 }
}
