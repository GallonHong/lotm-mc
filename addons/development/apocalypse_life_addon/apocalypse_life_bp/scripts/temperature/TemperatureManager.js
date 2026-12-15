import { Hydration } from "./Hydration.js";
import { valleyStorm, leaveStorm } from "./ValleyStorm.js";
import { onlinePlayers } from "../runtime/online.js";
import { participant } from "../pvp/PvpLifePolicy.js";
import { world, system, EntityComponentTypes, EquipmentSlot } from "@minecraft/server";
import { SeasonManager, SEASONS } from "../seasons/SeasonManager.js";
import { ArmorInsulation } from "./ArmorInsulation.js";
import { DietThermoregulation } from "./DietThermoregulation.js";

import { isPlotSafe } from "./PlotSafeZoneBridge.js";

const HEAT_OFFSETS = [
 { x: 0, y: 0, z: 0 },
 { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 },
 { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 },
 { x: 0, y: -1, z: 0 },
 { x: 2, y: 0, z: 0 }, { x: -2, y: 0, z: 0 },
 { x: 0, y: 0, z: 2 }, { x: 0, y: 0, z: -2 }
];

const ENCLOSED = new Set(["ab_ve:truck", "ab_ve:ambulance", "ab_ve:helicopter"]);
let terrainTick = -1, spawn, zoneRaw, zones = [];
function terrain() {
 if (terrainTick === system.currentTick) return;
 terrainTick = system.currentTick;
 spawn = { x: 2423.49, z: 2019.55 };
 try { spawn = world.getDefaultSpawnLocation() ?? spawn; } catch {}
 try {
  const raw = world.getDynamicProperty("apoc:zones:v1");
  if (raw === zoneRaw) return;
  zoneRaw = raw;
  const parsed = typeof raw === "string" ? JSON.parse(raw) : [];
  zones = Array.isArray(parsed) ? parsed.filter(z => z?.min && z?.max) : [];
 } catch { zoneRaw = undefined; zones = []; }
}

const SAFE_ZONE={type:"safe"}, OTHER_ZONE={type:"outlaw"}, WILD_ZONE={type:"severe"};
const TEMP_PROP_KEY = "apoc:player_temp_v1";

