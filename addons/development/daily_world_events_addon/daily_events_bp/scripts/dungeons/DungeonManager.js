import {holdRewardCards} from "../rewards/toast.js";
import { advanceDoctor } from "./doctorEscort.js";
import { ValleyDebug, VALLEY_DEV } from "./valleyDebug.js";
import { recoverPatrol, patrolSpace } from "./valleyPlacement.js";
import { VALLEY_ID } from "./valleyStory.js";
import { ValleyAudio } from "./valleyAudio.js";
import { beginValleyInventory, endValleyInventory } from "./valleyInventory.js";
import { ValleyMusic } from "./valleyMusic.js";
import { schoolTick, clearSchool, removeSchoolRadio, issue } from "./valleySchool.js";
import { ValleyGuide } from "./valleyGuide.js";
import { clearLoans, restoreChapter, saveChapter, valleyTick, exploreBlock, storyInspect, holdReady, openStoryBox, finishValley } from "./valleyRuntime.js";
import { arenaColumns, waitForArena } from "./chunkReadiness.js";
import { enableRoomEdits, restoreRoom, checkRoom } from "./prebuilt.js";
import { playerById as onlinePlayer } from "../runtime/online.js";
import { isWeeklyArea, isWeeklyExcluded } from "../weekly/isolation.js";
import { world, system, ItemStack, BlockPermutation } from "@minecraft/server";
import { CONFIG } from "../config.js";
import { IntegrationBridge } from "../integration/IntegrationBridge.js";
import { RewardManager } from "../rewards/RewardManager.js";
import { DailyQuestManager } from "../daily/DailyQuestManager.js";
import { DUNGEON_SLOTS, absolutePoint, dungeonTemplate } from "./dungeonTemplates.js";
import { HopePostManager } from "../events/HopePostManager.js";

import { clearBill, replaceExcess } from "./archiveSupply.js";
import { archiveHealth } from "./archiveBalance.js";
import { archiveTick, clearArchiveStage, readArchive, archiveTarget, leaveArchive, archiveReport } from "./archiveRuntime.js";

const PLAYER_STATE_KEY = "daily:dungeon_player:v1";
const PLAYER_ECONOMY_KEY = "daily:dungeon_economy:v1";
const DUNGEON_ENTITY_TAG = "daily_dungeon_entity";
const DUNGEON_ENEMY_TAG = "daily_dungeon_enemy";
const DEATH_ID_PREFIX = "apoc:death_id:";
const RESPAWN_ATTEMPTS = 40;
const RESPAWN_RETRY_TICKS = 5;

function deathToken(player) {
 try { return player.getTags().find(tag => tag.startsWith(DEATH_ID_PREFIX))?.slice(DEATH_ID_PREFIX.length) || ""; }
 catch { return ""; }
}

function rescuePending(player) {
 try { return player.hasTag("apoc:downed") || player.hasTag("apoc:downed_pending"); }
 catch { return true; }
}

function valid(entity) {
 try { return !!entity && entity.isValid(); } catch { return false; }
}

function sameDimension(a, b) {
 return String(a || "").replace("minecraft:", "") === String(b || "").replace("minecraft:", "");
}

function readPlayerState(player) {
 try {
  const raw = player.getDynamicProperty(PLAYER_STATE_KEY);
  return typeof raw === "string" ? JSON.parse(raw) : null;
 } catch { return null; }
}

function writePlayerState(player, value) {
 try { player.setDynamicProperty(PLAYER_STATE_KEY, value ? JSON.stringify(value) : undefined); return true; } catch { return false; }
}

function dungeonEconomyState(player) {
 let value = null;
 try { value = JSON.parse(player.getDynamicProperty(PLAYER_ECONOMY_KEY) || "null"); } catch {}
 const dayKey = DailyQuestManager.getDayKey();
 if (!value || typeof value !== "object") value = { dayKey, dailyRuns: 0, lifetimeFirstClears: {} };
 if (value.dayKey !== dayKey) value = { ...value, dayKey, dailyRuns: 0, lifetimeFirstClears: value.lifetimeFirstClears || {} };
 return value;
}

function saveDungeonEconomyState(player, value) {
 try { player.setDynamicProperty(PLAYER_ECONOMY_KEY, JSON.stringify(value)); } catch {}
}

function dungeonRewardMultiplier(completedToday) {
 if (completedToday < 2) return 1;
 if (completedToday < 4) return 0.75;
 return 0.5;
}


function safeLocation(player) {
 return {
  dimension: player.dimension.id,
  x: Number(player.location.x),
  y: Number(player.location.y),
  z: Number(player.location.z)
 };
}

function distanceSquared(a, b) {
 const dx = Number(a.x) - Number(b.x);
 const dy = Number(a.y) - Number(b.y);
 const dz = Number(a.z) - Number(b.z);
 return dx * dx + dy * dy + dz * dz;
}

function stageTicks(stage) {
 return Math.max(20, Math.floor(Number(stage?.durationTicks) || 20));
}

function insideArena(location, origin, bounds, margin = 0) {
 return location.x >= origin.x + bounds.min.x - margin && location.x <= origin.x + bounds.max.x + margin &&
  location.y >= origin.y + bounds.min.y - margin && location.y <= origin.y + bounds.max.y + margin &&
  location.z >= origin.z + bounds.min.z - margin && location.z <= origin.z + bounds.max.z + margin;
}

function arenaQuery(instance, template) {
 const min = template.arenaBounds.min;
 const max = template.arenaBounds.max;
 const center = absolutePoint(instance.slot.origin, {
  x: (min.x + max.x) / 2,
  y: (min.y + max.y) / 2,
  z: (min.z + max.z) / 2
 });
 const radius = Math.sqrt((max.x - min.x) ** 2 + (max.y - min.y) ** 2 + (max.z - min.z) ** 2) / 2 + 4;
 return { center, radius };
}

// Cross-pack admission is visible through entity tags, unlike BP-scoped dynamic properties.
function pvpLocked(player) {
 try { return player.hasTag("pvp:participant") || player.hasTag("pvp:admission") ||
  player.hasTag("extract:admission") || player.hasTag("apoc_extraction_active") ||
  player.hasTag("weekly:participant") || player.hasTag("weekly:admission"); }
 catch { return true; }
}

function guideMarker(i,p,stage){
 const actor=i.guide?.actor;
 const next=stage && !stage.scene && stage.chapter<=16 && valid(actor)?actor.id:"";
 if(!p || next===(i.locatorId||""))return;
 try{
  p.runCommand("scriptevent daily:valley_locator "+(next?i.tag+" "+next:"off"));
  i.locatorId=next;
 }catch{}
}
function valleyWeather(p,stage){
 if(!p)return;
 try{
  const storm=stage?.chapter===10;
  const inside=storm && (stage?.search==="power" || stage?.type==="disaster");
  for(const [tag,want] of [["daily_valley_rain",storm],["daily_valley_sheltered",inside]]){
   if(p.hasTag(tag)!==want)p[want?"addTag":"removeTag"](tag);
  }
 }catch{}
}
function valleySound(method,instance,stage,player) {
 if(method!=="tick")valleyWeather(player,stage);
 if(method==="stop" && instance.stageData?.school)clearSchool(instance,player);
 if(method==="stop" || stage?.scene)guideMarker(instance,player,null);
 for(const module of [ValleyAudio,ValleyMusic]){
  try {
   if(method==="stop")module.stop(instance,player);
   else module[method](instance,stage,player);
  } catch(error){
   if(!instance.audioError)console.warn("[Valley] audio "+method+" "+error);
   instance.audioError=true;
  }
 }
}

export class DungeonManager {
 static active = new Map();
 static resettingSlots = new Set();
 static respawnJobs = new Map();

 static initializeCleanup() {
  for (const dimensionId of ["overworld", "nether", "the_end"]) {
   try {
    const dimension = world.getDimension(dimensionId);
    for (const entity of dimension.getEntities({ tags: [DUNGEON_ENTITY_TAG] })) entity.remove();
   } catch {}
  }
  // Only names actually requested by our pack need cleanup after a restart.
  for(const id of world.getDynamicPropertyIds().filter(k=>k.startsWith("daily:area_"))){
   const slot=DUNGEON_SLOTS.find(s=>"daily:area_"+s.id===id);
   if(slot)this.removeTickingArea(slot);
  }
 }

 static playerInstance(player) {
  const state = readPlayerState(player);
  return state?.instanceId ? this.active.get(state.instanceId) || null : null;
 }

 static list() {
  return [...this.active.values()].map(instance => ({
   instanceId: instance.instanceId,
   templateId: instance.templateId,storyHarbor:instance.storyHarbor,
   state: instance.state,
   stageIndex: instance.stageIndex,
   participants: [...instance.participantIds],
   ownerName: instance.ownerName,
   startTick: instance.startTick
  }));
 }

