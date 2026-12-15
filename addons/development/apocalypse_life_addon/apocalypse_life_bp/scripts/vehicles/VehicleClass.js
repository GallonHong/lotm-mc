import { tickPilot, releasePilot } from "./Ka52Control.js";
import { armorVehicles, tickArmored } from "./ArmoredVehicles.js";
import { system, world } from "@minecraft/server";
import * as VC from "./VehicleConstants.js";
import { VehicleSpecificFunctions } from "./VehicleSpecificFunctions.js";
import { FuelManager } from "./FuelManager.js";
import { VehicleGarageManager } from "./VehicleGarageManager.js";
import { ActiveMap } from "../runtime/ActiveMap.js";

const vehicleKinds = new Map(Object.entries(VC.vehicles).flatMap(([kind, models]) =>
 models.map(model => [model.name, kind])));
const loadedVehicles = new ActiveMap(1,()=>VehicleClass.updateAllVehicles());

export class VehicleClass {
 static crackingTimers = new Map();

 static removeTimerForEntity(entityId) {
  if (VehicleClass.crackingTimers.has(entityId)) {
   system.clearJob(VehicleClass.crackingTimers.get(entityId));
   VehicleClass.crackingTimers.delete(entityId);
  }
 }

 static resetCracking(entity) {
  try {
   const entityId = entity.id;
   if (VehicleClass.crackingTimers.has(entityId)) {
    system.clearJob(VehicleClass.crackingTimers.get(entityId));
   }
   const timer = system.runTimeout(() => {
    try {
     const crackingState = entity.getProperty("ab_ve:crack_state");
     if (crackingState > 0) {
      entity.setProperty("ab_ve:crack_state", 0);
     }
     VehicleClass.crackingTimers.delete(entityId);
    } catch {}
   }, 30);
   VehicleClass.crackingTimers.set(entityId, timer);
  } catch {}
 }

 static updateCarControls(entity, rider) {
  if (entity.typeId === "ab_ve:motorcycle") return VehicleSpecificFunctions.tryWheely(entity, rider);
  if (!rider.isJumping) return;
  const now = world.getAbsoluteTime();
  let ready = entity.getDynamicProperty("ab_ve:honk_ready");
  if (ready === undefined) {
   ready = now + (entity.getDynamicProperty("honkCooldown") ?? 0);
   entity.setDynamicProperty("ab_ve:honk_ready", ready);
  }
  if (ready > now && ready - now <= 100) return;
  const ambulance = entity.typeId === "ab_ve:ambulance";
  if (ambulance) VehicleSpecificFunctions.ambulanceAura(entity, rider);
  else entity.runCommand("playsound ab_ve.cars.honk @a ^^^2 1 1 0.01");
  entity.setDynamicProperty("ab_ve:honk_ready", now + (ambulance ? 100 : 10));
 }

 static updateFlight(entity, rider, velocity, fueled) {
  entity.removeEffect("levitation");
  if (!fueled) {
   entity.triggerEvent("gravity_true");
   return;
  }
  const pitch = rider.getRotation().x;
  const isJumping = rider.isJumping;
  // 直升机垂直升降与稳定悬停控制系统：
  // 1. 爬升 (按住跳跃/空格键 或 明显仰头 pitch < -15)
  if (isJumping || pitch < -15) {
   // 向上升空：设定最大垂直爬升速度上限 0.28 (~5.6格/秒)，平滑到达后不再无限累加
   if (velocity.y < 0.28) {
    const climbForce = isJumping ? 0.15 : Math.min(0.20, (Math.abs(pitch) - 15) * 0.005 + 0.10);
    entity.applyImpulse({ x: 0, y: climbForce, z: 0 });
   }
  }
  // 2. 下降/着陆 (明显低头俯视 pitch > 15)
  else if (pitch > 15) {
   // 向下降落：设定平稳下沉速度上限 -0.22 (~4.4格/秒)，避免坠毁
   if (velocity.y > -0.22) {
    const sinkForce = Math.max(-0.15, -((pitch - 15) * 0.005 + 0.08));
    entity.applyImpulse({ x: 0, y: sinkForce, z: 0 });
   }
  }
  // 3. 悬停 / 水平巡航 (-15 <= pitch <= 15 且未按跳跃键)
  else {
   // 彻底解决“一直向上飞无法停止”：
   // 如果当前还有向上冲的惯性速度，主动施加反向阻尼，在 2-3 tick 内迅速刹车并悬停
   if (velocity.y > 0.02) {
    entity.applyImpulse({ x: 0, y: -velocity.y * 0.5, z: 0 });
   } else if (velocity.y < -0.04) {
    // 如果因为轻微重力有下坠趋势，施加微弱向上浮力托住
    entity.applyImpulse({ x: 0, y: -velocity.y * 0.5, z: 0 });
   }
  }

 }