const APOCALYPSE_PRESET_ZONES = [
 // Derived from 地图规划/主世界地域分布草案.json.
 { name: "快乐101", type: "safe", dimension: "minecraft:overworld", minX: 2253, minZ: 1753, maxX: 2730, maxZ: 2118, priority: 500 },
 { name: "营地", type: "safe", dimension: "minecraft:overworld", minX: 1934, minZ: 1244, maxX: 2107, maxZ: 1465, priority: 500 },
 { name: "离岛", type: "law", dimension: "minecraft:overworld", minX: 1537, minZ: 248, maxX: 2535, maxZ: 1010, priority: 300 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 1515, minZ: 906, maxX: 2741, maxZ: 2132, priority: 300 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 2749, minZ: 1048, maxX: 3055, maxZ: 1820, priority: 300 },
 { name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", minX: 1664, minZ: 2127, maxX: 2756, maxZ: 3319, priority: 300 },
 { name: "秋日森林", type: "law", dimension: "minecraft:overworld", minX: 2751, minZ: 1857, maxX: 3871, maxZ: 3313, priority: 300 },
 { name: "密斯卡大学", type: "outlaw", dimension: "minecraft:overworld", minX: 2267, minZ: 3333, maxX: 2739, maxZ: 3881, priority: 200 },
 { name: "远星城", type: "outlaw", dimension: "minecraft:overworld", minX: 2757, minZ: 3316, maxX: 4251, maxZ: 4698, priority: 200 },
 { name: "沙石堡", type: "outlaw", dimension: "minecraft:overworld", minX: 4, minZ: 502, maxX: 1524, maxZ: 2150, priority: 200 },
 { name: "茅斯沼泽深腹", type: "outlaw", dimension: "minecraft:overworld", minX: 20, minZ: 2146, maxX: 1672, maxZ: 3354, priority: 200 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", minX: 3072, minZ: 1034, maxX: 4460, maxZ: 1862, priority: 200 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", minX: 3880, minZ: 1858, maxX: 4324, maxZ: 2894, priority: 200 },
 { name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", minX: 2552, minZ: -2, maxX: 4476, maxZ: 1022, priority: 200 },
 { name: "快乐101", type: "safe", dimension: "minecraft:overworld", minX: 2253, minZ: 2119, maxX: 2730, maxZ: 2122, priority: 150 },
 { name: "离岛", type: "law", dimension: "minecraft:overworld", minX: 2536, minZ: 248, maxX: 2543, maxZ: 1010, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 2742, minZ: 1048, maxX: 2745, maxZ: 1820, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 2746, minZ: 1048, maxX: 2748, maxZ: 1820, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 2742, minZ: 1857, maxX: 2746, maxZ: 2132, priority: 150 },
 { name: "秋日森林", type: "law", dimension: "minecraft:overworld", minX: 2747, minZ: 1857, maxX: 2750, maxZ: 2132, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 3056, minZ: 1048, maxX: 3063, maxZ: 1820, priority: 150 },
 { name: "秋日森林", type: "law", dimension: "minecraft:overworld", minX: 3872, minZ: 1858, maxX: 3875, maxZ: 2894, priority: 150 },
 { name: "离岛", type: "law", dimension: "minecraft:overworld", minX: 1531, minZ: 502, maxX: 1536, maxZ: 1010, priority: 150 },
 { name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", minX: 2253, minZ: 2123, maxX: 2730, maxZ: 2126, priority: 150 },
 { name: "私人营地", type: "law", dimension: "minecraft:overworld", minX: 1515, minZ: 2133, maxX: 1672, maxZ: 2139, priority: 150 },
 { name: "茅斯沼泽", type: "law", dimension: "minecraft:overworld", minX: 2267, minZ: 3320, maxX: 2739, maxZ: 3326, priority: 150 },
 { name: "秋日森林", type: "law", dimension: "minecraft:overworld", minX: 2757, minZ: 3314, maxX: 3871, maxZ: 3314, priority: 150 },
 { name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", minX: 2544, minZ: 248, maxX: 2551, maxZ: 1010, priority: 50 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", minX: 3064, minZ: 1048, maxX: 3071, maxZ: 1820, priority: 50 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", minX: 3876, minZ: 1858, maxX: 3879, maxZ: 2894, priority: 50 },
 { name: "沙石堡", type: "outlaw", dimension: "minecraft:overworld", minX: 1525, minZ: 502, maxX: 1530, maxZ: 1010, priority: 50 },
 { name: "茅斯沼泽深腹", type: "outlaw", dimension: "minecraft:overworld", minX: 1515, minZ: 2140, maxX: 1672, maxZ: 2145, priority: 50 },
 { name: "密斯卡大学", type: "outlaw", dimension: "minecraft:overworld", minX: 2267, minZ: 3327, maxX: 2739, maxZ: 3332, priority: 50 },
 { name: "远星城", type: "outlaw", dimension: "minecraft:overworld", minX: 2757, minZ: 3315, maxX: 3871, maxZ: 3315, priority: 50 },
 { name: "白树高地", type: "outlaw", dimension: "minecraft:overworld", minX: 3072, minZ: 1023, maxX: 4460, maxZ: 1028, priority: 50 },
 { name: "多贝雪山", type: "outlaw", dimension: "minecraft:overworld", minX: 3072, minZ: 1029, maxX: 4460, maxZ: 1033, priority: 50 },
];

const BATCHES=4;
const load=new Uint32Array(BATCHES);
const thermal=new Map();
function release(id) {
 const row=thermal.get(id);
 if(row){ load[row.lane]--; thermal.delete(id); }
}

// Exact closed-form equivalent of the former 1.8-point capped one-second
// recurrence. Most intervals can be advanced with just one calculation.
function approach(temp,target,resistance,zoneFactor,seconds) {
 const diff=target-temp, distance=Math.abs(diff);
 const rate=0.05*(1-resistance)*zoneFactor;
 const capped=Math.min(seconds,Math.max(0,Math.ceil((distance-1.8/rate)/1.8)));
 const remaining=(distance-1.8*capped)*(1-rate)**(seconds-capped);
 return Math.max(0,Math.min(100,target-Math.sign(diff)*remaining));
}

export class TemperatureManager {
 static nextBatch=0;
 static lastDamageTicks = new Map();

 /**
  * 初始化体温系统
  */
 static init() {
  console.warn("[TemperatureManager] Apocalypse Temperature Engine initializing...");

  DietThermoregulation.init();
  Hydration.init();
  world.afterEvents?.playerLeave?.subscribe(({ playerId }) => {this.lastDamageTicks.delete(playerId);release(playerId);leaveStorm(playerId);DietThermoregulation.playerBuffs.delete(playerId);});

  // 水分保留 20 刻采样；普通体温每人每 80 刻更新。
  system.runInterval(() => {
   this.updateAllPlayers();
  }, 20);
 }

 /**
  * 获取玩家当前体温值 (0 ~ 100, 50 为健康标准体温 36.5℃)
  */
 static getPlayerTemp(player) {
  if (!player || !player.isValid) return 50;
  try {
   const val = player.getDynamicProperty(TEMP_PROP_KEY);
   if (typeof val === "number" && !isNaN(val)) {
    return Math.max(0, Math.min(100, val));
   }
  } catch {}
  return 50;
 }

 /**
  * 保存玩家当前体温值
  */
 static setPlayerTemp(player, val) {
  if (!player || !player.isValid) return;
  try {
   player.setDynamicProperty(TEMP_PROP_KEY, Math.max(0, Math.min(100, val)));
  } catch {}
 }

 /**
  * 判断玩家当前处于哪类区域 (safe, law, outlaw)
  */
 static resolvePlayerZoneType(player) {
  return this.resolvePlayerZone(player).type;
 }

 static resolvePlayerZone(player) {
  if (!player || !player.isValid) return OTHER_ZONE;
  if (isPlotSafe(player)) return SAFE_ZONE;
  if (player.dimension.id !== "minecraft:overworld") return OTHER_ZONE;
  const loc = player.location;
  const x = Math.floor(loc.x);
  const z = Math.floor(loc.z);

  // 1. 检查预设安全区与法制区
  for (const zone of APOCALYPSE_PRESET_ZONES) {
   if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
    return zone;
   }
  }

  // 2. 检查主城出生点保护圈 (半径 64 格)
  terrain();
  const dx = x - spawn.x;
  const dz = z - spawn.z;
  if (dx * dx + dz * dz <= 64 * 64) {
   return SAFE_ZONE;
  }

  // 3. 检查动态配置安全区
  for (const zone of zones) {
   if (x >= zone.min.x && x <= zone.max.x && loc.z >= zone.min.z && loc.z <= zone.max.z) return zone.type ? zone : SAFE_ZONE;
  }

  return WILD_ZONE;
 }

 /**
  * 检测玩家是否处于封闭载具车厢内 (皮卡、救护车、直升机)
  */
 static isInsideEnclosedVehicle(player) {
  if (!player || !player.isValid) return false;
  try {
   const mount = player.getComponent("riding")?.entityRidingOn;
   if (!mount?.isValid || !ENCLOSED.has(mount.typeId)) return false;
   const a = player.location, b = mount.location;
   return (a.x-b.x)**2 + (a.y-b.y)**2 + (a.z-b.z)**2 <= 2.5**2;
  } catch {}
  return false;
 }

 /**
  * 检测玩家是否处于室内 / 建筑物屋顶掩体下方
  */
 static isSheltered(player) {
  if (!player || !player.isValid) return false;
  try {
   const dim = player.dimension;
   const loc = player.location;
   const topBlock = dim.getTopmostBlock({ x: loc.x, z: loc.z });
   if (topBlock && topBlock.y > loc.y + 1.8) {
    return true;
   }
  } catch {}
  return false;
 }

 /**
  * 检测附近火源 / 熔炉 / 岩浆辐射以及手持火把
  */
 static getNearbyHeatSourceBonus(player, blocks) {
  if (!player || !player.isValid) return 0;
  let bonus = 0;

  try {
   // 1. 手持火把 (主手或副手)
   const equippable = player.getComponent("minecraft:equippable");
   if (equippable) {
    const main = equippable.getEquipment(EquipmentSlot.Mainhand);
    const off = equippable.getEquipment(EquipmentSlot.Offhand);
    if (main && (main.typeId.includes("torch") || main.typeId.includes("lantern"))) bonus += 8;
    if (off && (off.typeId.includes("torch") || off.typeId.includes("lantern"))) bonus += 8;
   }

   // 2. 附近地面火源与营火 (以 4 格为半轻量采样)
   const dim = player.dimension;
   const pLoc = player.location;
   const cx = Math.floor(pLoc.x);
   const cy = Math.floor(pLoc.y);
   const cz = Math.floor(pLoc.z);

   for (const off of HEAT_OFFSETS) {
    const x = cx + off.x, y = cy + off.y, z = cz + off.z;
    const key = blocks && `${dim.id}:${x},${y},${z}`;
    let tid = blocks?.get(key);
    if (tid === undefined) {
     tid = dim.getBlock({ x, y, z })?.typeId;
     if (!tid) continue;
     blocks?.set(key, tid);
    }
    if (tid.includes("campfire") || tid.includes("fire")) {
     bonus += 22;
     break;
    } else if (tid.includes("furnace") || tid.includes("lava") || tid.includes("smoker")) {
     bonus += 15;
     break;
    }
   }
  } catch {}

  return Math.min(30, bonus);
 }

 /**
  * 水分、谷地剧情和受伤计时仍用一秒节拍。环境重采样分成四批，
  * 同一玩家每四秒才读取屋顶、附近方块、载具、手持装备和四件护甲。
  */
 static updateAllPlayers() {
  const currentTick = system.currentTick;
  const players = onlinePlayers();
  const batch = this.nextBatch;
  this.nextBatch = (batch+1)%BATCHES;
  let environment;
  for (const player of players) {
   if (!player?.isValid) continue;
   const id=player.id;
   if (participant(player)) {
    release(id);
    Hydration.pause(player);
    continue;
   }
   try {
    if(valleyStorm(player,this,players.length,currentTick)){
     release(id);
     DietThermoregulation.updatePlayerBuffs(player);
     this.updateVitals(player,OTHER_ZONE,this.getPlayerTemp(player));
     continue;
    }
   }catch(error){
    if(!this.stormWarning){this.stormWarning=true;console.warn("[ValleyStorm] "+error);}
   }
   const dim=player.dimension.id;
   let row=thermal.get(id);
   if (!row) {
    const lane=load.indexOf(Math.min(...load));
    load[lane]++;
    row={lane,dim,temp:this.getPlayerTemp(player),zone:null,
     heavy:false,car:false,count:0,food:[],water:[]};
    thermal.set(id,row);
   }
   const due=row.lane===batch;
   const previous=row.temp;
   const extreme=previous<20 || previous>80;
   const damageDue=extreme && currentTick-(this.lastDamageTicks.get(id)||0)>=120;
   if(row.dim!==dim) {
    row.dim=dim;
    row.count=0;
    row.car=row.heavy=false;
    row.zone=this.resolvePlayerZone(player);
   } else if(!row.zone || due || player.isSwimming || damageDue) {
    // Use fresh water quality at swimming boundaries and re-check safety before damage.
    row.zone=this.resolvePlayerZone(player);
   }
   const zone=row.zone;
   const food=DietThermoregulation.updatePlayerBuffs(player);
   if (!row.count) row.stable=true;
   else if (food!==row.food[0] || player.isInWater!==row.water[0]) row.stable=false;
   row.food[row.count]=food;
   row.water[row.count]=player.isInWater;
   row.count++;
   if (due) {
    row.car=zone.type!=="safe" && this.isInsideEnclosedVehicle(player);
    if (zone.type==="safe" || row.car) {
     const step=(zone.type==="safe"?2.5:2)*row.count;
     row.temp=previous<50?Math.min(50,previous+step):Math.max(50,previous-step);
     row.heavy=false;
    } else {
     if (!environment) {
      const season=SeasonManager.getSeasonInfo();
      let timeOfDay=0;
      try { timeOfDay=world.getTimeOfDay(); } catch {}
      const sun=Math.cos(((timeOfDay-6000)/24000)*2*Math.PI);
      environment={ambient:season.baseTemp+sun*season.tempSwing*0.5,
       season:season.id,blocks:players.length>1?new Map():undefined};
     }
     const insulation=ArmorInsulation.getPlayerInsulation(player);
     row.heavy=!!insulation.heavy;
     let target=environment.ambient;
     if (this.isSheltered(player)) target=target*0.2+40;
     target+=this.getNearbyHeatSourceBonus(player,environment.blocks);
     // Replay at most four scalar samples. Each retains its own wet/diet state;
     // no world, inventory or component queries occur inside the compensation loop.
     const coldWater=environment.season===SEASONS.WINTER || environment.season===SEASONS.FALL;
     const heatPenalty=Hydration.heatPenalty(player);
     const zoneFactor=zone.type==="law"?0.5:1.15;
     for(let second=0;second<(row.stable?1:row.count);second++) {
      const diet=row.food[second];
      let adjusted=target+diet.tempOffset-(row.water[second]?(coldWater?25:15):0);
      if(diet.hasWarming && adjusted<50)adjusted=50;
      if(diet.hasCooling && adjusted>50)adjusted=50;
      if(adjusted>58 && !diet.hasCooling)adjusted+=heatPenalty;
      const diff=adjusted-row.temp;
      const resistance=diff<0?insulation.coldResistance:insulation.heatResistance;
      row.temp=approach(row.temp,adjusted,resistance,zoneFactor,row.stable?row.count:1);
     }
    }
    row.count=0;
   } else if(damageDue && zone.type!=="safe")row.car=this.isInsideEnclosedVehicle(player);

   row.temp=this.updateVitals(player,zone,row.temp,row.heavy);
   if (row.temp!==previous) this.setPlayerTemp(player,row.temp);
   if (zone.type!=="safe" && !row.car && (row.temp<42 || row.temp>58))
    this.handlePhysicalSensations(player,row.temp,zone.type,currentTick);
  }
 }
 /**
  * 单个玩家补水结算失败不会中断其他玩家的体温更新
  */
 static updateVitals(player,zone,temp,heavy=false) {
  try { return Hydration.update(player,zone,temp,heavy); }
  catch(error) {
   if (!this.waterWarning) { this.waterWarning=true; console.warn("[Hydration] "+error); }
   return temp;
  }
 }

 static handlePhysicalSensations(player, temp, zoneType, currentTick) {
  const lastDmg = this.lastDamageTicks.get(player.id) || 0;

  // ----------------- 极寒分支 -----------------
  if (temp < 42) {
   // 阶段 1 & 2 (20 ~ 42)：轻微受寒与发凉，仅在自然呼吸周期 (每 5 秒 100 Ticks) 飘出微弱呼气白雾，无性能负担
   if (temp >= 20) {
    if (currentTick % 100 === 0) {
     try {
      player.dimension.spawnParticle("minecraft:basic_smoke_particle", {
       x: player.location.x,
       y: player.location.y + 1.6,
       z: player.location.z
      });
     } catch {}
    }
    if (temp < 35 && currentTick % 160 === 0) {
     try { player.runCommand("playsound random.shiver @s ~~~ 0.5 1.0"); } catch {}
    }
   }
   // 阶段 3 (< 20)：严重失温，渐进惩罚期 (每 6 秒扣 1 点血，绝不秒杀)
   else {
    if (zoneType === "law") {
     // 法制区高容错：仅给予虚弱，完全免疫致死冻伤
     try { player.runCommand("effect @s weakness 3 0 true"); } catch {}
    } else {
     // 荒原区：每 6 秒 (120 Ticks) 扣除 1 点真实伤害
     if (currentTick - lastDmg >= 120) {
      this.lastDamageTicks.set(player.id, currentTick);
      try {
       const healthComp = player.getComponent(EntityComponentTypes.Health);
       if (healthComp && healthComp.currentValue > 1) {
        player.applyDamage(1);
        player.runCommand("playsound mob.player.hurt_freeze @s ~~~ 0.7 1.0");
       }
      } catch {}
     }
    }
   }
  }
  // ----------------- 酷暑分支 -----------------
  else if (temp > 58) {
   // 阶段 1 (58 ~ 65)：轻微燥热，零粒子损耗，纯感官自然过渡
   // 阶段 2 (65 ~ 80)：明显闷热，低频粗重喘息音效，耐力消耗加快，无粒子负载
   if (temp <= 80) {
    if (temp > 65 && currentTick % 160 === 0) {
     try { player.runCommand("playsound mob.player.hurt_drown @s ~~~ 0.25 1.2"); } catch {}
    }
   }
   // 阶段 3 (> 80)：重度中暑脱水，渐进惩罚期 (每 6 秒扣 1 点血)
   else {
    if (zoneType === "law") {
     // 法制区高容错：仅给予轻微挖掘疲劳，不扣血
     try { player.runCommand("effect @s mining_fatigue 3 0 true"); } catch {}
    } else {
     if (currentTick - lastDmg >= 120) {
      this.lastDamageTicks.set(player.id, currentTick);
      try {
       const healthComp = player.getComponent(EntityComponentTypes.Health);
       if (healthComp && healthComp.currentValue > 1) {
        player.applyDamage(1);
        player.runCommand("playsound mob.player.hurt_on_fire @s ~~~ 0.6 1.0");
       }
      } catch {}
     }
    }
   }
  }
 }
}
