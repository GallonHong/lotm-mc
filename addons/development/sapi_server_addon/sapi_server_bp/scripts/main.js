import { pinNavigation } from "./modules/navigationItem.js";
import { receiveRewards } from "./modules/rewardToast.js";
import { onlinePlayers } from "./runtime/online.js";
import { PvPManager } from './modules/pvp.js';
import { allowOrdinaryAction, isExtractionLocked } from './modules/match_access.js';
import { world, system, EquipmentSlot, ScriptEventSource, ItemStack } from "@minecraft/server";
import { Config } from "./config.js";
import { Utils } from "./utils.js";
import { EconomyManager } from "./modules/economy.js";
import { ShopManager } from "./modules/shop.js";
import { Manors } from "./modules/manor.js";
import { LandManager } from "./modules/land.js";
import { LotteryManager } from "./modules/lottery.js";
import { MarketManager } from "./modules/market.js";
import { ServerMenuManager } from "./modules/server_menu.js";
import { Integration } from "./modules/integration.js";
import { TeleportManager } from "./modules/teleport.js";
import { PlotSafeZone } from "./modules/plot_safe_zone.js";
import { RegionManager } from "./modules/region.js";
import { AuditManager } from "./modules/audit.js";
import { OperationsManager } from "./modules/operations.js";
import { SafeManager } from "./modules/safe.js";
import { ItemCleanupManager } from "./modules/item_cleanup.js";
import { SocialManager } from "./modules/social.js";
import { GuildWarManager } from "./modules/guild_war.js";
import { CombatManager } from "./modules/combat.js";
import { WantedManager } from "./modules/wanted.js";
import { PlayerVendingManager } from "./modules/player_vending.js";
import { CombatAttributesManager } from "./modules/combat_attributes.js";
import { BattlePassManager } from "./modules/battle_pass.js";

const compassMenuTicks = new Map();
const compassMenuRequests = new Map();

// 自定义物品组件必须在 startup/worldInitialize 阶段订阅，不能延迟到 system.run。
SafeManager.registerEvents();
PlayerVendingManager.registerEvents();
// Validate the footprint against the same region and plot rules as furniture.
(system.beforeEvents?.startup ?? world.beforeEvents?.worldInitialize)?.subscribe(({itemComponentRegistry}) => {
 itemComponentRegistry.registerCustomComponent("sapi:place_field_gun", {
  onUseOn({source,block,blockFace,itemStack}) {
   if (blockFace !== "Up" || !["test_gun:zu23","test_gun:m777"].includes(itemStack?.typeId)) return;
   const {x,y,z} = block.location;
   for (const dx of [-1,1]) for (const dz of [-1,1]) {
    if (!SafeManager.placementAllowed(source,block.dimension,{x:x+dx,y:y+1,z:z+dz})) {
     source.sendMessage("§c此处没有架设权限。");
     return;
    }
   }
   source.runCommand(`scriptevent tg:place_field_gun ${itemStack.typeId} ${x} ${y} ${z}`);
  }
 });
});
// 注册专属快捷菜单罗盘自定义组件 (支持在空中右键瞬间无缝唤起)
(system.beforeEvents?.startup ?? world.beforeEvents?.worldInitialize)?.subscribe(({itemComponentRegistry})=>{
 itemComponentRegistry.registerCustomComponent('sapi:pvp_frag_use',{
  onUse:({source})=>PvPManager.requestFrag(source)
 });
 itemComponentRegistry.registerCustomComponent('sapi:pvp_hook_use',{
  onUse:({source})=>PvPManager.requestHook(source)
 });
 itemComponentRegistry.registerCustomComponent('sapi:pvp_timber_use',{
  onUse:({source})=>PvPManager.placeTimber(source)
 });
 itemComponentRegistry.registerCustomComponent('sapi:pvp_radio_use',{
  onUse:({source})=>PvPManager.requestRadio(source)
 });
});
if (world.beforeEvents?.worldInitialize?.subscribe) {
	world.beforeEvents.worldInitialize.subscribe(({ itemComponentRegistry }) => {
		try {
			itemComponentRegistry.registerCustomComponent("sapi:menu_compass_interact", {
				onUse: ({ source: player }) => {
					requestCompassMenu(player);
				}
			});
		} catch (err) {
			console.warn(`[MenuCompass] component registration failed: ${err}`);
		}
	});
}


