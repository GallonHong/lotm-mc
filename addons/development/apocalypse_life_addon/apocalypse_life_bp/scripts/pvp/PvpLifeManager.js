import { ActionFormData, MessageFormData } from "@minecraft/server-ui";
import { forPlayersOnLoad } from "../runtime/online.js";
import { world, system, ItemStack, LocationWaypoint, WaypointTexture, ScriptEventSource } from "@minecraft/server";
import { DRONE_REGISTRY } from "../drones/DroneConstants.js";
import { DroneClass } from "../drones/DroneClass.js";
import { DroneGarageManager } from "../drones/DroneGarageManager.js";
import { ManualControlSession } from "../drones/ManualControlSession.js";
import { DownedRescueManager } from "../rescue/DownedRescueManager.js";
import { createJumpHold, readJumpPressed, updateJumpHold } from "../rescue/JumpHoldInput.js";
import { deploymentState, participant, matchId, team, lifeState, saveLifeState, matchItem, canPlayerAct, MEDICAL_TYPES } from "./PvpLifePolicy.js";

/** Life owns only its own state. Never roll back the real drone hangar. */
export class PvpLifeManager {
 static jumpHolds = new Map();
 static surrenderMenus = new Map();
 static deploymentMenus = new Map();
 static chatSurrenderAvailable = false;

 static objectives = new Map();
 static participants = new Map();
 static downedPlayers = new Map();
 static maintenanceId;
 static inputId;

 static watch(player) {
  this.participants.set(player.id, player);
  if(this.maintenanceId===undefined)this.maintenanceId=system.runInterval(()=>this.maintain(),20);
  if(player.hasTag('pvp:downed')&&!player.hasTag('pvp:downed_waiting')&&!player.hasTag('pvp:dead')){
   this.downedPlayers.set(player.id,player);
   if(this.inputId===undefined)this.inputId=system.runInterval(()=>this.tickSurrender(),1);
  }
 }

 static stopInput(id) {
  this.downedPlayers.delete(id);
  this.jumpHolds.delete(id);
  this.surrenderMenus.delete(id);
  if(!this.downedPlayers.size&&this.inputId!==undefined){
   system.clearRun(this.inputId);this.inputId=undefined;
  }
 }

 static forget(id) {
  this.stopInput(id);
  this.participants.delete(id);
  this.deploymentMenus.delete(id);
  if(!this.participants.size&&this.maintenanceId!==undefined){
   system.clearRun(this.maintenanceId);this.maintenanceId=undefined;
  }
 }

 static resume(player) {
  if(!player?.isValid)return;
  if(participant(player)||lifeState(player)||this.objectives.has(player.id)||
     world.getDynamicProperty('pvp:drone_crash:'+player.id))this.watch(player);
 }

 static syncObjective(p) {
  if(!participant(p)||!p.hasTag('pvp:active')||p.hasTag('pvp:dead')||p.hasTag('pvp:downed')||p.dimension.id!=='minecraft:overworld'){
   this.updateObjective(p,null);
   return;
  }
  const prefix='pvp:objective:'+matchId(p)+':';
  const tag=p.getTags().find(t=>t.startsWith(prefix));
  const [point,...coords]=tag?.slice(prefix.length).split(':')||[];
  const xyz=coords.map(Number);
  if(!point||xyz.length!==3||!xyz.every(Number.isFinite))return this.updateObjective(p,null);
  this.updateObjective(p,xyz);
  if(!this.objectives.has(p.id)){
   const [x,y,z]=xyz,loc=p.location;
   p.onScreenDisplay.setActionBar('§b'+point+' 据点 §f'+Math.round(Math.hypot(x-loc.x,y-loc.y,z-loc.z))+' 格');
  }
 }