 static hasHarborRecord(player) {
  return player.hasTag("hope_harbor_clear") || !!dungeonEconomyState(player).lifetimeFirstClears?.outpost_defense;
 }
 static harborProgress(player){
  if(!player?.hasTag("hope_harbor_intro")||player.hasTag("hope_harbor_clear"))return null;
  const n=player.getDynamicProperty("daily:harbor_story_checkpoint");
  return n===2||n===1?n:0;
 }
 static saveHarbor(instance,stage){
  const marker=stage.checkpoint==="radio"?1:stage.impact?2:0;
  if(!marker)return;
  for(const id of instance.participantIds){
   const p=onlinePlayer(id);
   const saved=this.harborProgress(p);
   if(saved===null||saved>=marker||readPlayerState(p)?.instanceId!==instance.instanceId)continue;
   p.setDynamicProperty("daily:harbor_story_checkpoint",marker);
   if(marker!==1)continue;
   // The first visit to the pier is also the supply receipt. Replaying cannot duplicate it.
   const bag=p.getComponent("minecraft:inventory")?.container;
   const choices={"test_gun:glock":["ammo_45acp",48],"test_gun:echo_single":["ammo_rifle",24],"test_gun:scrap_single":["ammo_shotgun",16]};
   let ammo=choices[bag?.getItem(p.selectedSlotIndex??0)?.typeId];
   for(let slot=0;!ammo&&slot<bag?.size;slot++)ammo=choices[bag.getItem(slot)?.typeId];
   RewardManager.giveOrQueue(p,{id:"ab_ve:bandage",amount:2,name:"码头绷带"});
   if(ammo)RewardManager.giveOrQueue(p,{id:"test_gun:"+ammo[0],amount:ammo[1],name:"码头补给"});
  }
 }
 static hasCompleted(player, templateId) {
  const template = dungeonTemplate(templateId);
  if (!template?.completionKey) return false;
  try { return player.getDynamicProperty(template.completionKey) === true; } catch { return false; }
 }

 static availableSlot(templateId) {
  const occupied = new Set([...this.active.values()].map(instance => instance.slot.id));
  // The larger fixed grid must not raise simultaneous AI or ticking-area budgets.
  if([...this.active.values()].filter(i=>(i.templateId===VALLEY_ID)===(templateId===VALLEY_ID)).length>=4)return null;
  return DUNGEON_SLOTS.find(slot=>slot.templateId===templateId&&!occupied.has(slot.id)&&!this.resettingSlots.has(slot.id))||null;
 }

 static start(player, templateId = "abandoned_clinic", storyHarbor = false) {
  return this.startGroup(player, [player], templateId,storyHarbor);
 }

 /** 创建一个已完成 SAPI Ready 确认的多人副本实例。 */
 static startGroup(leader, players, templateId = "abandoned_clinic", storyHarbor = false) {
  if (!valid(leader)) return false;
  if(storyHarbor && (templateId!=="outpost_defense" || this.harborProgress(leader)===null))return false;
  const template = dungeonTemplate(templateId,storyHarbor);
  const slot = this.availableSlot(templateId);
  if (!template || !slot || !sameDimension(template.dimension, slot.dimension)) return false;
  const participants = [...new Map((players || []).filter(valid).map(player => [player.id, player])).values()];
  if (!participants.some(player => player.id === leader.id)) participants.unshift(leader);
  if (!participants.length || participants.length > Number(template.maxPlayers || 4)) return false;
  if (participants.some(player => pvpLocked(player) || readPlayerState(player))) return false;
  const shortId = `${Date.now().toString(36)}${Math.floor(Math.random() * 9999).toString(36)}`.slice(-12);
  const participantIds = participants.map(player => player.id);
  const instance = {
   instanceId: `dungeon_${shortId}`,
   templateId,storyHarbor,
   tag: `daily_dng_${shortId}`,
   state: "preparing",
   slot,
   ownerId: leader.id,
   ownerName: leader.name,
   participantIds,
   participantScores: Object.fromEntries(participantIds.map(id => [id, 0])),
   deaths: Object.fromEntries(participantIds.map(id => [id, 0])),
   stageIndex: -1,
   respawnOffset: template.entryOffset,
   stageHadEnemies: false,
   startTick: system.currentTick,
   lastPlayerTick: system.currentTick,
   waitUntil: system.currentTick + 80
  };
  this.active.set(instance.instanceId, instance);
  this.wake?.();
  for (const participant of participants) {
   this.bindPlayer(participant, instance);
   participant.sendMessage(`§e[副本] 队长 ${leader.name} 正在准备 ${template.name}，请稍候……`);
  }

  system.runTimeout(() => this.loadAndEnter(instance), 1);
  return instance;
 }

 static bindPlayer(player, instance) {
  if (pvpLocked(player)) return false;
  const previous = readPlayerState(player);
  writePlayerState(player, {
   instanceId: instance.instanceId,
   templateId: instance.templateId,storyHarbor:instance.storyHarbor,
   returnLocation: previous?.returnLocation || safeLocation(player),
   pendingRespawn: false
  });
  if(instance.templateId!==VALLEY_ID){clearBill(player);player.addTag("daily_archive");}
  try { player.addTag("daily_in_dungeon"); } catch {}
  if(instance.templateId!==VALLEY_ID)try { player.removeTag("daily_valley_reserve"); } catch {}
 }

 static loadAndEnter(instance) {
  if (!this.active.has(instance.instanceId)) return;
  const template = dungeonTemplate(instance.templateId,instance.storyHarbor);
  this.enterPrebuiltRoom(instance, () => {
   if (!this.active.has(instance.instanceId)) return;
   instance.state = "active";
   instance.startTick = system.currentTick;
   instance.lastPlayerTick = system.currentTick;
   let start = 0;
   if(instance.storyHarbor){
    const members=instance.participantIds.map(onlinePlayer);
    const markers=members.map(p=>this.harborProgress(p)).filter(v=>v!==null);
    if(!markers.length||members.some(p=>!p))return this.finish(instance,false,"队伍已变动，请重新出发。");
    const shared=Math.min(...markers);
    if(shared){
     start=template.stages.findIndex(s=>shared===2?s.impact:s.checkpoint==="radio");
     instance.respawnOffset=this.checkpoint(instance,"pier").offset;
    }
   }
   for (const id of [...instance.participantIds]) {
    const player = onlinePlayer(id);
    if (instance.templateId === VALLEY_ID) {
     if (!player) return this.finish(instance, false, "未能进入剧情，请重新进入副本。");
     if(readPlayerState(player)?.instanceId!==instance.instanceId || !beginValleyInventory(player,instance.instanceId))
      return this.finish(instance,false,"未能记录入场物品，请检查背包后重试。");
     player.sendMessage("§e曙光谷内拾取、制作的物品和试用品将在离开时回收。首通奖励另行发放。");
     start = restoreChapter(instance, player, template);
    }
    if (player && !this.teleportInto(player, instance))
     return this.finish(instance, false, "传送失败，请重新进入副本。");
   }
   this.beginStage(instance, start);
   system.runTimeout(() => {
    if (this.active.get(instance.instanceId) === instance && instance.state === "active") this.removeTickingArea(instance.slot);
   }, 80);
  }, error => {
   console.warn(`[DailyEvents][Dungeon] room unavailable: ${error}`);
   this.finish(instance, false, error.message||"暂时无法进入副本");
  });
 }

 static enterPrebuiltRoom(instance, onDone, onError) {
  const slot=instance.slot,template=dungeonTemplate(instance.templateId,instance.storyHarbor);
  const current=()=>this.active.get(instance.instanceId)===instance && instance.state==="preparing";
  try{
   const dim=world.getDimension(slot.dimension);
   if(!this.addTickingArea(slot))return onError(new Error("副本区块暂时无法加载"));
   const columns=arenaColumns(slot.origin,template.arenaBounds.max.x,template.arenaBounds.max.z);
   waitForArena(dim,columns,(fn,ticks)=>system.runTimeout(fn,ticks),()=>{
    if(!current())return;
    try{
     if(!checkRoom(template,slot.origin,dim))return onError(new Error("此世界未预置 "+template.name+"，请导入新版世界"));
     const {center,radius}=arenaQuery(instance,template);
     for(const actor of dim.getEntities({location:center,maxDistance:radius,tags:[DUNGEON_ENTITY_TAG]})){
      if(actor.typeId!=="minecraft:player"&&insideArena(actor.location,slot.origin,template.arenaBounds,2))actor.remove();
     }
     restoreRoom(slot,dim,current,()=>{
      enableRoomEdits(instance);
      onDone();
     },onError);
    }catch(e){onError(e);}
   },onError,current);
  }catch(e){onError(e);}
 }

 static teleportInto(player, instance) {
  if (pvpLocked(player)) return false;
  const template = dungeonTemplate(instance.templateId,instance.storyHarbor);
  if (!template || this.active.get(instance.instanceId) !== instance ||
      !instance.participantIds.includes(player.id) || readPlayerState(player)?.instanceId !== instance.instanceId ||
      instance.state !== "active") return false;
  try {
   const dimension = world.getDimension(instance.slot.dimension);
   const location = absolutePoint(instance.slot.origin, instance.respawnOffset || template.entryOffset);
   player.teleport(location, { dimension });
  } catch (error) {
   console.warn(`[DailyEvents][Dungeon] teleport failed for ${player.name}: ${error}`);
   return false;
  }

  return true;
 }

 static join(player, instanceId) {
  if (pvpLocked(player)) return false;
  if (!valid(player) || readPlayerState(player)) return false;
  const instance = this.active.get(instanceId);
  const template = instance ? dungeonTemplate(instance.templateId,instance.storyHarbor) : null;
  if (!instance || !template || instance.storyHarbor || instance.state !== "active") return false;
  if (system.currentTick - instance.startTick > template.joinWindowTicks) return false;
  if (instance.participantIds.length >= template.maxPlayers) return false;
  instance.participantIds.push(player.id);
  instance.participantScores[player.id] = 0;
  instance.deaths[player.id] = 0;
  this.bindPlayer(player, instance);
  this.teleportInto(player, instance);
  for (const id of instance.participantIds) onlinePlayer(id)?.sendMessage(`§a[副本] ${player.name} 加入了队伍。`);
  return true;
 }

