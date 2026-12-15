import { reserved, propertyAt } from "./propertyRegistry.js";
import { showEstates, estateEvents } from "./propertyMarket.js";
import { PlotSafeZone } from "./plot_safe_zone.js";
import { allowOrdinaryAction, isMatchLocked } from "./match_access.js";
import { world, system } from "@minecraft/server";
import { ActionFormData, ModalFormData, MessageFormData } from "@minecraft/server-ui";
import { Config } from "../config.js";
import { Utils } from "../utils.js";
import { EconomyManager } from "./economy.js";
import { RegionManager } from "./region.js";
import { AuditManager } from "./audit.js";
import { Integration } from "./integration.js";
import { SocialStore } from "../data/socialStore.js";
import { GuildWarManager } from "./guild_war.js";

/**
 * 地皮/领地保护系统管理器
 * 支持 16x16 区块购买、权限精细化控制、成员信任与边界特效
 */
export class LandManager {
 /**
  * 获取指定位置所在的地皮数据
  * @param {string} dimensionId 
  * @param {number} chunkX 
  * @param {number} chunkZ 
  * @returns {object|null}
  */
 static getPlot(dimensionId, chunkX, chunkZ) {
  const key = Utils.getPlotKey(dimensionId, chunkX, chunkZ);
  try {
   const raw = world.getDynamicProperty(key);
   if (!raw || typeof raw !== "string") return null;
   return JSON.parse(raw);
  } catch (e) {
   console.warn(`[LandManager] Error reading plot ${key}: ${e}`);
   return null;
  }
 }

 /**
  * 保存地皮数据
  * @param {object} plot 
  */
 static savePlot(plot) {
  const key = Utils.getPlotKey(plot.dimension, plot.chunkX, plot.chunkZ);
  world.setDynamicProperty(key, JSON.stringify(plot));
  this.manors?.indexPlot(key,plot);
  PlotSafeZone.invalidate();
 }

 /**
  * 删除地皮数据
  * @param {string} dimensionId 
  * @param {number} chunkX 
  * @param {number} chunkZ 
  */
 static deletePlot(dimensionId, chunkX, chunkZ) {
  const key = Utils.getPlotKey(dimensionId, chunkX, chunkZ);
  world.setDynamicProperty(key, undefined);
  this.manors?.indexPlot(key,null);
  PlotSafeZone.invalidate();
 }

 /**
  * 获取玩家拥有的所有地皮 Key 列表
  * @param {import("@minecraft/server").Player} player 
  * @returns {string[]}
  */
 static getPlayerPlots(player) {
  try {
   const raw = player.getDynamicProperty("owned_plots");
   if (!raw || typeof raw !== "string") return [];
   return JSON.parse(raw) || [];
  } catch {
   return [];
  }
 }

 /**
  * 设置玩家拥有的地皮列表
  * @param {import("@minecraft/server").Player} player 
  * @param {string[]} plotKeys 
  */
 static setPlayerPlots(player, plotKeys) {
  player.setDynamicProperty("owned_plots", JSON.stringify(plotKeys));
 }

 /**
  * 检查玩家在某地皮内是否有完全控制权限（主人或信任成员或管理员）
  * @param {import("@minecraft/server").Player} player 
  * @param {object} plot 
  * @returns {boolean}
  */
 static hasPermission(player, plot) {
  if (!plot) return true; // 无主之地允许常规行为
  if (Utils.isAdmin(player)) return true; // 管理员特权
  if (plot.isGuildPlot) {
   const guild = SocialStore.guildForPlayer(player.name);
   return !!guild && guild.id === plot.guildId;
  }
  if (plot.ownerId === player.id || plot.ownerName === player.name) return true;
  if (plot.members && plot.members.includes(player.name)) return true;
  return false;
 }

 static canRaid(player, plot) {
  if (!plot?.isGuildPlot || !player) return false;
  const guild = SocialStore.guildForPlayer(player.name);
  return !!guild && GuildWarManager.areAtWar(guild.id, plot.guildId);
 }

 static calculateGuildPlotPrice(width, length) {
  const chunks = Math.max(1, Math.floor(width) * Math.floor(length));
  const perChunk = Number(Config.guildLand?.pricePerChunk || 20000);
  const premium = Number(Config.guildLand?.areaPremiumPerChunk || 5000);
  return chunks * perChunk + Math.max(0, chunks - 4) * premium;
 }

 static getGuildPlotBounds(plot) {
  return {
   minX: plot.minChunkX * 16,
   maxX: plot.maxChunkX * 16 + 15,
   minZ: plot.minChunkZ * 16,
   maxZ: plot.maxChunkZ * 16 + 15,
  };
 }

