import { dungeonTemplate } from "./dungeons/dungeonTemplates.js";
import { useCase } from "./dungeons/archiveRuntime.js";
import { dungeonCrateOnly } from "./dungeons/cratePolicy.js";
import { activityTimer } from "./runtime/activity.js";
import { isPvpPlayer, isPvpArea, isPvpExcluded } from "./pvpIsolation.js";
import { world, system, ItemStack, BlockPermutation } from "@minecraft/server";
import { CONFIG, MOB_TARGETS } from "./config.js";
import { DailyQuestManager } from "./daily/DailyQuestManager.js";
import { RewardManager } from "./rewards/RewardManager.js";
import { NewsSchedule } from "./events/NewsSchedule.js";
import { WorldEventManager } from "./events/WorldEventManager.js";
import { EventNodeRegistry } from "./events/EventNodeRegistry.js";
import { EVENT_TEMPLATES } from "./events/templates/eventTemplates.js";
import { DailyMenu, DailyAdminMenu, isAdmin } from "./ui/DailyMenu.js";
import { MerchantMenu, NpcDialogue } from "./ui/NpcDialogue.js";
import { merchantByEntity } from "./merchants/merchantConfig.js";
import { IntegrationBridge } from "./integration/IntegrationBridge.js";
import { VALLEY_DEV, ValleyDebug } from "./dungeons/valleyDebug.js";
import { workshopCrafted } from "./dungeons/valleyRuntime.js";
import { schoolArmorDeath, schoolRadio } from "./dungeons/valleySchool.js";
import { ValleyDialogue } from "./dungeons/valleyDialogue.js";
import { ValleyMusic } from "./dungeons/valleyMusic.js";
import { ValleyGuide } from "./dungeons/valleyGuide.js";
import { DungeonManager } from "./dungeons/DungeonManager.js";
import { DungeonMenu } from "./ui/DungeonMenu.js";
import { WeeklyRaidManager } from "./weekly/manager.js";
import { onlinePlayers, playerById as findOnline } from "./runtime/online.js";
import { WeeklySpawnGuard, initializeWeeklySpawnGuard } from "./weekly/spawnGuard.js";
import { WeeklyMenu } from "./weekly/menu.js";
import { LootCrateManager } from "./rewards/LootCrateManager.js";
import { EntityLootCrateManager } from "./rewards/EntityLootCrateManager.js";
import { SpawnerReplacementManager } from "./rewards/SpawnerReplacementManager.js";
import { LegacyCrateBackfillManager } from "./rewards/LegacyCrateBackfillManager.js";
import { DailyNewsManager } from "./events/DailyNewsManager.js";
import { HopeLotteryBridge } from "./integration/HopeLotteryBridge.js";
import { HopePostManager } from "./events/HopePostManager.js";

console.warn(`[DailyEvents] Survival Daily, World Events & Multi-Dungeon v${CONFIG.version} initializing...`);

const contributors = new Map();
const recognizedMobs = new Set(Object.values(MOB_TARGETS).flat());
const recognizedBosses = new Set(["apoc:infected_tyrant", "apoc:infected_broodmother", "apoc_boss:fog_man", "apoc_boss:goatman", "apoc_boss:siren_head", "apoc_boss:mutant_drowned", "apoc_boss:mutant_zombie", "apoc_boss:mutant_skeleton", "apoc_boss:mutant_lobber", "apoc_boss:mutant_enderman", "apoc_boss:mutant_iron_golem"]);

function subscribe(signal, label, handler) {
 if (!signal || typeof signal.subscribe !== "function") {
  console.warn(`[DailyEvents] ${label} event unavailable; fallback enabled where possible.`);
  return false;
 }
 try { signal.subscribe(handler); return true; }
 catch (error) { console.warn(`[DailyEvents] ${label} subscribe failed: ${error}`); return false; }
}

// A plain custom block has no vanilla action, so some 26.x clients only emit
// playerInteractWithBlock while the player is holding another placeable block.
// Binding a block custom component makes empty-hand and normal-item interaction
// an explicit action. The world event below remains as a compatibility fallback.
const lootCrateComponentSignal = system.beforeEvents?.startup || world.beforeEvents?.worldInitialize;
subscribe(lootCrateComponentSignal,"archive case items",event=>{
 event.itemComponentRegistry.registerCustomComponent("daily:case_use",{
  onUse({source,itemStack}){
   if(source?.typeId==="minecraft:player")system.run(()=>useCase(DungeonManager.playerInstance(source),source,itemStack));
  }
 });
});
subscribe(lootCrateComponentSignal, "loot crate component registration", event => {
 try {
  event.blockComponentRegistry.registerCustomComponent("daily:archive_interact",{
   onPlayerInteract({player,block}){if(player&&block)system.run(()=>DungeonManager.onBlockInteract({player,block}));}
  });
  event.blockComponentRegistry.registerCustomComponent("daily:loot_crate_interact", {
   onPlayerInteract(componentEvent) {
    const player = componentEvent.player;
    const block = componentEvent.block;
    if (!player || !block) return;
    system.run(() => {
     try {
      if (DungeonManager.onBlockInteract({ player, block })) return;
      LootCrateManager.interact({ player, block });
     }
     catch (error) { console.warn(`[DailyEvents] custom loot crate interaction failed: ${error}`); }
    });
   }
  });
 } catch (error) {
  console.warn(`[DailyEvents] loot crate custom component registration failed: ${error}`);
 }
});