 static spawnPoint(instance, pointId) {
  const template = dungeonTemplate(instance.templateId,instance.storyHarbor);
  const point = template.spawnPoints.find(value => value.id === pointId) || template.spawnPoints[0];
  return absolutePoint(instance.slot.origin, point.offset);
 }

 static beginStage(instance, stageIndex) {
  const template = dungeonTemplate(instance.templateId,instance.storyHarbor);
  const stage = template?.stages?.[stageIndex];
  if (!stage) return this.finish(instance, true);
  if(instance.templateId!==VALLEY_ID)clearArchiveStage(instance,instance.participantIds.map(onlinePlayer).filter(Boolean));
  if(instance.stageData?.school)clearSchool(instance,onlinePlayer(instance.ownerId));
  if(instance.storyHarbor)this.saveHarbor(instance,stage);
  instance.stageIndex = stageIndex;
  instance.stageHadEnemies = false;
  instance.stageData = { startedTick: system.currentTick, routeIndex: 0, spawnedWaves: [] };
  if (instance.templateId === VALLEY_ID) {
   const player = onlinePlayer(instance.ownerId);
   if (!player) return this.finish(instance, false, "已保存章节。");
   if(!player.hasTag("daily_valley_reserve"))player.addTag("daily_valley_reserve");
   instance.devError = instance.devPause = "";
   if(stage.chapterStart && stage.chapter>8 && !player.hasTag("daily_valley_radio"))try{issue(instance,player);}catch{}
   saveChapter(instance, player, stage, template);
   if(stage.chapter===12 && stage.type!=="route")this.ensureStoryBike(instance);
   valleySound("begin",instance,stage,player);
   try { ValleyGuide.begin(instance, stage, player); } catch (error) { ValleyDebug.error(instance,player,error);console.warn("[Valley] guide begin: "+error); }
  }
  let requested = 0;
  if (stage.type === "eliminate" || stage.type === "boss") {
   requested = this.spawnStageGroups(instance, stage, false);
   instance.stageHadEnemies = requested > 0;
  } else if (stage.type === "defend") {
   if (stage.barricade) this.placeBarricade(instance, stage.barricade);
   for (let index = 0; index < (stage.waves || []).length; index++) {
    const wave = stage.waves[index];
    if (Number(wave.atTicks || 0) > 0) continue;
    requested += this.spawnStageGroups(instance, wave, false);
    instance.stageData.spawnedWaves.push(index);
   }
   instance.stageHadEnemies = requested > 0;
  } else if (stage.type === "briefing") {
   if (instance.templateId !== VALLEY_ID) this.giveStageLoadout(instance, stage);
  } else if (stage.type === "interact") {
   this.placeStageCrate(instance, stage);
  } else if (stage.type === "route") {
   this.startRouteSupport(instance, stage);
  } else if (stage.type === "disaster") {

   instance.stageData.nextDisasterPulse = system.currentTick + 40;
  }
  if (stage.type === "boss" && instance.stageData.missingBosses?.length) {
   const missing = [...new Set(instance.stageData.missingBosses)].join("、");
   this.sendStageMessages(instance, [`§c[Boss 副本] Apocalypse Boss 生成失败：${missing}。请确认 Apocalypse Mobs BP/RP 已启用且版本匹配。`]);
   return this.finish(instance, false, `Apocalypse Boss 生成失败：${missing}`);
  }
  instance.expectedEnemies = requested;
  instance.waitUntil = system.currentTick + ((stage.type === "eliminate" || stage.type === "boss") ? Number(template.spawnConfirmTicks || 80) : 20);
  if(instance.templateId===VALLEY_ID){
   const player=onlinePlayer(instance.ownerId);
   if(player)ValleyDebug.update(instance,player,true);
  }
 }

 static sendStageMessages(instance, messages = []) {
  for (const id of instance.participantIds) {
   const player = onlinePlayer(id);
   if (!player) continue;
   for (const message of messages || []) player.sendMessage(message);
  }
 }

 static giveStageLoadout(instance, stage) {
  for (const id of instance.participantIds) {
   const player = onlinePlayer(id);
   if (!player || pvpLocked(player)) continue;
   for (const entry of stage.loadout || []) {
    try {
     const stack = new ItemStack(entry.id, Math.max(1, Math.min(64, Number(entry.amount) || 1)));
     if (entry.name) stack.nameTag = entry.name;
     const leftover = player.getComponent("minecraft:inventory")?.container?.addItem(stack);
     if (leftover) player.sendMessage(`§e背包已满，未能放入 ${entry.id}。请清理背包后重开教学。`);
    } catch {
     player.sendMessage(`§c教学装备 ${entry.id} 不可用；请确认已安装 Test Gun Addon。`);
    }
   }
  }
 }

 static placeStageCrate(instance, stage) {
  const checkpoint = this.checkpoint(instance, stage.checkpoint);
  if (!checkpoint) return;
  const location = absolutePoint(instance.slot.origin, checkpoint.offset);
  try {
   // Put story crates beside the player instead of inside the checkpoint respawn block.
   if (instance.templateId === VALLEY_ID) location.z++;
   const block = world.getDimension(instance.slot.dimension).getBlock(location);
   instance.remember?.(block);
   if(instance.templateId===VALLEY_ID && stage.spawnAsSpawner)block.setPermutation(BlockPermutation.resolve("minecraft:mob_spawner"));
   else block?.setPermutation(BlockPermutation.resolve("daily:loot_crate_common", { "daily:opened": false }));
   instance.stageData.crateLocation = location;
  } catch (error) {
   console.warn(`[DailyEvents][Dungeon] crate placement failed: ${error}`);
  }
 }

 static ensureStoryBike(instance) {
  if (valid(instance.bike))return instance.bike;
  if (system.currentTick<(instance.retryBikeAt||0))return null;
  instance.retryBikeAt=system.currentTick+30;
  const dim=world.getDimension(instance.slot.dimension);
  const base=this.spawnPoint(instance,"garage");
  const pos={x:base.x+.5,y:base.y+.05,z:base.z+1.5};
  try{
   const bike=dim.spawnEntity("ab_ve:motorcycle",pos);
   if(!bike)throw Error("motorcycle unavailable");
   instance.bike=bike;instance.vehicleEntityId=bike.id;
   bike.addTag(instance.tag);bike.addTag(DUNGEON_ENTITY_TAG);
   bike.nameTag="§e老周的越野摩托 §7· 教学用";
   bike.nameTagVisible=true;
   try{bike.teleport(pos,{rotation:{x:0,y:-90}});}catch{}
   instance.bikeErrors=0;
   return bike;
  }catch(error){
   instance.bikeErrors=(instance.bikeErrors||0)+1;
   if(instance.bikeErrors===1)console.warn("[Valley] garage: "+error);
   return null;
  }
 }
 static startRouteSupport(instance, stage) {
  if(instance.templateId===VALLEY_ID && stage.vehicleId==="ab_ve:motorcycle"){
   instance.stageData.supportId=this.ensureStoryBike(instance)?.id||"";
   return;
  }
  const dimension = world.getDimension(instance.slot.dimension);
  let entity = null;
  if (stage.reuseEscort && instance.escortEntityId) entity = this.entityById(instance, instance.escortEntityId);
  if (stage.reuseVehicle && instance.vehicleEntityId) entity = this.entityById(instance, instance.vehicleEntityId);
  if (!entity) {
   const spawnId = stage.escortSpawnPoint || stage.vehicleSpawnPoint;
   const location = (stage.escortEntity && instance.doctorPos) || this.spawnPoint(instance, spawnId);
   const requestedId = stage.escortEntity || stage.vehicleId;
   try { entity = dimension.spawnEntity(requestedId, location); } catch {}
   if (!entity && !stage.escortEntity) {
    try { entity = dimension.spawnEntity("daily:convoy_marker", location); } catch {}
   }
   if (entity) {
    try {
     entity.addTag(instance.tag);
     entity.addTag(DUNGEON_ENTITY_TAG);
     entity.nameTag = stage.escortEntity ? "§a周医生" : "§e任务载具";
     entity.nameTagVisible = true;
    } catch {}
   }
  }
  if (stage.escortEntity && entity) {
   instance.escortEntityId=entity.id;
   instance.doctorPos=entity.location;
   try{entity.setRotation({x:0,y:0});}catch{}
  }
  if (stage.vehicleId && entity) instance.vehicleEntityId = entity.id;
  instance.stageData.supportId = entity?.id || "";
  if (!entity && stage.vehicleId) this.sendStageMessages(instance, ["§e联动实体不可用，当前路线允许队伍步行完成。"]);
 }

 static entityById(instance, id) {
  if (!id) return null;
  try { return world.getDimension(instance.slot.dimension).getEntities({ tags: [instance.tag] }).find(entity => entity.id === id && valid(entity)) || null; }
  catch { return null; }
 }

