import { isPvpPlayer, isPvpArea } from "../pvpIsolation.js";
import { system } from "@minecraft/server";
import { playerNamed } from "../runtime/online.js";
import { ActionFormData, MessageFormData } from "@minecraft/server-ui";
import { DungeonManager } from "../dungeons/DungeonManager.js";
import { dungeonTemplate, DUNGEON_TEMPLATES, DUNGEON_SLOTS } from "../dungeons/dungeonTemplates.js";

import { REWARD_REGISTRY } from "../rewards/rewards.js";

// Stable story order, independent of payout changes. Future missions remain reachable.
const STORY = ["newcomer_valley","outpost_defense","abandoned_clinic","convoy_escort","storm_rescue",
 "fogbound_hospital","redhorn_industrial","drowned_pumpstation","siren_blackout","mutation_gauntlet"];
const posters = Object.values(DUNGEON_TEMPLATES).sort((a,b) =>
 (STORY.includes(a.id)?STORY.indexOf(a.id):999) - (STORY.includes(b.id)?STORY.indexOf(b.id):999));
const poster = id => STORY.includes(id) ? "textures/ui/apocalypse/field/"+id : "textures/ui/apocalypse/dungeon";

function isUserBusy(value) {
 const reason = String(value?.cancelationReason || value?.cancellationReason || value?.message || value || "").toLowerCase();
 return reason.includes("userbusy") || reason.includes("user busy");
}

function show(player, form, callback, attempt = 0) {
 if (isPvpPlayer(player)) return;
 system.runTimeout(() => form.show(player).then(result => {
  if (isPvpPlayer(player)) return;
  if (!result.canceled) return callback(result);
  if (isUserBusy(result) && attempt < 8) return show(player, form, callback, attempt + 1);
 }).catch(error => {
  if (isUserBusy(error) && attempt < 8) return show(player, form, callback, attempt + 1);
  try { player.sendMessage(`§c副本菜单打开失败：${error}`); } catch {}
 }), attempt === 0 ? 3 : 5);
}

function showDecision(player, form, callback, attempt = 0) {
 system.runTimeout(() => form.show(player).then(result => {
  if (isPvpPlayer(player)) return;
  if (isUserBusy(result) && attempt < 8) return showDecision(player, form, callback, attempt + 1);
  callback(result);
 }).catch(error => {
  if (isUserBusy(error) && attempt < 8) return showDecision(player, form, callback, attempt + 1);
  callback({ canceled: true, selection: 1 });
 }), attempt === 0 ? 3 : 5);
}

function onlineByName(name) {
 return playerNamed(name) || null;
}

function alive(player) {
 try {
  const health = player.getComponent("minecraft:health") || player.getComponent("health");
  return !health || Number(health.currentValue) > 0;
 } catch { return true; }
}

export class DungeonMenu {
 static readySessions = new Map();

 static open(player, onBack = null, page = 0) {
  return this.showBoard(player,null,onBack,page,false);
 }

 static showBoard(player,names,onBack,page,joining){
  if(isPvpPlayer(player))return;
  const own=DungeonManager.playerInstance(player);
  if(own)return this.openCurrent(player,own,onBack);
  const active=DungeonManager.list();
  const teams=names?[]:active.filter(i=>{
   const t=DUNGEON_TEMPLATES[i.templateId];
   return t && !i.storyHarbor && i.participants.length<t.maxPlayers;
  });
  const list=joining?teams:names?posters.filter(t=>t.maxPlayers>=names.length):posters;
  const pages=Math.max(1,Math.ceil(list.length/5));
  page=Math.max(0,Math.min(page,pages-1));
  const slots=list.slice(page*5,page*5+5);
  const mode=joining?"可加入的队伍":names?"组队 "+names.length+" 人 · 全员确认":"单人行动 · 运行中 "+active.length;
  const form=new ActionFormData().title("§l§6副本大厅")
   .body("§f"+mode+"    §e"+(page+1)+" / "+pages);
  for(let i=0;i<5;i++){
   const slot=slots[i];
   if(!slot){
    form.button(i===0&&joining?"§7暂无队伍":"§8—","textures/ui/apocalypse/scrim");
    continue;
   }
   const t=joining?DUNGEON_TEMPLATES[slot.templateId]:slot;
   const [place,story]=t.name.split("·");
   const info=joining?("§a"+slot.ownerName.slice(0,8)+"\n§f"+slot.participants.length+"/"+t.maxPlayers+" 人"):
    ("§7"+(story||"")+"\n§e"+t.difficulty+"  §f"+t.recommendedPlayers.split(" · ")[0].replaceAll(" ",""));
   const note=t.oneTimeReward&&!joining?(DungeonManager.hasCompleted(player,t.id)?"§7已首通":"§a首通奖励"):"§7"+Math.floor(t.timeoutTicks/1200)+" 分钟";
   form.button("§l§f"+place+"§r\n"+info+"\n"+note,poster(t.id));
  }
  form.button(page?"§e上一页":"§7首页");
  form.button(names?"§b查看队员":joining?"§b全部副本":"§b加入队伍 "+teams.length);
  form.button(page+1<pages?"§e下一页":"§7末页");
  form.button(onBack?"§f返回":"§f关闭");
  const reopen=()=>this.showBoard(player,names,onBack,page,joining);
  show(player,form,res=>{
   const n=res.selection;
   if(n===8)return onBack?.();
   if(n===5||n===7)return this.showBoard(player,names,onBack,page+(n===5?-1:1),joining);
   if(n===6){
    if(!names)return this.showBoard(player,null,onBack,0,!joining);
    player.sendMessage("§b行动小队  §f"+names.join("、")+"§7 · 选择副本后全员须在 30 秒内确认。");
    return reopen();
   }
   const slot=slots[n];
   if(!slot)return reopen();
   if(joining){
    if(DungeonManager.join(player,slot.instanceId))return player.sendMessage("§a已加入副本。");
    player.sendMessage("§c加入失败，队伍已满、超过加入时间或状态已变化。");
    return reopen();
   }
   if(names)return this.confirmTeamStart(player,slot,names,onBack,page);
   this.confirmStart(player,slot,onBack,page);
  });
 }