function valid(entity) {
 try { return !!entity && entity.isValid(); } catch { return false; }
}

function scriptEventContext(event) {
 let player = event.sourceEntity?.typeId === "minecraft:player" ? event.sourceEntity : null;
 if (!player && event.initiator?.typeId === "minecraft:player") player = event.initiator;
 let message = String(event.message || "");
 const match = /^__sapi_player__=([^&]*)&data=([\s\S]*)$/.exec(message);
 if (match) {
  let playerName = "";
  try { playerName = decodeURIComponent(match[1]); } catch { playerName = match[1]; }
  try { message = decodeURIComponent(match[2]); } catch { message = match[2]; }
  if (!player) player = onlinePlayers().find(value => value.name === playerName) || null;
 }
 if (!player) {
  const online = onlinePlayers();
  if (online.length === 1) player = online[0];
 }
 return { player, message };
}

function attackerPlayer(damageSource) {
 const damaging = damageSource?.damagingEntity;
 if (damaging?.typeId === "minecraft:player") return damaging;
 try {
  const owner = damaging?.getComponent("minecraft:projectile")?.owner;
  if (owner?.typeId === "minecraft:player") return owner;
 } catch {}
 return null;
}

function recordContributor(entity, player) {
 if (!entity || !player) return;
 const map = contributors.get(entity.id) || {};
 map[player.id] = system.currentTick;
 contributors.set(entity.id, map);
}

function sapiTeamTag(player) {
 try { return player.getTags().find(tag => tag.startsWith("sapi_team_")) || ""; }
 catch { return ""; }
}

function closeEnoughForTeamCredit(player, dead, deadDimId, deadLoc) {
 if (!valid(player) || isPvpPlayer(player)) return false;
 try {
  const pDim = player.dimension?.id;
  const targetDim = deadDimId || dead?.dimension?.id;
  if (!pDim || !targetDim || pDim !== targetDim) return false;
  const pLoc = player.location;
  const tLoc = deadLoc || dead?.location;
  if (!pLoc || !tLoc) return false;
  return Math.hypot(pLoc.x - tLoc.x, pLoc.y - tLoc.y, pLoc.z - tLoc.z) <= 40;
 } catch {
  return false;
 }
}

function handleNpcInteraction(player, target) {
 if (isPvpPlayer(player)) return false;
 if (!player || !target) return false;
 if(target.hasTag("archive_actor") && DungeonManager.inspectArchive(player,target))return true;
 if(target.typeId==="daily:valley_luyuan" && player.hasTag("daily_valley_radio")){
  const i=DungeonManager.playerInstance(player);
  if(i?.stageData?.school && i.guide?.actor?.id===target.id){schoolRadio(i,player);return true;}
 }
 if(target.typeId.startsWith("daily:valley_") && ValleyDialogue.open(DungeonManager.playerInstance(player),player,target)) return true;
 const loreScene = target.typeId === "daily:lore_npc_101" ? "lore_101_main"
  : target.typeId === "daily:lore_npc_forest" ? "lore_forest_main"
  : target.typeId === "daily:lore_npc_swamp" ? "lore_swamp_main"
  : null;
 if (loreScene) {
  if(target.typeId==="daily:lore_npc_101" && target.hasTag("hope_resident"))return true;
  const fromBoard=loreScene==="lore_101_main" && player.hasTag("hope_scoreboard");
  NpcDialogue.open(player, target, fromBoard?"lore_101_record":loreScene);
  return true;
 }
 let commissioner = target.typeId === "daily:commissioner";
 try { commissioner ||= target.hasTag("daily_commissioner"); } catch {}
 if (commissioner) {
  NpcDialogue.open(player, target, "daily_commissioner_main", () => DailyMenu.open(player));
  return true;
 }
 const merchant = merchantByEntity(target);
 if (!merchant) return false;
 NpcDialogue.open(player, target, merchant.scene, () => MerchantMenu.open(player, merchant));
 return true;
}