 static spawnStageGroups(instance, stage, force) {
  const template = dungeonTemplate(instance.templateId,instance.storyHarbor);
  const armorMaximum = template?.armorMax ?? 0;
  const dimension = world.getDimension(instance.slot.dimension);
  let requested = 0;
  for (const group of stage.groups || []) {
   const boss = typeof group.bossKey === "string" && group.bossKey.length > 0;
   const method = boss
    ? (force ? "forceDungeonBosses" : "spawnDungeonBosses")
    : (force ? "forceDungeonMobs" : "spawnDungeonMobs");
   const expected = Math.max(0, Math.floor(Number(group.count) || 0));
   const spawned = IntegrationBridge[method](
    dimension,
    this.spawnPoint(instance, group.spawnPoint),
    boss ? group.bossKey : group.mobKey,
    expected,
    [instance.tag, DUNGEON_ENTITY_TAG, DUNGEON_ENEMY_TAG,
     "apoc_no_rewards",
     ...(instance.templateId===VALLEY_ID ? [] : [
      "daily_archive_hp_"+archiveHealth(template.id,group,instance.participantIds.length),
      ...(boss?["daily_archive_boss"]:[]),...(group.label?["archive_name:"+group.label]:[])
     ]),
     ...(instance.templateId===VALLEY_ID && template.stages[instance.stageIndex]?.gateStand ? ["daily_valley_gate"] : []),
     ...(instance.templateId===VALLEY_ID && ["basic","runner","mutant","heavy","tyrant"].includes(group.mobKey||group.bossKey) ? ["daily_valley_infected"] : []),
     ...(instance.templateId===VALLEY_ID && ["imperial_soldier","imperial_captain"].includes(group.mobKey) ? ["daily_valley_patrol"] : []),
     ...(instance.templateId===VALLEY_ID && group.mobKey==="imperial_captain" ? ["daily_imperial_captain"] : [])],
    armorMaximum, template?.requireApocalypseMobs === true
   );
   requested += spawned;
   if (boss && spawned < expected) {
    instance.stageData.missingBosses ||= [];
    instance.stageData.missingBosses.push(group.bossKey);
   }
  }
  return requested;
 }

 static objectiveCheckpoint(instance, stage) {
  if (stage.type === "checkpoint" || stage.type === "interact" || stage.evac==="final") return this.checkpoint(instance, stage.checkpoint);
  if (stage.type !== "route") return null;
  const route = Array.isArray(stage.route) ? stage.route : [];
  return this.checkpoint(instance, route[Number(instance.stageData?.routeIndex || 0)]);
 }

 static emitObjectiveGuide(instance, stage) {
  const evac=instance.templateId===VALLEY_ID && (stage.evac || stage.checkpoint==="extract" || stage.checkpoint==="market_exit");
  if(stage.explore || (!evac && instance.templateId===VALLEY_ID && stage.chapter<=16 && valid(instance.guide?.actor)))return;
  if (system.currentTick - Number(instance.lastGuideTick || 0) < 10) return;
  instance.lastGuideTick = system.currentTick;
  const checkpoint = this.objectiveCheckpoint(instance, stage);
  if (!checkpoint) return;
  const dimension = world.getDimension(instance.slot.dimension);
  const target = absolutePoint(instance.slot.origin, checkpoint.offset);

  if(evac){
   // Same green extraction column as the open-world mode. Leave the player's eye line clear.
   for(const y of [.35,2.6,3.6,4.6,5.6,6.6,7.6,8.6]){
    const pos={x:target.x,y:target.y+y,z:target.z};
    try { dimension.spawnParticle("apoc_extract:extraction_marker",pos); }
    catch { try { dimension.spawnParticle("daily_events:objective_beacon",pos); } catch {} }
   }
   return;
  }
  // 自定义全亮粒子保证在灵动视效下仍清晰；原版粒子作为未加载 RP 时的兼容回退。
  // 目标光柱从地面延伸到 8 格高，建筑遮挡时仍能看到上半段。
  for (let y = 0.5; y <= 8.5; y += 1) {
   const location = { x: target.x, y: target.y + y, z: target.z };
   try { dimension.spawnParticle("daily_events:objective_beacon", location); } catch {}
   try { dimension.spawnParticle("minecraft:totem_particle", location); } catch {}
  }
  for (const id of instance.participantIds) {
   const player = onlinePlayer(id);
   if (!player || !sameDimension(player.dimension.id, instance.slot.dimension)) continue;
   const dx = target.x - player.location.x;
   const dy = target.y - player.location.y;
   const dz = target.z - player.location.z;
   const horizontal = Math.hypot(dx, dz);
   if (horizontal < 5) continue;
   const markers = Math.min(18, Math.floor(horizontal / 3));
   for (let index = 1; index <= markers; index++) {
    const ratio = Math.min(0.92, (index * 3) / horizontal);
    const location = {
     x: player.location.x + dx * ratio,
     y: player.location.y + 1.15 + dy * ratio,
     z: player.location.z + dz * ratio
    };
    try { dimension.spawnParticle("daily_events:objective_trail", location); } catch {}
    try {
     dimension.spawnParticle("minecraft:basic_flame_particle", location);
    } catch {}
   }
  }
 }

 static checkpoint(instance, checkpointId) {
  const template = dungeonTemplate(instance.templateId,instance.storyHarbor);
  return template.checkpoints.find(value => value.id === checkpointId) || null;
 }

 static checkpointReached(instance, stage) {
  const checkpoint = this.checkpoint(instance, stage.checkpoint);
  if (!checkpoint) return false;
  const target = absolutePoint(instance.slot.origin, checkpoint.offset);
  const radiusSq = (stage.explore ? 9 : stage.craft ? 7 : Number(checkpoint.radius || 4)) ** 2;
  const player = instance.participantIds.map(onlinePlayer).find(value => value &&
   sameDimension(value.dimension.id, instance.slot.dimension) && distanceSquared(value.location, target) <= radiusSq);
  if (!player) return false;
  instance.respawnOffset = checkpoint.offset;
  for (const id of instance.participantIds) {
   instance.participantScores[id] = Number(instance.participantScores[id] || 0) + 1;
   const member = onlinePlayer(id);
   member?.sendMessage(`§a已到达：${checkpoint.name}`);
   try { member?.onScreenDisplay.setActionBar(`§a副本检查点：${checkpoint.name}`); } catch {}
  }
  return true;
 }

 static entities(instance) {
  try { return world.getDimension(instance.slot.dimension).getEntities({ tags: [instance.tag] }); }
  catch { return []; }
 }

 static enemies(instance) {
  try { return world.getDimension(instance.slot.dimension).getEntities({ tags: [instance.tag, DUNGEON_ENEMY_TAG] }); }
  catch { return []; }
 }

 static tick() {
  if (!this.active.size) return;
  for (const instance of [...this.active.values()]) {
   if (instance.templateId!==VALLEY_ID) {
    try{this.tickInstance(instance);}catch(e){
     console.warn("[Archive] "+instance.templateId+" stage "+instance.stageIndex+" "+e);
     this.finish(instance,false,"档案异常 · "+(instance.stageIndex+1));
    }
    continue;
   }
   const player=onlinePlayer(instance.ownerId);
   try { this.tickInstance(instance); }
   catch(err){ ValleyDebug.error(instance,player,err); }
   if(this.active.has(instance.instanceId)) ValleyDebug.update(instance,player);
  }
 }