function isCompass(itemStack, player = null) {
	const isMatch = (id) => id === "sapi:menu_compass" || id === "minecraft:compass" || id === Config.system.menuItem || id === Config.system.fallbackMenuItem;
	if (itemStack && isMatch(itemStack.typeId)) return true;
	if (player && Utils.isValid(player)) {
		try {
			const eq = player.getComponent("minecraft:equippable") || player.getComponent("equippable");
			const held = eq?.getEquipment(EquipmentSlot?.Mainhand || "Mainhand") || eq?.getEquipment("mainhand");
			if (held && isMatch(held.typeId)) return true;
		} catch {}
	}
	return false;
}


const pendingPin=new Set();
function ensurePlayerCompass(player) {
 if(!Config.system.giveMenuItemOnJoin || !Utils.isValid(player) || PvPManager.isParticipant(player) ||
    isExtractionLocked(player) || player.hasTag("daily_valley_loan") || player.hasTag("weekly:participant"))return false;
 const id=player.id;
 try{
  const inv=player.getComponent("minecraft:inventory")?.container;
  if(pinNavigation(inv,(type,n)=>new ItemStack(type,n),Config.system.menuItemName)){
   pendingPin.delete(id);return true;
  }
  if(!pendingPin.has(id)){
   pendingPin.add(id);
   Utils.tell(player,"§e导航指南针等待空位。腾出一格后会自动固定到快捷栏第九格。");
   const retry=()=>{
    if(!pendingPin.has(id))return;
    if(!Utils.isValid(player)){pendingPin.delete(id);return;}
    if(!ensurePlayerCompass(player))system.runTimeout(retry,100);
   };
   system.runTimeout(retry,100);
  }
 }catch(err){console.warn("[MenuCompass] "+err);}
 return false;
}
world.afterEvents.playerLeave.subscribe(({playerId})=>pendingPin.delete(playerId));
world.afterEvents.playerDimensionChange?.subscribe(({player})=>system.run(()=>ensurePlayerCompass(player)));
// Weapon damage and melee techniques are owned exclusively by Guns.
// Do not import the retired SAPI weapon adapters: imports can activate vendor listeners.
// Match the account name only. Display names may contain aliases and team prefixes.
function ensureDefaultAdmin(player) {
 const { defaultAdminNames, adminTag } = Config.system;
 if (!defaultAdminNames.includes(player.name)) return;
 try {
  if (!player.hasTag(adminTag)) player.addTag(adminTag);
 } catch (error) {
  console.warn('[SAPI Server] Default admin tag failed: ' + error);
 }
}

function initServerSystem() {
 PvPManager.init();
	console.warn(`[SAPI Server] Initializing ${Config.system.serverName} Server Addon v${Config.system.version}...`);
	try { EconomyManager.getObjective(); } catch (error) { console.warn(`[Economy] ${error}`); }
	CombatManager.registerEvents();
	CombatAttributesManager.init();
	// SafeZoneMobSuppression 已移除：允许玩家手动在安全区放置生物
	RegionManager.registerProtectionEvents();
 PlotSafeZone.start();
	LandManager.manors=Manors;
 SafeManager.manors=Manors;
 LandManager.registerProtectionEvents();
 Manors.registerRaids();
 for(const safe of SafeManager.loadedSafes.values())try{Manors.track(safe);}catch{}
	TeleportManager.registerEvents();
	GuildWarManager.init();
	Integration.startServerHeartbeat();
	ItemCleanupManager.start();

	// 遍历当前已在游戏中的玩家（针对世界重载/重进情况）
	for (const player of onlinePlayers()) {
		ensureDefaultAdmin(player);
		try {
			WantedManager.track(player);
			ensurePlayerCompass(player);
			EconomyManager.redeemLegacyCoinItems(player);
		} catch (e) {
			console.warn(`[SAPI Server] Player init error for ${player?.name}: ${e}`);
		}
	}
	console.warn("[SAPI Server] Economy, Shop, Safe, Land, Lottery, Market, Social, item cleanup, free Warps/Home/TPA/DeathBack, Regions and Audit initialized.");
}

system.run(initServerSystem);