function handleEntityDeath(event) {
 const dead = event.deadEntity;
 if (!dead) return;
 if(dead.typeId==="daily:school_btr4e"){schoolArmorDeath(dead);contributors.delete(dead.id);return;}
 if (dead.typeId !== "minecraft:player" && WeeklyRaidManager.handleBossDeath(dead)) return;
 let deadDimId = null;
 let deadLoc = null;
 try {
  deadDimId = dead.dimension?.id || null;
  deadLoc = dead.location ? { x: dead.location.x, y: dead.location.y, z: dead.location.z } : null;
 } catch {}
 if (dead.typeId === "minecraft:player") {
  // 若玩家处于倒地待抢救状态，并非真实死亡，周本与副本均暂不计入阵亡/失败
  if (dead.hasTag && !dead.hasTag("apoc:true_death")) return;
  WeeklyRaidManager.handleDeath(dead);
  WorldEventManager.onPlayerDeath(dead);
  DungeonManager.onPlayerDeath(dead);
 }
 const direct = attackerPlayer(event.damageSource);
 if (direct) recordContributor(dead, direct);
 const map = contributors.get(dead.id) || {};
 contributors.delete(dead.id);
 const credited = new Map();
 const teams = new Set();
 for (const [playerId, tick] of Object.entries(map)) {
  if (system.currentTick - Number(tick) > 300) continue;
  const player = findOnline(playerId);
  if (!closeEnoughForTeamCredit(player, dead, deadDimId, deadLoc)) continue;
  credited.set(player.id, player);
  const teamTag = sapiTeamTag(player);
  if (teamTag) teams.add(teamTag);
 }
 if(teams.size)for(const teammate of onlinePlayers()){
  if(!credited.has(teammate.id)&&teams.has(sapiTeamTag(teammate))&&closeEnoughForTeamCredit(teammate,dead,deadDimId,deadLoc))credited.set(teammate.id,teammate);
 }
 for (const player of credited.values()) {
  if (recognizedMobs.has(dead.typeId)) {
   DailyQuestManager.onKillCredit(player, dead.typeId,deadLoc,Object.prototype.hasOwnProperty.call(map,player.id) && deadDimId==="minecraft:overworld");
   HopePostManager.record(player, "kills", 1);
  }
  if (recognizedBosses.has(dead.typeId)) {
   DailyQuestManager.onBossKill(player, dead.typeId);
   HopePostManager.record(player, "bosses", 1);
   try { player.runCommand("scriptevent sapi:bp_event boss_kill"); } catch {}
  }
  WorldEventManager.recordCombat(dead, player, 0, true);
  DungeonManager.recordCombat(dead, player, 0, true);
 }
 WorldEventManager.onWaveDeath(dead);
 WorldEventManager.onBossDeath(dead);
}

function handleCrateCommand(player, rawAction = "give") {
 if (isPvpPlayer(player)) return;
 const parts = String(rawAction || "give").trim().toLowerCase().split(/\s+/);
 const action = parts[0];
 if (action === "backfill") {
  if (!isAdmin(player)) return player.sendMessage("§c仅管理员可控制旧区块补生成。");
  const mode = parts[1] || "status";
  if (mode === "on") {
   LegacyCrateBackfillManager.setEnabled(true);
   const queued = LegacyCrateBackfillManager.enqueueAroundPlayers();
   ensureMigrationPump();
   return player.sendMessage(`§a[旧地图补箱] 已开启，当前加入 ${queued} 个候选区块。请在需要补箱的旧区域移动探索，完成后务必输入 /scriptevent daily:crate backfill off。`);
  }
  if (mode === "off") {
   LegacyCrateBackfillManager.setEnabled(false);
   return player.sendMessage("§e[旧地图补箱] 已关闭；新区块继续使用原生 Feature 生成。");
  }
  const state = LegacyCrateBackfillManager.status();
  return player.sendMessage(`§6[旧地图补箱] ${state.enabled ? "§a运行中" : "§c已关闭"} §6| 队列 ${state.queued} | 已处理候选区块 ${state.processed}`);
 }
 if (action === "scan") {
  if (!isAdmin(player)) return player.sendMessage("§c仅管理员可强制重扫刷怪笼。");
  const queued = SpawnerReplacementManager.enqueueAroundPlayer(player, true);
  ensureMigrationPump();
  return player.sendMessage(`§a[废墟箱] 已强制把附近 ${queued} 个区块加入重扫队列；请在刷怪笼附近停留数秒。`);
 }
 if (action !== "give") return player.sendMessage("§e用法：/scriptevent daily:crate give、scan，或 backfill on/off/status");
 try {
  const inv = player.getComponent("minecraft:inventory")?.container;
  inv?.addItem(new ItemStack("daily:loot_crate_scavenger", 4));
  inv?.addItem(new ItemStack("daily:loot_crate_common", 4));
  inv?.addItem(new ItemStack("daily:loot_crate_rare", 4));
  inv?.addItem(new ItemStack("daily:loot_crate_epic", 4));
  inv?.addItem(new ItemStack("daily:loot_crate_legendary", 4));
  inv?.addItem(new ItemStack("daily:loot_crate_mythic", 2));
  inv?.addItem(new ItemStack("daily:mythic_supply_key", 2));
  return player.sendMessage("§a[物资箱] 已获得废墟箱、四种品质物资箱、2 个神话物资箱和 2 个神话补给密钥！除神话箱外均可空手打开。");
 } catch (error) {
  return player.sendMessage(`§c给予失败: ${error}`);
 }
}

