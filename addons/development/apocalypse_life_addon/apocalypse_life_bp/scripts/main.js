import { armorVehicles, installArmoredSeats } from "./vehicles/ArmoredVehicles.js";
import { menuPlayer } from "./runtime/online.js";
import { useRappel } from "./pvpRappel.js";
import { syncSchoolPoint, syncValleyLocator, forgetValleyMarker } from "./valleyLocator.js";
import { PvpLifeManager } from "./pvp/PvpLifeManager.js";
import { participant } from "./pvp/PvpLifePolicy.js";
import { DroneClass } from "./drones/DroneClass.js";
import { DroneGarageManager } from "./drones/DroneGarageManager.js";
import { DroneMenu } from "./drones/DroneMenu.js";
import { system, world, EquipmentSlot, ItemStack } from "@minecraft/server";
import { VehicleClass } from "./vehicles/VehicleClass.js";
import { VehicleMenu } from "./vehicles/VehicleMenu.js";
import { FuelManager } from "./vehicles/FuelManager.js";
import { VehicleGarageManager } from "./vehicles/VehicleGarageManager.js";
import { FoodManager } from "./food/FoodManager.js";
import { installNearbyOutlets } from "./vending/HopeOutlets.js";
import { VendingMachine } from "./vending/VendingMachine.js";
import { PianoSystem } from "./piano/PianoSystem.js";
import { MedicalStation } from "./furniture/MedicalStation.js";
import { TrainingTarget } from "./furniture/TrainingTarget.js";
import { SeasonManager } from "./seasons/SeasonManager.js";
import { TemperatureManager } from "./temperature/TemperatureManager.js";
import { initChapter, tickChapter, recordHopeCraft, bindArcade } from "./story/ChapterOne.js";
import { SeasonalEnvironment } from "./seasons/SeasonalEnvironment.js";
import { DownedRescueManager } from "./rescue/DownedRescueManager.js";
import * as VC from "./vehicles/VehicleConstants.js";
import { Config } from "./config.js";

console.warn("[ApocalypseLife] Addon initializing with Vehicles, Foods, Medics, Vending Machines & Piano...");

// Isolate synchronous subsystem failures without moving startup registrations to a later tick.
// Applied to both native and scripted hits originating in the tutorial only.
world.beforeEvents?.entityHurt?.subscribe(event=>{
 if(event.cancel || event.hurtEntity?.typeId!=="minecraft:player" || !(event.damage>0))return;
 const source=event.damageSource?.damagingEntity;
 if(source?.hasTag("daily_valley_infected") && source.hasTag("daily_dungeon_enemy") &&
    event.hurtEntity.hasTag("daily_in_dungeon"))event.damage=Math.min(source.typeId==="apoc:infected_tyrant" ? .4 : .5,event.damage);
});

function initSubsystem(name, initialize) {
 try { initialize(); }
 catch (error) { console.error(`[ApocalypseLife] ${name} init failed: ${error?.stack || error}`); }
}

initSubsystem("ArmoredSeats", installArmoredSeats);
initSubsystem("FoodManager", () => FoodManager.init());
initSubsystem("VendingMachine", () => VendingMachine.init());
initSubsystem("PianoSystem", () => PianoSystem.init());
initSubsystem("TrainingTarget", () => TrainingTarget.init());
initSubsystem("ChapterOne", initChapter);
import("./arcade/ArcadeSystem.js")
 .then(({ initArcadeSystem, ensureHopeArcade }) => { initSubsystem("ArcadeSystem", initArcadeSystem); bindArcade(ensureHopeArcade); })
 .catch(error => console.error(`[ApocalypseLife] ArcadeSystem load failed: ${error?.stack || error}`));
initSubsystem("SeasonManager", () => SeasonManager.init());
initSubsystem("TemperatureManager", () => TemperatureManager.init());
initSubsystem("SeasonalEnvironment", () => SeasonalEnvironment.init(installNearbyOutlets,tickChapter));
initSubsystem("DownedRescueManager", () => DownedRescueManager.init());
initSubsystem("DroneClass", () => DroneClass.init());
initSubsystem("PvpLifeManager", () => PvpLifeManager.init());

/**
 * 健壮的事件订阅方法 (遵循 for-gemini.md 规范)
 */
function subscribeAfterEvent(eventName, handler) {
 try {
  const events = world.afterEvents;
  const signal = events ? events[eventName] : undefined;
  if (!signal || typeof signal.subscribe !== "function") return false;
  signal.subscribe(handler);
  return true;
 } catch {
  return false;
 }
}