world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
	if (!Utils.isValid(player)) return;
 WantedManager.track(player);
 if (initialSpawn) ensureDefaultAdmin(player);
 Integration.queueDailyProbe(player);
 if (PvPManager.handleSpawn(player, initialSpawn)) return;
	if (WantedManager.enforceBlacklist(player)) return;
	EconomyManager.getBalance(player);
	SocialManager.initializePlayer(player);
	MarketManager.claimPendingPayout(player, initialSpawn);
	PlayerVendingManager.claimInsuranceCompensation(player, initialSpawn);
	TeleportManager.handlePlayerSpawn(player);
	
	// 自动兑换旧绿宝石折算物资为真金币
	try { EconomyManager.redeemLegacyCoinItems(player); } catch {}

	// 确保玩家持有导航菜单
	ensurePlayerCompass(player);

	if (!initialSpawn) return;
	Utils.tell(player, `§a欢迎来到 ${Config.system.serverName} §a服务器！`);
	Utils.tell(player, "§e手持罗盘右键可打开服务器菜单。");
});

const playerDie = world.afterEvents?.entityDie;
if (playerDie?.subscribe) playerDie.subscribe(event => {
	if (event.deadEntity?.typeId === "minecraft:player" && !PvPManager.isParticipant(event.deadEntity)) {
		if (isExtractionLocked(event.deadEntity)) {
			// An earlier click must not reopen a menu during rescue or in the lobby.
			const id = event.deadEntity.id;
			compassMenuRequests.delete(id);
			ServerMenuManager.clearPendingMenu(id);
			Integration.pendingExtractionRequests.delete(id);
		}
		CombatManager.onPlayerDeath(event.deadEntity);
		if (event.damageSource?.damagingEntity?.typeId === "minecraft:player") {
			GuildWarManager.onPlayerKilled(event.deadEntity, event.damageSource.damagingEntity);
		}
	}
});

const playerLeave = world.afterEvents?.playerLeave;
if (playerLeave && typeof playerLeave.subscribe === "function") {
	playerLeave.subscribe(({ playerId, playerName }) => {
		compassMenuTicks.delete(playerId);
		compassMenuRequests.delete(playerId);
		ServerMenuManager.clearPendingMenu(playerId);
		WantedManager.onPlayerLeave(playerId);
		Integration.playerLeft(playerId);
		TeleportManager.cooldowns.delete(playerId);
		if (playerName) SocialManager.onPlayerLeave(playerName);
		for (const [id, request] of TeleportManager.requests) {
			if (request.fromId === playerId || request.toId === playerId) TeleportManager.requests.delete(id);
		}
	});
}

function requestCompassMenu(player) {
	if (!Utils.isValid(player)) return;
	if (isExtractionLocked(player) && player.hasTag("extract:admission")) {
		allowOrdinaryAction(player, true);
		return;
	}
	const lastTick = Number(compassMenuTicks.get(player.id) ?? -1000);
	if (system.currentTick - lastTick < 6) return;
	compassMenuTicks.set(player.id, system.currentTick);
	const request = {};
	compassMenuRequests.set(player.id, request);
	system.runTimeout(() => {
		if (compassMenuRequests.get(player.id) !== request) return;
		compassMenuRequests.delete(player.id);
		if (Utils.isValid(player)) {
			ServerMenuManager.openMainMenu(player);
		}
	}, 1);
}

// 1. 空中单点右键 (itemUse)
if (world.afterEvents?.itemUse?.subscribe) {
	world.afterEvents.itemUse.subscribe(({ source: player, itemStack }) => {
		if (isCompass(itemStack, player)) requestCompassMenu(player);
	});
}
if (world.beforeEvents?.itemUse?.subscribe) {
	world.beforeEvents.itemUse.subscribe((event) => {
		if (isCompass(event.itemStack, event.source)) {
			event.cancel = true;
			requestCompassMenu(event.source);
		}
	});
}

// 2. 方块右键 (itemUseOn)
if (world.afterEvents?.itemUseOn?.subscribe) {
	world.afterEvents.itemUseOn.subscribe(({ source: player, itemStack }) => {
		if (isCompass(itemStack, player)) requestCompassMenu(player);
	});
}
if (world.beforeEvents?.itemUseOn?.subscribe) {
	world.beforeEvents.itemUseOn.subscribe((event) => {
		if (isCompass(event.itemStack, event.source)) {
			event.cancel = true;
			requestCompassMenu(event.source);
		}
	});
}

// 3. 拦截方块互动 (playerInteractWithBlock)
const interceptCompassBlock = (event) => {
	const { player, itemStack } = event;
	if (isCompass(itemStack, player)) {
		event.cancel = true;
		requestCompassMenu(player);
	}
};
if (world.beforeEvents?.playerInteractWithBlock?.subscribe) {
	world.beforeEvents.playerInteractWithBlock.subscribe(interceptCompassBlock);
}