 static updateObjective(p, position) {
  const old=this.objectives.get(p.id);
  if(!old&&!position)return;
  try {
   const key=position && [matchId(p),p.dimension.id,...position].join("/");
   const bar=p.locatorBar;
   if(old){
    const present=bar.hasWaypoint(old.marker);
    if(present&&old.key===key)return;
    if(present)bar.removeWaypoint(old.marker);
    this.objectives.delete(p.id);
   }
   if(!position)return;
   const [x,y,z]=position;
   const marker=new LocationWaypoint({dimension:p.dimension,x,y,z},
    {textureBoundsList:[{lowerBound:0,texture:WaypointTexture.Circle}]},
    {red:0.04,green:0.92,blue:1});
   bar.addWaypoint(marker);
   if(!bar.hasWaypoint(marker))throw new Error('Waypoint not retained');
   this.objectives.set(p.id,{key,marker});
  } catch(error) {
   if(!this.locatorWarning){this.locatorWarning=true;console.warn("[PvpLife] Locator unavailable: "+error);}
  }
 }

 static showTrail(event) {
  const {message,sourceEntity:p}=event;
  if(event.sourceType!==ScriptEventSource.Entity||event.sourceBlock||p?.typeId!=='minecraft:player'||!p.isValid||
     !participant(p)||!p.hasTag('pvp:active')||p.hasTag('pvp:downed')||p.hasTag('pvp:downed_waiting')||
     p.hasTag('pvp:dead')||p.dimension.id!=='minecraft:overworld'||typeof message!=='string'||message.length>1024)return;
  const versioned=message.startsWith('v1:');
  if(!versioned&&!message.startsWith('['))return;
  let payload;
  try{payload=JSON.parse(versioned?decodeURIComponent(message.slice(3)):message);}catch{return;}
  if(!Array.isArray(payload)||payload.length!==(versioned?7:5))return;
  const [id,point,remaining,hint,marks,recipient,sent]=payload;
  if(versioned&&(recipient!==p.id||!Number.isSafeInteger(sent)||sent>system.currentTick||system.currentTick-sent>20))return;
  // Legacy arrays carry no timestamp. For both formats the current objective
  // tag is authoritative, including after a rotation or arrival at the point.
  if(typeof id!=='string'||!id||matchId(p)!==id||!/^[ABC][12]$/.test(point)||
     !p.getTags().some(t=>t.startsWith('pvp:objective:'+id+':'+point+':'))||
     !Number.isSafeInteger(remaining)||remaining<0||remaining>2000||
     !['','爬梯上楼','沿梯下楼','穿过木门','回头','向右','向左','沿金色光点前进','沿青色光点前进','返回引导路线'].includes(hint)||
     !Array.isArray(marks)||marks.length>10||
     !marks.every(m=>Array.isArray(m)&&m.length===3&&m.every(Number.isFinite)))return;
  const loc=p.location;
  for(const [x,y,z] of marks){
   if(Math.hypot(x-loc.x,y-loc.y,z-loc.z)<24)p.spawnParticle('sapi:objective_trail',{x,y,z});
  }
  // The team panel owns distance. Keep the actionbar free for ammo and vitals.
 }