// Daily Events uses server 1.x. Forward only crafted add-on items from the 2.x API.
if (typeof system.sendScriptEvent === "function" && subscribeAfterEvent("playerCraftRecipe", ({player, itemStack}) => {
 if(!player||!itemStack?.typeId)return;
 if(itemStack.typeId==="ab_ve:bandage")return recordHopeCraft(player,itemStack.typeId,itemStack.amount||1);
 if(!itemStack.typeId.startsWith("test_gun:"))return;
 recordHopeCraft(player,itemStack.typeId);
 system.sendScriptEvent("daily:craft_v1", JSON.stringify([player.id, itemStack.typeId, itemStack.amount]));
})) {
 system.run(() => system.sendScriptEvent("daily:craft_v1", "ready"));
}

const spawnerUseTick = new Map();
function tryBindSpawnerItem(player, item) {
 const itemId = item?.typeId;
 if (!itemId) return false;
 if (spawnerUseTick.get(player.id) === system.currentTick) return true;
 if (itemId.startsWith("ab_dr:spawner_")) {
  spawnerUseTick.set(player.id, system.currentTick);
  const droneId = itemId.replace("ab_dr:spawner_", "");
  DroneGarageManager.bindDroneFromItem(player, item, droneId);
  return true;
 }
 if (itemId.endsWith("_spawner") && itemId.startsWith("ab_ve:")) {
  const entityType = itemId.replace("_spawner", "");
  if (allVehicleTypeIds.includes(entityType)) {
   spawnerUseTick.set(player.id, system.currentTick);
   VehicleGarageManager.bindVehicleFromItem(player, item, entityType);
   return true;
  }
 }
 return false;
}

// 1. 载具生成蛋自定义组件：合成后右键绑定至个人车库
const EntitySpawner = {
 onUse(event) {
  const player = event.source;
  const item = event.itemStack;
  if (!player || player.typeId !== "minecraft:player" || !item || participant(player)) return;
  const itemId = item.typeId;
  if (itemId === "minecraft:compass") {
   system.runTimeout(() => {
    try {
     player.runCommand("scriptevent sapi:open");
    } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }
   }, 1);
   return;
  }
  if (tryBindSpawnerItem(player, item)) return;
 },
 onUseOn(event) {
  const player = event.source;
  const block = event.block;
  const item = event.itemStack;

  if (!player || player.typeId !== "minecraft:player" || !item || participant(player)) return;

  const itemId = item.typeId;
  if (itemId === "minecraft:compass") {
   system.runTimeout(() => {
    try {
     player.runCommand("scriptevent sapi:open");
    } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }
   }, 1);
   return;
  }
  if (tryBindSpawnerItem(player, item)) return;
  const entityType = itemId.replace("_spawner", "");

  if (!entityType.startsWith("ab_ve:")) {
   player.sendMessage("§c[载具系统] 非法载具生成物品。");
   return;
  }

  // 若为载具实体，执行个人车库绑定，禁止直接下蛋刷车
  if (allVehicleTypeIds.includes(entityType)) {
   VehicleGarageManager.bindVehicleFromItem(player, item, entityType);
   return;
  }

  // 家具实体 (训练靶、医疗站) 保持原样方块放置
  const location = {
   x: block.x + 0.5,
   y: block.y + 1,
   z: block.z + 0.5
  };

  try {
   const spawnedEntity = world.getDimension(player.dimension.id).spawnEntity(entityType, location);
   spawnedEntity.setRotation(player.getRotation());

   if (entityType === "ab_ve:training_target") spawnedEntity.nameTag = "§l§e枪械训练靶§r\n§f射击后显示单次伤害与 5 秒 DPS";
   if (entityType === "ab_ve:medical_station") spawnedEntity.nameTag = "§l§a联盟医疗站§r";

   const equippable = player.getComponent("minecraft:equippable");
   if (equippable) {
    equippable.setEquipment(EquipmentSlot.Mainhand, undefined);
   }

   player.runCommand("playsound random.pop @a ~~~ 0.8");
  } catch (e) {
   console.error(`[ApocalypseLife] Spawn error: ${e}`);
  }
 }
};

try {
 const itemRegistrySignal = system.beforeEvents?.startup || world.beforeEvents?.worldInitialize;
 itemRegistrySignal?.subscribe((event) => {
  event.itemComponentRegistry.registerCustomComponent(
   "ab_ve:entity_spawner",
   EntitySpawner
  );
 });
} catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }

// 2. 载具右键加注燃油 (手持满装汽油桶)
subscribeAfterEvent("playerInteractWithEntity", (event) => {
 const { player, target } = event;
 if (!player || !target || !target.isValid || participant(player)) return;

 if (MedicalStation.handleInteraction(player, target)) return;

 // 加注燃油处理
 if (FuelManager.tryRefuel(target, player)) {
  return;
 }
});

// 3. 机械改装菜单 (手持扳手交互)
subscribeAfterEvent("playerInteractWithEntity", (event) => {
 const { player, target } = event;
 if (!player || !target || !target.isValid || participant(player)) return;

 const equippable = player.getComponent("minecraft:equippable");
 if (!equippable) return;

 const heldItem = equippable.getEquipment(EquipmentSlot.Mainhand);
 if (!heldItem) return;
});

const allVehicleTypeIds = Object.values(VC.vehicles).flat().map(vehicle => vehicle.name);

/**
 * 载具自毁大爆炸执行函数 (清空背包 + 真实爆炸 + 零掉落)
 */
function explodeVehicle(vehicle) {
 if (!vehicle || !vehicle.isValid) return;
 try {
  const loc = vehicle.location;
  const dim = vehicle.dimension;

  const ownerId = vehicle.getDynamicProperty("ownerId");
  const vehicleTypeId = vehicle.getDynamicProperty("vehicleTypeId") || vehicle.typeId;
  if (ownerId && vehicleTypeId) {
   try {
    VehicleGarageManager.onVehicleDestroyed(ownerId, vehicleTypeId);
   } catch (e) {
    console.warn(`[ApocalypseLife] onVehicleDestroyed error: ${e}`);
   }
  }

  // 彻底清空后备箱物品，杜绝任何掉落物残留
  try {
   const inventory = vehicle.getComponent("minecraft:inventory")?.container;
   if (inventory) {
    for (let i = 0; i < inventory.size; i++) {
     inventory.setItem(i, null);
    }
   }
  } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }

  // 立即从世界中移除载具，杜绝任何残骸掉落
  try {
   vehicle.remove();
  } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }

  // 触发剧烈真实爆炸冲击波 (威力 4.5，带烈火与震荡伤害)
  dim.createExplosion(loc, 4.5, {
   breaksBlocks: false,
   causesFire: true
  });

  // 播放震天巨响与超级巨型爆炸蘑菇云粒子
  try {
   world.playSound("random.explode", loc, { volume: 2.5, pitch: 0.8 });
  } catch {
   try {
    dim.runCommand(`playsound random.explode @a ${loc.x} ${loc.y} ${loc.z} 2.5 0.8`);
   } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }
  }
  try {
   dim.spawnParticle("minecraft:huge_explosion_emitter", loc);
  } catch {
   try {
    dim.runCommand(`particle minecraft:huge_explosion_emitter ${loc.x} ${loc.y + 0.5} ${loc.z}`);
   } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }
  }

  console.warn(`[ApocalypseLife] Vehicle ${vehicle.typeId} exploded into ash at ${Math.round(loc.x)}, ${Math.round(loc.y)}, ${Math.round(loc.z)}!`);
 } catch (err) {
  console.error(`[ApocalypseLife] Explosion error: ${err}`);
 }
}

/**
 * 载具受损后动态呈现血条与车身破损
 */
function syncVehicleDamage(vehicle, newHp, maxHp) {
 if (!vehicle || !vehicle.isValid) return;
 try {
  const ownerId = vehicle.getDynamicProperty("ownerId");
  const vehicleTypeId = vehicle.getDynamicProperty("vehicleTypeId") || vehicle.typeId;
  if (ownerId && vehicleTypeId) {
   try {
    VehicleGarageManager.onVehicleDamaged(ownerId, vehicleTypeId, newHp, maxHp);
   } catch (e) {
    console.warn(`[ApocalypseLife] onVehicleDamaged error: ${e}`);
   }
  }

  // 车身开裂贴图同步
  const ratio = newHp / maxHp;
  let crackState = 0;
  if (ratio <= 0.33) {
   crackState = 2; // 严重损坏，冒出黑烟粒子
   try {
    vehicle.runCommand("particle minecraft:basic_smoke_particle ~~~");
   } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }
  } else if (ratio <= 0.66) {
   crackState = 1; // 轻度破损
  }
  try {
   vehicle.setProperty("ab_ve:crack_state", crackState);
  } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }
 } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }
}