// 4. 拦截实体互动 (playerInteractWithEntity)
const interceptCompassEntity = (event) => {
	const { player, itemStack } = event;
	if (isCompass(itemStack, player)) {
		event.cancel = true;
		requestCompassMenu(player);
	}
};
if (world.beforeEvents?.playerInteractWithEntity?.subscribe) {
	world.beforeEvents.playerInteractWithEntity.subscribe(interceptCompassEntity);
}

function handleChat(event) {
 const player = event.sender;
 const message = event.message.trim().toLowerCase();
 if (message === "!pvp") { if ("cancel" in event) event.cancel=true; system.run(()=>PvPManager.openMenu(player)); return; }
 if (PvPManager.isParticipant(player) && message.startsWith("!")) { if ("cancel" in event) event.cancel=true; system.run(()=>PvPManager.openMenu(player)); return; }
 if (isExtractionLocked(player) && message.startsWith("!")) { if ("cancel" in event) event.cancel=true; system.run(()=>allowOrdinaryAction(player, true)); return; }
 const routes = {
  "!menu": () => ServerMenuManager.openMainMenu(player),
  "!bp": () => BattlePassManager.openMenu(player),
  "!battlepass": () => BattlePassManager.openMenu(player),
  "!战令": () => BattlePassManager.openMenu(player),
  "!cd": () => ServerMenuManager.openMainMenu(player),
  "!caidan": () => ServerMenuManager.openMainMenu(player),
  "!菜单": () => ServerMenuManager.openMainMenu(player),
  "！菜单": () => ServerMenuManager.openMainMenu(player),
  "!compass": () => { if(ensurePlayerCompass(player)) Utils.tell(player, "§a指南针已固定在快捷栏第九格。"); },
  "!指南针": () => { if(ensurePlayerCompass(player)) Utils.tell(player, "§a指南针已固定在快捷栏第九格。"); },
  "!shop": () => ShopManager.openShopCategoryUI(player),
  "!land": () => LandManager.openPlotMainUI(player),
  "!lottery": () => LotteryManager.openLotteryMainUI(player),
  "!market": () => MarketManager.openMainUI(player),
  "!ah": () => MarketManager.openMainUI(player),
  "!寄卖": () => MarketManager.openMainUI(player),
  "!pay": () => EconomyManager.openTransferUI(player),
  "!money": () => EconomyManager.openBankUI(player),
  "!warp": () => TeleportManager.openWarpMenu(player),
  "!warps": () => TeleportManager.openWarpMenu(player),
  "!传送": () => TeleportManager.openWarpMenu(player),
  "!spawn": () => TeleportManager.teleportToSpawn(player),
  "!主城": () => TeleportManager.teleportToSpawn(player),
  "!home": () => TeleportManager.openHomeMenu(player),
  "!tpa": () => TeleportManager.openTpaMenu(player),
  "!back": () => TeleportManager.returnToDeath(player),
  "!返回": () => TeleportManager.returnToDeath(player),
  "!daily": () => OperationsManager.openPlayerMenu(player),
  "!dungeon": () => SocialManager.openDungeon(player),
  "!签到": () => OperationsManager.openPlayerMenu(player),
  "!redeem": () => OperationsManager.openRedeemModal(player),
  "!兑换码": () => OperationsManager.openRedeemModal(player),
  "!region": () => RegionManager.openAdminMenu(player),
  "!audit": () => AuditManager.openAdminUI(player),
  "!admin": () => ServerMenuManager.openAdminPanel(player),
 };
 const route = routes[message];
 if (!route) return;
 if ("cancel" in event) event.cancel = true;
 system.run(route);
}

const beforeChat = world.beforeEvents.chatSend;
const afterChat = world.afterEvents.chatSend;
if (beforeChat?.subscribe) beforeChat.subscribe(handleChat);
else if (afterChat?.subscribe) afterChat.subscribe(handleChat);