 static setBoatSpeed(entity, level) {
  if (entity.getProperty("ab_ve:current_speed") === level) return;
  entity.setProperty("ab_ve:current_speed", level);
  entity.triggerEvent("ab_ve:update_speed_group");
 }

 static updateDrive(entity, driver, state, armored) {
  const velocity = entity.getVelocity();
  let moving;
  if (armored) {
   moving = Math.hypot(velocity.x, velocity.z) > .015;
  } else {
   const view = entity.getViewDirection();
   const forward = velocity.x * view.x + velocity.y * view.y + velocity.z * view.z;
   moving = forward > (state.kind === "cars" ? .06 : .04) || (state.kind === "planes" && Math.abs(velocity.y) > .04);
  }
  const fueled = FuelManager.updateFuelAndHud(entity, driver, moving, velocity);
  const type = entity.typeId;
  const speed = VC.maxSpeedUpgrades[type][entity.getProperty("ab_ve:max_speed") ?? 0].max_speed;
  const acceleration = VC.accelerationUpgrades[type][entity.getProperty("ab_ve:acceleration") ?? 0].acceleration;
  if (armored) {
   const movement = entity.getComponent("movement");
   const next = !fueled ? 0 : moving ? Math.min(speed * .055, movement.currentValue + acceleration / 2000) : .15;
   if (movement.currentValue !== next) movement.setCurrentValue(next);
   return;
  }
  if (state.kind === "cars") VehicleClass.updateCarControls(entity, driver);
  if (state.kind === "planes") {
   VehicleClass.updateFlight(entity, driver, velocity, fueled);
   if (!fueled) return;
  }
  state.speed = fueled && moving ? Math.min(state.speed + acceleration, speed * 200) : Math.max(state.speed - 600, 0);
  const level = Math.floor(state.speed / 200);
  if (state.kind === "boats") VehicleClass.setBoatSpeed(entity, level);
  else if (fueled && level > 0) entity.addEffect("speed", 5, {amplifier:level, showParticles:false});
 }

 /**
  * 载具自毁大殉爆 (清空物品 + 彻底移除 + 威力 4.5 真实烈火大爆炸 + 零掉落)
  */
 static explodeVehicle(vehicle) {
  if (!vehicle || !vehicle.isValid) return;
  try {
   const loc = vehicle.location;
   const dim = vehicle.dimension;

   const ownerId = vehicle.getDynamicProperty("ownerId");
   const vehicleTypeId = vehicle.getDynamicProperty("vehicleTypeId") || vehicle.typeId;
   if (ownerId && vehicleTypeId) {
    try {
     VehicleGarageManager.onVehicleDestroyed(ownerId, vehicleTypeId, vehicle.id);
    } catch (e) {
     console.warn(`[VehicleClass] onVehicleDestroyed error: ${e}`);
    }
   }

   // 清空后备箱物品，确保零掉落
   try {
    const inv = vehicle.getComponent("minecraft:inventory")?.container;
    if (inv) {
     for (let i = 0; i < inv.size; i++) inv.setItem(i, null);
    }
   } catch {}

   // 立即移除载具实体，不残留原版死亡状态
   try {
    vehicle.remove();
   } catch {}

   // 原地生成威力 4.5 的烈火震荡大爆炸
   dim.createExplosion(loc, 4.5, { breaksBlocks: false, causesFire: true });

   // 播放爆炸音效与巨型烈焰爆炸粒子
   try {
    world.playSound("random.explode", loc, { volume: 2.5, pitch: 0.8 });
   } catch {
    try {
     dim.runCommand(`playsound random.explode @a ${loc.x} ${loc.y} ${loc.z} 2.5 0.8`);
    } catch {}
   }
   try {
    dim.spawnParticle("minecraft:huge_explosion_emitter", loc);
   } catch {
    try {
     dim.runCommand(`particle minecraft:huge_explosion_emitter ${loc.x} ${loc.y + 0.5} ${loc.z}`);
    } catch {}
   }
  } catch (err) {
   console.error(`[ApocalypseLife] Explosion error: ${err}`);
  }
 }

