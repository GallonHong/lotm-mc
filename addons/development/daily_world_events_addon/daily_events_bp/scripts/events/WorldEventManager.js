import {regions} from "../regionLevels.js";
import {occupied,notifyRegion} from "../regionActivity.js";
const seen=new Map(),lastTypes=new Map(),nextEncounter=new Map();
const nextDelay=()=>9600+Math.floor(Math.random()*8401);
const colors=["§b","§f","§a","§9","§d","§6","§c"];
function visit(p,pos,now){
 const prev=seen.get(p.id);
 if(prev && prev.x===Math.floor(pos.x) && prev.z===Math.floor(pos.z) && now-prev.checked<600)return prev;
 const zone=IntegrationBridge.resolveZone(p.dimension.id,pos);
 const changed=!prev||prev.zone.name!==zone.name||prev.zone.level!==zone.level;
 const reset=!prev || !zone.level || !prev.zone.level;
 const row={zone,x:Math.floor(pos.x),z:Math.floor(pos.z),checked:now,
  origin:reset?{x:pos.x,z:pos.z}:prev.origin,due:reset?now+nextDelay():prev.due};
 seen.set(p.id,row);
 if(changed && zone.level!=null){
  const n=zone.level;
  const line=n?regions[n].label+"  Lv."+n+"§r\n§7资源等级 "+colors[n]+"★".repeat(n)+"§8"+"☆".repeat(6-n):"安全区";
  try{p.onScreenDisplay.setTitle("~rw~region~§l"+colors[n]+zone.name+"§r\n§r"+colors[n]+line,{subtitle:"",fadeInDuration:4,stayDuration:44,fadeOutDuration:12});}catch{}
 }
 return row;
}
function wildCandidate(row,p,pos,now){
 if(!row.zone.level||now<row.due||now<(nextEncounter.get(row.zone.name)||0))return false;
 if((pos.x-row.origin.x)**2+(pos.z-row.origin.z)**2<64**2)return false;
 return !occupied(row.zone.name) && !p.hasTag?.("apoc:downed");
}
import { isWeeklyArea, isWeeklyExcluded } from "../weekly/isolation.js";
import { isPvpPlayer, isPvpArea, isPvpExcluded } from "../pvpIsolation.js";
import { world, system } from "@minecraft/server";
import { CONFIG } from "../config.js";
import { EVENT_TEMPLATES, chooseTemplate } from "./templates/eventTemplates.js";
import { EventNodeRegistry } from "./EventNodeRegistry.js";
import { onlinePlayers } from "../runtime/online.js";
import { IntegrationBridge } from "../integration/IntegrationBridge.js";
import { RewardManager } from "../rewards/RewardManager.js";
import { DailyQuestManager } from "../daily/DailyQuestManager.js";
import { DailyNewsManager } from "./DailyNewsManager.js";
import { HopePostManager } from "./HopePostManager.js";
import { assignMobArmor } from "../mobArmor.js";

function valid(entity) {
 try { return !!entity && (typeof entity.isValid==="function"?entity.isValid():entity.isValid===true); } catch { return false; }
}

function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }

function wavesFor(template, zoneType) {
 return zoneType === "outlaw" && template.outlawWaves ? template.outlawWaves : template.waves;
}

function defenseTicksFor(template, zoneType) {
 return zoneType === "outlaw" && template.outlawDefenseTicks ? template.outlawDefenseTicks : template.defenseTicks;
}

function waveTicksFor(template, zoneType) {
 return zoneType === "outlaw" && template.outlawWaveAtTicks ? template.outlawWaveAtTicks : template.waveAtTicks;
}

export class WorldEventManager {
 static active = new Map();
 static bosses = new Map();

 static initializeCleanup() {
  for (const dimensionId of ["overworld", "nether", "the_end"]) {
   try {
    for (const entity of world.getDimension(dimensionId).getEntities({ tags: ["daily_event_entity"] })) entity.remove();
   } catch {}
  }
 }

 static cleanupIfStale(entity) {
  try {
   if (!entity?.hasTag("daily_event_entity")) return false;
   const belongsToActive = [...this.active.values()].some(instance => entity.hasTag(instance.tag));
   if (!belongsToActive) { entity.remove(); return true; }
  } catch {}
  return false;
 }