 static claimGuildPlot(player, guild, width, length) {
  if (!allowOrdinaryAction(player)) return { ok: false, reason: "当前状态无法圈地。" };
  if (!guild) return { ok: false, reason: "公会不存在。" };
  if (guild.plot) return { ok: false, reason: "每个公会只能拥有 1 块公会地皮。" };

  const minW = Config.guildLand?.minWidth || 2;
  const maxW = Config.guildLand?.maxWidth || 6;
  const minL = Config.guildLand?.minLength || 2;
  const maxL = Config.guildLand?.maxLength || 6;
  const w = Math.max(minW, Math.min(maxW, Math.floor(width)));
  const l = Math.max(minL, Math.min(maxL, Math.floor(length)));

  const { chunkX, chunkZ } = Utils.getChunkCoords(player.location);
  const dimensionId = player.dimension.id;
  const minChunkX = chunkX - Math.floor(w / 2);
  const maxChunkX = minChunkX + w - 1;
  const minChunkZ = chunkZ - Math.floor(l / 2);
  const maxChunkZ = minChunkZ + l - 1;

  for (let cx = minChunkX; cx <= maxChunkX; cx++) {
   for (let cz = minChunkZ; cz <= maxChunkZ; cz++) {
    const existing = this.getPlot(dimensionId, cx, cz);
    if (existing) {
     return { ok: false, reason: `区块 [${cx}, ${cz}] 已被 ${existing.ownerName} 占领，请选择空旷荒原！` };
    }
    if (reserved(dimensionId,cx,cz)||!RegionManager.isLandClaimAllowed(dimensionId, cx, cz)) {
     return { ok: false, reason: `区块 [${cx}, ${cz}] 与管理员保护区重叠！` };
    }
    if (Integration.isApocalypseSafeChunk(dimensionId, cx, cz)) {
     return { ok: false, reason: `区块 [${cx}, ${cz}] 与安全区重叠，无法创建公会地皮！` };
    }
    const checkPoints = [
     { x: cx * 16 + 8, y: 64, z: cz * 16 + 8 },
     { x: cx * 16, y: 64, z: cz * 16 },
     { x: cx * 16 + 15, y: 64, z: cz * 16 + 15 },
    ];
    for (const pt of checkPoints) {
     const zone = Integration.resolveCurrentZone(dimensionId, pt);
     if (zone.type !== "outlaw") {
      return { ok: false, reason: `公会地皮只能在非法制区创建！区块 [${cx}, ${cz}] 属于 ${zone.name}。` };
     }
    }
   }
  }

  const price = this.calculateGuildPlotPrice(w, l);
  const freshGuild = SocialStore.getGuild(guild.id);
  if (!freshGuild || freshGuild.plot) return { ok: false, reason: "公会数据已变化，请重试。" };
  if (freshGuild.treasury < price) {
   return { ok: false, reason: `公会资金不足！需要 ${Utils.formatCurrency(price)}，当前只有 ${Utils.formatCurrency(freshGuild.treasury)}。` };
  }

  freshGuild.treasury -= price;
  const plotInfo = {
   dimension: dimensionId,
   minChunkX,
   maxChunkX,
   minChunkZ,
   maxChunkZ,
   width: w,
   length: l,
   cost: price,
   center: {
    x: (minChunkX * 16 + maxChunkX * 16 + 16) / 2,
    y: Math.floor(player.location.y),
    z: (minChunkZ * 16 + maxChunkZ * 16 + 16) / 2,
   },
   createdAt: Date.now(),
  };
  freshGuild.plot = plotInfo;

  for (let cx = minChunkX; cx <= maxChunkX; cx++) {
   for (let cz = minChunkZ; cz <= maxChunkZ; cz++) {
    this.savePlot({
     id: Utils.getPlotKey(dimensionId, cx, cz),
     isGuildPlot: true,
     guildId: freshGuild.id,
     ownerId: `guild:${freshGuild.id}`,
     ownerName: `[${freshGuild.tag}] ${freshGuild.name}`,
     name: `${freshGuild.name} 公会地皮`,
     dimension: dimensionId,
     chunkX: cx,
     chunkZ: cz,
     minChunkX,
     maxChunkX,
     minChunkZ,
     maxChunkZ,
     width: w,
     length: l,
     members: [],
     flags: { allowBreak: false, allowPlace: false, allowInteract: false, allowAttackEntity: false, allowExplosion: false },
     claimedAt: plotInfo.createdAt,
    });
   }
  }

  SocialStore.saveGuild(freshGuild);
  Integration.invalidateZoneCache();
  AuditManager.log("guild_land_claim", player, freshGuild.name, `${dimensionId} ${w}x${l} cost=${price}`);
  this.showBoundsParticles(player, this.getGuildPlotBounds(plotInfo), { kind: "guild" });
  return { ok: true, guild: freshGuild, plot: plotInfo };
 }