 static tickInstance(instance) {
  const template = dungeonTemplate(instance.templateId,instance.storyHarbor);
  if (!template) return this.finish(instance, false, "模板不存在");
  if (instance.state !== "active") return;
  if (system.currentTick - instance.startTick > template.timeoutTicks) return this.finish(instance, false, "副本超时");

  const dimension = world.getDimension(instance.slot.dimension);
  const nearbyPlayers = instance.participantIds.map(onlinePlayer).filter(player => player &&
   sameDimension(player.dimension.id, instance.slot.dimension) && insideArena(player.location, instance.slot.origin, template.arenaBounds, 6));
  if (nearbyPlayers.length) instance.lastPlayerTick = system.currentTick;
  else if (system.currentTick - instance.lastPlayerTick > template.abandonTicks) return this.finish(instance, false, "队伍已离开副本");

  const valley = instance.templateId === VALLEY_ID;
  if (valley) {
   instance.devPause=!nearbyPlayers.length?"等待玩家返回":readPlayerState(nearbyPlayers[0])?.pendingRespawn?"等待复活":"";
   if(instance.devPause)return;
  }
  // The solo player must stay within simulation range of this fight. Otherwise
  // unloaded enemies would look like a cleared room to getEntities().
  if (valley && instance.respawnOffset && ["boss","eliminate","defend"].includes(template.stages[instance.stageIndex]?.type)) {
   const home=absolutePoint(instance.slot.origin,instance.respawnOffset);
   if(distanceSquared(nearbyPlayers[0].location,home)>25*25) {
    try {
     nearbyPlayers[0].teleport(home,{dimension});
     nearbyPlayers[0].sendMessage("§e先完成当前任务，别离开战斗区域。");
    } catch {}
    return;
   }
  }
  if (valley && rescuePending(nearbyPlayers[0])) {
   instance.devPause="倒地 · 等待救援";
   if(template.stages[instance.stageIndex]?.rescue) instance.stageData.holdStart=undefined;
   try { ValleyGuide.tick(instance,template.stages[instance.stageIndex],nearbyPlayers[0]); } catch {}
   return;
  }

  // 防止普通 SpawnDirector 单位与自然刷新的原版敌对生物进入副本实例
  if (system.currentTick >= (instance.purgeAt || 0)) {
   instance.purgeAt = system.currentTick + 80;
   const query = arenaQuery(instance, template);
   for (const entity of dimension.getEntities({ location: query.center, maxDistance: query.radius, families: ["monster"] })) {
    try {
     if (!entity.hasTag(instance.tag) && !entity.hasTag(DUNGEON_ENTITY_TAG)) entity.remove();
    } catch {}
   }
  }
  const stage = template.stages[instance.stageIndex];
  if (!stage) return this.finish(instance, true);
  if (valley) {
   const player = nearbyPlayers[0];
   guideMarker(instance,player,stage);
   if(stage.inspectBike && !valid(instance.bike))this.ensureStoryBike(instance);
   valleySound("tick",instance,stage,player);
   if (!valleyTick(instance,stage,player)) return;
   try { ValleyGuide.tick(instance,stage,player); } catch (error) {
    ValleyDebug.error(instance,player,error);
    if(!instance.guideError) console.warn("[Valley] guide tick: "+error);
    instance.guideError=true;
   }
  }
  if(!valley){
   const o=instance.slot.origin, index=instance.stageIndex, data=instance.stageData;
   const next=()=>{if(instance.state==="active" && instance.stageData===data)this.beginStage(instance,index+1);};
   if(archiveTick({instance,stage,players:nearbyPlayers.filter(p=>!rescuePending(p)),dimension,
    elapsed:system.currentTick-data.startedTick,point:(x,y,z)=>({x:x+o.x,y:y+o.y,z:z+o.z}),
    after:(ticks,fn)=>system.runTimeout(()=>{if(instance.state==="active" && instance.stageData===data)fn();},ticks),
    enemies:()=>this.enemies(instance),next},template))return;
  }
  if(valley && stage.operation){
   if(schoolTick(instance,stage,nearbyPlayers[0],this))this.beginStage(instance,instance.stageIndex+1);
   return;
  }
  if (valley && (stage.evac==="final" || ["checkpoint", "interact", "route"].includes(stage.type))) this.emitObjectiveGuide(instance, stage);
  if (stage.type === "checkpoint") {
   if ((stage.holdTicks || stage.craft || stage.explore || stage.guideTalk || stage.search) && !holdReady(instance, stage, nearbyPlayers[0], this.checkpoint(instance,stage.checkpoint), distanceSquared)) return;
   if (system.currentTick >= instance.waitUntil && this.checkpointReached(instance, stage)) this.beginStage(instance, instance.stageIndex + 1);
   return;
  }
  if (stage.type === "briefing") {
   if (system.currentTick - instance.stageData.startedTick >= stageTicks(stage)) this.beginStage(instance, instance.stageIndex + 1);
   return;
  }
  if (stage.type === "interact"){
   if(valley && stage.checkpoint==="clinic" && instance.stageData.collected && instance.stageData.reported)
    this.beginStage(instance,instance.stageIndex+1);
   return;
  }
  if (stage.type === "route") {
   if (this.tickRoute(instance, stage)) this.beginStage(instance, instance.stageIndex + 1);
   return;
  }
  if (stage.type === "disaster") {
   this.tickDisaster(instance, stage);
   if (system.currentTick - instance.stageData.startedTick >= stageTicks(stage)) this.beginStage(instance, instance.stageIndex + 1);
   return;
  }
  if (stage.type === "defend") {
   this.tickDefense(instance, stage);
   const elapsed = system.currentTick - instance.stageData.startedTick;
   const allWavesSpawned = (instance.stageData.spawnedWaves?.length || 0) >= (stage.waves || []).length;
   const enemies = this.enemies(instance);
   if (instance.stageData.barricade) this.strikeBarricade(instance, enemies);
   const remaining = enemies.length;
   if(valley) instance.stageData.devEnemies=remaining;
   if(valley && stage.gateStand){
    if(elapsed>=stageTicks(stage) && allWavesSpawned){
     // The shutter cutscene has its own inert crowd. Retire only this encounter, without kill drops.
     for(const enemy of enemies)try{enemy.remove();}catch{}
     instance.stageData.devEnemies=0;
     this.beginStage(instance, instance.stageIndex + 1);
    }
    return;
   }
   if (remaining === 0 && (!valley || elapsed >= stageTicks(stage)) && ((allWavesSpawned && instance.stageHadEnemies) || elapsed >= stageTicks(stage))) {
    this.beginStage(instance, instance.stageIndex + 1);
   }
   return;
  }

  const enemies = this.enemies(instance);
  if(valley) instance.stageData.devEnemies=enemies.length;
  if (enemies.length) {
   instance.stageHadEnemies = true;
   this.keepDungeonEnemiesGrouped(instance, stage, enemies, nearbyPlayers);
   return;
  }
  if (instance.stageHadEnemies) return this.beginStage(instance, instance.stageIndex + 1);
  if (system.currentTick < instance.waitUntil) return;
  this.finish(instance, false, "确认性生成没有产生任何敌人，请检查 Apocalypse Mobs 或副本刷怪坐标");
 }

 static keepDungeonEnemiesGrouped(instance, stage, enemies, nearbyPlayers) {
  const elapsed = system.currentTick - (instance.stageData?.startedTick || 0);
  if(instance.templateId===VALLEY_ID && stage.groups?.some(g=>g.mobKey?.startsWith("imperial_"))){
   recoverPatrol(instance,stage,enemies,nearbyPlayers[0],world.getDimension(instance.slot.dimension),system.currentTick);
   return;
  }
  if (elapsed < (instance.stageData.nextRegroup||0)) return;
  instance.stageData.nextRegroup=elapsed+30;
  const anchorPlayer = nearbyPlayers[0];
  const fallbackPoint = stage.groups?.[0]?.spawnPoint ? this.spawnPoint(instance, stage.groups[0].spawnPoint) : null;
  const targetAnchor = anchorPlayer?.location || fallbackPoint;
  if (!targetAnchor) return;
  const dim = world.getDimension(instance.slot.dimension);
  const highlight = enemies.length <= 5;
  let offset = 0;
  for (const enemy of enemies) {
   try {
    if (highlight) dim.spawnParticle("minecraft:totem_particle", { x: enemy.location.x, y: enemy.location.y + 2.1, z: enemy.location.z });
    if(instance.templateId==="convoy_escort" && enemy.hasTag("daily_convoy_raider") && valid(instance.cargoFocus) && distanceSquared(enemy.location,instance.cargoFocus.location)<40*40)continue;
    if (nearbyPlayers.every(member=>distanceSquared(enemy.location,member.location)>24*24)) {
     if(instance.templateId!==VALLEY_ID){
      const safe=patrolSpace(dim,{x:targetAnchor.x+4,y:targetAnchor.y,z:targetAnchor.z+3},offset++,new Set());
      if(safe)enemy.teleport(safe);
      continue;
     }
     const angle = (offset++ % 8) * Math.PI / 4;
     enemy.teleport({
      x: targetAnchor.x + Math.cos(angle) * 6,
      y: targetAnchor.y,
      z: targetAnchor.z + Math.sin(angle) * 6
     });
    }
   } catch {}
  }
 }

 static placeBarricade(instance, offset) {
  const dim = world.getDimension(instance.slot.dimension);
  const center = absolutePoint(instance.slot.origin, offset);
  const panels = [];
  for (const dx of [-1, 0, 1]) {
   const pos = { ...center, x: center.x + dx };
   const block = dim.getBlock(pos);
   if (!block?.isAir) continue;
   instance.remember?.(block);
   block.setType("minecraft:oak_fence");
   panels.push(pos);
  }
  if (panels.length) instance.stageData.barricade = { center, panels, hits: 0, nextHit: 0 };
 }

 static strikeBarricade(instance, enemies) {
  const barrier = instance.stageData.barricade;
  if (!barrier || system.currentTick < barrier.nextHit) return;
  const center = { x: barrier.center.x + 0.5, y: barrier.center.y, z: barrier.center.z + 0.5 };
  const heavy = enemies.find(e => e.typeId === "apoc:infected_heavy" && distanceSquared(e.location, center) <= 6.25);
  if (!heavy) { barrier.hits = 0; return; }
  const panels = barrier.panels.map(p => heavy.dimension.getBlock(p)).filter(b => b?.typeId === "minecraft:oak_fence");
  if (!panels.length) { delete instance.stageData.barricade; return; }
  if (heavy.getEffect("blindness") || heavy.getEffect("darkness") || (heavy.getEffect("slowness")?.amplifier ?? 0) >= 10) {
   barrier.hits = 0;
   return;
  }
  barrier.hits++;
  barrier.nextHit = system.currentTick + 20;
  try {
   const here = heavy.location;
   heavy.setRotation({ x: 0, y: -Math.atan2(center.x-here.x, center.z-here.z) * 180 / Math.PI });
  } catch {}
  try {
   heavy.playAnimation("animation.apoc.infected_skill.smash", { controller: "apoc_infected_skill", stopExpression: "query.all_animations_finished" });
  } catch {}
  if (barrier.hits === 1) this.sendStageMessages(instance, ["§6重型感染者正在砸北侧路障！"]);
  if (barrier.hits < 3) {
   heavy.addEffect("slowness", 22, { amplifier: 5, showParticles: false });
   return;
  }
  for (const block of panels) block.setType("minecraft:air");
  delete instance.stageData.barricade;
  this.sendStageMessages(instance, ["§c北侧路障被砸开了！"]);
 }

