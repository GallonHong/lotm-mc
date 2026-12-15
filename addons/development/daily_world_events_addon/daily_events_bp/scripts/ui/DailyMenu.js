import { isPvpPlayer, isPvpArea } from "../pvpIsolation.js";
import { world, system } from "@minecraft/server";
import { ActionFormData, MessageFormData, ModalFormData } from "@minecraft/server-ui";
import { DailyQuestManager } from "../daily/DailyQuestManager.js";
import { RewardManager } from "../rewards/RewardManager.js";
import { ACTIVITY_MILESTONES } from "../config.js";
import { EventNodeRegistry } from "../events/EventNodeRegistry.js";
import { WorldEventManager } from "../events/WorldEventManager.js";
import { EVENT_TEMPLATES } from "../events/templates/eventTemplates.js";
import { MERCHANTS } from "../merchants/merchantConfig.js";
import { NpcDialogue } from "./NpcDialogue.js";
import { IntegrationBridge } from "../integration/IntegrationBridge.js";
import { DungeonMenu } from "./DungeonMenu.js";
import { NewsSchedule, publishNews } from "../events/NewsSchedule.js";
import { DailyNewsManager } from "../events/DailyNewsManager.js";
import { HopePostManager } from "../events/HopePostManager.js";

const EVENT_DIMENSIONS = ["minecraft:overworld", "minecraft:nether", "minecraft:the_end"];
const EVENT_DIMENSION_NAMES = ["主世界", "下界", "末地"];

export function isAdmin(player) {
 try { if (player.hasTag("admin")) return true; } catch {}
 try { if (typeof player.isOp === "function" && player.isOp()) return true; } catch {}
 return false;
}

function isUserBusy(value) {
 const reason = String(value?.cancelationReason || value?.cancellationReason || value?.message || value || "").toLowerCase();
 return reason.includes("userbusy") || reason.includes("user busy");
}

function show(player, form, callback, attempt = 0) {
 if (isPvpPlayer(player)) return;
 system.runTimeout(() => form.show(player).then(result => {
  if (isPvpPlayer(player)) return;
  if (!result.canceled) return callback(result);
  if (isUserBusy(result) && attempt < 8) show(player, form, callback, attempt + 1);
 }).catch(error => {
  if (isUserBusy(error) && attempt < 8) return show(player, form, callback, attempt + 1);
  player.sendMessage(`§c[每日委托] 菜单错误: ${error}`);
 }), attempt === 0 ? 2 : 5);
}

function targetText(quest) {
 const names = {
  logs: "任务接取后新获得的原木", rotten: "任务接取后新获得的腐肉", slime: "任务接取后新获得的粘液球",
  leather: "任务接取后新获得的皮革", bones: "任务接取后新获得的骨头",
  hostile: "敌对怪物", t2plus: "T2 以上怪物", elite: "精英怪物",
  any: "任意目标", ammo: "枪械弹药", weapon: "枪械武器"
 };
 return names[quest.targetId] || quest.targetId;
}

export class DailyMenu {
 static open(player) {
  if (isPvpPlayer(player)) return;
  const { state, complete, pending } = DailyQuestManager.summary(player);
  const claimable = state.quests.filter(quest => quest.completed && !quest.claimed).length;
  const form = new ActionFormData().title("§l§6生存联盟 · 今日委托")
   .body(`§f日期：§e${state.dayKey}\n§f今日六选四：§a${Math.min(4,complete)} / 4\n§f活跃度：§6${state.activity} / 100\n§f可领取任务：§e${claimable}\n§f待发物资：§e${pending}`)
   .button("§l§6幸存者通行证", "textures/items/nether_star")
   .button("§l§e查看今日任务", "textures/ui/achievements")
   .button("§l§a领取全部已完成奖励", "textures/ui/gift_square")
   .button("§l§6查看活跃度奖励", "textures/ui/Trade2")
   .button("§l§6希望报", "textures/ui/icon_book_writable")
   .button("§l§4每日突发事件", "textures/ui/infobulb")
   .button("§l§c进入副本行动", "textures/ui/warning_alex")
   .button("§l§a领取待发物资", "textures/ui/inventory_icon")
   .button("§l§6任务中心 · 联盟档案馆", "textures/ui/infobulb");
  show(player, form, result => {
   if (result.selection === 0) {
    try { player.runCommand("scriptevent sapi:bp"); } catch {}
   } else if (result.selection === 1) this.openQuests(player);
   else if (result.selection === 2) {
    const count = DailyQuestManager.claimCompleted(player);
    if (!count) player.sendMessage("§7没有可领取的任务奖励。完成任务后再来看看。\n");
    this.open(player);
   } else if (result.selection === 3) this.openActivity(player);
   else if (result.selection === 4) HopePostManager.open(player, () => this.open(player), isAdmin(player));
   else if (result.selection === 5) this.openNews(player);
   else if (result.selection === 6) DungeonMenu.open(player, () => this.open(player));
   else if (result.selection === 7) {
    const count = RewardManager.claimPending(player);
    if (!count) player.sendMessage("§7暂无可补发物资，或背包空间仍不足。");
    this.open(player);
   } else player.runCommand("scriptevent hope:hub");
  });
 }