 static expandGuildPlot(player, guild, targetWidth, targetLength) {
  if (!allowOrdinaryAction(player)) return { ok: false, reason: "当前状态无法扩张地皮。" };
  const freshGuild = SocialStore.getGuild(guild?.id);
  if (!freshGuild || !freshGuild.plot) return { ok: false, reason: "公会尚未购买地皮。" };

  const oldPlot = freshGuild.plot;
  const maxW = Config.guildLand?.maxWidth || 6;
  const maxL = Config.guildLand?.maxLength || 6;
  const newW = Math.max(oldPlot.width, Math.min(maxW, Math.floor(targetWidth)));
  const newL = Math.max(oldPlot.length, Math.min(maxL, Math.floor(targetLength)));
  if (newW === oldPlot.width && newL === oldPlot.length) {
   return { ok: false, reason: "请选择比当前更大的宽度或长度。" };
  }

  const newMinX = oldPlot.minChunkX;
  const newMaxX = oldPlot.minChunkX + newW - 1;
  const newMinZ = oldPlot.minChunkZ;
  const newMaxZ = oldPlot.minChunkZ + newL - 1;
  const dimId = oldPlot.dimension;

  for (let cx = newMinX; cx <= newMaxX; cx++) {
   for (let cz = newMinZ; cz <= newMaxZ; cz++) {
    const insideOld = cx >= oldPlot.minChunkX && cx <= oldPlot.maxChunkX && cz >= oldPlot.minChunkZ && cz <= oldPlot.maxChunkZ;
    if (insideOld) continue;
    const existing = this.getPlot(dimId, cx, cz);
    if (existing) {
     return { ok: false, reason: `扩张区块 [${cx}, ${cz}] 已被 ${existing.ownerName} 占领。` };
    }
    if (reserved(dimId,cx,cz)||!RegionManager.isLandClaimAllowed(dimId, cx, cz)) {
     return { ok: false, reason: `扩张区块 [${cx}, ${cz}] 与管理员保护区重叠。` };
    }
    if (Integration.isApocalypseSafeChunk(dimId, cx, cz)) {
     return { ok: false, reason: `扩张区块 [${cx}, ${cz}] 与安全区重叠。` };
    }
    const zone = Integration.resolveCurrentZone(dimId, { x: cx * 16 + 8, y: 64, z: cz * 16 + 8 });
    if (zone.type !== "outlaw") {
     return { ok: false, reason: `公会地皮只能向非法制区扩张，区块 [${cx}, ${cz}] 属于 ${zone.name}。` };
    }
   }
  }

  const newTotalPrice = this.calculateGuildPlotPrice(newW, newL);
  const oldCost = Number(oldPlot.cost || this.calculateGuildPlotPrice(oldPlot.width, oldPlot.length));
  const diffPrice = Math.max(Config.guildLand?.pricePerChunk || 20000, newTotalPrice - oldCost);
  if (freshGuild.treasury < diffPrice) {
   return { ok: false, reason: `公会资金不足！扩张补差需要 ${Utils.formatCurrency(diffPrice)}，当前仅有 ${Utils.formatCurrency(freshGuild.treasury)}。` };
  }

  freshGuild.treasury -= diffPrice;
  const updatedPlot = {
   ...oldPlot,
   minChunkX: newMinX,
   maxChunkX: newMaxX,
   minChunkZ: newMinZ,
   maxChunkZ: newMaxZ,
   width: newW,
   length: newL,
   cost: oldCost + diffPrice,
   center: {
    x: (newMinX * 16 + newMaxX * 16 + 16) / 2,
    y: oldPlot.center?.y ?? Math.floor(player.location.y),
    z: (newMinZ * 16 + newMaxZ * 16 + 16) / 2,
   },
  };
  freshGuild.plot = updatedPlot;

  for (let cx = newMinX; cx <= newMaxX; cx++) {
   for (let cz = newMinZ; cz <= newMaxZ; cz++) {
    const existing = this.getPlot(dimId, cx, cz);
    this.savePlot({
     id: Utils.getPlotKey(dimId, cx, cz),
     isGuildPlot: true,
     guildId: freshGuild.id,
     ownerId: `guild:${freshGuild.id}`,
     ownerName: `[${freshGuild.tag}] ${freshGuild.name}`,
     name: `${freshGuild.name} 公会地皮`,
     dimension: dimId,
     chunkX: cx,
     chunkZ: cz,
     minChunkX: newMinX,
     maxChunkX: newMaxX,
     minChunkZ: newMinZ,
     maxChunkZ: newMaxZ,
     width: newW,
     length: newL,
     members: existing?.members || [],
     flags: existing?.flags || { allowBreak: false, allowPlace: false, allowInteract: false, allowAttackEntity: false, allowExplosion: false },
     claimedAt: existing?.claimedAt || oldPlot.createdAt || Date.now(),
    });
   }
  }

  SocialStore.saveGuild(freshGuild);
  Integration.invalidateZoneCache();
  AuditManager.log("guild_land_expand", player, freshGuild.name, `${dimId} ${oldPlot.width}x${oldPlot.length}->${newW}x${newL} diff=${diffPrice}`);
  this.showBoundsParticles(player, this.getGuildPlotBounds(updatedPlot), { kind: "guild" });
  return { ok: true, guild: freshGuild, plot: updatedPlot, diffPrice };
 }

 static releaseGuildPlot(player, guild) {
  if (!allowOrdinaryAction(player)) return { ok: false, reason: "当前状态无法操作。" };
  const freshGuild = SocialStore.getGuild(guild?.id);
  if (!freshGuild?.plot) return { ok: false, reason: "当前公会没有地皮。" };
  if (GuildWarManager.isWarLocked(freshGuild.id)) {
   return { ok: false, reason: "备战或交战期间已锁定公会地皮释放操作！" };
  }
  const p = freshGuild.plot;
  for (let cx = p.minChunkX; cx <= p.maxChunkX; cx++) {
   for (let cz = p.minChunkZ; cz <= p.maxChunkZ; cz++) {
    const existing = this.getPlot(p.dimension, cx, cz);
    if (existing?.isGuildPlot && existing.guildId === freshGuild.id) {
     this.deletePlot(p.dimension, cx, cz);
    }
   }
  }
  const refund = Math.floor(Number(p.cost || 0) * Number(Config.guildLand?.sellRefundRate ?? 0.5));
  freshGuild.treasury += refund;
  freshGuild.plot = null;
  SocialStore.saveGuild(freshGuild);
  AuditManager.log("guild_land_release", player, freshGuild.name, `refund=${refund}`);
  return { ok: true, refund, guild: freshGuild };
 }