 static init() {
  world.afterEvents?.playerLeave?.subscribe(({playerId})=>{this.forget(playerId);this.objectives.delete(playerId);});
  // Spawn handlers in the core restore tags and the downed position first.
  world.afterEvents?.playerSpawn?.subscribe(({player})=>system.run(()=>this.resume(player)));
  forPlayersOnLoad(player=>this.resume(player));
  this.chatSurrenderAvailable = !!world.beforeEvents?.chatSend?.subscribe;
  if (!this.chatSurrenderAvailable) console.warn("[PvpLife] chatSend is unavailable; use the core PvP surrender menu.");
  world.beforeEvents?.chatSend?.subscribe(event => {
   if (!["!giveup", "!放弃"].includes(event.message.trim().toLowerCase())) return;
   const player = event.sender;
   if (!participant(player) || !player.hasTag("pvp:downed") || !player.hasTag("pvp:active") || player.hasTag("pvp:downed_waiting") || player.hasTag("pvp:dead")) return;
   event.cancel = true;
   system.run(() => this.showSurrenderMenu(player));
  });
  world.beforeEvents?.itemUse?.subscribe(event => {
   const player = event.source, item = event.itemStack;
   if (!canPlayerAct(player)) { event.cancel = true; return; }
   if (item?.typeId!=="minecraft:bread"&&!MEDICAL_TYPES.includes(item?.typeId)) return;
   const marked = item.getLore().some(line => line.startsWith("PVP_MATCH:"));
   if (marked && (!participant(player) || !player.hasTag("pvp:active") || player.hasTag("pvp:dead") || !matchItem(item, matchId(player)))) event.cancel = true;
  });
  system.afterEvents?.scriptEventReceive?.subscribe(event => {
   if(event.id==='pvp:trail'){
    try{this.showTrail(event);}
    catch(error){if(!this.trailWarning){this.trailWarning=true;console.warn('[PvpLife] Trail unavailable: '+error);}}
    return;
   }
   if (!["pvp:deploy_menu", "pvp:probe", "pvp:prepare", "pvp:start", "pvp:downed", "pvp:revived", "pvp:death", "pvp:finish", "pvp:med_supply"].includes(event.id)) return;
   try {
    const request = JSON.parse(event.message);
    if(typeof request.playerId!=="string")return;
    const player = world.getEntity(request.playerId);
    if(event.id==='pvp:probe'){
     if(!event.sourceEntity&&player?.typeId==='minecraft:player'&&/^[a-z0-9]{1,32}$/.test(request.matchId))
      player.addTag('pvp:probe_life:'+request.matchId);
     return;
    }
    if (player?.typeId!=="minecraft:player" || !participant(player) || matchId(player) !== request.matchId) return;
    if (event.sourceEntity?.typeId === "minecraft:player" && event.sourceEntity.id !== player.id) return;
    if(event.id==="pvp:deploy_menu"){
     if(!event.sourceEntity) this.showDeployment(player,request.matchId);
     return;
    }
    this.watch(player);
    if (event.id === "pvp:prepare") this.prepare(player, request.matchId);
    else if (event.id === "pvp:start") this.start(player, request.matchId);
    else if (event.id === "pvp:downed") this.down(player);
    else if (event.id === "pvp:revived") this.stopInput(player.id);
    else if (event.id === "pvp:death") this.disableDrone(player, "death");
    else if (event.id === "pvp:finish") this.finish(player, request.matchId);
    else this.supply(player);
   } catch (error) { console.warn(`[PvpLife] ${event.id}: ${error}`); }
  });
  // Core owns native death -> downed -> final death. An entityDie callback here
  // races the core's first-death tag transition and would recall a surviving drone.
  // Only pvp:death / pvp:dead is authoritative for final-death recall.
  world.afterEvents?.itemCompleteUse?.subscribe(({ source, itemStack }) => {
   if (!participant(source) || !canPlayerAct(source) || !MEDICAL_TYPES.includes(itemStack?.typeId)) return;
   const state = lifeState(source);
   if (!state || state.status !== "active" || state.matchId !== matchId(source) || !matchItem(itemStack, state.matchId)) return;
   // Credit only a completed consumption. Dropping or sharing never creates more.
   state.pendingMedicine ||= {};
   state.pendingMedicine[itemStack.typeId] = Math.min(4, (state.pendingMedicine[itemStack.typeId] || 0) + 1);
   saveLifeState(source, state);
   system.run(() => this.supply(source));
  });
 }