 static openNews(player) {
  if (isPvpPlayer(player)) return;
  const entries = DailyNewsManager.listRecent(30);
  const form = new ActionFormData().title("§l§4每日突发事件")
   .body(entries.length ? `§f今日报道：§e${DailyNewsManager.listToday().length}\n§7选择新闻查看事件坐标和详情。` : "§7当前还没有新闻报道。");
  for (const entry of entries) {
   const state = entry.phase === "active" ? "§c进行中" : entry.phase === "success" ? "§a已解决" : "§8已失败";
   form.button(`${state} §f${entry.headline}\n§8${entry.locationName}`, entry.phase === "active" ? "textures/ui/warning_alex" : "textures/ui/infobulb");
  }
  form.button("§7返回", "textures/ui/undo");
  show(player, form, result => {
   const entry = entries[result.selection];
   if (!entry) return this.open(player);
   const detail = new MessageFormData().title(entry.headline).body(DailyNewsManager.formatEntry(entry)).button1("§a返回新闻").button2("§7返回菜单");
   show(player, detail, detailResult => detailResult.selection === 0 ? this.openNews(player) : this.open(player));
  });
 }

 static openQuests(player) {
  if (isPvpPlayer(player)) return;
  const state = DailyQuestManager.ensureState(player);
  const form=new ActionFormData().title("§6每日委托 · 六选四")
   .body("任意四项即可满活跃。前四项各 425 金币，战令进度在完成时同步。\n点击未完成的任务可追踪。");
  for(const q of state.quests){
   const status=q.bonusOnly?"额外完成":q.claimed?"已领取":q.completed?"待领取":q.progress+"/"+q.required;
   form.button((state.pin===q.id&&!q.completed?"§6◆ ":"")+q.title+"\n§7"+status);
  }
  form.button("领取全部已完成奖励").button("返回");
  show(player,form,({selection:i})=>{
   if(i===7)return this.open(player);
   if(i===6 || state.quests[i]?.completed)DailyQuestManager.claimCompleted(player);
   else if(state.quests[i]){DailyQuestManager.track(player,state.quests[i].id);player.sendMessage("§a已追踪 "+state.quests[i].title);return;}
   this.openQuests(player);
  });
 }

 static openActivity(player) {
  if (isPvpPlayer(player)) return;
  const state = DailyQuestManager.ensureState(player);
  if (!Array.isArray(state.activityClaims)) state.activityClaims = [];
  const actions = [];
  const form = new ActionFormData().title("§l§6每日活跃度").body(`§f当前：§e${state.activity}/100\n§7每档一次，100 活跃可累计领取 4300 金币。`);
  for (const milestone of ACTIVITY_MILESTONES) {
   const claimed = state.activityClaims.includes(milestone.value);
   const ready = state.activity >= milestone.value;
   form.button(`${claimed ? "§8" : ready ? "§a领取" : "§7未达成"} ${milestone.value} 活跃\n§7${({25:"500 金币 · 食物",50:"800 金币 · 绷带",75:"1000 金币 · 绿色半成品自选",100:"2000 金币 · 10 游戏券"})[milestone.value]}`, ready ? "textures/ui/gift_square" : "textures/ui/lock_color");
   actions.push(() => {
    if(milestone.value===75 && ready && !claimed){
     const pick=new ActionFormData().title("§a绿色半成品 · 三选一").button("尼龙布").button("工业胶带").button("电子元件");
     return show(player,pick,r=>{DailyQuestManager.claimActivity(player,75,r.selection);this.openActivity(player);});
    }
    if(!DailyQuestManager.claimActivity(player,milestone.value))player.sendMessage("§7该档位尚未达成或已领取。");
    this.openActivity(player);
   });
  }
  form.button("§7返回", "textures/ui/undo");
  actions.push(() => this.open(player));
  show(player, form, result => actions[result.selection]?.());
 }