 /**
  * 购买当前所在区块的地皮
  * @param {import("@minecraft/server").Player} player 
  */
 static personal(player){
  const result=[];
  for(const id of new Set(this.getPlayerPlots(player))){
   const raw=world.getDynamicProperty(id);
   if(!raw)continue;
   const p=JSON.parse(raw);
   if(p.id===id&&p.ownerId===player.id&&!p.isGuildPlot)result.push(p);
  }
  return result;
 }
 static adjacent(a,b){
  return a.dimension===b.dimension&&Math.abs(a.chunkX-b.chunkX)+Math.abs(a.chunkZ-b.chunkZ)===1;
 }
 static connected(plots){
  if(!plots.length)return true;
  const seen=new Set([plots[0]]);
  for(const p of seen)for(const q of plots)if(this.adjacent(p,q))seen.add(q);
  return seen.size===plots.length;
 }
 static quote(player){
  const plots=this.personal(player),{chunkX,chunkZ}=Utils.getChunkCoords(player.location);
  const dimension=player.dimension.id;
  const id=Utils.getPlotKey(dimension,chunkX,chunkZ);
  const used=new Set(plots.map(p=>p.slot).filter(Number.isInteger));
  for(const p of plots)if(!Number.isInteger(p.slot))used.add(Config.land.prices.findIndex((_,i)=>!used.has(i)));
  const slot=Config.land.prices.findIndex((_,i)=>!used.has(i));
  const price=Config.land.prices[slot],row={id,dimension,chunkX,chunkZ,slot,price,plots};
  if(dimension!=="minecraft:overworld"||player.hasTag("daily_in_dungeon"))row.error="只能在主世界野外认领。";
  else if(world.getDynamicProperty(id))row.error="区块已有归属。";
  else if(reserved(dimension,chunkX,chunkZ))row.error="这里是房产预留区，请从房产中心签约。";
  else if(!RegionManager.isLandClaimAllowed(dimension,chunkX,chunkZ)||Integration.isApocalypseSafeChunk(dimension,chunkX,chunkZ))row.error="安全区或管理员保护区内不能认领。";
  else if(slot<0||plots.length>=Config.land.maxPlotsPerPlayer)row.error="已达四个区块的持有上限。";
  else if(plots.length&&!plots.some(q=>this.adjacent(q,row)))row.error="扩建须和已有地皮共用一条边。";
  return row;
 }
 static confirmChunk(player,view){
  const q=this.quote(player);
  if(q.error||view.id!==q.id||view.price!==q.price)return Utils.tell(player,"§e"+(q.error||"位置或价格已变，请重新打开。"));
  const form=new MessageFormData().title("确认认领野外地皮")
   .body("区块 ["+q.chunkX+", "+q.chunkZ+"]  ·  16 × 16\n实付 "+q.price+" 金币 · 退地返还 60%\n相邻扩建，最多 4 块，共享等级。\n§e新营地免战 72 小时，到期后离线可被入侵。")
   .button1("确认购买").button2("取消");
  Utils.showForm(player,form,r=>{if(!r.canceled&&r.selection===0)this.claimCurrentChunk(player,q)});
 }
 static claimCurrentChunk(player,expected){
  if(!allowOrdinaryAction(player))return false;
  if(this.manors?.inRaid(player.id))return false;
  const q=this.quote(player);
  if(q.error||!expected||q.id!==expected.id||q.slot!==expected.slot||q.price!==expected.price){
   Utils.tell(player,"§e"+(q.error||"选中的地皮已变更，未扣款。"));return false;
  }
  const {id,dimension,chunkX,chunkZ,slot,price,plots}=q;
  const before=EconomyManager.getBalance(player);
  if(before<price){Utils.tell(player,"§c金币不足，本次需要 "+price+" 金币。");return false;}
  const manorSince=plots.length?Math.min(...plots.map(a=>a.manorSince??a.claimTime)):Date.now();
  const plot={id,dimension,chunkX,chunkZ,slot,manorSince,paid:price,ownerId:player.id,ownerName:player.name,
   name:player.name+"的地皮 #"+(slot+1),claimTime:Date.now(),members:[],flags:{...Config.land.defaultFlags}};
  const keys=plots.map(p=>p.id);
  try{
   if(!EconomyManager.removeBalance(player,price))return false;
   this.savePlot(plot);
   this.setPlayerPlots(player,[...keys,id]);
  }catch(err){
   this.deletePlot(dimension,chunkX,chunkZ);
   EconomyManager.setBalance(player,before);
   console.warn("[Land] rollback purchase "+err);Utils.tell(player,"§c认领失败，已撤销交易。");return false;
  }
  Utils.tell(player,"§a认领成功，花费 "+price+" 金币。");
  AuditManager.log("land_claim",player,id,"price="+price);
  Utils.sound.rareWin(player);
  this.showPlotBoundary(player,chunkX,chunkZ);
  return true;
 }
 static refund(plot){return Math.floor((plot.paid??3000)*Config.land.sellRefundRate);}
 static sameClaim(old){
  const fresh=this.getPlot(old.dimension,old.chunkX,old.chunkZ);
  return !!fresh&&fresh.id===old.id&&fresh.ownerId===old.ownerId&&fresh.claimTime===old.claimTime&&!fresh.isGuildPlot;
 }
 static sellPlot(player,plot){
  if(this.manors?.inRaid(player.id)){Utils.tell(player,"§e攻防期间暂停退地。");return false;}
  if(!allowOrdinaryAction(player)||!plot||plot.ownerId!==player.id||!this.sameClaim(plot)){
   Utils.tell(player,"§e仅当前地皮主人可出售自己的野外地皮。");return false;
  }
  const current=this.getPlot(plot.dimension,plot.chunkX,plot.chunkZ);
  const plots=this.personal(player),rest=plots.filter(p=>p.id!==current.id);
  if(plots.length===rest.length||!this.connected(rest)){
   Utils.tell(player,"§e请先出售边缘地皮，剩余地块须保持相连。");return false;
  }
  const refund=this.refund(current),before=EconomyManager.getBalance(player);
  try{
   this.deletePlot(current.dimension,current.chunkX,current.chunkZ);
   this.setPlayerPlots(player,rest.map(p=>p.id));
   EconomyManager.addBalance(player,refund);
  }catch(err){
   this.savePlot(current);this.setPlayerPlots(player,plots.map(p=>p.id));
   EconomyManager.setBalance(player,before);throw err;
  }
  Utils.tell(player,"§a已出售 "+current.name+"，返还 "+refund+" 金币。");
  AuditManager.log("land_sell",player,current.id,"refund="+refund);
  return true;
 }
 static continuousBorders = new Map();
 static flashes=new Map();