 static maintain() {
   for (const [id,player] of this.participants) {
    try {
     if(!player.isValid){this.forget(id);continue;}
     this.syncObjective(player);
     DroneGarageManager.recoverPvpCrash(player);
     const state = lifeState(player);
     if (!state) { if(!participant(player)&&!this.objectives.has(id))this.forget(id);continue; }
     if (!participant(player) || state.matchId !== matchId(player)) {
      // Interrupted restore must not leave a combat drone or controller behind.
      this.disableDrone(player, "interrupted");
      if(!this.objectives.has(id))this.forget(id);
      continue;
     }
     const drone = DroneClass.getActiveDrone(player.id);
     if (state.status === "active" && drone && !state.disabled) {
      if ((drone.entityId || drone.entity?.id) !== state.entityId) this.disableDrone(player, "identity_changed");
      else {
       this.syncEntityTags(player, drone.entity);
       this.persistDrone(player, drone);
      }
     }
     if (player.hasTag("pvp:dead")) this.disableDrone(player, "death");
     else if (player.hasTag("pvp:downed")) { this.watch(player);this.down(player); }
     if(state.pendingBread||MEDICAL_TYPES.some(type=>state.pendingMedicine?.[type]>0))this.supply(player);
    } catch (error) { console.warn(`[PvpLife] Tick pending: ${error}`); }
   }
 }

 static tickSurrender() {
  for (const [playerId,player] of this.downedPlayers) {
   if (!player.isValid || !participant(player) || !player.hasTag("pvp:active") || !player.hasTag("pvp:downed") || player.hasTag("pvp:downed_waiting") || player.hasTag("pvp:dead")) {
    this.stopInput(playerId);
    continue;
   }
   const id = matchId(player);
   if (!id) { this.stopInput(playerId); continue; }
   let hold = this.jumpHolds.get(player.id);
   if (!hold || hold.matchId !== id) {
    hold = { ...createJumpHold(), matchId: id };
    this.jumpHolds.set(player.id, hold);
    this.surrenderMenus.delete(player.id);
   }
   try {
    if(!hold.anchor)hold.anchor={...player.location};
    const a=hold.anchor,b=player.location;
    if(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>.03){player.clearVelocity();player.teleport(a);}
    const pressed=readJumpPressed(player);
    const submit=updateJumpHold(hold,pressed);
    if(!hold.lastHint||hold.lastTicks!==hold.ticks||system.currentTick-hold.lastHint>=10){
     const n=Math.floor(hold.ticks/6);
     const text=hold.ticks?'§c放弃救援  '+'◆'.repeat(n)+'§7'+'◇'.repeat(10-n)+' §f'+(hold.ticks/20).toFixed(1)+'/3秒':
      pressed&&!hold.armed?'§e松开跳跃，再长按3秒放弃救援':'§e等待救援 · 长按跳跃3秒放弃 · 也可使用比赛菜单';
     player.onScreenDisplay?.setActionBar(text);
     hold.lastHint=system.currentTick;hold.lastTicks=hold.ticks;
    }
    if(!submit)continue;
    this.requestSurrender(player, id);
   } catch (error) {
     this.jumpHolds.set(player.id, { ...createJumpHold(), matchId: id });
     console.warn(`[PvpLife] Surrender request failed: ${error}`);
     try { player.sendMessage(this.chatSurrenderAvailable
      ? "§e放弃请求未成功，请松开跳跃后重试，或聊天输入 !giveup 打开确认菜单。"
      : "§e放弃请求未成功，请松开跳跃后重试，或使用 PVP 菜单；当前环境没有聊天确认入口。"); } catch {}
    }
  }
 }

 static requestSurrender(player, id) {
  if (!player?.isValid || player.typeId !== "minecraft:player" || !participant(player) || !player.hasTag("pvp:active") ||
   !player.hasTag("pvp:downed") || player.hasTag("pvp:downed_waiting") || player.hasTag("pvp:dead") || !id || matchId(player) !== id) return false;
  player.runCommand(`scriptevent pvp:surrender ${JSON.stringify({ matchId: id })}`);
  return true;
 }

