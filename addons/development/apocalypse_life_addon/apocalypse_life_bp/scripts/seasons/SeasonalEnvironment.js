import { onlinePlayers } from "../runtime/online.js";
import { world, system } from "@minecraft/server";
import { SeasonManager, SEASONS } from "./SeasonManager.js";
import { TemperatureManager } from "../temperature/TemperatureManager.js";

import { LivingSeasons } from "./LivingSeasons.js";

// Terrain keeps its own slower cadence and never runs for empty worlds.
const MAX_CELLS = 6;
let cursor = 0;
export class SeasonalEnvironment {
 /**
  * 初始化环境演变循环
  */
 static init(onSurface,onRoster) {
  this.onRoster=onRoster;
  this.onSurface=onSurface;
  LivingSeasons.init(()=>this.updateEnvironment(),()=>this.updateSeasonalWeather());
 }

 /**
  * 判断方块是否适合承载顶层雪 (露天自然地形与坚固结构)
  */
 static isSnowSupport(block) {
  if (!block || block.isAir || block.isLiquid) return false;
  const id = block.typeId;

  // 排除流体、火焰、易损装饰与红石零件
  if (id.includes("snow") || id.includes("water") || id.includes("lava") || id.includes("fire")) return false;
  if (id.includes("door") || id.includes("torch") || id.includes("slab") || id.includes("stair") || 
   id.includes("pane") || id.includes("carpet") || id.includes("button") || id.includes("lever")) return false;
  if (id.includes("grass") && !id.includes("grass_block")) return false;
  if (id.includes("flower") || id.includes("crop") || id.includes("sapling") || 
   id.includes("vending") || id.includes("target") || id.includes("chest")) return false;

  // 常见可承载积雪的废土自然地貌与公路
  if (id.includes("grass_block") || id.includes("dirt") || id.includes("stone") || id.includes("sand") || 
   id.includes("gravel") || id.includes("concrete") || id.includes("terracotta") || id.includes("leaves") || 
   id.includes("planks") || id.includes("wood") || id.includes("log") || id.includes("cobblestone")) {
   return true;
  }

  return false;
 }

 /**
  * 智能校准季节天气 (冬雪、夏晴、春秋适度)
  */
 static updateSeasonalWeather() {
  try {
   const seasonInfo = SeasonManager.getSeasonInfo();
   const overworld = world.getDimension("overworld");
   if (!overworld) return;

   // Let existing weather expire naturally. Do not clear active events.
   const chance={spring:.2,summer:.12,fall:.24,winter:.36}[seasonInfo.id];
   if(Math.random()>=chance)return;
   const storm=seasonInfo.id===SEASONS.SUMMER && Math.random()<.45;
   overworld.runCommand("weather "+(storm?"thunder":"rain")+" "+(90+Math.floor(Math.random()*90)));
  } catch {}
 }

 /**
  * 主环境演变更新逻辑 (每 4 秒运行一次，同位置的玩家共享采样)
  */
 static updateEnvironment() {
  const seasonInfo = SeasonManager.getSeasonInfo();
  const seasonId = seasonInfo.id;

  const roster=onlinePlayers();
  if(!roster.length)return;
  try{this.onRoster?.(roster);}catch(e){if(!this.chapterWarned){this.chapterWarned=true;console.warn("[Hope101] "+e);}}
  const cells=new Set();
  const start=cursor%roster.length;
  for(let n=0;n<Math.min(roster.length,18) && cells.size<MAX_CELLS;n++){
   const index=(start+n)%roster.length;
   cursor=index+1;
   const player=roster[index];
   if(!player?.isValid || player.dimension.id!=="minecraft:overworld" ||
      player.hasTag("pvp:participant") || player.hasTag("weekly:participant") ||
      player.hasTag("pvp:admission") || player.hasTag("weekly:admission") ||
      player.hasTag("daily_in_dungeon") || player.hasTag("daily_valley_camera") || player.isInWater)continue;
   const dim=player.dimension, pLoc=player.location;
   const key=Math.floor(pLoc.x/16)+","+Math.floor(pLoc.y/16)+","+Math.floor(pLoc.z/16);
   if(cells.has(key))continue;
   cells.add(key);
   if(this.onSurface?.(dim,pLoc))this.onSurface=undefined;
   const isSafeZone=seasonId===SEASONS.WINTER && TemperatureManager.resolvePlayerZoneType(player)==="safe";
   let surface;
   try{surface=dim.getTopmostBlock({x:Math.floor(pLoc.x),z:Math.floor(pLoc.z)});}catch{continue;}
   if(!surface || (surface.y>pLoc.y+1.8 && !surface.typeId.includes("leaves")))continue;
   if(isSafeZone)continue;

   // ==========================================
   // 1. 周边地面自然方块极轻量演变采样 (仅随机 2 个水平坐标)
   // ==========================================
   for (let i = 0; i < 2; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 5 + Math.random() * 15;
    const sampleX = Math.floor(pLoc.x + Math.cos(angle) * dist);
    const sampleZ = Math.floor(pLoc.z + Math.sin(angle) * dist);

    try {
     const topBlock = dim.getTopmostBlock({ x: sampleX, z: sampleZ });
     if (!topBlock || !topBlock.isValid) continue;

     // ---------------- 凛冬：露天积雪与水面结冰 ----------------
     if (seasonId === SEASONS.WINTER) {
      // 安全区受保护：不自然堆雪，保持主城地面干净
      if (!isSafeZone) {
       if (topBlock.typeId === "minecraft:water") {
        if (Math.random() < 0.20) {
         topBlock.setType("minecraft:ice");
        }
       } else if (this.isSnowSupport(topBlock)) {
        const above = dim.getBlock({ x: topBlock.x, y: topBlock.y + 1, z: topBlock.z });
        if (above && above.isAir && Math.random() < 0.30) {
         above.setType("minecraft:snow_layer");
        }
       }
      }
     }
     // ---------------- 春夏：积雪消融与冰层化水 ----------------
     else if (seasonId === SEASONS.SPRING || seasonId === SEASONS.SUMMER) {
      if (topBlock.typeId === "minecraft:snow_layer") {
       topBlock.setType("minecraft:air");
      } else if (topBlock.typeId === "minecraft:ice") {
       topBlock.setType("minecraft:water");
      }
     }
     // ---------------- 金秋：微量初霜与残留融化 ----------------
     else if (seasonId === SEASONS.FALL) {
      if (topBlock.typeId === "minecraft:ice" && Math.random() < 0.2) {
       topBlock.setType("minecraft:water");
      }
     }
    } catch {}
   }

  }
 }
}