 static spawnBoundsFrame(dimension, bounds, baseY, kind = "personal") {
  const edgeParticle = kind === "guild" ? "minecraft:flame" : Config.land.particleBorderType;
  const pillarParticle = "minecraft:endrod";
  const maxX = bounds.maxX + 1;
  const maxZ = bounds.maxZ + 1;
  const perimeter = (maxX - bounds.minX) + (maxZ - bounds.minZ);
  const step = Math.max(3,Math.ceil(perimeter/26));
  const heights = [baseY + 0.5, baseY + 2.0, baseY + 3.5];

  for (const y of heights) {
   for (let x = bounds.minX; x <= maxX; x += step) {
    try {
     dimension.spawnParticle(edgeParticle, { x, y, z: bounds.minZ });
     dimension.spawnParticle(edgeParticle, { x, y, z: maxZ });
    } catch {}
   }
   for (let z = bounds.minZ; z <= maxZ; z += step) {
    try {
     dimension.spawnParticle(edgeParticle, { x: bounds.minX, y, z });
     dimension.spawnParticle(edgeParticle, { x: maxX, y, z });
    } catch {}
   }
  }

  const corners = [
   { x: bounds.minX, z: bounds.minZ },
   { x: maxX, z: bounds.minZ },
   { x: bounds.minX, z: maxZ },
   { x: maxX, z: maxZ },
  ];
  for (const c of corners) {
   for (let dy = 0; dy <= 9; dy++) {
    try {
     dimension.spawnParticle(pillarParticle, { x: c.x, y: baseY + dy + 0.3, z: c.z });
    } catch {}
   }
  }
 }

 static showBoundsParticles(player, bounds, options = {}) {
  const kind = options.kind || "personal";
  const dimension = player.dimension;
  const baseY = Math.floor(player.location.y);
  const id=player.id,stop=system.currentTick+(Config.land.borderParticleSeconds||15)*20;
  const prev=this.flashes.get(id);
  if(prev!==undefined)system.clearRun(prev);
  const pulse=()=>{
   this.flashes.delete(id);
   if(!Utils.isValid(player)||player.dimension.id!==dimension.id||system.currentTick>=stop||this.continuousBorders.has(id))return;
   this.spawnBoundsFrame(dimension,bounds,Math.floor(player.location.y),kind);
   this.flashes.set(id,system.runTimeout(pulse,30));
  };
  pulse();
  Utils.actionbar(player, kind === "guild" ? "§6[公会领地] 已高亮显示公会领地三层边界与四角光柱！" : "§a[领地] 已高亮显示三层边界与四角光柱！");
 }

 static toggleContinuousBorder(player, bounds, kind = "personal") {
  const existing = this.continuousBorders.get(player.id);
  if (existing) {
   system.clearRun(existing.runId);
   this.continuousBorders.delete(player.id);
   Utils.tell(player, "§8[领地] 已关闭持续边界粒子显示。");
   return false;
  }
  const dimId = player.dimension.id;
  const runId = system.runInterval(() => {
   if (!Utils.isValid(player) || player.dimension.id !== dimId) {
    system.clearRun(runId);
    this.continuousBorders.delete(player.id);
    return;
   }
   this.spawnBoundsFrame(player.dimension, bounds, Math.floor(player.location.y), kind);
  }, 30);
  this.continuousBorders.set(player.id, { runId });
  this.spawnBoundsFrame(player.dimension, bounds, Math.floor(player.location.y), kind);
  Utils.tell(player, "§a[领地] 已开启持续边界粒子显示（再次点击可关闭）。");
  return true;
 }

 /**
  * 高亮显示领地区块边界粒子 (支持个人 16x16 或公会矩形)
  * @param {import("@minecraft/server").Player} player 
  * @param {number} chunkX 
  * @param {number} chunkZ 
  */
 static showPlotBoundary(player, chunkX, chunkZ) {
  const plot = this.getPlot(player.dimension.id, chunkX, chunkZ);
  if (plot?.isGuildPlot) {
   this.showBoundsParticles(player, this.getGuildPlotBounds(plot), { kind: "guild" });
   return;
  }
  this.showBoundsParticles(player, Utils.getChunkBounds(chunkX, chunkZ), { kind: "personal" });
 }

