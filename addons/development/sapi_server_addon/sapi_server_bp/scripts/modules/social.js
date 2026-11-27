import { allowOrdinaryAction, isMatchLocked } from "./match_access.js";
import { world, system } from "@minecraft/server";
import { ActionFormData, MessageFormData, ModalFormData } from "@minecraft/server-ui";
import { Config } from "../config.js";
import { SocialStore, normalizePlayerName } from "../data/socialStore.js";
import { Utils } from "../utils.js";
import { EconomyManager } from "./economy.js";
import { LandManager } from "./land.js";
import { Integration } from "./integration.js";
import { AuditManager } from "./audit.js";
import { GuildWarManager } from "./guild_war.js";
import { BattlePassManager } from "./battle_pass.js";

const TEAM_TAG_PREFIX = "sapi_team_";
const TEAM_LEADER_TAG_PREFIX = "sapi_party_leader:";

function onlinePlayer(name) {
 const normalized = normalizePlayerName(name);
 return world.getAllPlayers().find(player => normalizePlayerName(player.name) === normalized) || null;
}

function cleanText(value, maxLength) {
 return String(value || "").replace(/[§\n\r]/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function dimensionStatus(player) {
 if (!player) return "离线";
 try { if (player.hasTag("daily_in_dungeon")) return "副本中"; } catch {}
 const dimension = String(player.dimension?.id || "");
 if (dimension.includes("apoc_extract")) return "摸金都市";
 if (dimension.includes("nether")) return "下界";
 if (dimension.includes("the_end")) return "末地";
 return "主世界";
}

function isAlive(player) {
 try {
  const health = player.getComponent("minecraft:health") || player.getComponent("health");
  return !health || Number(health.currentValue) > 0;
 } catch { return true; }
}

/** 好友、玩家卡、临时四人队伍、公会与领地观光。 */
export class SocialManager {
 static teams = new Map();
 static playerTeams = new Map();
 static guildChatTicks = new Map();

 static get settings() {
  return Config.social || {};
 }

 static initializePlayer(player) {
  SocialStore.touchPlayer(player);
  const team = this.teamOf(player.name);
  if (team) this.applyTeamTag(player, team);
  else this.clearTeamTags(player);
 }

 static clearTeamTags(player) {
  try {
   for (const tag of player.getTags()) if (tag.startsWith(TEAM_TAG_PREFIX) || tag.startsWith(TEAM_LEADER_TAG_PREFIX)) player.removeTag(tag);
  } catch {}
 }

 static onPlayerLeave(playerName) {
  const team = this.teamOf(playerName);
  if (team) this.removeTeamMember(team, playerName, true);
 }

 static openSocialMenu(player, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  if (!Utils.isValid(player)) return;
  const profile = SocialStore.touchPlayer(player);
  const friends = profile.friends || [];
  const onlineFriends = friends.filter(name => onlinePlayer(name)).length;
  const team = this.teamOf(player.name);
  const guild = SocialStore.guildForPlayer(player.name);
  const actions = [];
  const form = new ActionFormData().title("§l§b社交").body(
   `§e好友：§e${onlineFriends}/${friends.length} 在线 §8| 上限 ${this.settings.maxFriends || 50}\n` +
   `§e在线玩家：§e${world.getAllPlayers().length}\n` +
   `§e队伍：§e${team ? `${team.members.length}/${this.settings.teamMaxPlayers || 4}` : "未加入"}\n` +
   `§e公会：§e${guild ? `[${guild.tag}] ${guild.name}` : "未加入"}`
  );
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };
  add(`§l§c我的好友\n§r§8${onlineFriends}/${friends.length} 在线`, "textures/items/name_tag", () => this.openFriends(player, () => this.openSocialMenu(player, onBack)));
  add(`§l§b在线玩家\n§r§8当前 ${world.getAllPlayers().length} 人在线`, "textures/ui/World", () => this.openOnlinePlayers(player, () => this.openSocialMenu(player, onBack)));
  add(`§l§a我的队伍\n§r§8${team ? `${team.members.length}/${this.settings.teamMaxPlayers || 4} 人` : "尚未加入队伍"}`, "textures/items/iron_sword", () => this.openTeam(player, () => this.openSocialMenu(player, onBack)));
  add(`§l§6公会\n§r§8${guild ? `[${guild.tag}] ${guild.name}` : "创建或申请加入公会"}`, "textures/items/iron_helmet", () => this.openGuild(player, () => this.openSocialMenu(player, onBack)));
  if (profile.friendRequests?.length) {
   add(`§l§e好友申请\n§r§8${profile.friendRequests.length} 条待处理`, "textures/items/paper", () => this.openFriendRequests(player, () => this.openSocialMenu(player, onBack)));
  }
  add("§l§8返回", "textures/ui/undo", () => onBack?.());
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openFriends(player, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const profile = SocialStore.touchPlayer(player);
  const friends = [...(profile.friends || [])].sort((a, b) => Number(!!onlinePlayer(b)) - Number(!!onlinePlayer(a)) || a.localeCompare(b));
  const actions = [];
  const form = new ActionFormData().title("§l§c我的好友").body(`§e我的好友：§e${friends.length}/${this.settings.maxFriends || 50}`);
  for (const name of friends) {
   const target = onlinePlayer(name);
   form.button(`${target ? "§a●" : "§8○"} §e${name}\n§r§8${target ? `在线 · ${dimensionStatus(target)}` : "离线"}`, "textures/items/name_tag");
   actions.push(() => this.openPlayerCard(player, name, () => this.openFriends(player, onBack)));
  }
  form.button("§l§8返回", "textures/ui/undo");
  actions.push(() => onBack?.());
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openFriendRequests(player, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const profile = SocialStore.touchPlayer(player);
  const requests = [...(profile.friendRequests || [])].reverse();
  const actions = [];
  const form = new ActionFormData().title("§l§e好友申请").body(`§e待处理：§e${requests.length}`);
  for (const request of requests) {
   form.button(`§e${request.from}\n§r§8申请添加你为好友`, "textures/items/paper");
   actions.push(() => this.openFriendRequestDecision(player, request.from, onBack));
  }
  form.button("§l§8返回", "textures/ui/undo");
  actions.push(() => onBack?.());
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openFriendRequestDecision(player, fromName, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const form = new MessageFormData().title("§l好友申请").body(`§e${fromName} §e希望添加你为好友。`)
   .button1("§a接受").button2("§c拒绝");
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   if (response.selection === 0) {
    const result = SocialStore.acceptFriend(player.name, fromName, this.settings.maxFriends || 50);
    Utils.tell(player, result.ok ? `§a你和 §e${fromName} §a已成为好友。` : `§c接受失败：${result.reason}`);
    const sender = onlinePlayer(fromName);
    if (result.ok) {
     BattlePassManager.recordEvent(player, "friend_add", 1);
     if (sender) {
      Utils.tell(sender, `§a${player.name} 接受了你的好友申请。`);
      BattlePassManager.recordEvent(sender, "friend_add", 1);
     }
    }
   } else {
    SocialStore.rejectFriend(player.name, fromName);
    Utils.tell(player, `§8已拒绝 ${fromName} 的好友申请。`);
   }
   this.openFriendRequests(player, onBack);
  });
 }

 static openOnlinePlayers(player, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const players = [...world.getAllPlayers()].sort((a, b) => a.name.localeCompare(b.name));
  const actions = [];
  const form = new ActionFormData().title("§l§b在线玩家").body(`§e当前在线：§e${players.length}`);
  for (const target of players) {
   const guild = SocialStore.guildForPlayer(target.name);
   form.button(`§e${target.name}${guild ? ` §6[${guild.tag}]` : ""}\n§r§8${dimensionStatus(target)}`, "textures/items/iron_helmet");
   actions.push(() => this.openPlayerCard(player, target.name, () => this.openOnlinePlayers(player, onBack)));
  }
  form.button("§l§8返回", "textures/ui/undo");
  actions.push(() => onBack?.());
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openPlayerCard(viewer, targetName, onBack = null) {
  const targetProfile = SocialStore.getProfile(targetName, true);
  const target = onlinePlayer(targetName);
  const guild = targetProfile.guildId ? SocialStore.getGuild(targetProfile.guildId) : null;
  const friends = SocialStore.areFriends(viewer.name, targetProfile.name);
  const sameTeam = this.teamOf(viewer.name) && this.teamOf(viewer.name)?.id === this.teamOf(targetProfile.name)?.id;
  const self = normalizePlayerName(viewer.name) === normalizePlayerName(targetProfile.name);
  const actions = [];
  const form = new ActionFormData().title(`§l§b${targetProfile.name}`).body(
   `§e公会：§e${guild ? `[${guild.tag}] ${guild.name}` : "无"}\n` +
   `§e称号：§e${targetProfile.title || "幸存者"}\n` +
   `§e状态：${target ? `§a在线 · ${dimensionStatus(target)}` : "§8离线"}\n` +
   `§e通缉：§a${targetProfile.wanted || "正常"}`
  );
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };
  if (!self && target) add("§l§b私聊", "textures/ui/icon_book_writable", () => this.openPrivateMessage(viewer, targetProfile.name, onBack));
  if (!self && !friends) add("§l§a添加好友", "textures/items/emerald", () => {
   const result = SocialStore.requestFriend(viewer.name, targetProfile.name, this.settings.maxFriends || 50);
   Utils.tell(viewer, result.ok ? `§a已向 §e${targetProfile.name} §a发送好友申请。` : `§c${result.reason}`);
   if (result.ok && target) Utils.tell(target, `§e${viewer.name} §a向你发送了好友申请，请从社交菜单处理。`);
   onBack?.();
  });
  if (!self && target && !sameTeam) add("§l§a邀请组队", "textures/items/paper", () => { this.inviteToTeam(viewer, target); onBack?.(); });
  if (!self && target && friends) add("§l§6邀请领地观光", "textures/items/ender_pearl", () => this.openLandVisitInvite(viewer, target, onBack));
  if (sameTeam) add("§l§a查看队伍", "textures/items/iron_sword", () => this.openTeam(viewer, onBack));
  if (guild) add("§l§6查看公会", "textures/items/iron_helmet", () => this.openGuildDetail(viewer, guild, onBack));
  if (!self && friends) add("§l§c删除好友", "textures/items/redstone_dust", () => this.confirmRemoveFriend(viewer, targetProfile.name, onBack));
  add("§l§8返回", "textures/ui/undo", () => onBack?.());
  Utils.showForm(viewer, form, response => actions[response.selection]?.());
 }

 static openPrivateMessage(sender, targetName, onBack = null) {
  const form = new ModalFormData().title(`§l私聊 ${targetName}`).textField("输入发送内容", "最多 200 字");
  Utils.showForm(sender, form, response => {
   if (!allowOrdinaryAction(sender)) return;
   const message = cleanText(response.formValues?.[0], 200);
   const target = onlinePlayer(targetName);
   if (!response.canceled && message && target) {
    target.sendMessage(`§d[私聊] §e${sender.name}§e：${message}`);
    sender.sendMessage(`§d[私聊给 ${target.name}] §e${message}`);
    if (SocialStore.areFriends(sender.name, target.name)) BattlePassManager.recordEvent(sender, "friend_interact", 1);
   } else if (!response.canceled && message) Utils.tell(sender, "§c对方已经离线，消息未发送。");
   onBack?.();
  });
 }

 static confirmRemoveFriend(player, targetName, onBack = null) {
  const form = new MessageFormData().title("§l删除好友").body(`§c确定删除好友 ${targetName}？`).button1("§c删除").button2("§8取消");
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   if (response.selection === 0) {
    SocialStore.removeFriend(player.name, targetName);
    Utils.tell(player, `§8已删除好友 ${targetName}。`);
   }
   onBack?.();
  });
 }

 static ownedPlots(player) {
  const plots = [];
  for (const key of LandManager.getPlayerPlots(player)) {
   try {
    const raw = world.getDynamicProperty(key);
    const plot = typeof raw === "string" ? JSON.parse(raw) : null;
    if (plot?.ownerName === player.name && plot.visitorPoint) plots.push(plot);
   } catch {}
  }
  return plots;
 }

 static openLandVisitInvite(owner, target, onBack = null) {
  const plots = this.ownedPlots(owner);
  if (!plots.length) {
   Utils.tell(owner, "§c你还没有为任何领地设置访客出生点。请站在自己的领地内，从领地菜单设置。");
   return onBack?.();
  }
  const actions = [];
  const form = new ActionFormData().title("§l§6邀请领地观光").body(`§e选择邀请 §e${target.name} §e参观的领地。观光不会授予建造、容器或保险箱权限。`);
  for (const plot of plots) {
   form.button(`§e${plot.name}\n§r§8访客点已设置`, "textures/items/ender_pearl");
   actions.push(() => this.sendLandVisitInvite(owner, target, plot, onBack));
  }
  form.button("§l§8返回", "textures/ui/undo");
  actions.push(() => onBack?.());
  Utils.showForm(owner, form, response => actions[response.selection]?.());
 }

 static sendLandVisitInvite(owner, target, plot, onBack = null) {
  Utils.tell(owner, `§a已邀请 ${target.name} 参观领地 ${plot.name}。`);
  const form = new MessageFormData().title("§l§6领地观光邀请").body(
   `§e${owner.name} §e邀请你参观他的领地：§e${plot.name}\n\n§8接受后只会传送到访客点，不会获得破坏、放置、容器、保险箱或载具权限。`
  ).button1("§a接受").button2("§c拒绝");
  Utils.showForm(target, form, response => {
   if (!allowOrdinaryAction(target)) return;
   if (response.selection !== 0) {
    Utils.tell(owner, `§8${target.name} 拒绝了领地观光邀请。`);
    return;
   }
   if (!SocialStore.areFriends(owner.name, target.name)) return Utils.tell(target, "§c你们已经不是好友，邀请失效。");
   const current = LandManager.getPlot(plot.dimension, plot.chunkX, plot.chunkZ);
   const point = current?.visitorPoint;
   if (!point || current.ownerName !== owner.name) return Utils.tell(target, "§c领地或访客点已经失效。");
   try {
    target.teleport({ x: Number(point.x), y: Number(point.y), z: Number(point.z) }, { dimension: world.getDimension(point.dimension || current.dimension) });
    Utils.sound.teleport(target);
    Utils.tell(target, `§a已抵达 ${owner.name} 的领地 ${current.name}。`);
    AuditManager.log("land_visit", target, current.name, `invitedBy=${owner.name}`);
   } catch { Utils.tell(target, "§c传送失败，目标区块可能不可用。"); }
  });
  onBack?.();
 }

 static createTeam(player) {
  if (this.teamOf(player.name)) return null;
  const id = `team_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const team = { id, leaderName: player.name, members: [player.name], createdAt: Date.now() };
  this.teams.set(id, team);
  this.playerTeams.set(normalizePlayerName(player.name), id);
  this.applyTeamTag(player, team);
  return team;
 }

 static teamOf(name) {
  const id = this.playerTeams.get(normalizePlayerName(name));
  return id ? this.teams.get(id) || null : null;
 }

 static teamTag(team) {
  return `${TEAM_TAG_PREFIX}${team.id.replace(/[^a-z0-9_]/gi, "").slice(-24)}`;
 }

 static applyTeamTag(player, team) {
  this.clearTeamTags(player);
  try {
   player.addTag(this.teamTag(team));
   if (normalizePlayerName(player.name) === normalizePlayerName(team.leaderName)) {
    player.addTag(`${TEAM_LEADER_TAG_PREFIX}${team.id.replace(/[^a-z0-9_]/gi, "").slice(-24)}`);
   }
  } catch {}
 }

 static refreshTeamTags(team) {
  for (const name of team.members) {
   const player = onlinePlayer(name);
   if (player) this.applyTeamTag(player, team);
  }
 }

 static broadcastTeam(team, message) {
  for (const name of team.members) {
   const member = onlinePlayer(name);
   if (member) member.sendMessage(`§a[队伍] §e${message}`);
  }
 }

 static inviteToTeam(inviter, target) {
  let team = this.teamOf(inviter.name);
  if (!team) team = this.createTeam(inviter);
  if (!team || team.leaderName !== inviter.name) return Utils.tell(inviter, "§c只有队长可以邀请成员。");
  if (team.members.length >= (this.settings.teamMaxPlayers || 4)) return Utils.tell(inviter, "§c队伍已满。");
  if (this.teamOf(target.name)) return Utils.tell(inviter, "§c对方已经加入其他队伍。");
  Utils.tell(inviter, `§a已向 ${target.name} 发送组队邀请。`);
  const teamId = team.id;
  const form = new MessageFormData().title("§l§a组队邀请").body(`§e${inviter.name} §e邀请你加入队伍。\n§e当前人数：§e${team.members.length}/${this.settings.teamMaxPlayers || 4}`).button1("§a加入").button2("§c拒绝");
  Utils.showForm(target, form, response => {
   if (!allowOrdinaryAction(target)) return;
   const current = this.teams.get(teamId);
   if (response.selection !== 0) return Utils.tell(inviter, `§8${target.name} 拒绝了组队邀请。`);
   if (!current || current.members.length >= (this.settings.teamMaxPlayers || 4) || this.teamOf(target.name)) return Utils.tell(target, "§c队伍邀请已经失效。");
   current.members.push(target.name);
   this.playerTeams.set(normalizePlayerName(target.name), current.id);
   this.applyTeamTag(target, current);
   this.broadcastTeam(current, `§e${target.name} §e加入了队伍。`);
  });
 }

 static removeTeamMember(team, memberName, disconnected = false) {
  if (!team) return;
  const normalized = normalizePlayerName(memberName);
  team.members = team.members.filter(name => normalizePlayerName(name) !== normalized);
  this.playerTeams.delete(normalized);
  const player = onlinePlayer(memberName);
  if (player) this.clearTeamTags(player);
  if (!team.members.length) {
   this.teams.delete(team.id);
   return;
  }
  if (normalizePlayerName(team.leaderName) === normalized) team.leaderName = team.members[0];
  this.refreshTeamTags(team);
  if (!disconnected) this.broadcastTeam(team, `§e${memberName} §e离开了队伍。`);
 }

 static dissolveTeam(team, actor = "system") {
  if (!team) return;
  for (const name of team.members) {
   this.playerTeams.delete(normalizePlayerName(name));
   const player = onlinePlayer(name);
   if (player) {
    this.clearTeamTags(player);
    Utils.tell(player, "§8队伍已解散。");
   }
  }
  this.teams.delete(team.id);
  AuditManager.log("team_dissolve", actor, team.id, `members=${team.members.length}`);
 }

 static openTeam(player, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const team = this.teamOf(player.name);
  if (!team) {
   const form = new MessageFormData().title("§l§a我的队伍").body("§e你当前没有加入队伍。普通队伍最多 4 人，服务器重启后自动解散。")
    .button1("§a创建队伍").button2("§8返回");
   return Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
    if (response.selection === 0) {
     this.createTeam(player);
     Utils.tell(player, "§a队伍已创建，你现在是队长。");
     this.openTeam(player, onBack);
    } else onBack?.();
   });
  }
  const leader = team.leaderName === player.name;
  const actions = [];
  const memberLines = team.members.map(name => `${name === team.leaderName ? "§6" : "§8•"} §e${name}${onlinePlayer(name) ? " §a在线" : " §8离线"}`).join("\n");
  const form = new ActionFormData().title("§l§a我的队伍").body(`§e队伍人数：§e${team.members.length}/${this.settings.teamMaxPlayers || 4}\n${memberLines}`);
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };
  if (leader) add("§l§a邀请在线玩家", "textures/items/emerald", () => this.openTeamInviteList(player, team, onBack));
  add("§l§b队伍聊天", "textures/ui/icon_book_writable", () => this.openTeamChat(player, team, onBack));
  add("§l§c进入副本\n§r§8队长发起全队 Ready", "textures/items/diamond_sword", () => this.openDungeon(player));
  add("§l§5围剿顶级突变体\n§r§8周本独立房间支持 1–8 人", "textures/items/diamond_sword", () => this.openWeeklyRaid(player));
  if (leader && team.members.length > 1) {
   add("§l§6移交队长", "textures/items/gold_ingot", () => this.openTransferLeader(player, team, onBack));
   add("§l§c移除成员", "textures/items/redstone_dust", () => this.openRemoveTeamMember(player, team, onBack));
  }
  add(leader ? "§l§4解散队伍" : "§l§c离开队伍", "textures/ui/cancel", () => this.confirmLeaveTeam(player, team, onBack));
  add("§l§8返回", "textures/ui/undo", () => onBack?.());
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openTeamInviteList(player, team, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const candidates = world.getAllPlayers().filter(target => target.name !== player.name && !this.teamOf(target.name));
  const actions = [];
  const form = new ActionFormData().title("§l邀请组队").body(candidates.length ? "§e选择在线玩家。" : "§8没有可邀请的在线玩家。");
  for (const target of candidates) {
   form.button(`§e${target.name}\n§r§8${dimensionStatus(target)}`, "textures/items/paper");
   actions.push(() => { this.inviteToTeam(player, target); this.openTeam(player, onBack); });
  }
  form.button("§l§8返回", "textures/ui/undo");
  actions.push(() => this.openTeam(player, onBack));
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openTeamChat(player, team, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const form = new ModalFormData().title("§l队伍聊天").textField("发送给当前队伍", "最多 200 字");
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   const message = cleanText(response.formValues?.[0], 200);
   if (!response.canceled && message && this.teamOf(player.name)?.id === team.id) this.broadcastTeam(team, `§e${player.name}§e：${message}`);
   this.openTeam(player, onBack);
  });
 }

 static openTransferLeader(player, team, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const candidates = team.members.filter(name => name !== player.name && onlinePlayer(name));
  const form = new ModalFormData().title("§l移交队长").dropdown("选择新队长", candidates.length ? candidates : ["没有在线成员"]);
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   const target = candidates[response.formValues?.[0]];
   if (!response.canceled && target && this.teamOf(player.name)?.id === team.id && team.leaderName === player.name) {
    team.leaderName = target;
    this.refreshTeamTags(team);
    this.broadcastTeam(team, `§e${target} §e成为新队长。`);
   }
   this.openTeam(player, onBack);
  });
 }

 static openRemoveTeamMember(player, team, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const candidates = team.members.filter(name => name !== player.name);
  const form = new ModalFormData().title("§l移除队员").dropdown("选择成员", candidates);
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   const target = candidates[response.formValues?.[0]];
   if (!response.canceled && target && this.teamOf(player.name)?.id === team.id && team.leaderName === player.name) {
    this.removeTeamMember(team, target);
    const removed = onlinePlayer(target);
    if (removed) Utils.tell(removed, `§c你被队长 ${player.name} 移出了队伍。`);
   }
   this.openTeam(player, onBack);
  });
 }

 static confirmLeaveTeam(player, team, onBack) {
  const leader = team.leaderName === player.name;
  const form = new MessageFormData().title(leader ? "§l§4解散队伍" : "§l离开队伍")
   .body(leader ? "§c解散后所有成员退出队伍，确定继续？" : "§e确定离开当前队伍？")
   .button1(leader ? "§4解散" : "§c离开").button2("§8取消");
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   if (response.selection === 0) {
    if (leader) this.dissolveTeam(team, player);
    else this.removeTeamMember(team, player.name);
    onBack?.();
   } else this.openTeam(player, onBack);
  });
 }

 // SAPI owns party identity. Daily verifies these shared tags, never trusts
 // an event payload alone, and each invited member must accept independently.
 static openWeeklyRaid(player) {
  if (!allowOrdinaryAction(player)) return false;
  const team = this.teamOf(player.name);
  if (!team || team.members.length < 2) return Integration.send(player, "daily:weekly");
  if (team.leaderName !== player.name) return Integration.send(player, "daily:weekly");
  this.refreshTeamTags(team);
  return Integration.send(player, "daily:weekly_team", JSON.stringify({
   teamId: team.id, leader: player.name, members: [...team.members]
  }));
 }

 static openDungeon(player) {
  if (!allowOrdinaryAction(player)) return false;
  const team = this.teamOf(player.name);
  if (!team) return Integration.send(player, "daily:dungeon");
  if (team.leaderName !== player.name) return Utils.tell(player, `§c只有队长 ${team.leaderName} 可以发起队伍副本。`);
  const offline = team.members.filter(name => !onlinePlayer(name));
  if (offline.length) return Utils.tell(player, `§c以下队员不在线：${offline.join("、")}`);
  Integration.send(player, "daily:dungeon_team", JSON.stringify({ teamId: team.id, leader: player.name, members: [...team.members] }));
 }

 static openGuild(player, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const guild = SocialStore.guildForPlayer(player.name);
  if (guild) return this.openGuildHome(player, guild, onBack);
  const actions = [];
  const applications = SocialStore.getGuilds().filter(value => value.applications?.some(entry => normalizePlayerName(entry.name) === normalizePlayerName(player.name)));
  const form = new ActionFormData().title("§l§6公会").body("§e你当前没有加入公会。");
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };
  add(`§l§6创建公会\n§r§8花费 ${Utils.formatCurrency(this.settings.guildCreateCost || 15000)}`, "textures/items/emerald", () => this.openCreateGuild(player, onBack));
  add("§l§b查找公会", "textures/ui/magnifyingGlass", () => this.openGuildBrowser(player, onBack));
  add(`§l§e我的申请\n§r§8${applications.length} 个待审核`, "textures/items/paper", () => this.openMyGuildApplications(player, onBack));
  add("§l§8返回", "textures/ui/undo", () => onBack?.());
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openCreateGuild(player, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const form = new ModalFormData().title("§l§6创建公会")
   .textField("公会名称（2～16字）", "例如：渡鸦营地")
   .textField("简称（2～5字母/汉字/数字）", "例如：RAVEN")
   .textField("简介（最多80字）", "主要进行 PvE、副本和基地建设");
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   if (response.canceled) return this.openGuild(player, onBack);
   const name = cleanText(response.formValues?.[0], 16);
   const tag = cleanText(response.formValues?.[1], 5).toUpperCase();
   const description = cleanText(response.formValues?.[2], 80);
   if (name.length < 2 || !/^[A-Z0-9\u4e00-\u9fff]{2,5}$/.test(tag)) {
    Utils.tell(player, "§c名称或简称格式错误。");
    return this.openGuild(player, onBack);
   }
   if (SocialStore.guildForPlayer(player.name)) return Utils.tell(player, "§c你已经加入公会。");
   const duplicate = SocialStore.getGuilds().some(guild => guild.name.toLowerCase() === name.toLowerCase() || guild.tag.toLowerCase() === tag.toLowerCase());
   if (duplicate) return Utils.tell(player, "§c公会名称或简称已经被使用。");
   const cost = Number(this.settings.guildCreateCost || 15000);
   if (!EconomyManager.hasBalance(player, cost)) return Utils.tell(player, `§c创建公会需要 ${Utils.formatCurrency(cost)}。`);
   EconomyManager.removeBalance(player, cost);
   const id = `guild_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
   const guild = {
    id, name, tag, description: description || "这个公会还没有填写简介。",
    leaderName: player.name,
    members: [{ name: player.name, role: "leader", joinedAt: Date.now() }],
    applications: [], recentMessages: [], baseLocation: null, createdAt: Date.now(),
   };
   SocialStore.saveGuild(guild);
   SocialStore.setPlayerGuild(player.name, id);
   AuditManager.log("guild_create", player, name, `tag=${tag} cost=${cost}`);
   try {
    player.runCommand(`scriptevent daily:hope_news 新公会成立：[${tag}] ${name}|幸存者 ${player.name} 创立了新公会 [${tag}] ${name}，废土再添一方势力！|幸存者联盟|1`);
   } catch {}
   Utils.tell(player, `§a公会 §e[${tag}] ${name} §a创建成功。`);
   this.openGuildHome(player, guild, onBack);
  });
 }

 static openGuildBrowser(player, onBack, filter = "") {
  if (!allowOrdinaryAction(player)) return false;
  const needle = cleanText(filter, 16).toLowerCase();
  const guilds = SocialStore.getGuilds().filter(guild => !needle || guild.name.toLowerCase().includes(needle) || guild.tag.toLowerCase().includes(needle))
   .sort((a, b) => (b.members?.length || 0) - (a.members?.length || 0));
  const actions = [];
  const form = new ActionFormData().title("§l§b查找公会").body(`§e找到 §e${guilds.length} §e个公会。`);
  form.button("§l§b按名称搜索", "textures/ui/magnifyingGlass");
  actions.push(() => this.openGuildSearch(player, onBack));
  for (const guild of guilds.slice(0, 50)) {
   form.button(`§6[${guild.tag}] §e${guild.name}\n§r§8${guild.members?.length || 0}/${this.settings.guildMaxMembers || 30} · 会长 ${guild.leaderName}`, "textures/items/iron_helmet");
   actions.push(() => this.openGuildDetail(player, guild, () => this.openGuildBrowser(player, onBack, filter)));
  }
  form.button("§l§8返回", "textures/ui/undo");
  actions.push(() => this.openGuild(player, onBack));
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openGuildSearch(player, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const form = new ModalFormData().title("§l搜索公会").textField("公会名称或简称", "RAVEN");
  Utils.showForm(player, form, response => this.openGuildBrowser(player, onBack, response.formValues?.[0] || ""));
 }

 static openGuildDetail(player, guild, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const current = SocialStore.getGuild(guild.id);
  if (!current) return this.openGuild(player, onBack);
  if (SocialStore.guildForPlayer(player.name)?.id === current.id) return this.openGuildHome(player, current, onBack);
  const applied = current.applications?.some(entry => normalizePlayerName(entry.name) === normalizePlayerName(player.name));
  const form = new MessageFormData().title(`§l§6[${current.tag}] ${current.name}`).body(
   `§e成员：§e${current.members.length}/${this.settings.guildMaxMembers || 30}\n§e会长：§e${current.leaderName}\n\n§e简介：\n§8${current.description}`
  ).button1(applied ? "§8已申请" : "§a申请加入").button2("§8返回");
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   if (response.selection === 0 && !applied) {
    if (SocialStore.guildForPlayer(player.name)) return Utils.tell(player, "§c你已经加入其他公会。");
    current.applications = current.applications || [];
    current.applications.push({ name: player.name, createdAt: Date.now() });
    current.applications = current.applications.slice(-100);
    SocialStore.saveGuild(current);
    Utils.tell(player, `§a已申请加入 §e[${current.tag}] ${current.name}§a。`);
    const leader = onlinePlayer(current.leaderName);
    if (leader) Utils.tell(leader, `§e${player.name} §a申请加入公会。`);
   }
   onBack?.();
  });
 }

 static openMyGuildApplications(player, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const guilds = SocialStore.getGuilds().filter(guild => guild.applications?.some(entry => normalizePlayerName(entry.name) === normalizePlayerName(player.name)));
  const form = new ActionFormData().title("§l§e我的公会申请").body(guilds.length ? guilds.map(guild => `§6[${guild.tag}] §e${guild.name}`).join("\n") : "§8当前没有待审核申请。");
  form.button("§l§8返回", "textures/ui/undo");
  Utils.showForm(player, form, () => this.openGuild(player, onBack));
 }

 static openGuildHome(player, guild, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const current = SocialStore.getGuild(guild.id);
  if (!current) {
   SocialStore.setPlayerGuild(player.name, "");
   return this.openGuild(player, onBack);
  }
  const leader = normalizePlayerName(current.leaderName) === normalizePlayerName(player.name);
  const onlineCount = current.members.filter(member => onlinePlayer(member.name)).length;
  const war = GuildWarManager.getActiveWar(current.id);
  const pendingWars = GuildWarManager.getPendingRequestsFor(current.id);
  let warLine = "§a和平";
  if (war) {
   if (war.status === "prep") {
    warLine = `§e备战中（剩余 ${GuildWarManager.formatRemaining(war.prepEndsAt - Date.now())}）`;
   } else {
    warLine = `§c交战中（剩余 ${GuildWarManager.formatRemaining(war.endsAt - Date.now())}）`;
   }
  } else if (pendingWars.length) {
   warLine = `§c收到 ${pendingWars.length} 封宣战书！`;
  }
  const plotLine = current.plot
   ? `§a${current.plot.width}×${current.plot.length} 区块（${current.plot.width * 16}×${current.plot.length * 16} 格）`
   : "§8尚未购买";

  const actions = [];
  const form = new ActionFormData().title(`§l§6[${current.tag}] ${current.name}`).body(
   `§e会长：§e${current.leaderName}\n` +
   `§e成员：§e${current.members.length}/${this.settings.guildMaxMembers || 30}（在线 §a${onlineCount}§e）\n` +
   `§e职位：§e${leader ? "会长" : "成员"}\n` +
   `§e公会资金：§6${Utils.formatCurrency(current.treasury)}\n` +
   `§e公会地皮：${plotLine}\n` +
   `§e外交状态：${warLine}`
  );
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };
  add(`§l§d公会频道\n§r§8查看消息或发送信息`, "textures/items/feather", () => this.openGuildChat(player, current, onBack));
  add(`§l§6公会资金与捐助\n§r§8当前资金 ${current.treasury} 金币`, "textures/items/gold_ingot", () => this.openGuildTreasury(player, current, onBack));
  add(`§l§a公会地皮\n§r§8${current.plot ? "一键传送 / 边界显示 / 管理" : "自定义大小圈地（非法制区）"}`, "textures/ui/World", () => this.openGuildPlotMenu(player, current, onBack));
  add(`§l§c公会战争\n§r§8${war ? "查看战况 / 停战" : pendingWars.length ? `有 ${pendingWars.length} 封待回应战书` : "向其他公会宣战"}`, "textures/items/diamond_sword", () => this.openGuildWarMenu(player, current, onBack));
  add("§l§b公会成员", "textures/items/iron_helmet", () => this.openGuildMembers(player, current, onBack));
  add(`§l§a公会基地\n§r§8${current.baseLocation ? "传送或查看位置" : "尚未设置"}`, "textures/items/ender_pearl", () => this.openGuildBase(player, current, onBack));
  add("§l§6公会信息", "textures/ui/icon_book_writable", () => this.openGuildInfo(player, current, onBack));
  if (leader) {
   add(`§l§e申请列表\n§r§8${current.applications?.length || 0} 条`, "textures/items/paper", () => this.openGuildApplications(player, current, onBack));
   add("§l§c管理成员与公会", "textures/items/redstone_dust", () => this.openGuildManagement(player, current, onBack));
  } else add("§l§c退出公会", "textures/ui/cancel", () => this.confirmLeaveGuild(player, current, onBack));
  add("§l§8返回", "textures/ui/undo", () => onBack?.());
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openGuildTreasury(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const current = SocialStore.getGuild(guild.id);
  if (!current) return this.openGuild(player, onBack);
  const donations = [...(current.donations || [])].sort((a, b) => Number(b.total || 0) - Number(a.total || 0)).slice(0, 10);
  const donorText = donations.length
   ? donations.map((d, idx) => `§e${idx + 1}. §f${d.name} §7- §6${d.total} 金币`).join("\n")
   : "§8暂无捐助记录。";
  const balance = EconomyManager.getBalance(player);
  const actions = [];
  const form = new ActionFormData()
   .title(`§l§6[${current.tag}] 公会资金与捐助`)
   .body(
    `§e当前公会资金：§6${Utils.formatCurrency(current.treasury)}\n` +
    `§e你的个人余额：§6${Utils.formatCurrency(balance)}\n` +
    `§8说明：公会资金用于购买公会地皮，成员捐助后不可私人提现。\n\n` +
    `§l§e捐助贡献榜（前10）：\n§r${donorText}`
   );
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };
  add("§l§a捐助 1,000 金币", "textures/items/gold_nugget", () => this.donateToGuild(player, current, 1000, onBack));
  add("§l§a捐助 5,000 金币", "textures/items/gold_ingot", () => this.donateToGuild(player, current, 5000, onBack));
  add("§l§6捐助 20,000 金币", "textures/items/emerald", () => this.donateToGuild(player, current, 20000, onBack));
  add("§l§e自定义捐助金额", "textures/items/paper", () => {
   const modal = new ModalFormData().title("§l自定义公会捐助").textField("输入捐助金币数量", "例如：10000");
   Utils.showForm(player, modal, res => {
    if (!allowOrdinaryAction(player) || res.canceled) return this.openGuildTreasury(player, current, onBack);
    const amount = Math.floor(Number(String(res.formValues?.[0] || "").trim()));
    if (!Number.isFinite(amount) || amount <= 0) {
     Utils.tell(player, "§c请输入有效的正整数金额。");
     return this.openGuildTreasury(player, current, onBack);
    }
    this.donateToGuild(player, current, amount, onBack);
   });
  });
  add("§l§8返回", "textures/ui/undo", () => this.openGuildHome(player, current, onBack));
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static donateToGuild(player, guild, amount, onBack) {
  if (!allowOrdinaryAction(player)) return;
  const current = SocialStore.getGuild(guild.id);
  if (!current || !current.members?.some(m => normalizePlayerName(m.name) === normalizePlayerName(player.name))) {
   Utils.tell(player, "§c你不是该公会成员。");
   return;
  }
  const value = Math.floor(Number(amount));
  if (!Number.isFinite(value) || value <= 0) return;
  if (!EconomyManager.hasBalance(player, value)) {
   Utils.tell(player, `§c你的金币不足 ${Utils.formatCurrency(value)}！`);
   Utils.sound.fail(player);
   return this.openGuildTreasury(player, current, onBack);
  }
  EconomyManager.removeBalance(player, value);
  current.treasury = Math.max(0, Number(current.treasury || 0)) + value;
  current.donations = Array.isArray(current.donations) ? current.donations : [];
  const idx = current.donations.findIndex(d => normalizePlayerName(d.name) === normalizePlayerName(player.name));
  if (idx >= 0) {
   current.donations[idx].total = Number(current.donations[idx].total || 0) + value;
   current.donations[idx].lastAmount = value;
   current.donations[idx].lastAt = Date.now();
  } else {
   current.donations.push({ name: player.name, total: value, lastAmount: value, lastAt: Date.now() });
  }
  SocialStore.saveGuild(current);
  AuditManager.log("guild_donate", player, current.name, `amount=${value} treasury=${current.treasury}`);
  BattlePassManager.recordEvent(player, "guild_donate_amount", value);
  BattlePassManager.recordEvent(player, "guild_active", 1);
  Utils.sound.buy(player);
  for (const m of current.members) {
   const target = onlinePlayer(m.name);
   if (target) Utils.tell(target, `§a[公会捐助] §e${player.name} §a向公会捐助了 §6${value} 金币§a！（当前资金：§6${current.treasury}§a）`);
  }
  this.openGuildTreasury(player, current, onBack);
 }

 static openGuildPlotMenu(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const current = SocialStore.getGuild(guild.id);
  if (!current) return this.openGuild(player, onBack);
  const leader = normalizePlayerName(current.leaderName) === normalizePlayerName(player.name);
  const warLocked = GuildWarManager.isWarLocked(current.id);
  const plot = current.plot;
  const actions = [];

  let body = "";
  if (!plot) {
   body =
    `§e当前公会尚未购买公会地皮（每个公会限 1 块）。\n` +
    `§e公会资金：§6${Utils.formatCurrency(current.treasury)}\n\n` +
    `§f规则说明：\n` +
    `§71. 只能在§c非法制区§7购买，且不能与个人地皮/安全区重叠。\n` +
    `§72. 可自定义矩形大小（2×2 ~ 6×6 区块），价格远高于个人地皮。\n` +
    `§73. 领地及其小范围周边自动变为安全区，所有公会成员可建造、互通普通箱子（贵重物请用密码保险箱）。`;
  } else {
   body =
    `§a公会地皮已激活\n` +
    `§e维度：§f${plot.dimension}\n` +
    `§e大小：§b${plot.width}×${plot.length} 区块（${plot.width * 16}×${plot.length * 16} 格）\n` +
    `§e范围：§8[${plot.minChunkX},${plot.minChunkZ}] ~ [${plot.maxChunkX},${plot.maxChunkZ}]\n` +
    `§e购入花费：§6${Utils.formatCurrency(plot.cost || 0)}\n` +
    `§e安全状态：${warLocked ? "§c战争锁定中（不可释放）" : "§a领地及周边已受保护"}`;
  }

  const form = new ActionFormData().title(`§l§a[${current.tag}] 公会地皮`).body(body);
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };

  if (!plot) {
   if (leader) {
    add("§l§a购买公会地皮（自定义大小）\n§r§8以当前脚下区块为中心圈地", "textures/items/emerald", () => this.openBuyGuildPlotForm(player, current, onBack));
   }
  } else {
   add("§l§a传送至公会地皮\n§r§8直接传回公会家园中心", "textures/items/ender_pearl", () => {
    try {
     const dim = world.getDimension(plot.dimension);
     const cx = Math.floor(plot.center?.x ?? ((plot.minChunkX * 16 + plot.maxChunkX * 16 + 16) / 2));
     const cz = Math.floor(plot.center?.z ?? ((plot.minChunkZ * 16 + plot.maxChunkZ * 16 + 16) / 2));
     let ty = Math.floor(plot.center?.y ?? 70);
     try {
      const top = dim.getTopmostBlock({ x: cx, z: cz });
      if (top) ty = top.location.y + 1;
     } catch {}
     player.teleport({ x: cx + 0.5, y: ty, z: cz + 0.5 }, { dimension: dim });
     Utils.sound.teleport(player);
     Utils.tell(player, "§a已传送至公会地皮！");
    } catch {
     Utils.tell(player, "§c传送失败，请确认目标维度可用。");
    }
   });
   add("§l§6显示公会地皮边界 (15秒)\n§r§8三层火焰围栏 + 四角光柱", "textures/items/blaze_powder", () => {
    if (player.dimension.id !== plot.dimension) {
     Utils.tell(player, `§c请先前往公会地皮所在维度（${plot.dimension}）。`);
    } else {
     LandManager.showBoundsParticles(player, LandManager.getGuildPlotBounds(plot), { kind: "guild" });
    }
   });
   add("§l§e持续边界显示开关\n§r§8开启或关闭常驻边框粒子", "textures/items/glowstone_dust", () => {
    if (player.dimension.id !== plot.dimension) {
     Utils.tell(player, `§c请先前往公会地皮所在维度（${plot.dimension}）。`);
    } else {
     LandManager.toggleContinuousBorder(player, LandManager.getGuildPlotBounds(plot), "guild");
    }
   });
   if (leader) {
    const maxW = Config.guildLand?.maxWidth || 6;
    const maxL = Config.guildLand?.maxLength || 6;
    if (plot.width < maxW || plot.length < maxL) {
     add(`§l§b扩张公会地皮\n§r§8当前 ${plot.width}×${plot.length} · 最高扩至 ${maxW}×${maxL} 区块`, "textures/items/emerald", () => this.openExpandGuildPlotForm(player, current, onBack));
    }
    const refund = Math.floor(Number(plot.cost || 0) * Number(Config.guildLand?.sellRefundRate ?? 0.5));
    add(
     warLocked ? "§l§8释放公会地皮（战争锁定中）" : `§l§c释放公会地皮\n§r§8返还 ${refund} 金币至公会资金`,
     "textures/ui/cancel",
     () => {
      if (warLocked) {
       Utils.tell(player, "§c备战或交战期间已锁定地皮释放操作！");
       Utils.sound.fail(player);
       return this.openGuildPlotMenu(player, current, onBack);
      }
      const confirm = new MessageFormData()
       .title("§l§c确认释放公会地皮？")
       .body(`§e确定释放公会地皮吗？\n\n§7释放后将失去领地保护，并返还 §6${Utils.formatCurrency(refund)} §7至公会资金。`)
       .button1("§c确认释放")
       .button2("§8取消");
      Utils.showForm(player, confirm, res => {
       if (!allowOrdinaryAction(player) || res.selection !== 0) return this.openGuildPlotMenu(player, current, onBack);
       const result = LandManager.releaseGuildPlot(player, current);
       if (!result.ok) {
        Utils.tell(player, `§c${result.reason}`);
        Utils.sound.fail(player);
       } else {
        Utils.tell(player, `§a已释放公会地皮，返还 §6${Utils.formatCurrency(result.refund)} §a至公会资金！`);
        Utils.sound.success(player);
       }
       this.openGuildPlotMenu(player, result.guild || current, onBack);
      });
     }
    );
   }
  }
  add("§l§8返回", "textures/ui/undo", () => this.openGuildHome(player, current, onBack));
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openBuyGuildPlotForm(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const minW = Config.guildLand?.minWidth || 2;
  const maxW = Config.guildLand?.maxWidth || 6;
  const minL = Config.guildLand?.minLength || 2;
  const maxL = Config.guildLand?.maxLength || 6;
  const form = new ModalFormData()
   .title("§l§a自定义公会地皮大小")
   .slider(`宽度（区块数，每区块16格，2x2=${LandManager.calculateGuildPlotPrice(2, 2)} 金币）`, minW, maxW, 1, minW)
   .slider(`长度（区块数，每区块16格，3x3=${LandManager.calculateGuildPlotPrice(3, 3)} 金币）`, minL, maxL, 1, minL);
  Utils.showForm(player, form, res => {
   if (!allowOrdinaryAction(player) || res.canceled) return this.openGuildPlotMenu(player, guild, onBack);
   const w = Math.floor(Number(res.formValues?.[0] || minW));
   const l = Math.floor(Number(res.formValues?.[1] || minL));
   const price = LandManager.calculateGuildPlotPrice(w, l);
   const fresh = SocialStore.getGuild(guild.id);
   if (!fresh) return;
   const confirm = new MessageFormData()
    .title("§l§6确认购买公会地皮")
    .body(
     `§e大小：§b${w} × ${l} 区块（${w * 16} × ${l * 16} 格）\n` +
     `§e所需公会资金：§6${Utils.formatCurrency(price)}\n` +
     `§e当前公会资金：§6${Utils.formatCurrency(fresh.treasury)}\n\n` +
     `§7将以你当前所在位置为中心划定领地，确认购买吗？`
    )
    .button1("§a确认购买")
    .button2("§8取消");
   Utils.showForm(player, confirm, cRes => {
    if (!allowOrdinaryAction(player) || cRes.selection !== 0) return this.openGuildPlotMenu(player, fresh, onBack);
    const result = LandManager.claimGuildPlot(player, fresh, w, l);
    if (!result.ok) {
     Utils.tell(player, `§c购买失败：${result.reason}`);
     Utils.sound.fail(player);
     return this.openGuildPlotMenu(player, fresh, onBack);
    }
    Utils.tell(player, `§a公会地皮购买成功！已扣除公会资金 §6${Utils.formatCurrency(result.plot.cost)}§a。`);
    Utils.sound.rareWin(player);
    this.openGuildPlotMenu(player, result.guild, onBack);
   });
  });
 }

 static openExpandGuildPlotForm(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const current = SocialStore.getGuild(guild.id);
  const plot = current?.plot;
  if (!plot) return this.openGuildPlotMenu(player, guild, onBack);
  const maxW = Config.guildLand?.maxWidth || 6;
  const maxL = Config.guildLand?.maxLength || 6;
  const form = new ModalFormData()
   .title("§l§b扩张公会地皮")
   .slider(`目标宽度（当前 ${plot.width}，上限 ${maxW}）`, plot.width, maxW, 1, Math.min(maxW, plot.width + 1))
   .slider(`目标长度（当前 ${plot.length}，上限 ${maxL}）`, plot.length, maxL, 1, plot.length);
  Utils.showForm(player, form, res => {
   if (!allowOrdinaryAction(player) || res.canceled) return this.openGuildPlotMenu(player, current, onBack);
   const targetW = Math.floor(Number(res.formValues?.[0] || plot.width));
   const targetL = Math.floor(Number(res.formValues?.[1] || plot.length));
   const result = LandManager.expandGuildPlot(player, current, targetW, targetL);
   if (!result.ok) {
    Utils.tell(player, `§c扩张失败：${result.reason}`);
    Utils.sound.fail(player);
    return this.openGuildPlotMenu(player, current, onBack);
   }
   Utils.tell(player, `§a公会地皮扩张成功！当前面积 §b${result.plot.width}×${result.plot.length} §a区块，扣除补差 §6${Utils.formatCurrency(result.diffPrice)}§a。`);
   Utils.sound.rareWin(player);
   this.openGuildPlotMenu(player, result.guild, onBack);
  });
 }

 static openGuildWarMenu(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const current = SocialStore.getGuild(guild.id);
  if (!current) return this.openGuild(player, onBack);
  const leader = normalizePlayerName(current.leaderName) === normalizePlayerName(player.name);
  const war = GuildWarManager.getActiveWar(current.id);
  const incoming = GuildWarManager.getPendingRequestsFor(current.id);
  const outgoing = GuildWarManager.getOutgoingRequestsFrom(current.id);
  const actions = [];

  let body = "";
  if (war) {
   const enemyId = war.attackerId === current.id ? war.defenderId : war.attackerId;
   const enemy = SocialStore.getGuild(enemyId);
   const myKills = war.kills?.[current.id] || 0;
   const enemyKills = war.kills?.[enemyId] || 0;
   const myLoot = war.lootedCoins?.[current.id] || 0;
   body =
    `§c交战对手：§6[${enemy?.tag || "?"}] ${enemy?.name || "敌对公会"}\n` +
    `§e当前阶段：${war.status === "prep" ? `§e5分钟备战中（还剩 ${GuildWarManager.formatRemaining(war.prepEndsAt - Date.now())}）` : `§c正式交战（还剩 ${GuildWarManager.formatRemaining(war.endsAt - Date.now())}）`}\n` +
    `§e本会击杀：§a${myKills} §7| 对方击杀：§c${enemyKills}\n` +
    `§e掠夺敌方资金：§6${myLoot} 金币\n` +
    `§8交战期可破门、破坏并打开对方公会地皮内的普通箱子（个人保险箱仍受保护）；锁定地皮释放与解散公会。`;
   if (war.peaceRequestedBy === enemyId) body += `\n\n§a对方会长已申请停战，点击下方按钮即可达成停战！`;
   else if (war.peaceRequestedBy === current.id) body += `\n\n§e本会已发起停战申请，等待对方会长同意。`;
  } else {
   body =
    `§a当前处于和平状态。\n` +
    `§7规则：向敌对公会宣战需对方会长承认；确认后先进入 §e5分钟备战§7，随后开启 §c2小时相互掠夺§7。` +
    (outgoing.length ? `\n\n§e已发出战书：${outgoing.map(r => `[${r.targetTag}] ${r.targetName}`).join("、")}` : "");
  }

  const form = new ActionFormData().title(`§l§c[${current.tag}] 公会战争`).body(body);
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };

  if (war) {
   if (leader) {
    const enemyId = war.attackerId === current.id ? war.defenderId : war.attackerId;
    const peaceLabel = war.peaceRequestedBy === enemyId
     ? "§l§a同意对方停战申请"
     : war.peaceRequestedBy === current.id
     ? "§l§8取消停战申请"
     : "§l§e发起提前停战申请";
    add(peaceLabel, "textures/items/paper", () => {
     const res = GuildWarManager.togglePeaceRequest(current, player);
     if (!res.ok) Utils.tell(player, `§c${res.reason}`);
     else if (res.ended) Utils.tell(player, "§a已达成停战协议！");
     else if (res.canceled) Utils.tell(player, "§8已取消停战申请。");
     else Utils.tell(player, "§e已向对方发送停战申请。");
     this.openGuildWarMenu(player, current, onBack);
    });
   }
  } else {
   if (leader && incoming.length) {
    for (const req of incoming) {
     add(`§l§c[待回应战书] [${req.fromTag}] ${req.fromName}\n§r§8点击选择承认开战或拒绝`, "textures/items/diamond_sword", () => {
      const m = new MessageFormData()
       .title("§l§c公会宣战书")
       .body(`§6[${req.fromTag}] ${req.fromName} §e向本公会发起宣战！\n\n§c承认后将进入 5分钟备战 + 2小时正式交战，期间双方可相互掠夺公会地皮物资，且锁定释放地皮与解散公会。`)
       .button1("§c承认宣战")
       .button2("§8拒绝");
      Utils.showForm(player, m, r => {
       if (!allowOrdinaryAction(player)) return;
       if (r.selection === 0) {
        const res = GuildWarManager.acceptWar(current, req.id, player);
        if (!res.ok) Utils.tell(player, `§c${res.reason}`);
       } else {
        GuildWarManager.declineWar(current, req.id, player);
        Utils.tell(player, "§8已拒绝对方的宣战请求。");
       }
       this.openGuildWarMenu(player, current, onBack);
      });
     });
    }
   }
   if (leader) {
    add("§l§c向其他公会宣战\n§r§8需要对方会长承认才会开战", "textures/items/iron_sword", () => this.openDeclareWarTargetList(player, current, onBack));
   }
  }
  add("§l§8返回", "textures/ui/undo", () => this.openGuildHome(player, current, onBack));
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openDeclareWarTargetList(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const targets = SocialStore.getGuilds().filter(g => g.id !== guild.id);
  const actions = [];
  const form = new ActionFormData()
   .title("§l§c选择宣战目标公会")
   .body(targets.length ? "§e选择一个公会发送宣战书（需对方会长承认）。" : "§8当前没有其他可宣战的公会。");
  for (const target of targets) {
   form.button(`§6[${target.tag}] §e${target.name}\n§r§8成员 ${target.members?.length || 0} · 会长 ${target.leaderName}`, "textures/items/diamond_sword");
   actions.push(() => {
    const res = GuildWarManager.declareWar(guild, target, player);
    if (!res.ok) {
     Utils.tell(player, `§c宣战失败：${res.reason}`);
     Utils.sound.fail(player);
    } else {
     Utils.tell(player, `§a已向 §6[${target.tag}] ${target.name} §a发送宣战书，等待对方会长回应！`);
     Utils.sound.success(player);
    }
    this.openGuildWarMenu(player, guild, onBack);
   });
  }
  form.button("§l§8返回", "textures/ui/undo");
  actions.push(() => this.openGuildWarMenu(player, guild, onBack));
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openGuildChat(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const current = SocialStore.getGuild(guild.id);
  if (!current?.members?.some(member => normalizePlayerName(member.name) === normalizePlayerName(player.name))) {
   return this.openGuild(player, onBack);
  }
  const messages = Array.isArray(current.recentMessages) ? current.recentMessages.slice(-20) : [];
  const body = messages.length
   ? messages.map(message => `§8${new Date(message.createdAt).toLocaleTimeString()} §e${message.sender}§8：§e${message.message}`).join("\n")
   : "§8公会频道还没有消息。";
  const form = new ActionFormData().title(`§l§d[${current.tag}] 公会频道`).body(body)
   .button("§l§a发送消息", "textures/items/feather")
   .button("§l§8返回", "textures/ui/undo");
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   if (response.selection === 0) this.openGuildChatCompose(player, current, onBack);
   else this.openGuildHome(player, current, onBack);
  });
 }

 static openGuildChatCompose(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const previous = Number(this.guildChatTicks.get(player.name) ?? -1000);
  if (system.currentTick - previous < 40) {
   Utils.tell(player, "§c公会消息发送得太快，请稍后再试。");
   return this.openGuildChat(player, guild, onBack);
  }
  const form = new ModalFormData().title("§l发送公会消息").textField("消息（最多 200 字）", "今晚一起打副本吗？");
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   if (response.canceled) return this.openGuildChat(player, guild, onBack);
   const current = SocialStore.getGuild(guild.id);
   const member = current?.members?.some(entry => normalizePlayerName(entry.name) === normalizePlayerName(player.name));
   if (!current || !member) return Utils.tell(player, "§c你已经不在这个公会中。");
   const message = cleanText(response.formValues?.[0], 200);
   if (!message) return this.openGuildChat(player, current, onBack);
   this.guildChatTicks.set(player.name, system.currentTick);
   current.recentMessages = Array.isArray(current.recentMessages) ? current.recentMessages : [];
   current.recentMessages.push({ sender: player.name, message, createdAt: Date.now() });
   current.recentMessages = current.recentMessages.slice(-20);
   SocialStore.saveGuild(current);
   for (const guildMember of current.members) {
    const target = onlinePlayer(guildMember.name);
    if (target) Utils.tell(target, `§d[公会] §e${player.name}§8：§e${message}`);
   }
   AuditManager.log("guild_chat", player, current.id, `members=${current.members.length}`);
  });
 }

 static openGuildMembers(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const members = [...guild.members].sort((a, b) => Number(b.role === "leader") - Number(a.role === "leader") || a.name.localeCompare(b.name));
  const actions = [];
  const form = new ActionFormData().title(`§l§b${guild.name} · 成员`).body(`§e成员：§e${members.length}`);
  for (const member of members) {
   const online = onlinePlayer(member.name);
   form.button(`${member.role === "leader" ? "§6" : "§8•"} §e${member.name}\n§r§8${member.role === "leader" ? "Leader" : "Member"} · ${online ? "§a在线" : "§8离线"}`, "textures/items/iron_helmet");
   actions.push(() => this.openPlayerCard(player, member.name, () => this.openGuildMembers(player, guild, onBack)));
  }
  form.button("§l§8返回", "textures/ui/undo");
  actions.push(() => this.openGuildHome(player, guild, onBack));
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openGuildInfo(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const leader = normalizePlayerName(guild.leaderName) === normalizePlayerName(player.name);
  const form = new MessageFormData().title(`§l§6[${guild.tag}] ${guild.name}`).body(
   `§e创建时间：§8${new Date(guild.createdAt).toLocaleDateString()}\n§e会长：§e${guild.leaderName}\n\n§e简介：\n§8${guild.description}`
  ).button1(leader ? "§a编辑简介" : "§8返回").button2("§8关闭");
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   if (response.selection === 0 && leader) this.openEditGuildDescription(player, guild, onBack);
   else if (response.selection === 0) this.openGuildHome(player, guild, onBack);
  });
 }

 static openEditGuildDescription(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const form = new ModalFormData().title("§l编辑公会简介").textField("简介（最多80字）", "公会简介", guild.description || "");
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   if (!response.canceled && normalizePlayerName(guild.leaderName) === normalizePlayerName(player.name)) {
    guild.description = cleanText(response.formValues?.[0], 80) || guild.description;
    SocialStore.saveGuild(guild);
    AuditManager.log("guild_edit", player, guild.name, "description");
   }
   this.openGuildHome(player, guild, onBack);
  });
 }

 static openGuildBase(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const leader = normalizePlayerName(guild.leaderName) === normalizePlayerName(player.name);
  const actions = [];
  const location = guild.baseLocation;
  const form = new ActionFormData().title("§l§a公会基地").body(location
   ? `§e维度：§e${location.dimension}\n§e位置：§e${Math.floor(location.x)}, ${Math.floor(location.y)}, ${Math.floor(location.z)}\n§8基地位置只是传送点，不会自动创建公会领地。`
   : "§8公会尚未设置基地位置。基地位置只是传送点，不会自动创建公会领地。"
  );
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };
  if (location) add("§l§a前往公会基地", "textures/items/ender_pearl", () => {
   try {
    player.teleport({ x: location.x, y: location.y, z: location.z }, { dimension: world.getDimension(location.dimension) });
    Utils.sound.teleport(player);
    AuditManager.log("guild_base_visit", player, guild.name, location.dimension);
   } catch { Utils.tell(player, "§c公会基地传送失败。"); }
  });
  if (leader) add("§l§6设置当前位置为基地", "textures/items/emerald", () => {
   guild.baseLocation = { dimension: player.dimension.id, x: player.location.x, y: player.location.y, z: player.location.z };
   SocialStore.saveGuild(guild);
   AuditManager.log("guild_base_set", player, guild.name, `${guild.baseLocation.dimension} ${Math.floor(guild.baseLocation.x)},${Math.floor(guild.baseLocation.y)},${Math.floor(guild.baseLocation.z)}`);
   Utils.tell(player, "§a公会基地位置已更新；没有自动生成领地保护。");
   this.openGuildHome(player, guild, onBack);
  });
  add("§l§8返回", "textures/ui/undo", () => this.openGuildHome(player, guild, onBack));
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openGuildApplications(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const applications = guild.applications || [];
  const actions = [];
  const form = new ActionFormData().title("§l§e公会申请").body(`§e待审核：§e${applications.length}`);
  for (const application of applications) {
   form.button(`§e${application.name}\n§r§8申请加入公会`, "textures/items/paper");
   actions.push(() => this.openGuildApplicationDecision(player, guild, application.name, onBack));
  }
  form.button("§l§8返回", "textures/ui/undo");
  actions.push(() => this.openGuildHome(player, guild, onBack));
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openGuildApplicationDecision(player, guild, applicantName, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const form = new MessageFormData().title("§l公会申请审核").body(`§e${applicantName} §e申请加入 §6[${guild.tag}] ${guild.name}§e。`).button1("§a批准").button2("§c拒绝");
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   const current = SocialStore.getGuild(guild.id);
   if (!current || normalizePlayerName(current.leaderName) !== normalizePlayerName(player.name)) return;
   current.applications = (current.applications || []).filter(entry => normalizePlayerName(entry.name) !== normalizePlayerName(applicantName));
   if (response.selection === 0) {
    if (current.members.length >= (this.settings.guildMaxMembers || 30)) Utils.tell(player, "§c公会成员已满。");
    else if (SocialStore.guildForPlayer(applicantName)) Utils.tell(player, "§c该玩家已经加入其他公会。");
    else {
     current.members.push({ name: applicantName, role: "member", joinedAt: Date.now() });
     SocialStore.setPlayerGuild(applicantName, current.id);
     const applicant = onlinePlayer(applicantName);
     if (applicant) Utils.tell(applicant, `§a你已加入 §e[${current.tag}] ${current.name}§a。`);
     AuditManager.log("guild_join", player, applicantName, current.name);
    }
   }
   SocialStore.saveGuild(current);
   this.openGuildApplications(player, current, onBack);
  });
 }

 static openGuildManagement(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const actions = [];
  const form = new ActionFormData().title("§l§c公会管理").body("§cLeader 操作会立即影响持久化公会数据。");
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };
  add("§l§a邀请在线玩家", "textures/items/emerald", () => this.openGuildInviteList(player, guild, onBack));
  if (guild.members.length > 1) {
   add("§l§c移除成员", "textures/items/redstone_dust", () => this.openGuildRemoveMember(player, guild, onBack));
   add("§l§6移交会长", "textures/items/gold_ingot", () => this.openGuildTransferLeader(player, guild, onBack));
  }
  add("§l§4解散公会", "textures/ui/cancel", () => this.confirmDisbandGuild(player, guild, onBack));
  add("§l§8返回", "textures/ui/undo", () => this.openGuildHome(player, guild, onBack));
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static openGuildInviteList(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const candidates = world.getAllPlayers().filter(target => target.name !== player.name && !SocialStore.guildForPlayer(target.name));
  const actions = [];
  const form = new ActionFormData().title("§l邀请加入公会").body(candidates.length ? "§e选择在线玩家。" : "§8没有可邀请的在线玩家。");
  for (const target of candidates) {
   form.button(`§e${target.name}\n§r§8${dimensionStatus(target)}`, "textures/items/paper");
   actions.push(() => this.sendGuildInvite(player, target, guild, onBack));
  }
  form.button("§l§8返回", "textures/ui/undo");
  actions.push(() => this.openGuildManagement(player, guild, onBack));
  Utils.showForm(player, form, response => actions[response.selection]?.());
 }

 static sendGuildInvite(leader, target, guild, onBack) {
  Utils.tell(leader, `§a已邀请 ${target.name} 加入公会。`);
  const form = new MessageFormData().title("§l§6公会邀请").body(`§e${leader.name} §e邀请你加入 §6[${guild.tag}] ${guild.name}§e。`).button1("§a加入").button2("§c拒绝");
  Utils.showForm(target, form, response => {
   if (!allowOrdinaryAction(target)) return;
   const current = SocialStore.getGuild(guild.id);
   if (response.selection !== 0) return Utils.tell(leader, `§8${target.name} 拒绝了公会邀请。`);
   if (!current || current.leaderName !== leader.name || current.members.length >= (this.settings.guildMaxMembers || 30) || SocialStore.guildForPlayer(target.name)) return Utils.tell(target, "§c公会邀请已经失效。");
   current.members.push({ name: target.name, role: "member", joinedAt: Date.now() });
   current.applications = (current.applications || []).filter(entry => normalizePlayerName(entry.name) !== normalizePlayerName(target.name));
   SocialStore.saveGuild(current);
   SocialStore.setPlayerGuild(target.name, current.id);
   Utils.tell(target, `§a你已加入 §e[${current.tag}] ${current.name}§a。`);
   AuditManager.log("guild_join", leader, target.name, current.name);
  });
  this.openGuildManagement(leader, guild, onBack);
 }

 static openGuildRemoveMember(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const candidates = guild.members.filter(member => member.role !== "leader").map(member => member.name);
  const form = new ModalFormData().title("§l移除公会成员").dropdown("选择成员", candidates);
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   const targetName = candidates[response.formValues?.[0]];
   const current = SocialStore.getGuild(guild.id);
   if (!response.canceled && targetName && current?.leaderName === player.name) {
    current.members = current.members.filter(member => normalizePlayerName(member.name) !== normalizePlayerName(targetName));
    SocialStore.saveGuild(current);
    SocialStore.setPlayerGuild(targetName, "");
    const target = onlinePlayer(targetName);
    if (target) Utils.tell(target, `§c你已被移出公会 ${current.name}。`);
    AuditManager.log("guild_kick", player, targetName, current.name);
   }
   this.openGuildManagement(player, current || guild, onBack);
  });
 }

 static openGuildTransferLeader(player, guild, onBack) {
  if (!allowOrdinaryAction(player)) return false;
  const candidates = guild.members.filter(member => member.role !== "leader").map(member => member.name);
  const form = new ModalFormData().title("§l移交会长").dropdown("选择新会长", candidates);
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   const targetName = candidates[response.formValues?.[0]];
   const current = SocialStore.getGuild(guild.id);
   if (!response.canceled && targetName && current?.leaderName === player.name) {
    current.leaderName = targetName;
    current.members = current.members.map(member => ({ ...member, role: normalizePlayerName(member.name) === normalizePlayerName(targetName) ? "leader" : "member" }));
    SocialStore.saveGuild(current);
    AuditManager.log("guild_transfer", player, targetName, current.name);
    const target = onlinePlayer(targetName);
    if (target) Utils.tell(target, `§a你已成为 ${current.name} 的会长。`);
    Utils.tell(player, `§a会长已移交给 ${targetName}。`);
   }
   this.openGuildHome(player, current || guild, onBack);
  });
 }

 static confirmLeaveGuild(player, guild, onBack) {
  const form = new MessageFormData().title("§l退出公会").body(`§c确定退出 §e[${guild.tag}] ${guild.name}§c？`).button1("§c退出").button2("§8取消");
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   if (response.selection === 0) {
    const current = SocialStore.getGuild(guild.id);
    if (current) {
     current.members = current.members.filter(member => normalizePlayerName(member.name) !== normalizePlayerName(player.name));
     SocialStore.saveGuild(current);
    }
    SocialStore.setPlayerGuild(player.name, "");
    AuditManager.log("guild_leave", player, guild.name, "member left");
    return this.openGuild(player, onBack);
   }
   this.openGuildHome(player, guild, onBack);
  });
 }

 static confirmDisbandGuild(player, guild, onBack) {
  if (GuildWarManager.isWarLocked(guild?.id)) {
   Utils.tell(player, "§c备战或交战期间已锁定解散公会操作！");
   Utils.sound.fail(player);
   return this.openGuildManagement(player, guild, onBack);
  }
  const form = new MessageFormData().title("§l§4解散公会").body(`§c公会成员、申请和基地位置将永久删除，创建费用不会返还。确定解散 ${guild.name}？`).button1("§4永久解散").button2("§8取消");
  Utils.showForm(player, form, response => {
   if (!allowOrdinaryAction(player)) return;
   const current = SocialStore.getGuild(guild.id);
   if (GuildWarManager.isWarLocked(current?.id)) {
    Utils.tell(player, "§c备战或交战期间已锁定解散公会操作！");
    return this.openGuildManagement(player, current || guild, onBack);
   }
   if (response.selection === 0 && current?.leaderName === player.name) {
    if (current.plot) LandManager.releaseGuildPlot(player, current);
    for (const member of current.members) {
     SocialStore.setPlayerGuild(member.name, "");
     const online = onlinePlayer(member.name);
     if (online && online.name !== player.name) Utils.tell(online, `§c公会 ${current.name} 已被解散。`);
    }
    SocialStore.deleteGuild(current.id);
    AuditManager.log("guild_disband", player, current.name, `members=${current.members.length}`);
    Utils.tell(player, "§8公会已解散。");
    return this.openGuild(player, onBack);
   }
   this.openGuildManagement(player, current || guild, onBack);
  });
 }
}