 static tickDefense(instance, stage) {
  const elapsed = system.currentTick - instance.stageData.startedTick;
  for (let index = 0; index < (stage.waves || []).length; index++) {
   if (instance.stageData.spawnedWaves.includes(index)) continue;
   const wave = stage.waves[index];
   if (elapsed < Number(wave.atTicks || 0)) continue;
   const count = this.spawnStageGroups(instance, wave, false);
   instance.stageData.spawnedWaves.push(index);
   instance.stageHadEnemies ||= count > 0;
   if(!stage.gateStand)this.sendStageMessages(instance, [`§c[副本] 新一波敌人抵达（${count}）`]);
   else instance.devAt=0;
  }
  if (stage.defensePoint && elapsed >= (instance.stageData.nextLeashCheck ?? 0)) {
   instance.stageData.nextLeashCheck = elapsed + 40;
   const anchor = this.spawnPoint(instance, stage.defensePoint);
   const leashRadiusSq = Number(stage.defenseLeashRadius || 30) ** 2;
   let offset = 0;
   for (const enemy of this.enemies(instance)) {
    if (distanceSquared(enemy.location, anchor) <= leashRadiusSq) continue;
    const angle = (offset++ % 8) * Math.PI / 4;
    try {
     enemy.teleport({
      x: anchor.x + Math.cos(angle) * 8,
      y: anchor.y,
      z: anchor.z + Math.sin(angle) * 8
     });
    } catch {}
   }
  }
  if (elapsed % 100 === 0) {
   const remain = Math.max(0, Math.ceil((stageTicks(stage) - elapsed) / 20));
   for (const id of instance.participantIds) {
    try { onlinePlayer(id)?.onScreenDisplay.setActionBar(`§c防守剩余 ${remain}s §8| §f敌人 ${this.enemies(instance).length}`); } catch {}
   }
  }
 }

 static tickRoute(instance, stage) {
  const route = Array.isArray(stage.route) ? stage.route : [];
  const index = Number(instance.stageData.routeIndex || 0);
  if (index >= route.length) return true;
  const checkpoint = this.checkpoint(instance, route[index]);
  if (!checkpoint) return true;
  const target = absolutePoint(instance.slot.origin, checkpoint.offset);
  this.tickRouteWaves(instance, stage, index);
  const radiusSq = Number(checkpoint.radius || 5) ** 2;
  const nearby = instance.participantIds.map(onlinePlayer).find(player => player && sameDimension(player.dimension.id, instance.slot.dimension) && distanceSquared(player.location, target) <= radiusSq);
  const support = this.entityById(instance, instance.stageData.supportId) ||
   (stage.escortEntity ? this.entityById(instance, instance.escortEntityId) : this.entityById(instance, instance.vehicleEntityId));

  let supportReady=true;
  if(stage.escortEntity){
   if(!support){
    if(system.currentTick>=(instance.stageData.retryDoctor||0)){
     instance.stageData.retryDoctor=system.currentTick+40;
     this.startRouteSupport(instance,stage);
    }
    return false;
   }
   const party=instance.participantIds.map(onlinePlayer).filter(p=>p&&sameDimension(p.dimension.id,instance.slot.dimension)&&!rescuePending(p));
   supportReady=advanceDoctor(instance,support,target,party,(fn,ticks)=>system.runTimeout(fn,ticks));
  }
  if (system.currentTick - Number(instance.stageData.lastActionBarTick || 0) >= 20) {
   instance.stageData.lastActionBarTick = system.currentTick;
   for (const id of instance.participantIds) {
    const player = onlinePlayer(id);
    if (!player) continue;
    const distance = Math.floor(Math.sqrt(distanceSquared(player.location, target)));
    if(stage.escortEntity && instance.stageData.doctorWaiting){
     try{player.onScreenDisplay.setActionBar("§e周医生正在等你 · 沿黄线靠近他  "+Math.ceil(Math.sqrt(distanceSquared(player.location,support.location)))+" 格");}catch{}
     continue;
    }
    try { player.onScreenDisplay.setActionBar(`§6路线 ${index + 1}/${route.length} §8| §f${checkpoint.name} §e${distance}m §8| §7${Math.floor(target.x)}, ${Math.floor(target.y)}, ${Math.floor(target.z)}`); } catch {}
   }
  }

  if (!nearby || !supportReady) return false;
  instance.stageData.routeIndex = index + 1;
  instance.respawnOffset = checkpoint.offset;
  for (const id of instance.participantIds) {
   instance.participantScores[id] = Number(instance.participantScores[id] || 0) + 1;
   onlinePlayer(id)?.sendMessage(`§a路线节点 ${index + 1}/${route.length}：${checkpoint.name}`);
  }
  return index + 1 >= route.length;
 }

 static tickRouteWaves(instance, stage, routeIndex) {
  for (let waveIndex = 0; waveIndex < (stage.routeWaves || []).length; waveIndex++) {
   const wave = stage.routeWaves[waveIndex];
   if (Number(wave.routeIndex || 0) !== routeIndex) continue;
   const key = `route:${routeIndex}:${waveIndex}`;
   if (instance.stageData.spawnedWaves.includes(key)) continue;
   const count = this.spawnStageGroups(instance, wave, false);
   instance.stageData.spawnedWaves.push(key);
   instance.stageHadEnemies ||= count > 0;
   const imperial = wave.groups?.every(group => group.mobKey === "imperial_soldier");
   this.sendStageMessages(instance, [imperial
    ? `§4[伏击] §c${count} 名帝国士兵正在拦截护送队，保持移动！`
    : `§4[尸潮] §c噪声引来了 ${count} 名感染者，保持移动，不必停下清场！`]);
  }
 }

 static tickDisaster(instance, stage) {
  if(instance.templateId===VALLEY_ID)return; // Participant-local thunder and cold are driven by the temperature system.
  if (system.currentTick < Number(instance.stageData.nextDisasterPulse || 0)) return;
  instance.stageData.nextDisasterPulse = system.currentTick + Math.max(40, 100 - Number(stage.difficulty || 0) * 12);
  const players = instance.participantIds.map(onlinePlayer).filter(player => player && !isWeeklyExcluded(player));
  if (!players.length) return;
  const player = players[Math.floor(Math.random() * players.length)];
  const angle = Math.random() * Math.PI * 2;
  const radius = Math.max(7, 15 - Number(stage.difficulty || 0) * 2);
  const location = { x: player.location.x + Math.cos(angle) * radius, y: player.location.y, z: player.location.z + Math.sin(angle) * radius };
  if (isWeeklyArea(player.dimension.id, location, 8)) return;
  try { player.dimension.spawnEntity("minecraft:lightning_bolt", location); } catch {}
  try { player.runCommand("playsound ambient.weather.thunder @s ~ ~ ~ 0.8 0.9"); } catch {}
  const elapsed = system.currentTick - instance.stageData.startedTick;
  const remain = Math.max(0, Math.ceil((stageTicks(stage) - elapsed) / 20));
  for (const viewer of players) {
   try { viewer.onScreenDisplay.setActionBar(`§d${stage.name} §8| §f避险 ${remain}s`); } catch {}
  }
 }

 static archiveTarget(player,block){return archiveTarget(this.playerInstance(player),block);}
 static inspectArchive(player,target,reply){return readArchive(this.playerInstance(player),player,target,reply);}
 static convertClinicSpawner(player,block){
  const i=this.playerInstance(player),d=i?.stageData,loc=d?.crateLocation;
  if(!loc||i.templateId!==VALLEY_ID||i.state!=="active"||i.ownerId!==player.id||
     !dungeonTemplate(i.templateId,i.storyHarbor)?.stages[i.stageIndex]?.spawnAsSpawner||
     !sameDimension(block.dimension.id,i.slot.dimension)||!sameDimension(player.dimension.id,i.slot.dimension)||
     distanceSquared(block.location,loc)!==0||distanceSquared(player.location,loc)>=64||rescuePending(player)||
     !["minecraft:mob_spawner","minecraft:monster_spawner"].includes(block.typeId))return;
  block.setPermutation(BlockPermutation.resolve("daily:loot_crate_common",{"daily:opened":false}));
  d.tip="② 奖励箱已出现，背包留出 4 格\n再右键或轻触一次，领取物资。";
  i.devAt=0;
  try{block.dimension.playSound("block.barrel.open",loc);}catch{}
  ValleyDebug.update(i,player,true);
 }
 static onBlockInteract(event) {
  const player = event?.player;
  const block = event?.block;
  const instance = player ? this.playerInstance(player) : null;
  const template = instance ? dungeonTemplate(instance.templateId,instance.storyHarbor) : null;
  const stage = template?.stages?.[instance.stageIndex];
  if(instance && instance.templateId!==VALLEY_ID && block && archiveTarget(instance,block))return readArchive(instance,player,block);
  if(instance?.templateId===VALLEY_ID && instance.state==="active" && stage?.explore && block && exploreBlock(instance,player,stage,block))return true;
  if(instance?.templateId===VALLEY_ID && instance.state==="active" && stage?.search && block && storyInspect(instance,player,stage,block))return true;
  if (instance?.templateId === VALLEY_ID && block?.typeId?.startsWith("daily:loot_crate_")) {
   const loc=instance.stageData?.crateLocation;
   if (instance.state==="active" && stage?.type==="interact" && loc &&
       sameDimension(block.dimension.id,instance.slot.dimension) && distanceSquared(block.location,loc)===0) {
    openStoryBox(instance,player,stage,block,()=>this.active.get(instance.instanceId)===instance &&
     instance.state==="active" && onlinePlayer(instance.ownerId)?.id===player.id && !rescuePending(player) &&
     instance.participantIds.includes(player.id) && sameDimension(player.dimension.id,instance.slot.dimension) &&
     distanceSquared(player.location,loc)<64,()=>this.beginStage(instance,instance.stageIndex+1));
   }
   return true;
  }
  if (!instance || !stage || stage.type !== "interact" || !block) return false;
  const target = instance.stageData?.crateLocation;
  if (!target || !sameDimension(block.dimension.id, instance.slot.dimension) || distanceSquared(block.location, target) > 4) return false;
  if (!String(block.typeId).startsWith("daily:loot_crate_")) return false;
  for (const id of instance.participantIds) instance.participantScores[id] = Number(instance.participantScores[id] || 0) + 1;
  this.sendStageMessages(instance, [
   stage.spawnAsSpawner
    ? "§a已完成刷怪笼→物资箱教学！在主世界和摸金都市看到刷怪笼，直接右键即可变为物资箱（普通箱可直接开，神话箱需要补给密钥）。"
    : "§a已完成物资箱教学。普通箱可直接开启，神话箱需要补给卡。"
  ]);
  system.runTimeout(() => {
   if (this.active.has(instance.instanceId) && instance.stageIndex === template.stages.indexOf(stage)) this.beginStage(instance, instance.stageIndex + 1);
  }, 2);
  return true;
 }