 /**
  * 打开领地系统主菜单
  * @param {import("@minecraft/server").Player} player 
  * @param {Function} [onBack] 
  */
 static openPlotMainUI(player,onBack=null){
  return showEstates(player,back=>this.openChunkUI(player,back),onBack,this.manors);
 }
 static openChunkUI(player, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const loc = player.location;
  const { chunkX, chunkZ } = Utils.getChunkCoords(loc);
  const currentPlot = this.getPlot(player.dimension.id, chunkX, chunkZ);
  const quote=this.quote(player),playerPlots=quote.plots;

  const admin = Utils.isAdmin(player);
  const owner = currentPlot?.ownerId === player.id;
  const manage = !!currentPlot && !currentPlot.isGuildPlot && (owner || admin);
  const role = owner ? "我的领地" : admin ? "管理模式" : currentPlot?.members?.includes(player.name) ? "信任成员" : "访客";
  const limit = Config.land.maxPlotsPerPlayer;
  const caption = currentPlot
   ? `§f${currentPlot.name}\n§7领主  §b${currentPlot.ownerName}\n§e${role}`
   : `§f未认领荒地\n§7地块  §f16 × 16\n§6${quote.error||Utils.formatCurrency(quote.price)}`;
  const form = new ActionFormData()
   .title(!currentPlot ? "§l§2领地认领" : manage ? "§l§2地皮领地系统" : "§l§2领地访问")
   .body(`${caption}\n§7区块  §f${chunkX}, ${chunkZ}\n§7持有  §f${playerPlots.length} / ${limit}`);

  if (!currentPlot) {
   form.button("§l§a购买当前区块\n§r§7认领脚下的 16x16 区域", "textures/ui/village_hero_effect");
  } else if (manage) {
   form.button("§l§b当前领地设置\n§r§7修改权限与领地名称", "textures/ui/gear");
   form.button("§l§b信任成员管理\n§r§7添加或移除好友共建", "textures/ui/FriendsIcon");
   form.button(`§l§6设置访客出生点\n§r§7${currentPlot.visitorPoint ? "覆盖现有观光传送点" : "好友观光只传送，不授予权限"}`, "textures/ui/map_icon");
   form.button("§l§c出售当前领地\n§r§7按 60% 比例返还金币", "textures/ui/trade_icon");
  }

  form.button("§l§e我的领地列表\n§r§7查看并快速传送", "textures/items/compass_item");
  form.button("§l§b显示领地边界 (15秒)\n§r§7三层高亮围栏 + 四角光柱", "textures/items/blaze_powder");
  form.button("§l§e持续边界显示开关\n§r§7开启或关闭常驻边框粒子", "textures/items/glowstone_dust");

  form.button(onBack ? "返回首页" : "关闭", "textures/ui/undo");

  Utils.showForm(player, form, (res) => {
   if (res.canceled || !allowOrdinaryAction(player)) return;

   let btnIndex = 0;
   if (!currentPlot) {
    if (res.selection === btnIndex++) {
     this.confirmChunk(player,quote);
     return;
    }
   } else if (manage) {
    if (res.selection === btnIndex++) {
     this.openPlotSettingsUI(player, currentPlot, () => this.openChunkUI(player, onBack));
     return;
    }
    if (res.selection === btnIndex++) {
     this.openPlotMembersUI(player, currentPlot, () => this.openChunkUI(player, onBack));
     return;
    }
    if (res.selection === btnIndex++) {
     this.setVisitorPoint(player, currentPlot);
     this.openChunkUI(player, onBack);
     return;
    }
    if (res.selection === btnIndex++) {
     this.openSellConfirmUI(player, currentPlot, () => this.openChunkUI(player, onBack));
     return;
    }
   }

   if (res.selection === btnIndex++) {
    this.openMyPlotsListUI(player, () => this.openChunkUI(player, onBack));
    return;
   }
   if (res.selection === btnIndex++) {
    this.showPlotBoundary(player, chunkX, chunkZ);
    return;
   }
   if (res.selection === btnIndex++) {
    const bounds = currentPlot?.isGuildPlot ? this.getGuildPlotBounds(currentPlot) : Utils.getChunkBounds(chunkX, chunkZ);
    this.toggleContinuousBorder(player, bounds, currentPlot?.isGuildPlot ? "guild" : "personal");
    return;
   }
   if (onBack) {
    onBack();
   }
  });
 }

 /** 设置好友领地观光的传送点；不改变任何领地权限。 */
 static setVisitorPoint(player, plot) {
  if (!allowOrdinaryAction(player)) return false;
  if (!plot || (plot.ownerId !== player.id && plot.ownerName !== player.name && !Utils.isAdmin(player))) return false;
  const { chunkX, chunkZ } = Utils.getChunkCoords(player.location);
  if (player.dimension.id !== plot.dimension || chunkX !== plot.chunkX || chunkZ !== plot.chunkZ) {
   Utils.tell(player, "§c请站在该领地区块内设置访客出生点。");
   return false;
  }
  plot.visitorPoint = {
   dimension: player.dimension.id,
   x: Number(player.location.x),
   y: Number(player.location.y),
   z: Number(player.location.z),
  };
  if(!this.sameClaim(plot))return Utils.tell(player,"§e地皮状态已变化。");
   this.savePlot(plot);
  AuditManager.log("land_visitor_point", player, plot.name, `${plot.dimension} ${Math.floor(plot.visitorPoint.x)},${Math.floor(plot.visitorPoint.y)},${Math.floor(plot.visitorPoint.z)}`);
  Utils.tell(player, "§a领地访客出生点已设置。好友接受观光邀请后会传送到这里，但不会获得建造或容器权限。");
  Utils.sound.success(player);
  return true;
 }