 static start(node, templateId = null, triggeringPlayer = null, options = {}) {
  if ((triggeringPlayer && (isPvpExcluded(triggeringPlayer) || isWeeklyExcluded(triggeringPlayer))) ||
      isPvpArea(node?.dimension, node?.location, 80) || isWeeklyArea(node?.dimension, node?.location, 80)) return false;
  if (!node || this.active.has(node.id) || Number(node.cooldownUntil || 0) > Date.now()) return false;
  if ([...this.active.values()].some(value => value.dimension === node.dimension && distance(value.center, node.location) < 80)) return false;
  const zone = IntegrationBridge.resolveZone(node.dimension, node.location);
  const templateZone = zone.type === "severe" ? "outlaw" : zone.type;
  const area=zone.level ? zone.name : "";
  if(area && (occupied(area)||[...this.active.values()].some(a=>a.area===area)))return false;
  const recent=lastTypes.get(area)||[];
  const id = templateId && EVENT_TEMPLATES[templateId] ? templateId : chooseTemplate(node.allowedEvents, templateZone,zone.level,recent);
  const template = EVENT_TEMPLATES[id];
  if (!template || (zone.type === "safe" && template.allowSafeZone !== true) || (template.zones && !template.zones.includes(templateZone))) return false;
  let dimension;
  try { dimension = world.getDimension(node.dimension); } catch { return false; }
  const shortId = `${Date.now().toString(36)}${Math.floor(Math.random() * 999).toString(36)}`.slice(-12);
  const instance = {
   instanceId: `event_${shortId}`,
   templateId: id,
   nodeId: node.id, area,level:zone.level||0,wild:!!node.wild,
   state: options.waitForPlayers === true ? "announced" : "triggered",
   tag: `daily_ev_${shortId}`,
   dimension: node.dimension,
   center: { ...node.location },
   zoneType: templateZone,
   severe: zone.type === "severe",
   zoneName: zone.name,
   startTick: system.currentTick,
   lastPlayerTick: system.currentTick,
   waveIndex: 0,
   spawnedWaves: 0,
   pendingMobs: new Map(),
   waveCombat: false,
   waveRetries: 0,
   waitUntil: system.currentTick + 40,
   participantScores: {},
   disqualifiedPlayerIds: [],
   specialEntityId: null,
   triggerPlayerId: triggeringPlayer?.id || null,
   newsPresetId: options.newsPresetId || null,
   locationName: String(options.locationName || node.name || zone.name || "事件区域"),
   newsPublished: false,
   arrivalDeadlineTick: system.currentTick + Number(CONFIG.newsArrivalGraceTicks || 2400)
  };
  this.active.set(node.id, instance);
  if(area){
   notifyRegion(area,options.deadline ? 12400 : CONFIG.eventTimeoutTicks+400);
   if(!templateId)lastTypes.set(area,[...recent.slice(-1),id]);
  }
  this.wake?.();
  if (options.deadline) {
   instance.deadline = options.deadline;
   instance.timeout = system.runTimeout(() => this.finish(instance,false,"十分钟行动窗口已结束"), Math.max(1,Math.ceil((instance.deadline-Date.now())/50)));
  }
  if (instance.state === "announced") {
   DailyNewsManager.publishEventStart(instance, template);
   instance.newsPublished = true;
   return instance;
  }
  const started=this.activate(instance, template);
  if(!started){this.active.delete(node.id);notifyRegion(area,0);}
  return started;
 }