 static openHelp(player) {
  if (isPvpPlayer(player)) return;
  const body="每天 6 项委托，前 4 项各得 25 活跃。战令按完成进度同步，委托金币另领。\n主线物资可用库存上交，采集委托只算新增物品。";
  const form = new MessageFormData().title("§l任务说明").body(body).button1("§6主线 · 当前目标").button2("§7返回");
  show(player, form, result => {
   if(result.selection===0)player.runCommand("scriptevent hope:journal");
   else this.open(player);
  });
 }
}

export class DailyAdminMenu {
 static open(player) {
  if (isPvpPlayer(player)) return;
  if (!isAdmin(player)) return player.sendMessage("§c仅管理员可使用此菜单。");
  const actions = [];
  const form = new ActionFormData().title("§l§c日常与动态事件管理")
   .body(`§f事件节点：§e${EventNodeRegistry.getNodes().length}\n§f运行事件：§e${WorldEventManager.list().length}\n§7突发事件支持预设、地点名称、维度及手填 X/Y/Z。`);
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };
  add("§l§4发布每日突发事件\n§r§8分类发布 · 每日排期", "textures/ui/infobulb", () => this.startNewsEvent(player));
  add("§l§6编辑希望报\n§r§8发布次日服务器公告", "textures/ui/icon_book_writable", () => HopePostManager.open(player, () => this.open(player), true));
  add("§6主线 · 剧情试跑\n§r§8跳关传送 / 恢复正式进度", "textures/ui/achievements", () => {
   if(isAdmin(player))player.runCommand("scriptevent hope:trial menu");
  });
  add("§a放置委托专员", "textures/ui/FriendsIcon", () => this.spawnCommissioner(player));
  add("§6放置商人 NPC", "textures/ui/MCStore_Gold_large", () => this.openMerchantSpawner(player));
  add("§6创建/手填事件节点", "textures/ui/World", () => this.createNode(player));
  add("§c删除附近事件节点", "textures/ui/trash", () => this.deleteNearbyNode(player));
  add("§4当前位置测试事件", "textures/ui/warning_alex", () => this.startDebugEvent(player));
  add("§e查看运行事件", "textures/ui/magnifyingGlass", () => this.listEvents(player));
  add("§c停止附近事件", "textures/ui/cancel", () => {
   player.sendMessage(WorldEventManager.stopNear(player) ? "§a已停止附近事件。" : "§7附近没有运行事件。");
   this.open(player);
  });
  add("§d重置自己的今日任务", "textures/ui/refresh", () => {
   DailyQuestManager.ensureState(player, true);
   player.sendMessage("§a已重新生成自己的今日任务。");
   this.open(player);
  });
  add("§7打开玩家委托菜单", "textures/ui/undo", () => DailyMenu.open(player));
  show(player, form, result => actions[result.selection]?.());
 }

 static spawnCommissioner(player) {
  try {
   let entity;
   try { entity = player.dimension.spawnEntity("minecraft:npc", player.location); }
   catch { entity = player.dimension.spawnEntity("daily:commissioner", player.location); }
   entity.nameTag = "§6生存联盟委托专员";
   const native = NpcDialogue.assignScene(player, entity, "daily_commissioner", "daily_commissioner_main");
   player.sendMessage(native ? "§a委托专员已放置。右键/长按打开原生 NPC 委托对话。" : "§e委托专员已放置，但原生对话初始化失败，将使用兼容菜单。");
  } catch (error) { player.sendMessage(`§c放置失败：${error}`); }
  this.open(player);
 }

 static openMerchantSpawner(player) {
  if (isPvpPlayer(player)) return;
  const merchants = Object.values(MERCHANTS);
  const form = new ActionFormData().title("§l放置商人 NPC").body("§7商人名称、台词、按钮和商店分类均可在配置文件中继续修改。");
  for (const merchant of merchants) form.button(`${merchant.name}\n§r§8${merchant.description}`, "textures/ui/MCStore_Gold_large");
  form.button("§7返回", "textures/ui/undo");
  show(player, form, result => {
   const merchant = merchants[result.selection];
   if (!merchant) return this.open(player);
   this.spawnMerchant(player, merchant);
  });
 }

 static spawnMerchant(player, merchant) {
  try {
   let entity;
   try { entity = player.dimension.spawnEntity("minecraft:npc", player.location); }
   catch { entity = player.dimension.spawnEntity("daily:merchant", player.location); }
   entity.nameTag = merchant.name;
   const native = NpcDialogue.assignScene(player, entity, merchant.tag, merchant.scene);
   player.sendMessage(native ? `§a已放置 ${merchant.name}§a。` : `§e已放置 ${merchant.name}§e，但原生对话初始化失败，将使用兼容菜单。`);
  } catch (error) { player.sendMessage(`§c放置商人失败：${error}`); }
  this.open(player);
 }

 static createNode(player) {
  const templateNames = [`全部 ${Object.keys(EVENT_TEMPLATES).length} 类随机`, ...Object.values(EVENT_TEMPLATES).map(value => `${value.name}${value.zones?.includes("safe") ? "（仅安全区）" : value.zones?.includes("outlaw") && value.zones.length === 1 ? "（仅非法制区）" : ""}`)];
  const templateIds = [null, ...Object.keys(EVENT_TEMPLATES)];
  const currentDimension = Math.max(0, EVENT_DIMENSIONS.indexOf(player.dimension.id));
  const form = new ModalFormData().title("创建人工事件节点")
   .textField("节点名称", "废弃加油站", "新事件节点")
   .dropdown("允许事件", templateNames, 0)
   .dropdown("维度", EVENT_DIMENSION_NAMES, currentDimension)
   .textField("X 坐标", "例如 1280", String(Number(player.location.x.toFixed(1))))
   .textField("Y 坐标", "例如 64", String(Number(player.location.y.toFixed(1))))
   .textField("Z 坐标", "例如 -640", String(Number(player.location.z.toFixed(1))))
   .textField("触发半径", "35", "35")
   .textField("冷却分钟", "20", "20");
  show(player, form, result => {
   const [name, typeIndex, dimensionIndex, x, y, z, radius, cooldown] = result.formValues;
   const selected = templateIds[Number(typeIndex) || 0];
   const dimensionId = EVENT_DIMENSIONS[Number(dimensionIndex) || 0];
   const node = EventNodeRegistry.addAt(player, name, dimensionId, { x: Number(x), y: Number(y), z: Number(z) }, selected ? [selected] : Object.keys(EVENT_TEMPLATES), radius, cooldown);
   const zone = node ? IntegrationBridge.resolveZone(node.dimension, node.location) : null;
   const zoneLabel = zone?.type === "severe" ? "§4重度感染区" : zone?.type === "outlaw" ? "§4非法制区·高危" : zone?.type === "safe" ? "§a安全区" : "§e法制区·常规";
   player.sendMessage(node ? `§a已创建节点 ${node.name}。§7当前区域：${zoneLabel}` : "§c创建节点失败。");
   this.open(player);
  });
 }

 static startNewsEvent(player, category = null) {
  if (!isAdmin(player)) return;
  const all = DailyNewsManager.presetList();
  if (!category) {
   const categories = [...new Set(all.map(p => p.category))];
   const form = new ActionFormData().title("每日突发事件").body("选择通报类别，或管理已保存的每日排期。");
   for (const name of categories) form.button(name);
   form.button("管理每日排期").button("返回");
   return show(player,form,({selection}) => {
    if (categories[selection]) return this.startNewsEvent(player,categories[selection]);
    if (selection === categories.length) return this.newsPlans(player);
    this.open(player);
   });
  }
  const presets = all.filter(p => p.category === category);
  const form = new ActionFormData().title(category);
  for (const value of presets) {
   const template = EVENT_TEMPLATES[value.eventTemplateId];
   const scope = template?.zones?.includes("safe") ? "仅安全区" : template?.zones?.length === 1 && template.zones[0] === "outlaw" ? "仅非法制区" : "法制区/荒野";
   form.button(`§f${value.headline}\n§8${value.category} | 危险 ${value.danger} | ${scope}`, "textures/ui/warning_alex");
  }
  form.button("§7返回", "textures/ui/undo");
  show(player, form, result => {
   const preset = presets[result.selection];
   if (!preset) return this.startNewsEvent(player);
   this.configureNewsEvent(player, preset);
  });
 }

 static newsPlans(player) {
  if (!isAdmin(player)) return;
  const rows = NewsSchedule.list().sort((a,b) => a.time.localeCompare(b.time));
  const form = new ActionFormData().title("每日排期").body(rows.length ? "选择排期进行管理。" : "尚无排期。选择事件后可设置每天发布时间。");
  for (const row of rows) form.button(`${row.enabled ? "" : "[停用] "}${row.time} · ${row.name}\n${DailyNewsManager.presetList().find(p => p.id === row.presetId)?.headline || row.presetId}`);
  form.button("返回");
  show(player,form,({selection}) => {
   const row = rows[selection];
   if (!row) return this.startNewsEvent(player);
   const menu = new ActionFormData().title(row.name).body(`每天 ${row.time} · ${row.dimension} · ${row.location.x}, ${row.location.y}, ${row.location.z}`)
    .button("修改时间和地点").button(row.enabled ? "停用" : "启用").button("删除排期").button("返回");
   show(player,menu,({selection}) => {
    if (!isAdmin(player)) return;
    const current = NewsSchedule.list().find(p => p.id === row.id);
    if (!current) return this.newsPlans(player);
    const preset = DailyNewsManager.presetList().find(p => p.id === current.presetId);
    if (selection === 0 && preset) return this.configureNewsEvent(player,preset,current);
    if (selection === 1) NewsSchedule.put({...current,enabled:!current.enabled});
    if (selection === 2) NewsSchedule.remove(current.id);
    this.newsPlans(player);
   });
  });
 }

 static configureNewsEvent(player, preset, existing = null) {
  if (!isAdmin(player)) return;
  const pos = existing?.location ?? player.location;
  const dimension = existing?.dimension ?? player.dimension.id;
  const form = new ModalFormData().title(preset.headline)
   .textField("新闻地点名称", "例如：曙光主城南门", existing?.name || "未命名事件区域")
   .dropdown("事件维度", EVENT_DIMENSION_NAMES, Math.max(0,EVENT_DIMENSIONS.indexOf(dimension)))
   .textField("X 坐标", "1280", String(Number(pos.x.toFixed(1))))
   .textField("Y 坐标（上下 24 格内校正地面）", "64", String(Number(pos.y.toFixed(1))))
   .textField("Z 坐标", "-640", String(Number(pos.z.toFixed(1))));
  if (!existing) form.dropdown("发布方式",["立即全服发布","每天定时发布"],0);
  form.textField("每日时间（北京时间，立即发布可忽略）","HH:MM",existing?.time || "20:30");
  show(player,form,({formValues}) => {
   if (!isAdmin(player)) return;
   const [name,index,x,y,z] = formValues;
   const scheduled = existing || formValues[5] === 1;
   const time = String(formValues[existing ? 5 : 6]).trim();
   const normalized = [x,y,z].every(v => String(v).trim()) && EventNodeRegistry.normalizeLocation(EVENT_DIMENSIONS[index],{x,y,z});
   if (!normalized || (scheduled && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) {
    player.sendMessage("§c请检查坐标和每日时间，时间格式为 HH:MM。");
    return this.configureNewsEvent(player,preset,existing);
   }
   const id = existing?.id || Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,7);
   const plan = {id,presetId:preset.id,name:String(name).trim().slice(0,48) || "事件区域",...normalized,time,enabled:existing?.enabled ?? true};
   this.prepareNewsEvent(player,preset,plan,Boolean(scheduled),Boolean(existing));
  });
 }

 static prepareNewsEvent(player,preset,plan,scheduled,editing) {
  const dimension = world.getDimension(plan.dimension);
  const areaId = "daily_news_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,6);
  const x=Math.floor(plan.location.x), y=Math.floor(plan.location.y), z=Math.floor(plan.location.z);
  try { dimension.runCommand(`tickingarea add ${x-12} ${Math.max(-64,y-32)} ${z-12} ${x+12} ${Math.min(319,y+32)} ${z+12} ${areaId} true`); } catch {}
  system.runTimeout(() => {
   try {
    if (!isAdmin(player)) return;
    const ground = EventNodeRegistry.resolveGround(plan.dimension,plan.location);
    if (!ground) return player.sendMessage("§c没有找到可用地面，请调整坐标。");
    plan.location = ground;
    const template = EVENT_TEMPLATES[preset.eventTemplateId];
    const zone = IntegrationBridge.resolveZone(plan.dimension,ground);
    if ((zone.type === "safe" && !template.allowSafeZone) || (template.zones && !template.zones.includes(zone.type))) return player.sendMessage("§c该事件不能在所选区域发布。");
    if (scheduled) {
     if (editing && !NewsSchedule.list().some(p => p.id === plan.id)) return player.sendMessage("§c排期已删除。");
     NewsSchedule.put(plan);
     player.sendMessage(`§a已保存每日排期：${plan.time} · ${preset.headline}`);
    } else player.sendMessage(publishNews(plan,undefined,player) ? "§a已全服通报，行动限时 10 分钟。" : "§c发布失败，请检查区域限制或附近活动。");
   } catch (error) { console.warn("[DailyEvents] 新闻配置失败",error); try { player.sendMessage("§c保存或发布失败。"); } catch {} }
   finally { try { dimension.runCommand(`tickingarea remove ${areaId}`); } catch {} }
  },30);
 }

 static deleteNearbyNode(player) {
  const nodes = EventNodeRegistry.nearby(player, 100).sort((a, b) => Math.hypot(a.location.x - player.location.x, a.location.z - player.location.z) - Math.hypot(b.location.x - player.location.x, b.location.z - player.location.z));
  const form = new ActionFormData().title("删除附近节点").body(nodes.length ? "§7选择节点。" : "§7附近 100 格没有节点。");
  for (const node of nodes) form.button(`${node.name}\n§8${Math.floor(distance2d(node.location, player.location))} 格`, "textures/ui/trash");
  form.button("§7返回", "textures/ui/undo");
  show(player, form, result => {
   const node = nodes[result.selection];
   if (node) player.sendMessage(EventNodeRegistry.remove(node.id) ? "§a节点已删除。" : "§c删除失败。");
   this.open(player);
  });
 }

 static startDebugEvent(player) {
  const ids = Object.keys(EVENT_TEMPLATES);
  const form = new ActionFormData().title("测试事件").body("§7测试节点不会保存；安全区只允许启动叛军入侵事件。");
  for (const id of ids) form.button(EVENT_TEMPLATES[id].name, "textures/ui/warning_alex");
  form.button("§7返回", "textures/ui/undo");
  show(player, form, result => {
   const id = ids[result.selection];
   if (!id) return this.open(player);
   const node = { id: `debug_${Date.now().toString(36)}`, name: "调试节点", dimension: player.dimension.id, location: { ...player.location }, allowedEvents: [id], cooldownUntil: 0, cooldownMinutes: 1 };
   player.sendMessage(WorldEventManager.start(node, id, player) ? `§a已启动 ${EVENT_TEMPLATES[id].name}。` : "§c启动失败：当前位置可能是安全区或已有事件。");
   this.open(player);
  });
 }

 static listEvents(player) {
  const active = WorldEventManager.list();
  const body = active.length ? active.map(value => `${EVENT_TEMPLATES[value.templateId]?.name || value.templateId} | ${value.zoneType === "outlaw" ? "非法制区" : value.zoneType === "safe" ? "安全区入侵" : "法制区"} | ${value.state} | ${value.nodeId}`).join("\n") : "§7当前没有运行事件。";
  const form = new MessageFormData().title("运行事件").body(body).button1("刷新").button2("返回");
  show(player, form, result => result.selection === 0 ? this.listEvents(player) : this.open(player));
 }
}

function distance2d(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