 static confirmStart(player, template, onBack, page = 0) {
  const reward = REWARD_REGISTRY[template.rewardId];
  const rewardText = template.storyHarbor
   ? "个人贡献满 6 后推进主线。码头和决战前会存档，失败可续关。普通档案的首通奖励仍保留。"
   : template.oneTimeReward
   ? (DungeonManager.hasCompleted(player, template.id) ? "首次奖励已领取，本次可重玩但不重复发奖" : "首次通关 2000 金币、神话补给密钥、陆远的墨镜、蜂鸟-I、越野摩托车、衣物和接力者蓝图")
   : `贡献达标后每人首通 ${reward.firstCoins} 金币，重玩基础 ${reward.coins} 金币。每日第 3–4 次按 75%，第 5 次起按 50%，最低 1200 金币。\n§a通关补给  §7按军火商整组售价，返还背包弹药消耗中超过本次金币 60% 的部分。`;
  const form = new MessageFormData().title(`§l${template.name}`)
   .body(`§7${template.description}\n\n§f难度  §e${template.difficulty}   §f推荐  §e${template.recommendedPlayers}\n§f阶段  §e${template.stages.length}   §f复活  §e每人 ${template.maxDeathsPerPlayer} 次\n§f限时  §e${Math.floor(template.timeoutTicks / 1200)} 分钟\n\n§f奖励  §e${rewardText}`)
   .button1("§a进入副本")
   .button2("§8返回");
  show(player, form, result => {
   if (result.selection !== 0) return this.open(player, onBack, page);
   const started = DungeonManager.start(player, template.id, !!template.storyHarbor);
   if (!started?.instanceId) player.sendMessage("§e暂时无法进入，请检查队伍和场地状态。");
  });
 }

 static openTeam(player, rawPayload, onBack = null, page = 0) {
  if (isPvpPlayer(player)) return;
  let payload = null;
  try { payload = typeof rawPayload === "string" ? JSON.parse(rawPayload) : rawPayload; } catch {}
  const names = [...new Set((payload?.members || []).map(String).filter(Boolean))].slice(0, 4);
  if (!names.some(name => name.toLowerCase() === player.name.toLowerCase())) names.unshift(player.name);
  if (names.length < 2) return this.open(player, onBack);
  const own = DungeonManager.playerInstance(player);
  if (own) return this.openCurrent(player, own, onBack);
  if(payload?.district==="outpost_defense" && payload.leader===player.name){
   const at=player.location;
   if(!player.hasTag("hope_harbor_intro")||player.dimension.id!=="minecraft:overworld"||
      Math.hypot(at.x-2366.5,at.y-29,at.z-1239.5)>8)return player.sendMessage("§e请由正在调查灰港的队长在档案终端发起。");
   return this.confirmTeamStart(player,dungeonTemplate(payload.district,true),names,onBack,page);
  }
  return this.showBoard(player,names,onBack,page,false);
 }

 static confirmTeamStart(leader, template, names, onBack, page = 0) {
  const form = new MessageFormData().title(`§l${template.name} · 队伍准备`)
   .body(`§e队伍人数：§e${names.length}/${template.maxPlayers}\n§e难度：§e${template.difficulty}\n§e推荐：§e${template.recommendedPlayers}\n§e限时：§e${Math.floor(template.timeoutTicks / 1200)} 分钟\n\n${template.storyHarbor?"§e个人贡献满 6 推进主线，普通档案奖励保留。全队从共同进度出发。":"§8全员确认后出发。"}`)
   .button1("§a发起全队准备").button2("§8返回");
  show(leader, form, result => {
   if (result.selection === 0) this.beginTeamReady(leader, template, names, onBack);
   else this.openTeam(leader, { members: names }, onBack, page);
  });
 }