 static async showSurrenderMenu(player) {
  const id = matchId(player);
  if (!player?.isValid || !participant(player) || !player.hasTag("pvp:downed") || !player.hasTag("pvp:active") ||
   player.hasTag("pvp:dead") || player.hasTag("pvp:downed_waiting") || !id || this.surrenderMenus.has(player.id)) return;
  let hold = this.jumpHolds.get(player.id);
  if (!hold || hold.matchId !== id) {
   hold = { ...createJumpHold(), matchId: id };
   this.jumpHolds.set(player.id, hold);
  }
  this.surrenderMenus.set(player.id, hold);
  try {
   const result = await new MessageFormData().title("PVP：放弃救援")
    .body("确认放弃本次救援并计为阵亡？此操作不能撤销。")
    .button1("继续等待救援").button2("确认放弃").show(player);
   if (!result.canceled && result.selection === 1 && this.jumpHolds.get(player.id) === hold) this.requestSurrender(player, id);
  } catch (error) {
   console.warn(`[PvpLife] Surrender menu pending: ${error}`);
  } finally {
   if (this.surrenderMenus.get(player.id) === hold) this.surrenderMenus.delete(player.id);
  }
 }

 static async showDeployment(player,id){
  if(this.deploymentMenus.get(player.id)===id)return;
  const owner=player.id;
  this.deploymentMenus.set(owner,id);
  try{
   if(DroneClass.getActiveDrone(owner))return player.sendMessage("§e已有无人机伴飞，本局不能更换。");
   if(!deploymentState(player,id))return player.sendMessage("§e当前无法部署，已出战的机体本局不能再次放飞。");
   const hangar=DroneGarageManager.getHangarData(player);
   const choices=Object.values(DRONE_REGISTRY).filter(c=>{
    const item=hangar.drones[c.id];
    return c.id!=="camel" && c.entityType!=="makercamp_dr:inventory_drone" &&
     item && !item.scrapped && item.durability>0 && item.fuel>0;
   });
   if(!choices.length)return player.sendMessage("§e没有可用的非货运无人机，请赛前检查机库、电量和耐久。");
   const form=new ActionFormData().title("赛场机库").body("选择一台无人机自动伴飞。每局仅可部署一次，消耗实际电量和耐久，阵亡后停用。");
   for(const c of choices){
    const item=hangar.drones[c.id];
    form.button(c.tier.color+c.name+"\n§7耐久 "+Math.floor(item.durability)+"/"+item.maxDurability+"　电量 "+Math.floor(item.fuel)+"%");
   }
   const reply=await form.button("取消").show(player);
   const choice=choices[reply.selection];
   if(reply.canceled||!choice||this.deploymentMenus.get(owner)!==id||!deploymentState(player,id))return;
   DroneGarageManager.summonDrone(player,choice.id,{matchId:id,sync:e=>this.syncEntityTags(player,e)});
  }catch(error){
   console.warn("[PvpLife] Deployment: "+error);
   if(player?.isValid)player.sendMessage("§e机库暂时无法使用，请稍后重试。");
  }finally{
   if(this.deploymentMenus.get(owner)===id)this.deploymentMenus.delete(owner);
  }
 }

 static prepare(player, id) {
  DroneGarageManager.recoverPvpCrash(player);
  const previous = lifeState(player);
  player.removeTag("pvp:life_ready");
  player.removeTag("pvp:rescue_life_ready");
  player.removeTag("pvp:life_finished");
  player.removeTag("pvp:life_rejected");
  if (previous) {
   if (previous.matchId === id) { player.addTag("pvp:life_ready"); player.addTag("pvp:rescue_life_ready"); return; }
   player.addTag("pvp:life_rejected"); return;
  }
  const drone = DroneClass.getActiveDrone(player.id);
  if (DownedRescueManager.isPlayerDowned(player) || (drone && (drone.droneId === "camel" || drone.entity?.typeId === "makercamp_dr:inventory_drone"))) {
   player.addTag("pvp:life_rejected");
   player.sendMessage("§c[PVP] 倒地状态或负重无人机不能进入比赛，请先恢复/收回。");
   return;
  }
  DroneClass.exitManualControl(player);
  if (!ManualControlSession.recover(player)) { player.addTag("pvp:life_rejected"); return; }
  if (drone && (!drone.entity?.isValid || drone.crashHandled || drone.entity.getComponent("minecraft:health")?.currentValue <= 0)) {
   player.addTag("pvp:life_rejected"); return;
  }
  const state = { version: 1, matchId: id, status: "prepared", disabled: !drone, available: !drone,
   entityId: drone?.entityId || null, droneId: drone?.droneId || null,
   pendingMedicine: {}, initialMedicine: false };
  saveLifeState(player, state);
  if (drone) { drone.pvpMatchId = id; this.persistDrone(player, drone); }
  player.addTag("pvp:life_ready");
  player.addTag("pvp:rescue_life_ready");
 }