 /**
  * 打开我的领地列表与传送
  * @param {import("@minecraft/server").Player} player 
  * @param {Function} [onBack] 
  */
 static openMyPlotsListUI(player, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const plotKeys = this.personal(player).map(q=>q.id);
  const form = new ActionFormData()
   .title("§l§e我的领地列表")
   .body(`§8你当前一共拥有 §e${plotKeys.length} §8块地皮：\n§8点击对应地皮即可直接传送！`);

  const validPlots = [];
  for (const key of plotKeys) {
   try {
    const raw = world.getDynamicProperty(key);
    if (raw && typeof raw === "string") {
     const plot = JSON.parse(raw);
     validPlots.push(plot);
     form.button(`${plot.name}\n§r§8坐标: [${plot.chunkX * 16}, ${plot.chunkZ * 16}]`, "textures/ui/compass_item");
    }
   } catch {}
  }

  if (validPlots.length === 0) {
   form.body("§8你目前还没有购买任何领地地皮！");
  }

  form.button("§l§c返回", "textures/ui/cancel");

  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;

   if (res.selection < validPlots.length) {
    const plot = validPlots[res.selection];
    // 执行传送至该地皮中心
    const targetX = plot.chunkX * 16 + 8;
    const targetZ = plot.chunkZ * 16 + 8;
    const targetDim = world.getDimension(plot.dimension);

    if (targetDim) {
     player.teleport({ x: targetX, y: player.location.y, z: targetZ }, { dimension: targetDim });
     Utils.tell(player, `§a已成功传送到领地：§e${plot.name}`);
     Utils.sound.teleport(player);
     this.showPlotBoundary(player, plot.chunkX, plot.chunkZ);
    }
   } else if (onBack) {
    onBack();
   }
  });
 }

 /**
  * 打开领地权限与设置面板
  * @param {import("@minecraft/server").Player} player 
  * @param {object} plot 
  * @param {Function} [onBack] 
  */
 static openPlotSettingsUI(player, plot, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const flags = plot.flags || { ...Config.land.defaultFlags };

  const form = new ModalFormData()
   .title(`§l领地设置: ${plot.name}`)
   .textField(`§e修改领地名称 (当前: ${plot.name}):`, "输入地皮新名称 (留空则不修改)")
   .toggle("§e允许访客破坏方块 (不推荐):", flags.allowBreak ?? false)
   .toggle("§e允许访客放置方块:", flags.allowPlace ?? false)
   .toggle("§e允许访客打开箱子/门/拉杆:", flags.allowInteract ?? false)
   .toggle("§e允许领地内发生爆炸破坏:", flags.allowExplosion ?? false)
   .toggle("§e允许访客攻击领地内动物/实体:", flags.allowAttackEntity ?? false);

  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   if (res.canceled) {
    if (onBack) onBack();
    return;
   }

   const [newName, allowBreak, allowPlace, allowInteract, allowExplosion, allowAttackEntity] = res.formValues;

   plot.name = (newName && newName.trim().length > 0) ? newName.trim() : plot.name;
   plot.flags = {
    allowBreak: !!allowBreak,
    allowPlace: !!allowPlace,
    allowInteract: !!allowInteract,
    allowExplosion: !!allowExplosion,
    allowAttackEntity: !!allowAttackEntity,
   };

   if(!this.sameClaim(plot))return Utils.tell(player,"§e地皮状态已变化。");
   this.savePlot(plot);
   Utils.tell(player, `§a领地 §e${plot.name} §a的权限设置已更新！`);
   Utils.sound.success(player);

   if (onBack) onBack();
  });
 }

 /**
  * 打开信任成员管理
  * @param {import("@minecraft/server").Player} player 
  * @param {object} plot 
  * @param {Function} [onBack] 
  */
 static openPlotMembersUI(player, plot, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const members = plot.members || [];
  const form = new ActionFormData()
   .title(`§l信任成员 - ${plot.name}`)
   .body(`§8当前信任成员列表 (${members.length} 人)：\n§e${members.length > 0 ? members.join(", ") : "§8(暂无信任成员)"}`)
   .button("§l§a添加在线玩家为成员", "textures/ui/plus")
   .button("§l§c移除已有信任成员", "textures/ui/minus")
   .button("§l§8返回", "textures/ui/cancel");

  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;

   if (res.selection === 0) {
    // 添加成员
    const candidates = world.getAllPlayers().filter(p => p.name !== player.name && !members.includes(p.name));
    if (candidates.length === 0) {
     Utils.tell(player, "§c没有可添加的在线玩家！");
     if (onBack) onBack();
     return;
    }

    const addForm = new ModalFormData()
     .title("§l添加信任成员")
     .dropdown("§e选择要添加的在线玩家:", candidates.map(p => p.name));

    Utils.showForm(player, addForm, (addRes) => {
   if (!allowOrdinaryAction(player)) return;
     if (addRes.canceled) {
      if (onBack) onBack();
      return;
     }
     const selectedPlayer = candidates[addRes.formValues[0]];
     if (selectedPlayer) {
      if (!plot.members) plot.members = [];
      plot.members.push(selectedPlayer.name);
      if(!this.sameClaim(plot))return Utils.tell(player,"§e地皮状态已变化。");
   this.savePlot(plot);
      Utils.tell(player, `§a已成功将 §e${selectedPlayer.name} §a加入地皮信任成员！`);
      Utils.tell(selectedPlayer, `§a玩家 §e${player.name} §a已将你添加为其领地 [${plot.name}] 的信任成员！`);
      Utils.sound.success(player);
     }
     if (onBack) onBack();
    });
   } else if (res.selection === 1) {
    // 移除成员
    if (members.length === 0) {
     Utils.tell(player, "§c当前没有成员可供移除！");
     if (onBack) onBack();
     return;
    }

    const removeForm = new ModalFormData()
     .title("§l移除信任成员")
     .dropdown("§e选择要移除的成员:", members);

    Utils.showForm(player, removeForm, (remRes) => {
   if (!allowOrdinaryAction(player)) return;
     if (remRes.canceled) {
      if (onBack) onBack();
      return;
     }
     const targetName = members[remRes.formValues[0]];
     plot.members = members.filter(m => m !== targetName);
     if(!this.sameClaim(plot))return Utils.tell(player,"§e地皮状态已变化。");
   this.savePlot(plot);
     Utils.tell(player, `§a已移除信任成员: §e${targetName}`);
     Utils.sound.success(player);
     if (onBack) onBack();
    });
   } else if (onBack) {
    onBack();
   }
  });
 }

 /**
  * 出售确认二次弹窗
  * @param {import("@minecraft/server").Player} player 
  * @param {object} plot 
  * @param {Function} [onBack] 
  */
 static openSellConfirmUI(player, plot, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const refund = this.refund(plot);
  const form = new MessageFormData()
   .title("§l§c确认出售地皮？")
   .body(`§e${plot.name}  ·  返还 ${Utils.formatCurrency(refund)}\n§f退地后保护立即失效。退掉最后一块地将清空营地等级和保险。`)
   .button1("§l§c确认出售")
   .button2("§l§a取消返回");

  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   if (res.selection === 0) {
    this.sellPlot(player, plot);
   } else if (onBack) {
    onBack();
   }
  });
 }

 /**
  * 注册领地保护相关的核心事件拦截器
  */
 static registerProtectionEvents() {
  estateEvents(player=>this.openPlotMainUI(player),this.manors);
  // 1. 破坏方块保护
  world.beforeEvents.playerBreakBlock.subscribe((event) => {
   const { player, block, dimension } = event;
   const { chunkX, chunkZ } = Utils.getChunkCoords(block.location);
   const plot = this.getPlot(dimension.id, chunkX, chunkZ);

   if (!plot) return;

   if(this.manors?.affected(dimension.id,block.location)){event.cancel=true;return;}
   // 拥有权限、领地开启允许破坏、或处于公会宣战相互掠夺期
   if (this.hasPermission(player, plot) || plot.flags?.allowBreak || this.canRaid(player, plot)) return;

   event.cancel = true;
   Utils.actionbar(player, `§c[领地保护] 此区域属于 §e${plot.ownerName}§c，禁止破坏！`);
   Utils.sound.warn(player);
  });

  // 2. 放置方块保护。旧版稳定 API 没有 beforeEvents.playerPlaceBlock，
  // 因此优先使用可取消事件，否则在放置后立即回滚并返还物品。
  const protectPlacement = (event, canCancel) => {
   const { player, block, dimension } = event;
   const { chunkX, chunkZ } = Utils.getChunkCoords(block.location);
   const plot = this.getPlot(dimension.id, chunkX, chunkZ);

   const locked=this.manors?.affected(dimension.id,block.location);
   if(!locked&&(!plot||this.hasPermission(player,plot)||plot.flags?.allowPlace||this.canRaid(player,plot)))return;

   if (canCancel) {
    event.cancel = true;
    Utils.actionbar(player, locked?"§e攻防期间暂停建造。":`§c[领地保护] 此区域属于 §e${plot.ownerName}§c，禁止放置！`);
    Utils.sound.warn(player);
    return;
   }

   const placedTypeId = block.typeId;
   system.run(() => {
    try {
     if(block.typeId!==placedTypeId)return; // Another region guard already handled this placement.
     block.setType("minecraft:air");

     // 生存/冒险模式已经消耗了方块，回滚后返还一个；创造模式不返还。
     let isCreative = false;
     try {
      isCreative = String(player.getGameMode()).toLowerCase() === "creative";
     } catch {}
     if (!isCreative) Utils.giveItem(player, placedTypeId, 1);

     Utils.actionbar(player, `§c[领地保护] 此区域属于 §e${plot?.ownerName||"攻防保护区"}§c，禁止放置！已撤销操作。`);
     Utils.sound.warn(player);
    } catch (error) {
     console.warn(`[Land] Failed to roll back ${placedTypeId} placed by ${player.name}: ${error}`);
    }
   });
  };

  const beforePlaceBlock = world.beforeEvents.playerPlaceBlock;
  if (beforePlaceBlock && typeof beforePlaceBlock.subscribe === "function") {
   beforePlaceBlock.subscribe((event) => protectPlacement(event, true));
  } else {
   const afterPlaceBlock = world.afterEvents.playerPlaceBlock;
   if (afterPlaceBlock && typeof afterPlaceBlock.subscribe === "function") {
    afterPlaceBlock.subscribe((event) => protectPlacement(event, false));
    console.warn("[Land] beforeEvents.playerPlaceBlock is unavailable; using after-event rollback protection.");
   } else {
    console.warn("[Land] Block placement events are unavailable; placement protection is disabled on this API version.");
   }
  }

  // 3. 方块交互保护 (箱子、门、拉杆等)
  world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
   const { player, block } = event;
   const dimension = player.dimension;
   const { chunkX, chunkZ } = Utils.getChunkCoords(block.location);
   const plot = this.getPlot(dimension.id, chunkX, chunkZ);

   if (!plot) return;

   if (this.hasPermission(player, plot) || plot.flags?.allowInteract || this.canRaid(player, plot)) return;

   // 常见容器与红石交互拦截
   const typeId = block.typeId;
   const isProtectedBlock = 
    typeId.includes("chest") ||
    typeId.includes("barrel") ||
    typeId.includes("shulker") ||
    typeId.includes("door") ||
    typeId.includes("trapdoor") ||
    typeId.includes("furnace") ||
    typeId.includes("hopper") ||
    typeId.includes("button") ||
    typeId.includes("lever") ||
    typeId.includes("gate") ||
    typeId.includes("anvil");

   if (isProtectedBlock) {
    event.cancel = true;
    Utils.actionbar(player, `§c[领地保护] 此区域属于 §e${plot.ownerName}§c，禁止使用此设施！`);
    Utils.sound.warn(player);
   }
  });

  // 4. 爆炸防护 (苦力怕/TNT/末影水晶等)
  world.beforeEvents.explosion.subscribe((event) => {
   // Normal and charged creepers use the same entity type. Keep entity damage.
   if (event.source?.typeId === "minecraft:creeper") {
    event.setImpactedBlocks([]);
    return;
   }
   const dimension = event.dimension;
   const impactedBlocks = event.getImpactedBlocks();
   if (!impactedBlocks || impactedBlocks.length === 0) return;

   const safeBlocks = [];
   for (const block of impactedBlocks) {
    if(this.manors?.affected(dimension.id,block.location)||propertyAt(dimension.id,block.location))continue;
    const { chunkX, chunkZ } = Utils.getChunkCoords(block.location);
    const plot = this.getPlot(dimension.id, chunkX, chunkZ);
    const warExplosionAllowed = plot?.isGuildPlot && GuildWarManager.isGuildInActiveWar(plot.guildId);
    if (plot && !plot.flags?.allowExplosion && !warExplosionAllowed) {
     // 受保护，不允许爆炸摧毁该方块
     continue;
    }
    safeBlocks.push(block);
   }

   event.setImpactedBlocks(safeBlocks);
  });

  // 5. 实体保护 (农场动物、展示框、盔甲架)
  world.beforeEvents.playerInteractWithEntity.subscribe((event) => {
   const { player, target } = event;
   const dimension = player.dimension;
   const { chunkX, chunkZ } = Utils.getChunkCoords(target.location);
   const plot = this.getPlot(dimension.id, chunkX, chunkZ);

   if (!plot) return;
   if (this.hasPermission(player, plot) || plot.flags?.allowInteract || this.canRaid(player, plot)) return;

   if (target.typeId === "minecraft:item_frame" || target.typeId === "minecraft:armor_stand") {
    event.cancel = true;
    Utils.actionbar(player, `§c[领地保护] 禁止触碰 §e${plot.ownerName} §c领地内的物品展示设施！`);
   }
  });
 }
}