function handleCommand(player, raw) {
 const text = String(raw || "").trim();
 const lower = text.toLowerCase();
 if (lower === "!daily") return DailyMenu.open(player);
 if (lower === "!news") return DailyMenu.openNews(player);
 if (lower === "!daily reset") {
  if (!isAdmin(player)) return player.sendMessage("§c仅管理员可重置日常。");
  DailyQuestManager.ensureState(player, true);
  return player.sendMessage("§a已重新生成自己的今日任务。");
 }
 if (lower === "!dungeon") return DungeonMenu.open(player);
 if (!lower.startsWith("!event")) return;
 if (!isAdmin(player)) return player.sendMessage("§c事件调试命令仅管理员可用。");
 const parts = lower.split(/\s+/);
 if (parts[1] === "list") {
  const list = WorldEventManager.list();
  return player.sendMessage(list.length ? `§6[运行事件]\n${list.map(value => `${value.templateId} | ${value.zoneType || "law"} | ${value.state} | ${value.nodeId}`).join("\n")}` : "§e当前没有运行事件。");
 }
 if (parts[1] === "nodes") {
  const nodes = EventNodeRegistry.nearby(player, 200);
  return player.sendMessage(nodes.length ? `§6[附近事件节点]\n${nodes.map(node => `${node.name}: ${Math.floor(node.location.x)}, ${Math.floor(node.location.y)}, ${Math.floor(node.location.z)}`).join("\n")}` : "§e附近 200 格没有事件节点。");
 }
 if (parts[1] === "stop") return player.sendMessage(WorldEventManager.stopNear(player) ? "§a已停止附近事件。" : "§e附近没有运行事件。");
 if (parts[1] === "start") {
  const templateId = parts[2] || "infected_attack";
  if (!EVENT_TEMPLATES[templateId]) return player.sendMessage(`§c未知模板。可用：${Object.keys(EVENT_TEMPLATES).join(", ")}`);
  const node = { id: `debug_${Date.now().toString(36)}`, name: "调试节点", dimension: player.dimension.id, location: { ...player.location }, allowedEvents: [templateId], cooldownUntil: 0, cooldownMinutes: 1 };
  return player.sendMessage(WorldEventManager.start(node, templateId, player) ? `§a已启动 ${templateId}。` : "§c启动失败；区域规则不兼容、实体包缺失或已有事件。");
 }
 DailyAdminMenu.open(player);
}

try { world.setDynamicProperty(CONFIG.heartbeatKey, Date.now()); } catch {}
IntegrationBridge.cleanupStaleDailySpawnRequests();
LegacyCrateBackfillManager.initialize();
WorldEventManager.initializeCleanup();
system.run(() => { NewsSchedule.initialize(); DailyNewsManager.closeInterruptedNews(); });
DungeonManager.initializeCleanup();
WeeklyRaidManager.initialize();
initializeWeeklySpawnGuard(id => WeeklyRaidManager.rooms.get(id));
LootCrateManager.initialize();
EntityLootCrateManager.initialize();

subscribe(world.afterEvents?.entityLoad, "entityLoad", event => WorldEventManager.cleanupIfStale(event.entity));

subscribe(world.afterEvents?.playerSpawn, "playerSpawn", event => {
 // Recovery belongs to durable dungeon state, not Life's short-lived death tag.
 // Run independently of news/UI work, which may fail or be deferred.
 system.runTimeout(() => {
  try { WeeklyRaidManager.handlePlayerSpawn(event.player, event.initialSpawn); }
  catch (error) { console.warn(`[Weekly] spawn recovery failed: ${error}`); }
  try { ValleyMusic.recover(event.player); ValleyGuide.recover(event.player); DungeonManager.handlePlayerSpawn(event.player); }
  catch (error) { console.warn(`[DailyEvents] dungeon respawn failed: ${error}`); }
 }, 1);
 system.runTimeout(() => {
  try {
   if (isPvpPlayer(event.player)) return;
   DailyQuestManager.ensureState(event.player);
   DailyNewsManager.notifyDailySummary(event.player);
   HopePostManager.ensureIssue();
   HopePostManager.onPlayerInitialSpawn(event.player, event.initialSpawn);
   const pending = RewardManager.pendingCount(event.player);
   if (pending) event.player.sendMessage(`§e[生存联盟] 你有 ${pending} 项待发物资，可在委托菜单重试领取。`);
  } catch (err) { console.warn(`[DailyEvents] playerSpawn error: ${err}`); }
 }, 20);
});