 static start(player, id) {
  const state = lifeState(player);
  if (!state || state.matchId !== id || !player.hasTag("pvp:active")) return;
  const drone = DroneClass.getActiveDrone(player.id);
  if (!state.disabled && state.status === "prepared") {
   if (drone?.entity?.isValid && (drone.entityId || drone.entity.id) === state.entityId) {
    drone.entity.teleport({ x: player.location.x, y: player.location.y + 2, z: player.location.z }, { dimension: player.dimension });
    this.syncEntityTags(player, drone.entity);
   } else {
    // Reload never silently resurrects a permitted drone or replaces it with a new one.
    state.disabled = true;
   }
  }
  state.status = "active";
  if (!state.initialMedicine) {
   state.initialMedicine = true;
   state.pendingBread = true;
   state.pendingMedicine = Object.fromEntries(MEDICAL_TYPES.map(id => [id, 2]));
  }
  saveLifeState(player, state);
  this.supply(player);
 }

 static down(player) {
  // A delayed notification must not interrupt control after a successful revive.
  // FPV must exit immediately, including the native-respawn waiting window.
  if (!player.hasTag("pvp:downed") || player.hasTag("pvp:dead")) return;
  if (DroneClass.isPlayerInManualControl(player)) DroneClass.exitManualControl(player);
  if (!ManualControlSession.recover(player)) throw new Error("downed manual recovery pending");
  // Do not disable/recall the drone or begin the ordinary-world rescue protocol.
 }

 static persistDrone(player, drone) {
  // Live durability/fuel remain the real hangar, including real crash penalties.
  if (!drone || drone.crashHandled) return;
  const hangar = DroneGarageManager.getHangarData(player);
  const stored = hangar.drones[drone.droneId];
  if (!stored || stored.scrapped) return;
  if(stored.durability===Math.max(0,drone.durability)&&stored.fuel===Math.max(0,drone.fuel))return;
  stored.durability = Math.max(0, drone.durability);
  stored.fuel = Math.max(0, drone.fuel);
  player.setDynamicProperty("ab_dr:hangar_v1", JSON.stringify(hangar));
 }

 static syncEntityTags(player, entity) {
  if (!entity?.isValid) return;
  const desired=new Set(["pvp:participant","pvp:drone",`pvp:match:${matchId(player)}`,`pvp:owner:${player.id}`]);
  const side=team(player);
  if(side)desired.add('pvp:team:'+side);
  for(const tag of ["pvp:active","pvp:protected","pvp:dead"])if(player.hasTag(tag))desired.add(tag);
  for(const tag of entity.getTags())if(tag.startsWith('pvp:')&&!desired.delete(tag))entity.removeTag(tag);
  for(const tag of desired)entity.addTag(tag);
 }