 static recordCombat(entity, player, damage = 1, killed = false) {
  if (!entity || !player) return false;
  for (const instance of this.active.values()) {
   try {
    if (!entity.hasTag(instance.tag) || !instance.participantIds.includes(player.id)) continue;
    if(instance.templateId!==VALLEY_ID){
     if(!entity.hasTag(DUNGEON_ENEMY_TAG))continue;
     const stats=(instance.archiveStats??={})[player.id]??={damage:0,kills:0};
     if(killed)stats.kills++;else stats.damage+=Number(damage)||0;
    }
    instance.stageHadEnemies = true;
    if (killed && instance.templateId===VALLEY_ID) instance.kills=(instance.kills||0)+1;
    const gain = Math.max(0.5, Math.min(3, Number(damage) || 1)) + (killed ? 3 : 0);
    instance.participantScores[player.id] = Number(instance.participantScores[player.id] || 0) + gain;
    return true;
   } catch {}
  }
  return false;
 }

 static decrementPlayerDeath(player) {
  const state = readPlayerState(player);
  const instance = state?.instanceId ? this.active.get(state.instanceId) : null;
  if (!instance || pvpLocked(player)) return false;
  // A rescued down is never counted. Do not refund an earlier, finalized death
  // or cancel a real-death respawn when a late drone notification arrives.
  const currentDeaths = instance.deaths[player.id] || 0;
  const template = dungeonTemplate(instance.templateId,instance.storyHarbor);
  player.sendMessage(`§a[副本火控协议] 无人机电除颤救助成功！本次倒地不计入副本死亡次数（当前死亡: ${currentDeaths}/${template?.maxDeathsPerPlayer || 3}）。`);
  return true;
 }

 static onPlayerDeath(player, token = deathToken(player)) {
  if (pvpLocked(player)) return false;
  const state = readPlayerState(player);
  const instance = state?.instanceId ? this.active.get(state.instanceId) : null;
  if (!instance || !instance.participantIds.includes(player.id) || instance.state !== "active") return false;
  // The explicit Life notification and entityDie describe the same transition.
  // Keep its receipt after respawn too, so a delayed duplicate cannot spend a life.
  if ((token && (state.lastDeathToken === token || state.deathReceipts?.includes(token))) || state.pendingRespawn) return false;
  const currentToken = deathToken(player);
  if (token && currentToken && currentToken !== token) return false;
  state.pendingRespawn = true;
  if (token) {
   state.lastDeathToken = token;
   state.deathReceipts = [...(Array.isArray(state.deathReceipts) ? state.deathReceipts : []), token].slice(-16);
  }
  if (!writePlayerState(player, state)) return false;
  instance.deaths[player.id] = Number(instance.deaths[player.id] || 0) + 1;
  return true;
 }

 static handlePlayerSpawn(player) {
  if (pvpLocked(player) || rescuePending(player)) return false;
  let state = readPlayerState(player);
  if (!state?.instanceId) {
   leaveArchive(player);
   if(player.hasTag("daily_valley_radio"))removeSchoolRadio(player);
   valleyWeather(player,null);
   try {player.removeTag("daily_valley_reserve");} catch {}
   if (player.hasTag("daily_valley_loan")) clearLoans(player);
   return false;
  }
  const instance = this.active.get(state.instanceId);
  const template = instance ? dungeonTemplate(instance.templateId,instance.storyHarbor) : null;
  if (!instance || !template || !instance.participantIds.includes(player.id) ||
      ["success", "failed"].includes(instance.state)) {
   this.returnPlayer(player, state, "服务器重启或副本已结束，已返回原位置。");
   return true;
  }
  if(instance.templateId===VALLEY_ID && instance.state==="active")player.addTag("daily_valley_reserve");
  else try {player.removeTag("daily_valley_reserve");} catch {}
  // Capture a true death even if entityDie could not write a dead player's data.
  // This is only a fallback: a saved pendingRespawn survives tag cleanup/rejoin.
  try {
   if (!state.pendingRespawn && (deathToken(player) || player.hasTag("apoc:true_death"))) {
    this.onPlayerDeath(player);
    state = readPlayerState(player);
   }
  } catch {}
  if(instance.templateId!==VALLEY_ID && instance.state==="active"){
   if(player.hasTag("daily_archive"))leaveArchive(player);
   instance.stageData?.members?.delete(player.id);
   if(!state?.pendingRespawn && !insideArena(player.location,instance.slot.origin,template.arenaBounds,6))this.teleportInto(player,instance);
  }
  if (!state?.pendingRespawn && instance.templateId===VALLEY_ID && instance.state==="active") {
   this.teleportInto(player,instance);
   const stage=template.stages[instance.stageIndex];
   if(stage?.scene) {instance.stageData.startedTick=system.currentTick;instance.stageData.line=0;}
   instance.locatorId="";
   if(stage?.operation){
    instance.stageData.menu=false;instance.stageData.slot=0;
    const o=instance.slot.origin;
    try{player.runCommand("scriptevent daily:school_point "+[o.x+60.5,o.y+1,o.z+43.5].join(" "));}catch{}
   }
   if(stage) valleySound("begin",instance,stage,player);
   if(stage) try { ValleyGuide.begin(instance,stage,player); } catch {}
  }
  if (!state?.pendingRespawn || this.respawnJobs.has(player.id)) return true;
  const job = { instanceId: instance.instanceId, attempts: 0 };
  this.respawnJobs.set(player.id, job);
  const finishJob = () => {
   if (this.respawnJobs.get(player.id) !== job) return;
   this.respawnJobs.delete(player.id);
   system.runTimeout(() => {
    if (this.active.get(instance.instanceId) === instance && instance.state === "active" &&
        ![...this.respawnJobs.values()].some(value => value.instanceId === instance.instanceId)) {
     this.removeTickingArea(instance.slot);
    }
   }, 40);
  };
  job.cancel = finishJob;
  const attempt = () => {
   if (this.respawnJobs.get(player.id) !== job) return;
   const currentPlayer = onlinePlayer(player.id);
   const current = currentPlayer ? readPlayerState(currentPlayer) : null;
   if (!currentPlayer || !valid(currentPlayer) || pvpLocked(currentPlayer) ||
       current?.instanceId !== instance.instanceId || !current.pendingRespawn ||
       this.active.get(instance.instanceId) !== instance || !instance.participantIds.includes(player.id) ||
       ["success", "failed"].includes(instance.state)) return finishJob();
   if (rescuePending(currentPlayer)) return finishJob();
   let alive = false;
   try { alive = currentPlayer.getComponent("minecraft:health")?.currentValue > 0; } catch {}
   if (alive && instance.state === "active") {
    if (Number(instance.deaths[player.id] || 0) > template.maxDeathsPerPlayer) {
     finishJob();
     this.removeParticipant(currentPlayer, instance, "复活次数已用尽。");
     return;
    }
    // A solo player's distant dungeon can unload during the death screen.
    if (job.attempts % 4 === 0) this.addTickingArea(instance.slot);
    if (this.teleportInto(currentPlayer, instance)) {
     current.pendingRespawn = false;
     if (writePlayerState(currentPlayer, current)) {
      if(instance.templateId===VALLEY_ID && template.stages[instance.stageIndex])valleySound("begin",instance,template.stages[instance.stageIndex],currentPlayer);
      finishJob();
      return;
     }
    }
   }
   if (++job.attempts < RESPAWN_ATTEMPTS) {
    system.runTimeout(attempt, RESPAWN_RETRY_TICKS);
   } else {
    finishJob();
    try { currentPlayer.sendMessage("§e[副本] 复活点暂时无法传送，待复活记录已保留。可重进世界重试，或输入 !dungeon 打开菜单退出。"); } catch {}
   }
  };
  system.runTimeout(attempt, 1);
  return true;
 }

 static exit(player) {
  const state = readPlayerState(player);
  const instance = state?.instanceId ? this.active.get(state.instanceId) : null;
  if (!state) return false;
  if (instance) this.removeParticipant(player, instance, "已主动退出副本，不结算通关奖励。");
  else this.returnPlayer(player, state, "已离开失效副本。");
  return true;
 }