 static activate(instance, template) {
  let dimension;
  try { dimension = world.getDimension(instance.dimension); }
  catch { return false; }
  instance.state = "triggered";
  instance.startTick = system.currentTick;
  instance.lastPlayerTick = system.currentTick;
  if (template.mode === "rescue") this.spawnSpecial(instance, "daily:survivor", "§a受困幸存者");
  if (template.mode === "defense") this.spawnSpecial(instance, template.objectiveEntityId || "daily:convoy_marker", template.objectiveName || "§6坠毁运输车");
  if (template.mode === "boss") {
   const boss = this.spawnSpecial(instance, template.bossEntityId, template.bossName || `§4${template.name}`, true);
   if (boss) this.bosses.set(boss.id,instance);
   if (!boss) {
    if (instance.newsPublished) this.finish(instance, false, "目标实体生成失败");
    else this.active.delete(instance.nodeId);
    return false;
   }
  }
  if (template.mode !== "defense" && template.mode !== "boss") this.spawnWave(instance, wavesFor(template, instance.zoneType)[0]);
  instance.state = "active";
  if (!instance.newsPublished) {
   DailyNewsManager.publishEventStart(instance, template);
   instance.newsPublished = true;
  }
  for (const player of dimension.getPlayers({ location: instance.center, maxDistance: 80 }).filter(player => !isPvpExcluded(player) && !isWeeklyExcluded(player))) {
   const zoneLabel = instance.level ? regions[instance.level].label+" Lv."+instance.level : instance.severe ? "§4重度感染区" : instance.zoneType === "outlaw" ? "§4非法制区·高危" : instance.zoneType === "safe" ? "§a安全区·入侵事件" : "§e法制区·常规";
   player.sendMessage(`§4[动态事件] ${template.name} 已开始！§7（${zoneLabel}§7）`);
   try { player.onScreenDisplay.setTitle(`§4${template.name}`, { subtitle: `${zoneLabel} §7| §e参与战斗可获得个人奖励`, fadeInDuration: 5, stayDuration: 50, fadeOutDuration: 10 }); } catch {}
  }
  return instance;
 }

 static spawnSpecial(instance, typeId, nameTag, isBoss = false) {
  if (isWeeklyArea(instance.dimension, instance.center)) return null;
  try {
   const entity = world.getDimension(instance.dimension).spawnEntity(typeId, instance.center);
   entity.nameTag = nameTag;
   entity.addTag(instance.tag);
   entity.addTag("daily_event_entity");
   entity.addTag("daily_event_special");
   if (instance.zoneType === "safe") entity.addTag("daily_allow_safe_zone");
   const profile = EVENT_TEMPLATES[instance.templateId];
   if (isBoss && instance.deadline && profile.newsArmor) {
    entity.triggerEvent("daily:news_boss");
    for (const tag of entity.getTags()) if (tag.startsWith("apoc:armor:") || tag.startsWith("apoc:armor_source:")) entity.removeTag(tag);
    entity.addTag("apoc:armor:" + profile.newsArmor);
    entity.addTag("apoc:armor_source:news");
   } else if (isBoss) {
    // World-event bosses use the existing event zone, never a dungeon's cap.
    const maximum = instance.severe ? 30 : instance.zoneType === "outlaw" ? 20 : 10;
    assignMobArmor(entity, instance.zoneType === "outlaw" ? "event_outlaw" : "event_law", maximum);
   }
   instance.specialEntityId = entity.id;
   return entity;
  } catch (error) { console.warn(`[DailyEvents] 特殊实体生成失败: ${error}`); return null; }
 }

 static spawnWave(instance, wave) {
  const dimension = world.getDimension(instance.dimension);
  let spawned = 0;
  for (const group of wave || []) {
   if (spawned >= CONFIG.eventMaxEntities) break;
   const level=instance.deadline?0:instance.level;
   const factor=[1,.55,.8,.8,1,1.05,1.12][level]||1;
   const count=Math.min(Math.max(1,Math.round(Number(group.count||1)*factor)),CONFIG.eventMaxEntities-spawned);
   const key=level===1&&!["basic","runner"].includes(group.mobKey)?"runner":group.mobKey;
   spawned += instance.zoneType === "safe"
    ? IntegrationBridge.spawnSafeZoneEventMobs(dimension, instance.center, group.mobKey, count, [instance.tag], 7, 16, instance.pendingMobs)
    : IntegrationBridge.spawnEventMobs(dimension, instance.center, key, count, [instance.tag], 7, 16, instance.pendingMobs);
  }
  if (!spawned) {
   instance.waitUntil = system.currentTick + 40;
   if (++instance.waveRetries >= 3) this.finish(instance,false,"附近没有可用的敌人生成位置");
   return false;
  }
  instance.waveRetries = 0;
  instance.spawnedWaves++;
  instance.waitUntil = system.currentTick + 40;
  for (const player of dimension.getPlayers({ location: instance.center, maxDistance: 60 }).filter(player => !isPvpExcluded(player) && !isWeeklyExcluded(player))) {
   player.sendMessage(`§c[事件] 第 ${instance.spawnedWaves} 波来袭，实际出现 ${spawned} 名敌人。`);
  }
  return true;
 }