// 4. 枪械弹药/抛射物直接命中判定 (Projectile Hit)
subscribeAfterEvent("projectileHitEntity", (event) => {
 try {
  const hitResult = event.getEntityHit();
  const vehicle = hitResult?.entity;
  if (!vehicle || !vehicle.isValid || !allVehicleTypeIds.includes(vehicle.typeId)) return;

  const projectile = event.projectile;
  const projType = projectile?.typeId || "";

  // 根据投射物类型结算真实破甲伤害
  let damage = 18; // 普通子弹标准伤害
  if (projType.includes("rocket") || projType.includes("grenade") || projType.includes("missile") || projType.includes("bomb")) {
   damage = 70; // 火箭弹/手雷高爆破片，一击重创或秒杀
  } else if (projType.includes("sniper") || projType.includes("heavy")) {
   damage = 35; // 重型狙击弹
  }

  // Armored hulls already settle ordinary projectile damage through their native damage sensor.
  if (damage !== 70 && armorVehicles[vehicle.typeId]) return;
  const healthComp = vehicle.getComponent("minecraft:health");
  if (healthComp) {
   const newHp = Math.max(0, healthComp.currentValue - damage);
   try {
    healthComp.setCurrentValue(newHp);
   } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }

   if (newHp <= 0) {
    VehicleClass.explodeVehicle(vehicle);
   } else {
    syncVehicleDamage(vehicle, newHp, healthComp.effectiveMax);
   }
  }
 } catch (err) {
  console.error(`[ApocalypseLife] Projectile hit error: ${err}`);
 }
});

// 5. 外部近战/拳击/刀砍实体命中判定 (Melee Hit)
subscribeAfterEvent("entityHitEntity", (event) => {
 try {
  const vehicle = event.hitEntity;
  const attacker = event.damagingEntity;
  if (!vehicle || !vehicle.isValid || !allVehicleTypeIds.includes(vehicle.typeId)) return;

  // 如果攻击者正在车上（驾驶员本人），属于开灯操作，不扣血
  const ridingComp = vehicle.getComponent("minecraft:rideable");
  if (ridingComp && ridingComp.getRiders().some(r => r.id === attacker.id)) {
   return;
  }

  // 外部攻击（刀砍、僵尸拍击、徒手砸车）扣除真实血量
  const healthComp = vehicle.getComponent("minecraft:health");
  if (healthComp) {
   const newHp = Math.max(0, healthComp.currentValue - 8);
   try {
    healthComp.setCurrentValue(newHp);
   } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }

   if (newHp <= 0) {
    VehicleClass.explodeVehicle(vehicle);
   } else {
    syncVehicleDamage(vehicle, newHp, healthComp.effectiveMax);
   }
  }
 } catch (err) {
  console.error(`[ApocalypseLife] Entity hit error: ${err}`);
 }
});

// 6. 原版伤害管线监听 (TNT爆炸、枪械脚本applyDamage、点火灼烧)
subscribeAfterEvent("entityHurt", (event) => {
 const entity = event.hurtEntity;
 if (!entity || !entity.isValid) return;

 // 若处于手动操控无人机状态下自身受到伤害，紧急切回人体视角
 if (entity.typeId === "minecraft:player" && DroneClass.isPlayerInManualControl(entity)) {
  DroneClass.exitManualControl(entity);
  try { entity.sendMessage("§c[战术预警] 你的身体正在遭受攻击，已紧急切回人体视角！"); } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }
 }

 if (!allVehicleTypeIds.includes(entity.typeId)) return;

 try {
  const healthComp = entity.getComponent("minecraft:health");
  if (!healthComp) return;

  const damage = event.damage || 0;
  const cause = event.damageSource?.cause || "";

  // 爆炸致命加成：TNT、炸弹命中造成额外巨量伤害
  let extraDamage = 0;
  if (cause && (cause.toLowerCase().includes("explosion") || cause.toLowerCase().includes("firework"))) {
   extraDamage = Math.max(40, damage * 2);
  }

  let newHp = healthComp.currentValue;
  if (extraDamage > 0) {
   newHp = Math.max(0, newHp - extraDamage);
   try {
    healthComp.setCurrentValue(newHp);
   } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }
  }

  if (newHp <= 0) {
   VehicleClass.explodeVehicle(entity);
  } else {
   syncVehicleDamage(entity, newHp, healthComp.effectiveMax);
  }
 } catch (err) {
  console.error(`[ApocalypseLife] Hurt error: ${err}`);
 }
});