// Permanent arena geometry. Story interaction and scripted changes use the room receipt.
const fixedBlock=b=>b&&dungeonCrateOnly(b.dimension.id,b.location);
const preventBuild=e=>{if(fixedBlock(e.block))e.cancel=true;};
subscribe(world.beforeEvents?.playerBreakBlock,"dungeon walls",preventBuild);
if(world.beforeEvents?.playerPlaceBlock)subscribe(world.beforeEvents.playerPlaceBlock,"dungeon construction",preventBuild);
else if(world.afterEvents?.playerPlaceBlock)subscribe(world.afterEvents.playerPlaceBlock,"dungeon construction fallback",e=>{
 if(fixedBlock(e.block))e.block.setType("minecraft:air");
});
subscribe(world.beforeEvents?.explosion,"dungeon terrain",e=>{
 if(e.dimension.id!=="minecraft:overworld")return;
 const blocks=e.getImpactedBlocks(),keep=blocks.filter(b=>!fixedBlock(b));
 if(keep.length!==blocks.length)e.setImpactedBlocks(keep);
});
subscribe(world.afterEvents?.playerBreakBlock, "playerBreakBlock", event => {
 if (isPvpPlayer(event.player)) return;
 try {
  const typeId = event.brokenBlockPermutation?.type?.id || event.brokenBlockPermutation?.typeId || event.block?.typeId;
  if (typeId) DailyQuestManager.onBlockCollected(event.player, typeId);
  if (typeId) HopePostManager.recordCollection(event.player, typeId);
 } catch {}
});

subscribe(world.afterEvents?.entityHurt, "entityHurt", event => {
 const player = attackerPlayer(event.damageSource);
 if (!player || isPvpPlayer(player) || !event.hurtEntity) return;
 recordContributor(event.hurtEntity, player);
 WorldEventManager.recordCombat(event.hurtEntity, player, event.damage || 1, false);
 DungeonManager.recordCombat(event.hurtEntity, player, event.damage || 1, false);
});

subscribe(world.afterEvents?.entityDie, "entityDie", handleEntityDeath);

const craftedSignal = world.afterEvents?.playerCraftRecipe ?? world.afterEvents?.playerCraftedItem;
const directCraft = !!craftedSignal && subscribe(craftedSignal, "craft", event => {
 try {
  const item = event.itemStack || event.craftedItemStack;
  if (event.player && item) {
   workshopCrafted(event.player,item.typeId);
   DailyQuestManager.onCraft(event.player,item.typeId,item.amount||1);
  }
 } catch {}
});

DailyQuestManager.craftAvailable = directCraft;
function receiveCraft(event) {
 if ((directCraft && event.id!=="daily:bench_v1") || event.sourceEntity || event.sourceBlock || event.initiator ||
     String(event.sourceType).toLowerCase() !== "server") return;
 if (event.message === "ready") { DailyQuestManager.craftAvailable = true; return; }
 try {
  const [id, item, amount] = JSON.parse(event.message);
  if ((!DailyQuestManager.craftAvailable && event.id!=="daily:bench_v1") || typeof id !== "string" || typeof item !== "string" ||
      !item.startsWith("test_gun:") || !Number.isSafeInteger(amount) || amount < 1) return;
  const player = findOnline(id);
  if (player) { workshopCrafted(player,item); DailyQuestManager.onCraft(player, item, amount); }
 } catch {}
}

subscribe(world.afterEvents?.playerLeave,"forget quest summary",({playerId})=>DailyQuestManager.forget(playerId));
const valleyBefore = subscribe(world.beforeEvents?.playerInteractWithEntity,"valley dialogue",event=>{
 if(event.target?.typeId==="daily:lore_npc_101" && event.target.hasTag("hope_resident"))return;
 const {player,target}=event;
 if(!/^daily:valley_(luyuan|zhou|suhe|aqi|xiaoman|father)$/.test(target?.typeId) && !/^daily:lore_npc_(101|forest|swamp)$/.test(target?.typeId))return;
 event.cancel=true;
 system.run(()=>{try {handleNpcInteraction(player,target);} catch {}});
});
const interactAfter = subscribe(world.afterEvents?.playerInteractWithEntity, "after playerInteractWithEntity", event => {
 if (EntityLootCrateManager.interact(event.player, event.target)) return;
 handleNpcInteraction(event.player, event.target);
});
if (!interactAfter) {
 subscribe(world.beforeEvents?.playerInteractWithEntity, "before playerInteractWithEntity", event => {
  const player = event.player;
  const target = event.target;
  if(valleyBefore && (target?.typeId?.startsWith("daily:valley_") || target?.typeId?.startsWith("daily:lore_npc_")))return;
  system.run(() => {
   if (EntityLootCrateManager.interact(player, target)) return;
   handleNpcInteraction(player, target);
  });
 });
}

subscribe(world.afterEvents?.entityHitEntity, "entityHitEntity", event => {
 const player = event.damagingEntity;
 if (player?.typeId !== "minecraft:player") return;
 EntityLootCrateManager.interact(player, event.hitEntity);
});

subscribe(world.afterEvents?.playerInteractWithBlock, "playerInteractWithBlock", event => {
 try {
  if (DungeonManager.onBlockInteract(event)) return;
  LootCrateManager.interact(event);
 } catch (error) { console.warn(`[DailyEvents] loot crate interaction failed: ${error}`); }
});