 // Unloaded or removed entities never count as kills. Reattach by ID on chunk reload.
 static onWaveDeath(entity) {
  for (const instance of this.active.values()) {
   if (instance.pendingMobs.delete(entity.id)) return;
  }
 }

 static waveCleared(instance) {
  let missing = false;
  for (const [id,mob] of instance.pendingMobs) {
   if (valid(mob)) continue;
   try {
    const restored = world.getEntity(id);
    if (valid(restored) && restored.hasTag(instance.tag)) {
     instance.pendingMobs.set(id,restored);
     continue;
    }
   } catch {}
   missing = true;
  }
  if (missing) {
   instance.missingSince ??= system.currentTick;
   if (system.currentTick - instance.missingSince >= 200) this.finish(instance,false,"事件敌人失联，未确认击败");
   return false;
  }
  instance.missingSince = undefined;
  if (instance.pendingMobs.size || !instance.spawnedWaves) return false;
  if (!instance.waveCombat) {
   this.finish(instance,false,"本轮没有玩家参与战斗");
   return false;
  }
  return true;
 }

 static getEntities(instance, special = false) {
  try {
   return world.getDimension(instance.dimension).getEntities({ tags: [instance.tag] }).filter(entity => special ? entity.hasTag("daily_event_special") : !entity.hasTag("daily_event_special"));
  } catch { return []; }
 }

 static getSpecial(instance) {
  if(!instance.specialEntityId)return null;
  try{
   const e=world.getEntity(instance.specialEntityId);
   if(e&&e.hasTag(instance.tag)&&e.hasTag("daily_event_special")&&
      e.dimension.id===world.getDimension(instance.dimension).id)return e;
  }catch{}
  return null;
 }

 static tick() {
  for (const instance of [...this.active.values()]) this.tickInstance(instance);
 }

 static tickInstance(instance) {
  const template = EVENT_TEMPLATES[instance.templateId];
  if (!template) return this.finish(instance, false, "模板不存在");
  let dimension;
  try { dimension = world.getDimension(instance.dimension); } catch { return this.finish(instance, false, "维度不可用"); }
  if (instance.deadline && instance.state === "active" && template.mode === "boss") return;
  const nearby = dimension.getPlayers({ location: instance.center, maxDistance: CONFIG.eventJoinRadius }).filter(player => !isPvpExcluded(player) && !isWeeklyExcluded(player));
  if (instance.state === "announced") {
   if (nearby.length) this.activate(instance, template);
   else if (!instance.deadline && system.currentTick >= Number(instance.arrivalDeadlineTick || 0)) this.finish(instance, false, "限时内无人抵达");
   return;
  }
  if (!instance.deadline && system.currentTick - instance.startTick > CONFIG.eventTimeoutTicks) return this.finish(instance, false, "事件超时");
  if (nearby.length) instance.lastPlayerTick = system.currentTick;
  else if (!instance.deadline && system.currentTick - instance.lastPlayerTick > 600) return this.finish(instance, false, "参与者已离开区域");

  if (template.mode === "boss" || !nearby.length) return;

  if (template.mode === "defense") {
   const waves = wavesFor(template, instance.zoneType);
   const waveTicks = waveTicksFor(template, instance.zoneType);
   const defenseTicks = defenseTicksFor(template, instance.zoneType);
   for (const player of nearby) {
    if (instance.disqualifiedPlayerIds.includes(player.id)) continue;
    instance.participantScores[player.id] = Number(instance.participantScores[player.id] || 0) + 0.25;
   }
   for (let index = instance.spawnedWaves; index < waves.length; index++) {
    if (system.currentTick - instance.startTick < waveTicks[index] ||
        (instance.waveRetries && system.currentTick < instance.waitUntil)) break;
    if (!this.spawnWave(instance, waves[index])) return;
   }
   const elapsed = system.currentTick - instance.startTick;
   if (elapsed >= defenseTicks && instance.spawnedWaves === waves.length) {
    if (this.waveCleared(instance)) return this.finish(instance,true);
    if (instance.state !== "active") return;
   }
   if (elapsed >= (instance.nextDefenseNotice ?? 100)) {
    instance.nextDefenseNotice = elapsed + 100;
    const seconds = Math.max(0, Math.ceil((defenseTicks - elapsed) / 20));
    for (const player of nearby) player.sendMessage(`§6[运输车防守] 剩余 ${seconds} 秒。`);
   }
   return;
  }

  let living;
  if (template.mode === "rescue") {
   const survivor = this.getSpecial(instance);
   if (!valid(survivor)) return this.finish(instance, false, "幸存者死亡");
   living=this.getEntities(instance);
   for (const mob of living) {
    if (distance(mob.location, survivor.location) <= 3.2) {
     try { survivor.applyDamage(1); } catch {}
    }
   }
  }



  if (system.currentTick < instance.waitUntil) return;
  if (!instance.waveRetries && !this.waveCleared(instance)) return;
  const waves = wavesFor(template, instance.zoneType);
  if (instance.spawnedWaves < waves.length) {
   instance.waveCombat = false;
   this.spawnWave(instance, waves[instance.spawnedWaves]);
   return;
  }
  this.finish(instance, true);
 }