 /**
  * 20 TPS 主循环驱动全部载具物理与生命值监测
  */
 static installVehicleTicker() {
  const track = (entity,boarding=false) => {
   const kind = vehicleKinds.get(entity.typeId);
   if (entity.typeId === "ab_ve:ka52" && !boarding && !entity.getComponent("rideable").getRiders().length) return;
   if (kind && entity.isValid && !loadedVehicles.get(entity.id)?.entity.isValid) {
    loadedVehicles.set(entity.id, {entity, kind, speed:0, parked:false});
   }
  };
  system.afterEvents.scriptEventReceive.subscribe(({id,sourceEntity}) => {
   if (id === "ab_ve:ka52_boarded" && sourceEntity?.typeId === "ab_ve:ka52") track(sourceEntity,true);
  },{namespaces:["ab_ve"]});
  world.afterEvents.entityLoad.subscribe(({entity}) => track(entity));
  world.afterEvents.entitySpawn.subscribe(({entity}) => track(entity));
  system.run(() => {
   for (const dimension of ["overworld","nether","the_end"]) {
    for (const entity of world.getDimension(dimension).getEntities({families:["ab_ve.vehicle"]})) track(entity);
   }
  });
 }

 static updateAllVehicles() {
  for (const [id,state] of loadedVehicles) {
   const {entity,kind} = state;
   if (!entity.isValid) {
    if (state.pilot) releasePilot(state);
    loadedVehicles.delete(id);
    continue;
   }
   try {
    const type = entity.typeId;
    // 全局生命值监测：如果载具生命值 <= 0，无论车上有没有人，立刻大爆炸！
    const healthComp = entity.getComponent("minecraft:health");
    if (healthComp && healthComp.currentValue <= 0) {
     VehicleClass.explodeVehicle(entity);
     continue;
    }

    if (type === "ab_ve:truck") {
     const level = entity.getProperty("ab_ve:special");
     if (level !== state.truckLevel) {
      VehicleSpecificFunctions.fixTruckInventory(entity);
      state.truckLevel = level;
     }
    }
    const riders = entity.getComponent("rideable").getRiders();
    const armored = Boolean(armorVehicles[type]);
    if (!riders.length) {
     if (state.parked) continue;
     if (state.pilot) releasePilot(state);
     if (kind === "boats") VehicleClass.setBoatSpeed(entity, 0);
     if (kind === "planes") {
      entity.removeEffect("levitation");
      entity.removeEffect("slow_falling");
      entity.triggerEvent("gravity_true");
     }
     if (armored) entity.getComponent("movement").setCurrentValue(0);
     state.speed = 0;
     state.parked = true;
     if (type === "ab_ve:ka52") loadedVehicles.delete(id);
     continue;
    }
    state.parked = false;
    const driver = armored ? tickArmored(entity, riders) : riders[0];
    if (type === "ab_ve:ka52" && driver) {
     tickPilot(entity,driver,state);
     const passenger=riders[1];
     if (passenger && passenger.id!==state.copilotId) {
      passenger.sendMessage("Ka-52 副驾驶就位。空手挥击释放干扰弹，每次消耗 5% 燃油，冷却 8 秒。");
     }
     state.copilotId=passenger?.id;
    }
    if (driver) VehicleClass.updateDrive(entity, driver, state, armored);
   } catch {}
  }
 }
}