subscribe(system.afterEvents?.scriptEventReceive, "scriptEventReceive", event => {
 const id = String(event.id || "").toLowerCase();
 if(id==="daily:school_radio"){
  const p=event.sourceEntity;
  if(p?.typeId==="minecraft:player" && p.hasTag("daily_valley_radio"))schoolRadio(DungeonManager.playerInstance(p),p);
  return;
 }
 if(id==="daily:archive_read"){
  if(event.sourceEntity?.typeId==="minecraft:player")DungeonManager.inspectArchive(event.sourceEntity,null,event.message);
  return;
 }
 if(id==="daily:valley_talk"){
  const p=event.sourceEntity;
  if(p?.typeId==="minecraft:player") ValleyDialogue.receive(DungeonManager.playerInstance(p),p,event.message);
  return;
 }
 if (VALLEY_DEV && id==="daily:valley_debug" && event.sourceEntity?.typeId==="minecraft:player") {
  const p=event.sourceEntity;
  ValleyDebug.report(p,DungeonManager.playerInstance(p),"");
  return;
 }
 if (id === "daily:craft_v1" || id==="daily:bench_v1") return receiveCraft(event);
 if(id==="daily:harbor"){
  const p=event.sourceEntity,request=event.message;
  system.runTimeout(()=>{try{if(valid(p))harborDesk(p,request);}catch(err){console.warn("[Harbor] "+err);}},3);
  return;
 }
 if(id==="daily:hope_trial_exit"){
  const p=event.sourceEntity, step=String(event.message);
  if(p?.typeId!=="minecraft:player" || !isAdmin(p) || !/^(?:[0-9]|[1-5][0-9]|60)$/.test(step))return;
  if(DungeonManager.playerInstance(p)?.templateId!=="newcomer_valley"){
   p.sendMessage("§e试跑只能从曙光谷教程直接跳出。");return;
  }
  if(!DungeonManager.exit(p))return;
  const resume=attempt=>{
   if(!valid(p) || !isAdmin(p))return;
   if(!p.hasTag("daily_in_dungeon"))p.runCommand("scriptevent hope:trial "+step);
   else if(attempt<11)system.runTimeout(()=>resume(attempt+1),10);
   else p.sendMessage("§e背包尚未恢复，暂未传送。");
  };
  system.runTimeout(()=>resume(0),5);
  return;
 }
 if (!id.startsWith("daily:") && id!=="sapi:daily_probe" && id!=="dungeon:cancel_death") return;
 const { player, message } = scriptEventContext(event);
 if (id === "daily:hope_lottery_snapshot") {
  HopeLotteryBridge.receive(player, message);
  return;
 }
 if (id === "sapi:daily_probe") {
  if (!player || player.typeId !== "minecraft:player") return;
  const nonce = String(message || "").replace(/[^a-z0-9_\-]/gi, "").slice(0, 64);
  if (nonce) system.run(() => {
   try { player.runCommand(`scriptevent sapi:daily_pong ${nonce}`); } catch {}
  });
  return;
 }
 if (!player || player.typeId !== "minecraft:player") return;
 if (isPvpPlayer(player)) return;
 if (id === "daily:menu") DailyMenu.open(player);
 else if (id === "daily:quests") system.runTimeout(() => DailyMenu.openQuests(player), 2);
 else if (id === "daily:claim") system.runTimeout(() => {
  const count = DailyQuestManager.claimCompleted(player);
  if (!count) player.sendMessage("§e没有可领取的任务奖励。");
  NpcDialogue.syncPlayer(player);
 }, 2);
 else if (id === "daily:activity") system.runTimeout(() => DailyMenu.openActivity(player), 2);
 else if (id === "daily:craft") system.runTimeout(() => {
  const response = DailyQuestManager.submitCraftPlaceholder(player);
  player.sendMessage(`${response.ok ? "§a" : "§c"}${response.message}`);
  NpcDialogue.syncPlayer(player);
 }, 2);
 else if (id === "daily:pending") system.runTimeout(() => {
  const count = RewardManager.claimPending(player);
  if (!count) player.sendMessage("§e暂无可补发物资，或背包空间仍不足。");
 }, 2);
 else if (id === "daily:help") system.runTimeout(() => DailyMenu.openHelp(player), 2);
 else if (id === "daily:news") system.runTimeout(() => DailyMenu.openNews(player), 2);
 else if (id === "daily:hope_news") {
  const parts = String(message || "").split("|");
  if (parts[0] && parts[1]) DailyNewsManager.publishCustomEvent(parts[0], parts[1], parts[2] || "幸存者联盟", Number(parts[3] || 1));
 }
 else if (id === "daily:hope_post") system.runTimeout(() => HopePostManager.open(player, () => DailyMenu.open(player), isAdmin(player)), 2);
 else if (id === "daily:news_admin" && isAdmin(player)) system.runTimeout(() => DailyAdminMenu.startNewsEvent(player), 2);
 else if (id === "daily:merchant") MerchantMenu.openCategory(player, message || "all");
 else if (id === "daily:dungeon_true_death") {
  // Life also emits this when an already-downed player dies before our
  // entityDie subscriber sees its true-death tag. The token makes it idempotent.
  WeeklyRaidManager.handleDeath(player);
  WorldEventManager.onPlayerDeath(player);
  DungeonManager.onPlayerDeath(player, String(message || "").trim());
 }
 else if (id === "daily:drone_revive" || id === "dungeon:cancel_death") {
   DungeonManager.decrementPlayerDeath(player);
  }
 else if (id === "daily:weekly") system.runTimeout(() => WeeklyMenu.open(player, () => system.run(() => { try { player.runCommand("scriptevent sapi:battle"); } catch {} })), 3);
 else if (id === "daily:weekly_team") system.runTimeout(() => WeeklyMenu.openTeam(player, message, () => system.run(() => { try { player.runCommand("scriptevent sapi:battle"); } catch {} })), 3);
  else if (id === "daily:dungeon") system.runTimeout(() => DungeonMenu.open(player), 3);
 else if (id === "daily:dungeon_team") system.runTimeout(() => DungeonMenu.openTeam(player, message), 3);
 else if (id === "daily:dungeon_start") system.runTimeout(() => {
  const templateId = String(message || "newcomer_valley").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
  const started = DungeonManager.start(player, templateId);
  if (started?.instanceId) player.sendMessage("§a[副本] 剧情行动已创建，正在部署场景……");
  else player.sendMessage("§c[副本] 创建失败：副本不存在、你已在副本中，或当前没有空闲实例槽位。");
 }, 2);
 else if (id === "daily:crate") handleCrateCommand(player, message || "give");
 else if (id === "daily:arcade_play") DailyQuestManager.onArcadePlayed(player);
 else if (id === "daily:vending_buy") DailyQuestManager.onVendingBuy(player);
 else if (id === "daily:admin" && isAdmin(player)) DailyAdminMenu.open(player);
 else if (id === "daily:reset" && isAdmin(player)) { DailyQuestManager.ensureState(player, true); player.sendMessage("§a日常已重置。"); }
 else if (id === "daily:event" && isAdmin(player)) handleCommand(player, `!event ${message || ""}`);
});