const scriptEvents = system.afterEvents.scriptEventReceive;
if (scriptEvents?.subscribe) {
 scriptEvents.subscribe(({ id, message, sourceEntity, sourceType }) => {
  if (id === "sapi:reward_toast") {
   if (sourceType === ScriptEventSource.Server) receiveRewards(message);
   return;
  }
  if (id === "sapi:season_display") {
   if (sourceType === ScriptEventSource.Server) ServerMenuManager.seasonDisplay = message;
   return;
  }
  if (id === "sapi:daily_pong") {
   Integration.receiveDailyPong(message);
   return;
  }
  if(id==="sapi:extraction_ack"){
   Integration.receiveExtractionAck(sourceEntity,message);
   return;
  }
  if (!id.startsWith("sapi:") && !id.startsWith("system:") && !id.startsWith("gui:") &&
      !id.endsWith(":open") && !id.endsWith(":admin") && id !== "spawn:teleport" && id !== "death:back") return;
  if (!sourceEntity || sourceEntity.typeId !== "minecraft:player") return;
  const player = sourceEntity;
  if (PvPManager.isParticipant(player) && !id.startsWith("pvp:")) return;
  if (isExtractionLocked(player) && !id.startsWith("extract:") && id !== "sapi:bp_event") return;
  if (id === "sapi:hope_lottery_request") {
   LotteryManager.sendHopePostSnapshot(player, message);
   return;
  }
  // Share the same debounce as native compass events: Apocalypse Life also forwards sapi:open.
  if (["system:menu", "gui:menu", "menu:open", "sapi:open"].includes(id)) requestCompassMenu(player);
  else if (id === "sapi:harbor_team") SocialManager.openDungeon(player,"outpost_defense");
  else if (id === "sapi:raid_lesson" && player.hasTag("hope_l04_intro")) Manors.open(player);
  else if (id === "sapi:arena") PvPManager.openMenu(player);
  else if (id === "sapi:battle") ServerMenuManager.openBattleMenu(player);
  else if (id === "sapi:bp") BattlePassManager.openMenu(player, message || "rewards");
  else if (id === "sapi:quest") BattlePassManager.questSignal(player,message);
  else if (id === "sapi:bp_event") {
   const parts = String(message || "").split("|");
   const eventKey = parts[0]?.trim();
   const amt = Math.max(1, Math.floor(Number(parts[1] || 1) || 1));
   if (eventKey) BattlePassManager.recordEvent(player, eventKey, amt);
  }
  else if (["system:shop", "gui:shop", "shop:open"].includes(id)) ShopManager.openShopCategoryUI(player);
  else if (id === "sapi:tickets") ShopManager.openTicketShopUI(player);
  else if (id === "sapi:shop") ShopManager.openCategoryById(player, message || "all");
  else if (["system:land", "gui:land", "land:open"].includes(id)) LandManager.openPlotMainUI(player);
  else if (["system:lottery", "gui:lottery", "lottery:open", "sapi:lottery"].includes(id)) {
    if (message === "admin") LotteryManager.openAdminPoolManager(player);
    else if (message?.startsWith("pool ")) {
     const pool = LotteryManager.getPools().find(p => encodeURIComponent(p.id) === message.slice(5));
     if (pool) LotteryManager.openPoolActionUI(player, pool, () => LotteryManager.openLotteryMainUI(player));
     else { player.sendMessage("§7本期奖池已关闭。"); LotteryManager.openLotteryMainUI(player); }
    }
    else LotteryManager.openLotteryMainUI(player);
   }
  else if (["system:market", "gui:market", "market:open"].includes(id)) MarketManager.openMainUI(player);
  else if (["system:bank", "gui:bank", "bank:open"].includes(id)) EconomyManager.openBankUI(player);
  else if (["system:warp", "gui:warp", "warp:open"].includes(id)) TeleportManager.openWarpMenu(player);
  else if (["system:spawn", "spawn:teleport"].includes(id)) TeleportManager.teleportToSpawn(player);
  else if (["system:home", "home:open"].includes(id)) TeleportManager.openHomeMenu(player);
  else if (["system:tpa", "tpa:open"].includes(id)) TeleportManager.openTpaMenu(player);
  else if (["system:back", "death:back"].includes(id)) TeleportManager.returnToDeath(player);
  else if (["system:daily", "daily:open", "system:redeem"].includes(id)) OperationsManager.openPlayerMenu(player);
  else if (["system:dungeon", "dungeon:open"].includes(id)) SocialManager.openDungeon(player);
  else if (["system:region", "region:admin"].includes(id)) RegionManager.openAdminMenu(player);
  else if (["system:audit", "audit:admin"].includes(id)) AuditManager.openAdminUI(player);
  else if (id === "system:cleanup") ItemCleanupManager.handleCommand(player, message);
  else if (["system:social", "social:open"].includes(id)) SocialManager.openSocialMenu(player);
  else if (["system:wanted", "wanted:open"].includes(id)) WantedManager.openPlayerMenu(player);
 });
}