// 7. 载具死亡兜底：触发剧烈殉爆，彻底消除零掉落物
subscribeAfterEvent("entityDie", (event) => {
 const deadEntity = event.deadEntity;
 if (!deadEntity || !allVehicleTypeIds.includes(deadEntity.typeId)) return;
 VehicleClass.explodeVehicle(deadEntity);
});

// 8. 玩家右键使用物品绑定兜底 (防止部分场景 onUse 未触发)
subscribeAfterEvent("itemUse", (event) => {
 const { source: player, itemStack: item } = event;
 if (!player || player.typeId !== "minecraft:player" || !item || participant(player)) return;
 const itemId = item.typeId;
  if (itemId === "minecraft:compass") {
   system.runTimeout(() => {
    try {
     player.runCommand("scriptevent sapi:open");
    } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }
   }, 1);
   return;
  }
 if (itemId === "ab_dr:drone_fire_control") {
  const active = DroneClass.getActiveDrone(player.id);
  if (active && active.manualMode) {
   DroneClass.fireManualBullet(player);
  } else {
   DroneMenu.openMainMenu(player);
  }
  return;
 }
 if (tryBindSpawnerItem(player, item)) return;
});

// 9. 跨包车载终端菜单联动 (从 SAPI Server 便捷终端唤起)
world.afterEvents.playerLeave.subscribe(({playerId})=>forgetValleyMarker(playerId));
if (system.afterEvents?.scriptEventReceive) {
 system.afterEvents.scriptEventReceive.subscribe((event) => {
  if(event.id==="sapi:rappel")return useRappel(event.sourceEntity,event.message);
  if(event.id==="daily:school_point")return syncSchoolPoint(event);
  if(event.id==="daily:valley_locator")return syncValleyLocator(event);
  if (event.id === "daily:valley_rescue") {
   const p=event.sourceEntity, tag=event.message;
   if (p?.typeId!=="minecraft:player" || !p.hasTag("daily_in_dungeon") ||
       !/^daily_dng_[a-z0-9]+$/.test(tag) || !DownedRescueManager.isPlayerDowned(p)) return;
   const [guide]=p.dimension.getEntities({type:"daily:valley_luyuan",tags:[tag],location:p.location,maxDistance:3,closest:1});
   if (guide) DownedRescueManager.revivePlayer(p,"陆远");
   return;
  }
  // Chat confirmation tests the receiver without opening a form over chat.
  if (event.id === "drone:probe") {
   if (event.sourceEntity?.typeId === "minecraft:player") {
    event.sourceEntity.sendMessage("§a[ApocalypseLife 1.4.40] 无人机事件监听正常。");
   }
   return;
  }
  if (event.id === "vehicle:open_garage" || event.id === "drone:open_hangar" || event.id === "drone:open_menu") {
   const player = menuPlayer(event);
   if (!player) return;
   if (event.id === "vehicle:open_garage") VehicleGarageManager.openGarageMenu(player);
   else DroneMenu.openMainMenu(player);
  }
 });
}

// 6. 20 TPS 物理与动力主循环驱动
initSubsystem("VehicleTicker", () => VehicleClass.installVehicleTicker());

// 8.1 严谨的主手物品获取函数（解决基岩版右键方块时 event.itemStack 经常为 undefined 的引擎特性）
function getHeldMainhandItem(player) {
 try {
  const eq = player.getComponent("minecraft:equippable") || player.getComponent("equippable");
  return eq?.getEquipment(EquipmentSlot.Mainhand);
 } catch {
  return null;
 }
}