 static removeParticipant(player, instance, message) {
  if (instance.templateId===VALLEY_ID) valleySound("stop",instance,null,player);
  if (instance.templateId===VALLEY_ID) try { ValleyGuide.stop(instance,player); } catch {}
  instance.participantIds = instance.participantIds.filter(id => id !== player.id);
  this.returnPlayer(player, readPlayerState(player), message);
  if (!instance.participantIds.length) this.finish(instance, false, "队伍已全部退出");
 }

 static returnPlayer(player, state, message = "", attempt=0) {
  this.respawnJobs.get(player.id)?.cancel();
  leaveArchive(player);
  if (pvpLocked(player)) return false;
  if(state?.templateId===VALLEY_ID){
   if(player.hasTag("daily_valley_radio"))removeSchoolRadio(player);
   valleyWeather(player,null);
   try{player.runCommand("scriptevent daily:valley_locator off");}catch{}
   clearLoans(player);
   if(!endValleyInventory(player,state.instanceId)){
    if(attempt===0)player.sendMessage("§e正在等待背包可用，完成回收后返回。");
    if(attempt<10)system.runTimeout(()=>{
     if(valid(player) && readPlayerState(player)?.instanceId===state.instanceId)this.returnPlayer(player,state,message,attempt+1);
    },10);
    return false;
   }
  }
  const target = state?.returnLocation;
  try {
   if (target) {
    const dimension = world.getDimension(target.dimension || "overworld");
    player.teleport({ x: target.x, y: target.y, z: target.z }, { dimension });
   } else {
    const spawn = world.getDefaultSpawnLocation();
    player.teleport(spawn, { dimension: world.getDimension("overworld") });
   }
  } catch {}
  writePlayerState(player, null);
  try { player.removeTag("daily_valley_reserve"); } catch {}
  if(state?.templateId && state.templateId!==VALLEY_ID)clearBill(player);
  try { player.removeTag("daily_in_dungeon"); } catch {}
  if(state?.templateId===VALLEY_ID && player.hasTag("hope_valley_clear")){
   try{player.runCommand("scriptevent hope:arrival valley");}catch(e){console.warn("[Valley] chapter handoff "+e);}
  }
  if (message) player.sendMessage(`§e[副本] ${message}`);
 }

 static finish(instance, success, reason = "") {
  if (!this.active.has(instance.instanceId)) return;
  const template = dungeonTemplate(instance.templateId,instance.storyHarbor);
  instance.state = success ? "success" : "failed";
  if(instance.templateId!==VALLEY_ID)clearArchiveStage(instance,instance.participantIds.map(onlinePlayer).filter(Boolean));
  if (instance.templateId === VALLEY_ID && instance.participantIds.length) {
   const player=onlinePlayer(instance.ownerId);
   valleySound("stop",instance,null,player);
   try { ValleyGuide.stop(instance,player); } catch {}
   if(player) {
    if(player.hasTag("daily_valley_radio"))removeSchoolRadio(player);
    clearLoans(player);
    if(success) finishValley(instance,player);
   }
  }
  for (const entity of this.entities(instance)) {
   try { entity.remove(); } catch {}
  }

  for (const id of [...instance.participantIds]) {
   const player = onlinePlayer(id);
   if (!player) continue;
   const score = Number(instance.participantScores[id] || 0);
   // Finalize tutorial inventory before granting permanent first-clear items.
   if(instance.templateId===VALLEY_ID && (pvpLocked(player) || !endValleyInventory(player,instance.instanceId))){
    this.returnPlayer(player,readPlayerState(player),"背包暂不可用，本次未发奖，首通资格保留。");
    continue;
   }
   if(instance.storyHarbor){
    const qualified=success&&score>=template.minimumContribution;
    const onMission=this.harborProgress(player)!==null;
    if(qualified&&onMission){
     player.addTag("hope_harbor_clear");
     player.setDynamicProperty("daily:harbor_story_checkpoint",undefined);
     try{player.runCommand("scriptevent sapi:quest first|harbor");}catch{}
     system.runTimeout(()=>{try{
      if(valid(player)){
       player.runCommand("scriptevent hope:district cleared");
       player.runCommand("scriptevent hope:field archive outpost_defense");
      }
     }catch{}},10);
    }
    this.returnPlayer(player,readPlayerState(player),!success?"灰港行动中断，可从检查点继续。":
     !onMission?"灰港行动结束，感谢支援。":qualified?"灰港防线完成，回去找许念。":
     "本次贡献 "+score.toFixed(1)+"/6，可从检查点继续。");
    continue;
   }
   if (success && score >= Number(template.minimumContribution || 0)) {
    const completed = template.oneTimeReward && this.hasCompleted(player, template.id);
    const uniqueId = template.oneTimeReward ? `dungeon-once:${template.id}:v1` : `dungeon:${instance.instanceId}:${id}`;
    const economyState = dungeonEconomyState(player);
    const firstClear = !economyState.lifetimeFirstClears?.[template.id];
    const multiplier = dungeonRewardMultiplier(Number(economyState.dailyRuns || 0));
    const receipt={};
    const granted = completed ? false : template.oneTimeReward
     ? RewardManager.grant(player, template.rewardId, uniqueId, `dungeon:${template.id}`)
     : RewardManager.grantDungeon(player, template.rewardId, uniqueId, template.rewardTier || "normal", firstClear, multiplier, receipt);
    if (granted && !template.oneTimeReward) {
     if(instance.convoySurvivors>0)RewardManager.giveOrQueue(player,{id:"minecraft:iron_ingot",amount:Math.min(3,instance.convoySurvivors),name:"护送补给"});
     const replaced=replaceExcess(player,receipt.coins,(p,entry)=>RewardManager.giveOrQueue(p,entry));
     if(replaced)player.sendMessage("§a[联盟补给] 已返还超出预算的弹药（"+replaced+" 类），背包放不下的可在待领奖励中领取。");
     archiveReport(instance,player,template,score,receipt);
     economyState.dailyRuns = Number(economyState.dailyRuns || 0) + 1;
     economyState.lifetimeFirstClears ||= {};
     economyState.lifetimeFirstClears[template.id] = true;
     saveDungeonEconomyState(player, economyState);
     if(template.id==="outpost_defense"){
      try{player.addTag("hope_harbor_clear");}catch{}
      system.runTimeout(()=>{try{
       if(valid(player))player.runCommand("scriptevent hope:district cleared");
      }catch{}},10);
     }
    }
    if (template.oneTimeReward && granted) {
     system.runTimeout(holdRewardCards(player),36);
     try { player.setDynamicProperty(template.completionKey, true); } catch {}
    } else if (template.oneTimeReward && completed) {
     player.sendMessage("§e曙光谷可以重玩。你已经领取过首通补给，本次不重复发奖。");
    }
    if(template.id==="outpost_defense" || template.id===VALLEY_ID){
     try{player.runCommand("scriptevent sapi:quest first|"+(template.id===VALLEY_ID?"valley":"harbor"));}catch{}
    }
    DailyQuestManager.onDungeonSuccess(player, template.id);
    try{player.runCommand("scriptevent hope:field archive "+template.id);}catch{}
    HopePostManager.record(player, "dungeons", 1);
    try { player.runCommand(`scriptevent story:dungeon_complete ${template.id}`); } catch {}
    try { player.runCommand("scriptevent sapi:bp_event dungeon_clear"); } catch {}
    player.sendMessage(`§a副本通关：${template.name}（贡献 ${score.toFixed(1)}）`);
   } else if (success) {
    player.sendMessage(`§e副本已通关，但贡献 ${score.toFixed(1)} 未达到 ${template.minimumContribution}，不发放完整奖励。`);
   }
   this.returnPlayer(player, readPlayerState(player), success ? "副本结算完成，已返回出发位置。" : `副本失败：${reason || "挑战失败"}`);
  }

  this.active.delete(instance.instanceId);
  this.resetSlot(instance);
 }

 static addTickingArea(slot) {
  try {
   const dimension = world.getDimension(slot.dimension);
   const name = `daily_${slot.id}`;
   const reuse=world.getDynamicProperty("daily:area_"+slot.id);
   world.setDynamicProperty("daily:area_"+slot.id,true);
   const size=dungeonTemplate(slot.templateId).arenaBounds.max;
   // Reuse our existing area during respawn instead of unloading/reloading it.
   try { if (reuse && dimension.runCommand(`tickingarea preload ${name} true`)?.successCount > 0) return true; } catch {}
   const result = dimension.runCommand(`tickingarea add ${slot.origin.x - 8} ${slot.origin.y} ${slot.origin.z - 8} ${slot.origin.x + size.x} ${slot.origin.y} ${slot.origin.z + size.z} ${name} true`);
   return result?.successCount > 0;
  } catch { return false; }
 }

 static removeTickingArea(slot) {
  try { world.setDynamicProperty("daily:area_"+slot.id,undefined); } catch {}
  try { world.getDimension(slot.dimension).runCommand(`tickingarea remove daily_${slot.id}`); } catch {}
 }

 static resetSlot(instance) {
  const slot=instance.slot;
  this.resettingSlots.add(slot.id);
  const release=()=>{
   this.removeTickingArea(slot);
   this.resettingSlots.delete(slot.id);
  };
  // Unloaded cells keep their receipt. Next admission retries before teleport.
  try{
   restoreRoom(slot,world.getDimension(slot.dimension),()=>this.resettingSlots.has(slot.id),release,release);
  }catch{release();}
 }
}