subscribe(world.beforeEvents?.chatSend, "chatSend", event => {
 const lower = String(event.message || "").trim().toLowerCase();
 if (VALLEY_DEV && /^!剧情(?: *(?:显示|隐藏))?$/.test(lower)) {
  event.cancel=true;
  const p=event.sender;
  system.run(()=>ValleyDebug.report(p,DungeonManager.playerInstance(p),lower.slice(3).trim()));
  return;
 }
 if (!lower.startsWith("!daily") && !lower.startsWith("!news") && !lower.startsWith("!event") && !lower.startsWith("!dungeon")) return;
 event.cancel = true;
 const player = event.sender;
 const message = event.message;
 system.run(() => handleCommand(player, message));
});

WorldEventManager.wake = activityTimer(CONFIG.eventTickTicks, () => WorldEventManager.active.size, () => {
 try { WorldEventManager.tick(); } catch (error) { console.warn(`[DailyEvents] event tick failed: ${error}`); }
});

const wakeInstances = activityTimer(10,
 () => WeeklyRaidManager.rooms.size || WeeklyRaidManager.pendingReturns.size || DungeonManager.active.size,
 () => {
  if (WeeklyRaidManager.rooms.size || WeeklyRaidManager.pendingReturns.size) {
   try { WeeklyRaidManager.tick(); } catch (error) { console.warn(`[Weekly] tick failed: ${error}`); }
  }
  if (DungeonManager.active.size) {
   try { DungeonManager.tick(); } catch (error) { console.warn(`[DailyEvents] dungeon tick failed: ${error}`); }
  }
 });
WeeklyRaidManager.wake = DungeonManager.wake = wakeInstances;

system.runInterval(() => {
 try { WorldEventManager.scanNodes(); } catch (error) { console.warn(`[DailyEvents] node scan failed: ${error}`); }
}, CONFIG.eventScanTicks);

system.runInterval(() => {
 try { EntityLootCrateManager.scanAndSpawn(onlinePlayers()); } catch (error) { console.warn(`[DailyEvents] entity loot crate scan failed: ${error}`); }
}, CONFIG.entityCrateSpawnScanTicks);

const overworldSpawnerInteractCooldown = new Map();