 static recordCombat(entity, player, damage = 1, killed = false) {
  if (isPvpExcluded(player) || isWeeklyExcluded(player)) return;
  if (!entity || !player) return false;
  for (const instance of this.active.values()) {
   try {
    if (!entity.hasTag(instance.tag) || distance(player.location, instance.center) > CONFIG.eventJoinRadius) continue;
    if (instance.disqualifiedPlayerIds.includes(player.id)) return false;
    if (instance.pendingMobs.has(entity.id)) instance.waveCombat = true;
    else if (entity.id !== instance.specialEntityId || EVENT_TEMPLATES[instance.templateId]?.mode !== "boss") continue;
    instance.participantScores[player.id] = Number(instance.participantScores[player.id] || 0) + Math.max(0.5, Math.min(3, Number(damage) || 1)) + (killed ? 3 : 0);
    return true;
   } catch {}
  }
  return false;
 }

 static onPlayerDeath(player) {
  if (isPvpExcluded(player) || isWeeklyExcluded(player)) return;
  if (!player) return false;
  let disqualified = false;
  for (const instance of this.active.values()) {
   try {
    if (player.dimension.id !== instance.dimension) continue;
    if (distance(player.location, instance.center) > CONFIG.eventJoinRadius) continue;
    const participated = Number(instance.participantScores[player.id] || 0) > 0 || instance.triggerPlayerId === player.id;
    if (!participated || instance.disqualifiedPlayerIds.includes(player.id)) continue;
    instance.disqualifiedPlayerIds.push(player.id);
    disqualified = true;
   } catch {}
  }
  if (disqualified) {
   try { player.sendMessage("§c[动态事件] 你已阵亡，本次事件的奖励与日常进度资格已失效。"); } catch {}
  }
  return disqualified;
 }

 static onBossDeath(entity) {
  const instance = this.bosses.get(entity.id);
  if (instance) this.finish(instance,true);
 }

 static finish(instance, success, reason = "") {
  if (this.active.get(instance.nodeId) !== instance) return;
  this.active.delete(instance.nodeId);
  instance.pendingMobs.clear();
  notifyRegion(instance.area,0);
  this.bosses.delete(instance.specialEntityId);
  if (instance.timeout !== undefined) system.clearRun(instance.timeout);
  if (success && instance.deadline && Date.now() >= instance.deadline) {
   success = false;
   reason = "十分钟行动窗口已结束";
  }
  const template = EVENT_TEMPLATES[instance.templateId];
  const dimension = world.getDimension(instance.dimension);
  instance.state = success ? "success" : "failed";
  let remaining=[];
  try{remaining=dimension.getEntities({tags:[instance.tag]});}catch{}
  for (const entity of remaining) {
   try { entity.remove(); } catch {}
  }
  if (success) {
   for (const player of world.getAllPlayers()) {
    const score = Number(instance.participantScores[player.id] || 0);
    if (score < CONFIG.participantMinScore) continue;
    if (instance.disqualifiedPlayerIds.includes(player.id)) {
     player.sendMessage(`§c动态事件已完成，但你在「${template.name}」中阵亡，未获得奖励与日常进度。`);
     continue;
    }
    const rewardId = instance.deadline && template.newsRewardId ? template.newsRewardId : instance.zoneType === "outlaw" && template.outlawRewardId ? template.outlawRewardId : template.rewardId;
    RewardManager.grant(player, rewardId, `event:${instance.instanceId}:${player.id}`, `world_event:${instance.templateId}:${instance.zoneType}`,instance.deadline?0:instance.level);
    DailyQuestManager.onWorldEventSuccess(player, instance.templateId);
    HopePostManager.record(player, "events", 1);
    player.sendMessage(`§a动态事件完成：${template.name}（参与分 ${score.toFixed(1)}）`);
   }
   try { dimension.spawnParticle("minecraft:totem_particle", instance.center); } catch {}
  }
  if(!success)for (const player of dimension.getPlayers({ location: instance.center, maxDistance: 80 })) {
   if(!isPvpExcluded(player)&&!isWeeklyExcluded(player))player.sendMessage(`§c动态事件失败：${template?.name || instance.templateId}${reason ? `（${reason}）` : ""}`);
  }
  DailyNewsManager.publishEventResult(instance, template, success, reason);
  if (!instance.deadline && !instance.wild) EventNodeRegistry.setCooldown(instance.nodeId);
 }

