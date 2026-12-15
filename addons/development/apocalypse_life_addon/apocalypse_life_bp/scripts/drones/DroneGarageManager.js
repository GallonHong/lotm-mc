import { playerById } from "../runtime/online.js";
import { deploymentState, saveLifeState, locked, weeklyLocked } from "../pvp/PvpLifePolicy.js";
import { world, system, EquipmentSlot, EntityComponentTypes, ItemStack } from "@minecraft/server";
import { DRONE_REGISTRY } from "./DroneConstants.js";
import { DroneClass } from "./DroneClass.js";
import { DroneCargoGuard } from "./DroneCargoGuard.js";

const HANGAR_PROP_KEY = "ab_dr:hangar_v1";

/**
 * 战术无人机机库与生命周期管理器
 * - 个人机库存储与管理 (每人同时仅可激活一架伴飞)
 * - 超高耐久设计 (2000~5000)，绝不可翻新修理
 * - 坠机扣除固定大量耐久，耐久归零永久报废
 * - 报废残骸清理绝不返还蓝图与芯片 (保证长线经济价值)
 * - 电量分级聊天栏通信 (每消耗10%电量提醒，完全让位给枪械 Actionbar)
 */
export class DroneGarageManager {
 static lastAlertedFuelDecile = new Map(); // playerId -> number