subscribe(world.beforeEvents?.playerInteractWithBlock, "overworldSpawnerInteract", event => {
 const player = event.player;
 const block = event.block;
 if (!player?.isValid || !block?.isValid) return;
 if (isPvpExcluded(player)) return;
 if (String(player.dimension?.id || "").replace("minecraft:", "") !== "overworld") return;
 if(player.hasTag("daily_archive") && event.isFirstEvent!==false){
  const dim=block.dimension,loc=block.location;
  if(DungeonManager.archiveTarget(player,block)){
   event.cancel=true;
   system.run(()=>{try{DungeonManager.onBlockInteract({player,block:dim.getBlock(loc)});}catch{}});
   return;
  }
 }
 if(player.hasTag("daily_valley_reserve") && event.isFirstEvent!==false &&
    ["minecraft:red_carpet","minecraft:white_concrete","minecraft:white_wool","minecraft:red_concrete","minecraft:redstone_lamp","minecraft:iron_block","minecraft:sea_lantern","minecraft:spruce_planks"].includes(block.typeId)){
  // Some non-interactive blocks never produce an after-event with empty hands.
  const loc=block.location,dim=block.dimension;
  system.run(()=>{try{const target=dim.getBlock(loc);if(target)DungeonManager.onBlockInteract({player,block:target});}catch{}});
 }
 if (block.typeId !== "minecraft:mob_spawner" && block.typeId !== "minecraft:monster_spawner") return;
 if (isPvpArea(player.dimension.id, block.location)) return;
 event.cancel = true;
 const key = `${block.location.x},${block.location.y},${block.location.z}`;
 const now = system.currentTick;
 if ((overworldSpawnerInteractCooldown.get(key) || 0) >= now) return;
 if (overworldSpawnerInteractCooldown.size >= 64) {
  for (const [cell, until] of overworldSpawnerInteractCooldown) if (until < now) overworldSpawnerInteractCooldown.delete(cell);
 }
 overworldSpawnerInteractCooldown.set(key, now + 5);
 const loc = { x: block.location.x, y: block.location.y, z: block.location.z };
 const dim = player.dimension;
 system.run(() => {
  try {
   const target = dim.getBlock(loc);
   if (!target || (target.typeId !== "minecraft:mob_spawner" && target.typeId !== "minecraft:monster_spawner")) return;
   if(dungeonCrateOnly(dim.id,loc)){
    if(player.isValid&&player.hasTag("daily_valley_reserve"))DungeonManager.convertClinicSpawner(player,target);
    return;
   }
   target.setPermutation(BlockPermutation.resolve("daily:loot_crate_scavenger"));
   try { dim.playSound("block.barrel.open", loc); } catch {}
   try { player.onScreenDisplay?.setActionBar("§a[废墟搜刮] 已转换为 §e野外物资箱§a，再次右键开启！"); } catch {}
  } catch {}
 });
});

let migrationPumpId = null;

function ensureMigrationPump() {
 if (migrationPumpId !== null) return;
 if (SpawnerReplacementManager.jobs.length === 0 && LegacyCrateBackfillManager.jobs.length === 0) return;
 migrationPumpId = system.runInterval(() => {
  try {
   if (SpawnerReplacementManager.jobs.length > 0) SpawnerReplacementManager.tick();
   if (LegacyCrateBackfillManager.jobs.length > 0) LegacyCrateBackfillManager.tick();
   if (SpawnerReplacementManager.jobs.length === 0 && LegacyCrateBackfillManager.jobs.length === 0) {
    system.clearRun(migrationPumpId);
    migrationPumpId = null;
   }
  } catch (error) {
   console.warn(`[DailyEvents] surface migration tick failed: ${error}`);
  }
 }, 1);
}

LegacyCrateBackfillManager.wake = activityTimer(100, () => LegacyCrateBackfillManager.enabled, () => {
 try {
  if (LegacyCrateBackfillManager.enqueueAroundPlayers(onlinePlayers()) > 0) ensureMigrationPump();
 } catch (error) { console.warn(`[DailyEvents] surface scan queue failed: ${error}`); }
});

system.runInterval(() => {
 for (const player of onlinePlayers()) {
  if (isPvpPlayer(player)) continue;
  try {
   const state=DailyQuestManager.ensureState(player);
   DailyQuestManager.sync(player,state);
   DailyQuestManager.pollInventory(player,state);
   DailyQuestManager.pollSales(player,state);
   NpcDialogue.syncPlayer(player,state);
  } catch {}
 }
 try { world.setDynamicProperty(CONFIG.heartbeatKey, Date.now()); } catch {}
 for (const [entityId, map] of contributors) {
  if (Object.values(map).every(tick => system.currentTick - Number(tick) > 300)) contributors.delete(entityId);
 }
}, 100);

console.warn(`[DailyEvents] DailyQuestManager, DailyNewsManager, RewardManager, LootCrateManager, EntityLootCrateManager, DungeonManager and ${Object.keys(EVENT_TEMPLATES).length} event templates initialized.`);

// Use the same score-qualified personal clear as the dungeon economy.
function harborDesk(p,request){
 if(p?.typeId!=="minecraft:player" || isPvpPlayer(p) || p.hasTag("daily_in_dungeon") ||
    p.dimension.id!=="minecraft:overworld")return;
 const at=p.location;
 if(Math.hypot(at.x-2366.5,at.y-29,at.z-1239.5)>8)return;
 if(request==="solo"&&p.hasTag("hope_harbor_intro")){
  if(!DungeonManager.hasHarborRecord(p))return DungeonMenu.confirmStart(p,dungeonTemplate("outpost_defense",true),null);
  request="history";
 }
 if(request==="history"){
  if(!DungeonManager.hasHarborRecord(p))return p.sendMessage("§e还没有通关记录。灰港剧情需个人贡献 6，普通档案需 12。");
  p.addTag("hope_harbor_clear");
  p.runCommand("scriptevent hope:district cleared");
  return;
 }
}