 static scanNodes() {
  const nodes = EventNodeRegistry.getNodes();
  const tick=system.currentTick, present=new Set();
  let candidate=null,choices=0;
  const byDimension=new Map(),now=Date.now();
  for(const p of onlinePlayers()){
   if(!valid(p)||isPvpExcluded(p)||isWeeklyExcluded(p)||String(p.getGameMode?.()).toLowerCase().includes("spectator"))continue;
   if(p.hasTag?.("daily_in_dungeon")||isPvpArea(p.dimension.id,p.location,80)||isWeeklyArea(p.dimension.id,p.location,80))continue;
   const key=p.dimension.id.replace("minecraft:","");
   if(key==="overworld"){
    const pos=p.location;
    present.add(p.id);
    const row=visit(p,pos,tick);
    if(wildCandidate(row,p,pos,tick)){ choices++; if(Math.random()<1/choices)candidate={row,p,pos}; }
   }
   if(!nodes.length)continue;
   if(!byDimension.has(key))byDimension.set(key,[]);
   byDimension.get(key).push({player:p,location:p.location});
  }
  for(const id of seen.keys())if(!present.has(id))seen.delete(id);
  for (const node of nodes) {
   if (this.active.has(node.id) || Number(node.cooldownUntil || 0) > now) continue;
   const rows=byDimension.get(String(node.dimension).replace("minecraft:",""));
   const radius=Number(node.triggerRadius||35);
   const match=rows?.find(row=>distance(row.location,node.location)<=radius);
   if(match)this.start(node,null,match.player);
  }
  // Only one ground check per scan, and only for an eligible travelling player.
  if(candidate && this.active.size<4){
   const {p,row,pos}=candidate;
   row.due=tick+1200;
   if([...this.active.values()].some(a=>a.area===row.zone.name))return;
   const angle=Math.random()*Math.PI*2;
   const location=EventNodeRegistry.resolveGround(p.dimension.id,{x:pos.x+22*Math.cos(angle),y:pos.y,z:pos.z+22*Math.sin(angle)});
   if(!location)return;
   const zone=IntegrationBridge.resolveZone(p.dimension.id,location);
   if(zone.name!==row.zone.name||zone.level!==row.zone.level)return;
   const node={id:"wild_"+tick,name:zone.name,location,dimension:p.dimension.id,wild:true};
   if(this.start(node,null,p)){
    row.origin={x:pos.x,z:pos.z};
    row.due=tick+nextDelay();
    nextEncounter.set(zone.name,row.due);
   }
  }
 }

 static stopNear(player) {
  const instance = [...this.active.values()].filter(value => value.dimension === player.dimension.id)
   .sort((a, b) => distance(a.center, player.location) - distance(b.center, player.location))[0];
  if (!instance || distance(instance.center, player.location) > 100) return false;
  this.finish(instance, false, "管理员终止");
  return true;
 }

 static list() {
  return [...this.active.values()].map(instance => ({
   ...instance,
   participantScores: { ...instance.participantScores },
   disqualifiedPlayerIds: [...instance.disqualifiedPlayerIds]
  }));
 }
}