 /**
  * 获取玩家无人机机库数据
  */
 static getHangarData(player) {
  if (!player || !player.isValid) return { currentDrone: null, drones: {} };
  try {
   const raw = player.getDynamicProperty(HANGAR_PROP_KEY);
   if (typeof raw === "string" && raw.startsWith("{")) {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.drones === "object") {
     return parsed;
    }
   }
  } catch {}
  return { currentDrone: null, drones: {} };
 }

 /**
  * 保存玩家机库数据
  */
 static saveHangarData(player, data) {
  if (!player || !player.isValid) return false;
  try {
   player.setDynamicProperty(HANGAR_PROP_KEY, JSON.stringify(data));
   return true;
  } catch (e) {
   console.error(`[DroneGarageManager] Save error: ${e}`);
   return false;
  }
 }

 /**
  * 右键使用生成物品绑定至个人机库
  */
 static bindDroneFromItem(player, item, droneId) {
  if (locked(player, true)) return false;
  if (!player || !player.isValid) return;
  const config = DRONE_REGISTRY[droneId];
  if (!config) {
   player.sendMessage("§c[战术机库] 未知的无人机机型数据！");
   return;
  }

  const hangar = this.getHangarData(player);
  if (hangar.drones[droneId]) {
   const existing = hangar.drones[droneId];
   if (!existing.scrapped && existing.durability > 0) {
    player.sendMessage(`§e[战术机库] 你的机库中已存在一架处于完好服役期的 ${config.name}，无需重复绑定。`);
    return;
   }
  }

  // 消耗手中物品
  const eq = player.getComponent("minecraft:equippable");
  if (eq) {
   const held = eq.getEquipment(EquipmentSlot.Mainhand);
   if (held && held.typeId.includes(droneId)) {
    if (held.amount > 1) {
     held.amount -= 1;
     eq.setEquipment(EquipmentSlot.Mainhand, held);
    } else {
     eq.setEquipment(EquipmentSlot.Mainhand, undefined);
    }
   }
  }

  // 录入机库新机型
  hangar.drones[droneId] = {
   id: droneId,
   durability: config.maxDurability,
   maxDurability: config.maxDurability,
   fuel: 100,
   hpLvl: 0,
   atkLvl: 0,
   skillLvl: 0,
   scrapped: false,
   createdAt: Date.now()
  };

  if (!hangar.currentDrone) {
   hangar.currentDrone = droneId;
  }

  this.saveHangarData(player, hangar);

  player.sendMessage("§6━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  player.sendMessage(`§a【战术机库】新机型配置完成！`);
  player.sendMessage(`§f成功激活机载终端：${config.tier.color}${config.name} §r§f！`);
  player.sendMessage(`§e机身耐久: §f${config.maxDurability}/${config.maxDurability} §e│ 满电储量: §f100%`);
  player.sendMessage(`§6可在指南针便携终端【战术无人机】中随时启动伴飞。`);
  player.sendMessage("§6━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  player.runCommand("playsound random.levelup @s ~~~ 0.8 1.4");
 }

 /**
  * 召唤无人机出击伴飞
  */
 static summonDrone(player, droneId, arena=null) {
  const deployment=arena&&deploymentState(player,arena.matchId);
  if(arena ? !deployment : locked(player, true))return false;
  if (!player || !player.isValid) return false;
  const config = DRONE_REGISTRY[droneId];
  if (!config) return false;

  if(arena){
   if(droneId==="camel" || config.entityType==="makercamp_dr:inventory_drone" || DroneClass.getActiveDrone(player.id))return false;
   if(DroneCargoGuard.read(player.id)){
    player.sendMessage("§e仍有货运机尚未收回，本局无法部署。");
    return false;
   }
  }
  const hangar = this.getHangarData(player);
  const droneData = hangar.drones[droneId];

  if (!droneData) {
   player.sendMessage("§c[战术机库] 你尚未配置拥有该型号无人机！");
   return false;
  }

  if (droneData.scrapped || droneData.durability <= 0) {
   player.sendMessage(`§c[战术机库] 该 ${config.name} 机身核心耐久已耗尽，处于永久报废状态，无法出击！`);
   player.sendMessage(`§e请在机库中清理残骸，重新采购蓝图与芯片装配新机。`);
   return false;
  }

  if (droneData.fuel <= 0) {
   player.sendMessage(`§c[战术机库] 无人机机载燃油/电量耗尽，请先在菜单中加注燃油！`);
   return false;
  }

  // Restore the exact persistent cargo entity before any replacement is allowed.
  if (!arena && !this.restoreCargoDrone(player, true)) return false;
  // A loaded cargo hold must be moved safely first; failure cannot be followed
  // by a fresh spawn, otherwise two real drones/cargo copies could coexist.
  if (!arena && this.recallDrone(player, false) === false) return false;
  const latestHangar = this.getHangarData(player);
  const latestData = latestHangar.drones[droneId];
  if (!latestData || latestData.scrapped || latestData.durability <= 0 || latestData.fuel <= 0) return false;
  if(!arena){
   latestHangar.currentDrone = droneId;
   if (!this.saveHangarData(player, latestHangar)) return false;
  }

  // 在玩家右后方伴飞位置生成实体
  const pLoc = player.location;
  const rad = (player.getRotation().y * Math.PI) / 180;
  const rearDist = 1.35;
  const rightDist = 1.25;
  const spawnLoc = {
   x: pLoc.x + Math.sin(rad) * rearDist - Math.cos(rad) * rightDist,
   y: pLoc.y + 1.95,
   z: pLoc.z - Math.cos(rad) * rearDist - Math.sin(rad) * rightDist
  };

  let entity;
  try {
   entity = player.dimension.spawnEntity(config.entityType, spawnLoc);
   entity.nameTag = `${config.tier.color}${config.name}\n§f[幸存者: ${player.name}]`;

   // 写入运行时标签
   entity.addTag(`ab_dr:owner_${player.id}`);
   entity.addTag(`ab_dr:type_${droneId}`);

   // 注册到 DroneClass 活跃驱动表
   try {
    entity.setProperty("makercamp_dr:state", "passive");
    entity.setProperty("makercamp_dr:controlled_by_player", false);
    entity.setProperty("makercamp_dr:is_shooting", false);
   } catch {}

   DroneClass.registerActiveDrone(player, entity, droneId, latestData);
   if(arena){
    const active=DroneClass.getActiveDrone(player.id);
    if(active?.entityId!==entity.id)throw Error("无人机注册失败");
    active.pvpMatchId=arena.matchId;
    arena.sync(entity);
    saveLifeState(player,{...deployment,available:false,disabled:false,entityId:entity.id,droneId});
   }
   if (DroneCargoGuard.isCargo(entity)) {
    try { DroneCargoGuard.save(player.id, DroneClass.getActiveDrone(player.id)); }
    catch (error) { entity.remove(); DroneClass.unregisterActiveDrone(player.id); throw error; }
   }

   this.lastAlertedFuelDecile.set(player.id, Math.floor(latestData.fuel / 10) * 10);

   player.sendMessage(`§a[战术机载网络] ${config.tier.color}${config.name} §a已成功部署起飞，进入自动巡航伴飞状态！`);
   try{player.runCommand("playsound makercamp_dr.drone.summon @a ~~~ 0.8 1.0");}catch{}
   return true;
  } catch (e) {
   if(arena&&entity){
    if(DroneClass.getActiveDrone(player.id)?.entityId===entity.id)DroneClass.unregisterActiveDrone(player.id);
    if(entity.isValid)entity.remove();
   }
   console.error(`[DroneGarageManager] Spawn error: ${e}`);
   player.sendMessage("§c[战术机库] 起飞部署失败，当前空域受阻。");
   return false;
  }
 }

 /**
  * 召回场上的无人机进入机库
  */
 static recallDrone(player, showMsg = true) {
  if (!player || !player.isValid) return false;
  if (!DroneClass.getActiveDrone(player.id) && !this.restoreCargoDrone(player, showMsg)) return false;
  const active = DroneClass.getActiveDrone(player.id);
  if (active) {
   try {
    if (active.removedByRecall) {
     DroneCargoGuard.clear(player.id, active.entityId);
    } else if (active.entity?.isValid) {
     // Cargo moves as original stacks into empty player slots; on insufficient
     // space or failed save we retain the original entity, never delete cargo.
     DroneCargoGuard.unloadToOwner(player, active.entity);
     const hangar = this.getHangarData(player);
     if (!hangar.drones[active.droneId]) throw new Error("原机库记录丢失，已保留出战无人机。");
     hangar.drones[active.droneId].durability = active.durability;
     hangar.drones[active.droneId].fuel = active.fuel;
     if (!this.saveHangarData(player, hangar)) throw new Error("机库保存失败，已保留无人机，请稍后重试。");
     const cargo = DroneCargoGuard.isCargo(active.entity);
     active.entity.remove();
     active.removedByRecall = true;
     if (cargo) DroneCargoGuard.clear(player.id, active.entityId);
    }
   } catch (error) {
    if (showMsg || !active.lastRecallFailureAt || Date.now() - active.lastRecallFailureAt > 5000) {
     player.sendMessage(`§e[战术机库] ${error.message || error}`);
     active.lastRecallFailureAt = Date.now();
    }
    return false;
   }
  }
  DroneClass.unregisterActiveDrone(player.id);
  if (showMsg) {
   player.sendMessage("§6[战术机载网络] 无人机已安全返航进入机库待机。");
   player.runCommand("playsound makercamp_dr.drone.standby_start @s ~~~ 0.8 1.0");
  }
  return true;
 }

 // Reconnect/reload attaches only the saved entity ID owned by this player.
 // Missing/unloaded entities fail closed instead of duplicating a cargo hold.
 static restoreCargoDrone(player, notify = false) {
  if (!player?.isValid || locked(player)) return false;
  try {
   const initialHangar = this.getHangarData(player);
   DroneCargoGuard.adoptLegacy(player, initialHangar.drones.camel);
   const saved = DroneCargoGuard.resolve(player.id);
   if (!saved) return true;
   const active = DroneClass.getActiveDrone(player.id);
   if (active) {
    if (active.entityId !== saved.entity.id) throw new Error("货运机与当前出战机记录冲突，请先处理原机。");
    return true;
   }
   const hangar = this.getHangarData(player), entry = hangar.drones.camel;
   if (!entry) throw new Error("原货运机机库记录缺失，已保留实体和物品。");
   const { record, entity } = saved;
   const snapshot = { ...entry, durability: Math.min(entry.durability, record.durability), fuel: Math.min(entry.fuel, record.fuel) };
   entity.teleport({ x: player.location.x, y: player.location.y + 2, z: player.location.z }, { dimension: player.dimension });
   DroneClass.registerActiveDrone(player, entity, "camel", snapshot);
   DroneCargoGuard.save(player.id, DroneClass.getActiveDrone(player.id));
   return true;
  } catch (error) {
   if (notify) player.sendMessage(`§e[战术机库] ${error.message || error}`);
   return false;
  }
 }

 /**
  * 加注燃油 (手持汽油桶或金币加注)
  */
 static refuelDrone(player, droneId, method = "gold") {
  if (weeklyLocked(player) && method !== "jerrycan") { player.sendMessage("§e周本内只能使用自带汽油桶补给，不能金币充值。"); return false; }
  if (locked(player, true) || !player || !player.isValid) return false;
  const hangar = this.getHangarData(player), drone = hangar.drones[droneId];
  if (!drone) return false;
  const active = DroneClass.getActiveDrone(player.id);
  const liveDrone = active?.droneId === droneId ? active : null;
  if (liveDrone) { drone.fuel = liveDrone.fuel; drone.durability = liveDrone.durability; }
  if (drone.fuel >= 100) { player.sendMessage("§e[战术机库] 当前燃油已满，无需补给。"); return false; }
  let refund = null;
  try {
   if (method === "jerrycan") {
    const eq = player.getComponent("minecraft:equippable"), main = eq?.getEquipment(EquipmentSlot.Mainhand);
    if (main?.typeId !== "survival_vehicle:jerrycan_full") throw new Error("请手持满装汽油桶。");
    const original = main.clone(), emptyCan = new ItemStack("survival_vehicle:jerrycan_empty", 1);
    const inventory = player.getComponent("minecraft:inventory")?.container;
    let emptySlot = -1;
    if (main.amount > 1) {
     for (let i = 0; i < (inventory?.size || 0); i++) if (!inventory.getItem(i)) { emptySlot = i; break; }
     if (emptySlot < 0) throw new Error("请先腾出一个背包空位接收空油桶；不会消耗整组油桶。");
    }
    refund = () => { eq.setEquipment(EquipmentSlot.Mainhand, original); if (emptySlot >= 0) inventory.setItem(emptySlot, undefined); };
    if (main.amount === 1) eq.setEquipment(EquipmentSlot.Mainhand, emptyCan);
    else {
     const remaining = main.clone(); remaining.amount -= 1;
     eq.setEquipment(EquipmentSlot.Mainhand, remaining);
     inventory.setItem(emptySlot, emptyCan);
    }
   } else {
    const objective = world.scoreboard.getObjective("money");
    if (!objective || !player.scoreboardIdentity || (objective.getScore(player.scoreboardIdentity) || 0) < 500) throw new Error("金币不足，充值需要500金币。");
    objective.addScore(player.scoreboardIdentity, -500);
    refund = () => objective.addScore(player.scoreboardIdentity, 500);
   }
   drone.fuel = 100;
   if (!this.saveHangarData(player, hangar)) throw new Error("机库保存失败，已取消本次补给。");
   // The saved hangar now owns the paid refill. An older cargo checkpoint must
   // not roll it back after reconnect, so update both before reporting success.
   if (liveDrone) {
    liveDrone.fuel = 100;
    if (DroneCargoGuard.isCargo(liveDrone.entity)) DroneCargoGuard.save(player.id, liveDrone);
   }
  } catch (error) {
   // If cargo checkpoint failed after the hangar commit, retain its saved fuel
   // rather than refunding an already committed refill and creating free fuel.
   if (!liveDrone || liveDrone.fuel !== 100) { try { refund?.(); } catch {} }
   player.sendMessage(`§e[战术机库] ${error.message || error}`);
   return false;
  }
  this.lastAlertedFuelDecile.set(player.id, 100);
  player.sendMessage("§a[战术机库] 成功加注！无人机燃油已恢复至100%。");
  player.runCommand("playsound random.pop @s ~~~ 0.8 1.5");
  return true;
 }

 /**
  * 属性改装升级 (血量 / 攻击力 / 技能增幅)
  */
 static upgradeDrone(player, droneId, statType) {
  if (weeklyLocked(player)) { player.sendMessage("§e周本内不能金币改装，请先退出周本。"); return false; }
  if (locked(player, true)) return false;
  if (!player || !player.isValid) return false;
  const hangar = this.getHangarData(player);
  const drone = hangar.drones[droneId];
  if (!drone) return false;

  const key = `${statType}Lvl`;
  const currentLvl = Number(drone[key] || 0);
  if (currentLvl >= 5) {
   player.sendMessage("§e[战术机库] 该改装项已达到顶级 (LV5) 最大性能！");
   return false;
  }

  // 升级金币费用阶梯
  const COSTS = [1500, 3000, 5000, 8000, 12000];
  const cost = COSTS[currentLvl];

  let balance = 0;
  try {
   const obj = world.scoreboard.getObjective("money");
   if (obj && player.scoreboardIdentity) {
    balance = obj.getScore(player.scoreboardIdentity) || 0;
   }
  } catch {}

  if (balance < cost) {
   player.sendMessage(`§c[战术机库] 升级资金不足！升至 LV${currentLvl + 1} 需要 §6${cost} 金币§c，当前仅有: ${balance}`);
   return false;
  }

  try {
   world.scoreboard.getObjective("money")?.addScore(player.scoreboardIdentity, -cost);
  } catch {}

  drone[key] = currentLvl + 1;
  this.saveHangarData(player, hangar);

  // 同步活跃无人机
  const active = DroneClass.getActiveDrone(player.id);
  if (active && active.droneId === droneId) {
   if (statType === "hp") active.maxHp += 15;
   if (statType === "atk") active.damageBonus += 0.12;
   if (statType === "skill") active.cdReduction += 0.08;
  }

  const statNames = { hp: "机体装甲(血量)", atk: "武器火控(攻击力)", skill: "超频芯片(技能增幅)" };
  player.sendMessage(`§a[战术改装] ${statNames[statType]} 成功升级至 §eLV${drone[key]}§a！性能已即时生效。`);
  player.runCommand("playsound random.anvil_use @s ~~~ 0.7 1.2");
  return true;
 }

 /**
  * 清理报废无人机残骸 (坚决不返还芯片与蓝图，保证长期经济硬通货价值)
  */
 static cleanScrappedDrone(player, droneId) {
  if (locked(player, true)) return false;
  if (!player || !player.isValid) return false;
  const hangar = this.getHangarData(player);
  const drone = hangar.drones[droneId];
  if (!drone) return false;

  if (!drone.scrapped && drone.durability > 0) {
   player.sendMessage("§c[战术机库] 该无人机机体运转正常，非报废设备，无法拆解清理！");
   return false;
  }

  // 清理当前激活
  if (hangar.currentDrone === droneId) {
   hangar.currentDrone = null;
  }
  delete hangar.drones[droneId];
  this.saveHangarData(player, hangar);

  // 仅返还少量废金属，绝不返还蓝图与芯片
  try {
   player.dimension.spawnItem(
    new (world.ItemStack || Object)("survival_vehicle:scrap_metal", 2),
    player.location
   );
  } catch {}

  player.sendMessage("§6━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  player.sendMessage("§e[战术机库] 已成功拆解清理报废机体残骸！");
  player.sendMessage("§f机库机位已腾空，回收获得: §6废金属 x2§f（蓝图与核心芯片已随损毁蒸发）。");
  player.sendMessage("§6可在全球商店或幸运抽奖中获取新蓝图与芯片重新装配。");
  player.sendMessage("§6━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  player.runCommand("playsound random.break @s ~~~ 0.8 1.0");
  return true;
 }

 /**
  * 无人机在世界中坠毁爆炸处理
  */
 static onDroneCrash(ownerId, droneId, runtime = null) {
  if (DroneCargoGuard.isCargo(runtime?.entity)) {
   try { DroneCargoGuard.clear(ownerId, runtime.entityId || runtime.entity.id); } catch (error) { console.warn(`[DroneCargo] ${error}`); }
  }
  if (runtime?.pvpMatchId) {
   // Journal before writing player data. Disconnect/restart cannot erase a real crash.
   const pending = { droneId, token: `${runtime.pvpMatchId}:${runtime.entityId}`,
    durability: Math.max(0, runtime.durability - 70), fuel: runtime.fuel };
   world.setDynamicProperty(`pvp:drone_crash:${ownerId}`, JSON.stringify(pending));
   const player = playerById(ownerId);
   if (player?.isValid) this.recoverPvpCrash(player);
   DroneClass.unregisterActiveDrone(ownerId);
   return;
  }
  const player = playerById(ownerId);
  if (!player || !player.isValid) return;

  const hangar = this.getHangarData(player);
  const drone = hangar.drones[droneId];
  if (!drone) return;

  // 坠毁扣除 70 点耐久 (高耐久容错，绝不一次炸毁)
  // Charge once against live wear/fuel, not the stale deployment snapshot.
  const durability = runtime?.durability ?? drone.durability;
  drone.durability = Math.max(0, durability - 70);
  if (runtime) drone.fuel = runtime.fuel;
  if (drone.durability <= 0) {
   drone.scrapped = true;
   player.sendMessage(`§c[机载网络警报] 无人机遭受致命殉爆！总耐久已归零，机体进入【永久报废】状态！`);
  } else {
   player.sendMessage(`§c[机载网络警报] 无人机在战斗中被击毁坠爆！机身耐久损失 70 点，当前剩余: §e${drone.durability}/${drone.maxDurability}`);
   player.sendMessage(player.hasTag("pvp:participant") ? "§e机体已强制召回，本局不能再次部署。" : "§e机体已自动强制召回，冷却后可重新部署。");
  }

  this.saveHangarData(player, hangar);
  DroneClass.unregisterActiveDrone(ownerId);
 }

 /**
  * 智能低频电量通讯 (每消耗10%通过聊天栏发送一次消息，零 Actionbar 干扰)
  */
 static recoverPvpCrash(player) {
  const key = `pvp:drone_crash:${player.id}`;
  const raw = world.getDynamicProperty(key);
  if (!raw) return;
  const pending = JSON.parse(raw);
  const hangar = this.getHangarData(player);
  const stored = hangar.drones[pending.droneId];
  if (!stored) throw new Error("PvP crash recovery: original drone entry missing");
  if (stored.lastPvpCrash !== pending.token) {
   // Idempotency token is saved in the same JSON value as the durability charge.
   stored.durability = pending.durability;
   stored.fuel = pending.fuel;
   stored.scrapped = pending.durability <= 0;
   stored.lastPvpCrash = pending.token;
   player.setDynamicProperty(HANGAR_PROP_KEY, JSON.stringify(hangar));
   player.sendMessage(`§c[PVP] 无人机被击毁，真实机身耐久损失 70，本局不能再次部署。剩余 ${stored.durability}/${stored.maxDurability}。`);
  }
  world.setDynamicProperty(key, undefined);
 }

 static notifyFuelDecile(player, currentFuel) {
  if (!player || !player.isValid) return;
  const currentDecile = Math.floor(currentFuel / 10) * 10;
  const lastDecile = this.lastAlertedFuelDecile.get(player.id) ?? 100;

  if (currentDecile < lastDecile) {
   this.lastAlertedFuelDecile.set(player.id, currentDecile);

   if (currentDecile >= 50) {
    player.sendMessage(`§b[战术机载网络] 机载能量已降至 §f${currentDecile}% §b│ 伴飞巡航正常`);
   } else if (currentDecile >= 20) {
    player.sendMessage(`§e[战术机载网络] 机载能量降至 §f${currentDecile}% §e│ 建议适时返航或加注燃油`);
    player.runCommand("playsound random.pop @s ~~~ 0.6 1.2");
   } else if (currentDecile === 10) {
    player.sendMessage(`§c[战术机载网络] 机载能量严重告急 (10%) │ 即将进入低功耗强制休眠！`);
    player.runCommand("playsound random.orb @s ~~~ 0.8 0.6");
   } else if (currentDecile <= 0) {
    player.sendMessage(`§c[战术机载网络] 机载能量耗尽，无人机已紧急迫降并收拢！`);
    this.recallDrone(player, false);
   }
  }
 }
}