 static beginTeamReady(leader, template, names, onBack) {
  const players = names.map(onlineByName);
  const offline = names.filter((_, index) => !players[index]);
  if (offline.length) {
   leader.sendMessage(`§c[队伍副本] 以下队员已经离线：${offline.join("、")}`);
   return this.openTeam(leader, { members: names }, onBack);
  }
  if (players.length > Number(template.maxPlayers || 4)) {
   leader.sendMessage(`§c[队伍副本] ${template.name} 最多允许 ${template.maxPlayers} 人。`);
   return this.openTeam(leader, { members: names }, onBack);
  }
  const busy = players.filter(player => DungeonManager.playerInstance(player));
  const dead = players.filter(player => !alive(player));
  if (busy.length || dead.length) {
   leader.sendMessage(`§c[队伍副本] 进入检查失败。副本中：${busy.map(value => value.name).join("、") || "无"}；死亡状态：${dead.map(value => value.name).join("、") || "无"}。`);
   return this.openTeam(leader, { members: names }, onBack);
  }

  const id = `ready_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const session = { id, active: true, leader, template, names, players, ready: new Set([leader.name.toLowerCase()]), onBack };
  this.readySessions.set(id, session);
  leader.sendMessage(`§a[队伍副本] 已发起 ${template.name}，等待 ${players.length - 1} 名队员确认。`);

  for (const member of players) {
   if (member.id === leader.id) continue;
   const form = new MessageFormData().title("§l§4队伍副本准备")
    .body(`§e队长 §e${leader.name} §e准备进入：\n§c${template.name}\n§e难度：§e${template.difficulty}\n§e推荐人数：§e${template.recommendedPlayers}\n\n${template.storyHarbor?"§e仅推进灰港剧情，个人贡献需满 6。普通档案奖励保留。\n":""}§8请在30秒内确认。`)
    .button1("§a准备").button2("§c拒绝");
   showDecision(member, form, result => this.receiveReady(id, member, result.selection === 0 && !result.canceled));
  }
  system.runTimeout(() => {
   const current = this.readySessions.get(id);
   if (!current?.active) return;
   this.cancelReady(current, "等待超时，队伍副本已取消。");
  }, 600);
  if (players.length === 1) this.completeReady(session);
 }

 static receiveReady(id, member, accepted) {
  const session = this.readySessions.get(id);
  if (!session?.active) return;
  if (!accepted) return this.cancelReady(session, `${member.name} 拒绝或关闭了准备确认。`);
  session.ready.add(member.name.toLowerCase());
  for (const player of session.players) player.sendMessage(`§a[队伍副本] ${member.name} 已准备（${session.ready.size}/${session.players.length}）。`);
  if (session.ready.size >= session.players.length) this.completeReady(session);
 }

 static completeReady(session) {
  if (!session?.active) return;
  session.active = false;
  this.readySessions.delete(session.id);
  const validPlayers = session.names.map(onlineByName);
  if (validPlayers.some(player => !player || DungeonManager.playerInstance(player) || !alive(player))) {
   return this.cancelReady({ ...session, active: true }, "最终检查失败：有队员离线、死亡或进入了其他副本。");
  }
  const started = DungeonManager.startGroup(session.leader, validPlayers, session.template.id, !!session.template.storyHarbor);
  for (const player of validPlayers) player.sendMessage(started?.instanceId
   ? `§a[队伍副本] 全员 Ready，正在进入 ${session.template.name}。`
   : "§c[队伍副本] 创建失败：当前没有空闲场地或状态已经变化。");
 }

 static cancelReady(session, reason) {
  if (!session) return;
  session.active = false;
  this.readySessions.delete(session.id);
  for (const player of session.players || []) {
   try { player.sendMessage(`§c[队伍副本] ${reason}`); } catch {}
  }
 }

 static openCurrent(player, instance, onBack) {
  if (isPvpPlayer(player)) return;
  const template = dungeonTemplate(instance.templateId,instance.storyHarbor);
  const form = new MessageFormData().title("§l§c当前副本")
   .body(`§f副本：§e${template?.name || instance.templateId}\n§f队长：§e${instance.ownerName}\n§f阶段：§e${Math.max(0, instance.stageIndex + 1)} / ${template?.stages.length || 0}\n§f队员：§e${instance.participantIds.length} / ${template?.maxPlayers || 4}\n\n§c主动退出不会获得通关奖励。`)
   .button1("§c退出副本")
   .button2("§8关闭");
  show(player, form, result => {
   if (result.selection === 0) DungeonManager.exit(player);
   else onBack?.();
  });
 }
}