// 8.1.1 交互类方块识别：右键这些方块必须交给方块自身的 UI/交互逻辑，不能被无人机火控取消。
// 自定义命名空间方块（售货机、钢琴、物资箱、玩家贩卖机等）一律放行；原版常见容器/村庄方块按白名单与后缀识别。
const INTERACTIVE_BLOCK_IDS = new Set([
 "minecraft:crafting_table", "minecraft:furnace", "minecraft:blast_furnace", "minecraft:smoker",
 "minecraft:chest", "minecraft:trapped_chest", "minecraft:barrel", "minecraft:hopper",
 "minecraft:dispenser", "minecraft:dropper", "minecraft:brewing_stand", "minecraft:enchanting_table",
 "minecraft:anvil", "minecraft:smithing_table", "minecraft:cartography_table", "minecraft:fletching_table",
 "minecraft:loom", "minecraft:stonecutter_block", "minecraft:grindstone", "minecraft:lectern",
 "minecraft:beacon", "minecraft:bed", "minecraft:cauldron", "minecraft:respawn_anchor",
 "minecraft:campfire", "minecraft:soul_campfire", "minecraft:composter", "minecraft:jukebox",
 "minecraft:note_block", "minecraft:repeater", "minecraft:comparator", "minecraft:lever"
]);
const INTERACTIVE_BLOCK_SUFFIXES = ["_button", "_door", "_trapdoor", "_fence_gate", "_sign"];
function isInteractiveBlock(block) {
 try {
  const id = block?.typeId;
  if (!id) return false;
  if (!id.startsWith("minecraft:")) return true;
  if (INTERACTIVE_BLOCK_IDS.has(id)) return true;
  return INTERACTIVE_BLOCK_SUFFIXES.some((suffix) => id.endsWith(suffix));
 } catch {
  return false;
 }
}

// 8.2 空手右键互动开火支持 (手动视角下与伴飞模式下无缝触发，绝不误触或吞没指南针菜单)
if (world.beforeEvents?.playerInteractWithBlock) {
 world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
  const player = event.player;
  const heldItem = getHeldMainhandItem(player) || event.itemStack;

  if(event.cancel)return;
  // 手持指南针时直接执行唤起，绝不被无人机拦截
  if (heldItem?.typeId === "minecraft:compass" || heldItem?.typeId === "sapi:menu_compass") {
   system.runTimeout(() => {
    try { player.runCommand("scriptevent sapi:open"); } catch {}
   }, 1);
   return;
  }

  // 无人机与载具生成物品：右键方块时直接触发绑定兜底
  if (heldItem?.typeId && (heldItem.typeId.startsWith("ab_dr:spawner_") || (heldItem.typeId.endsWith("_spawner") && allVehicleTypeIds.includes(heldItem.typeId.replace("_spawner", ""))))) {
   if (participant(player)) return;
   event.cancel = true;
   const itemSnap = heldItem;
   system.run(() => tryBindSpawnerItem(player, itemSnap));
   return;
  }

  // 交互类方块优先：售货机、物资箱、钢琴、工作台等交给方块自身处理，避免被火控吞掉
  if (isInteractiveBlock(event.block)) return;

  if (DroneClass.isPlayerInManualControl(player)) {
   event.cancel = true;
   system.run(() => DroneClass.fireManualBullet(player));
   return;
  }

  // 严格核实主手空手（而不是 event.itemStack 误判）才触发无人机火控
  if (!heldItem) {
   const active = DroneClass.getActiveDrone(player.id);
   if (active && active.entity && active.entity.isValid) {
    if (player.isSneaking) {
     event.cancel = true;
     system.run(() => DroneClass.enterManualControl(player));
    } else {
     event.cancel = true;
     system.run(() => DroneClass.fireManualBullet(player));
    }
   }
  }
 });
}
if (world.beforeEvents?.playerInteractWithEntity) {
 world.beforeEvents.playerInteractWithEntity.subscribe((event) => {
  const player = event.player;
  if (event.target?.typeId?.startsWith("vol_arcade:") || event.target?.typeId?.startsWith("daily:lore_npc_") || event.target?.typeId?.startsWith("daily:hope_")) return;
  const heldItem = getHeldMainhandItem(player) || event.itemStack;

  if (heldItem?.typeId === "minecraft:compass" || heldItem?.typeId === "sapi:menu_compass") {
   system.runTimeout(() => {
    try { player.runCommand("scriptevent sapi:open"); } catch (e) { console.error("[ApocalypseLife] Failed to register ab_ve:entity_spawner:", e); }
   }, 1);
   return;
  }

  if (DroneClass.isPlayerInManualControl(player)) {
   event.cancel = true;
   system.run(() => DroneClass.fireManualBullet(player));
   return;
  }

  if (!heldItem) {
   const active = DroneClass.getActiveDrone(player.id);
   if (active && active.entity && active.entity.isValid) {
    if (player.isSneaking) {
     event.cancel = true;
     system.run(() => DroneClass.enterManualControl(player));
    } else {
     event.cancel = true;
     system.run(() => DroneClass.fireManualBullet(player));
    }
   }
  }
 });
}