 static disableDrone(player, reason) {
  const state = lifeState(player);
  if (!state) return;
  if(reason==="death" && state.available && !state.entityId)return;
  state.available=false;
  state.disabled = true; state.disabledReason ||= reason;
  // Persist lock BEFORE recalling; replaying this operation cannot re-deploy.
  saveLifeState(player, state);
  const active = DroneClass.getActiveDrone(player.id);
  DroneClass.exitManualControl(player);
  if (!ManualControlSession.recover(player)) throw new Error("manual recovery pending");
  if (active && !active.crashHandled) {
   const hp = active.entity?.isValid ? active.entity.getComponent("minecraft:health")?.currentValue : undefined;
   if (!active.entity?.isValid || (hp !== undefined && hp <= 0)) DroneClass.crashDrone(player.id, active);
   else { this.persistDrone(player, active); DroneGarageManager.recallDrone(player, false); }
  }
  // On reload the runtime map is gone but the real entity may still be loaded.
  const orphan = state.entityId ? world.getEntity(state.entityId) : undefined;
  if (orphan?.isValid) orphan.remove();
 }

 static finish(player, id) {
  this.updateObjective(player,null);
  DroneGarageManager.recoverPvpCrash(player);
  const state = lifeState(player);
  if (state && state.matchId !== id) return;
  player.removeTag("pvp:rescue_life_ready");
  if (state) this.disableDrone(player, "finished");
  else if (!ManualControlSession.recover(player)) return;
  // Core clears marked items BEFORE restoring originals; no delayed supply survives.
  saveLifeState(player, null);
  player.removeTag("pvp:life_ready"); player.removeTag("pvp:life_rejected");
  player.addTag("pvp:life_finished");
  this.stopInput(player.id);
  if(!this.objectives.has(player.id))this.forget(player.id);
 }

 static supply(player) {
  try {
   const state = lifeState(player);
   if (!state || state.status !== "active" || !participant(player) || !canPlayerAct(player) || state.matchId !== matchId(player)) return;
   const pending=MEDICAL_TYPES.filter(type=>state.pendingMedicine?.[type]>0);
   if(!state.pendingBread&&!pending.length)return;
   const container = player.getComponent("minecraft:inventory")?.container;
   if (!container) return;
   // Share a single inventory snapshot between all pending grants. Free
   // slots stay ordered (hotbar first); a full inventory keeps the credit.
   const empty=[],stacks=new Map();
   for(let i=0;i<container.size;i++){
    const item=container.getItem(i);
    if(!item){empty.push(i);continue;}
    if(!pending.includes(item.typeId)||!matchItem(item,state.matchId))continue;
    const stack=stacks.get(item.typeId)||{count:0,slot:i,item};
    stack.count+=item.amount;stacks.set(item.typeId,stack);
   }
   for (const type of pending) {
    const credit = Math.min(4,state.pendingMedicine[type]);
    const stack=stacks.get(type),count=stack?.count||0;
    const amount = Math.min(credit, 4-count);
    if (amount <= 0 || (!stack && !empty.length)) continue;
    const slot=stack?.slot??empty.shift();
    const item=stack?.item??new ItemStack(type,amount);
    if (stack) item.amount += amount;
    else item.setLore([`PVP_MATCH:${state.matchId}`, "§7比赛补给 · 用后补充 · 不可带出"]);
    // Debit before granting: crash may lose a tiny supply credit but never duplicate it.
    state.pendingMedicine[type] -= amount;
    saveLifeState(player, state);
    container.setItem(slot, item);
   }
   if(state.pendingBread&&empty.length){
    const bread=new ItemStack("minecraft:bread",16);
    bread.setLore(["PVP_MATCH:"+state.matchId,"§7本局口粮 · 赛后回收"]);
    bread.lockMode="inventory";
    bread.keepOnDeath=true;
    state.pendingBread=false;
    saveLifeState(player,state);
    const slot=empty[0];
    try { container.setItem(slot,bread); }
    catch(error){
     // A native write can throw after committing. Retry only on a verified miss.
     const actual=container.getItem(slot);
     if(actual?.typeId==="minecraft:bread"&&matchItem(actual,state.matchId))return;
     state.pendingBread=true;
     saveLifeState(player,state);
     throw error;
    }
   }
  } catch (error) { console.warn(`[PvpLife] Supply pending: ${error}`); }
 }
}
