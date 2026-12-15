import { rewardIcons } from "./rewardNames.js";
import {withMaterials} from "../data/industry.js";
import {rewardNotice} from "./rewardToast.js";
import { allowOrdinaryAction } from "./match_access.js";
import { world, system, ItemStack } from "@minecraft/server";
import { ActionFormData, MessageFormData, ModalFormData } from "@minecraft/server-ui";
import { Config } from "../config.js";
import { Utils } from "../utils.js";
import { EconomyManager } from "./economy.js";
import { Integration } from "./integration.js";
import {
 DRONE_EPIC_LIMITED_POOL,
 DRONE_LEGENDARY_LIMITED_POOL,
 DRONE_LEGENDARY_FEATURED_CANDIDATES,
 EPIC_PRESET_POOLS,
 LEGENDARY_PRESET_POOLS,
 MYTHIC_PRESET_POOL, KA52_POOL, BAIZHAN_MYTHIC_PRESET, DBSS_MYTHIC_PRESET,
} from "../data/lotteryPools.js";

const CUSTOM_POOLS_KEY = "sapi:lottery:custom_pools:v1";
const PLAYER_PITY_KEY = "sapi:lottery:pity:v1";
const FEATURED_LEGENDARY_KEY = "sapi:lottery:legendary_featured:v1";
const DRONE_EPIC_OPEN_KEY = "sapi:lottery:drone_epic_open";
const DRONE_LEGENDARY_OPEN_KEY = "sapi:lottery:drone_leg_open";
const DRONE_LEGENDARY_FEATURED_KEY = "sapi:lottery:drone_leg_featured";
const ACTIVE_EPIC_PRESET_KEY = "sapi:lottery:active_epic_preset";
const ACTIVE_LEG_PRESET_KEY = "sapi:lottery:active_leg_preset";
const MYTHIC_OCTO_OPEN_KEY = "sapi:lottery:mythic_octo_open";
const DBSS_OPEN_KEY = "sapi:lottery:dbss_open";
const OLD_DBSS_POOL_ID = "preset_leg_dbss";
const WEAPON_FEATURES = {
 "test_gun:blueprint_titan_chest": "被动：免疫击退，抵御爆炸伤害。",
 "test_gun:blueprint_armor_mch_fc": "被动：阻断爆头额外伤害。",
 "test_gun:blueprint_armor_ca_pvs31": "被动：双目夜视，降低爆头伤害。",
 "test_gun:blueprint_armor_jpc_2": "被动：提高移动速度。",
 "test_gun:blueprint_jetpack": "主动：双跳推进，随后缓降。",
 "test_gun:blueprint_armor_mlt_hg2": "被动：脱战后恢复动能护盾。",
 "test_gun:blueprint_armor_killa_6b13": "被动：近距离或受到霰弹攻击时额外减伤。",
 "test_gun:blueprint_armor_ocf_gpnvg18": "被动：全景夜视，提高枪械暴击率。",
 "test_gun:blueprint_armor_mob_chest": "被动：抵御爆炸，低血量时触发护盾。",
 "test_gun:blueprint_armor_mob_pants": "被动：下蹲时减伤并稳定射击。",
 "test_gun:blueprint_armor_mob_mask": "被动：阻断爆头额外伤害，抵御强光。",
 "survival_vehicle:blueprint_tigr_m": "武器：车载重机枪。",
 "survival_vehicle:blueprint_btr4e": "武器：车载机枪和 30 mm 机炮。",
 "ab_dr:blueprint_guardian_angel": "技能：战场医疗支援。",
 "ab_dr:blueprint_destroyer": "武器：多弹丸霰弹射击。",
 "ab_dr:blueprint_reaper": "技能：腐蚀自爆。",
 "ab_dr:blueprint_aurora": "武器：速射燃烧弹。",
 "ab_dr:blueprint_abyssal": "技能：超频矩阵、干扰敌机。",
 "test_gun:blueprint_pkm": "被动【硫磺烈焰】连续命中同一目标可将其点燃。",
 "test_gun:blueprint_usas12": "被动【鲜血盛宴】命中吸血，满血后的溢出治疗转为吸收护盾。",
 "test_gun:blueprint_m1014_ward": "被动【重装过载】穿戴护甲越厚，霰弹伤害越高。",
 "test_gun:blueprint_flamethrower": "被动【持续灼烧】用火舌覆盖前方扇区，持续叠加灼烧。",
 "test_gun:blueprint_flash_shield": "主动【战术闪光】使正面目标致盲、定身。",
 "test_gun:blueprint_riot_shield": "主动【动能反伤】开启后 5 秒内反射正面格挡的伤害。",
 "test_gun:blueprint_kc17_creation": "【机械构筑】每命中敌怪5次获得1枚晶体，上限3枚。潜行左键【造物协议】展开1至4门浮游炮，持续12秒，冷却30秒。",
 "test_gun:blueprint_dualblade_saint": "每命中敌怪6次释放剑气。潜行左键【剑圣降临】8秒内每3次触发，击杀回血并延长时间，最长14秒，冷却28秒。",
 "test_gun:blueprint_night_owl": "右键蓄力，松开发射。左键检视，潜行左键循环切换猎杀、爆裂、冰霜、电磁、侦察箭。消耗原版箭。",
 "test_gun:blueprint_guts": "潜行左键【疯子才会刹车】超载8秒，向下射击升空，空中伤害提高80%。直接击杀敌怪补2发并延长1秒，最多延长4秒。空中再次潜行左键俯冲，剩余时间越长，冲击越强。冷却35秒。",
 "test_gun:blueprint_malorian_3516": "使用狙击枪/重型子弹（通用）。潜行左键【以我残躯化烈火】8秒内获得6发斩杀弹，末发引爆火翼。命中后敌对小怪和普通首领生命低于30%时斩杀，周本首领和玩家低于10%时斩杀。",
 "test_gun:blueprint_yinglong": "开镜后自动锁定最多3名敌人。",
 "test_gun:blueprint_overwatch": "潜行按左键蓄力，再按左键发射。也可长按右键，松开发射。蓄满1.5秒时伤害最高为5倍，对玩家的倍率降低。",
 "test_gun:blueprint_type19_scroll": "直击有5%概率触发「斩」或「破」。普通感染者和帝国士兵被秒杀，野外和普通副本首领受到最大生命5%的伤害。周本首领和玩家免疫。潜行左键【万里江山】展开6秒水墨领域，墨韵增强伤害，冷却26秒。",
 "test_gun:blueprint_ak47_commander": "主动【星陨时刻】展开星盘，降下三轮流星与终焉星核。",
 "test_gun:blueprint_dbss": "【猎魔血契】命中叠至12层，龙息灼烧3秒。击杀回血4点，储备2发猎物弹，最多4发。换弹期间隐藏第三人称模型，装填速度提高25%。优先装入猎物弹，只要补入自身供奉弹，整次换弹扣4点生命，最低留1点。仅剩1点时用自身供奉弹须直接击杀，否则献祭，复活后猎杀3敌偿债满契。潜行左键【恶魔夺舍】吟唱1.5秒后献祭至半颗心，6秒内无敌、无限弹药、血契满层，收割敌人恢复生命。PvP 持续1.5秒，冷却60秒。",
 "test_gun:blueprint_liegui": "主动【裂空音波】释放穿行的音波；普通攻击可蓄力。",
 "test_gun:blueprint_baizhan": "架设压制：潜行架设机枪，架设后从弹链供弹。",
 "test_gun:blueprint_mp7": "近战特长：低后坐、高射速，适合短距离连续射击。",
 "test_gun:blueprint_m134": "【天火支援】持续开火积热。在露天潜行左键呼叫飞机，依次扫过前方宽21格、长60格的区域。",
 "test_gun:blueprint_arc": "【电磁共振】三层电荷触发连锁爆裂。潜行左键释放雷霆禁锢，4秒内再次释放可聚怪。",
 "test_gun:blueprint_mgl": "【机械寄生】普通命中削弱护甲。潜行左键释放蜂群协议，落地后4秒自动引爆，也可再次潜行左键提前引爆。",
 "test_gun:blueprint_javelin": "潜行左键进入巡飞视角，转动视角操控，碰撞立即爆炸，右键释放低伤害集束导弹。潜行右键仍可锁定目标。",
 "test_gun:blueprint_octo_arreio": "机械臂：展开四条机械臂参与战斗。",
 "survival_vehicle:blueprint_ka52": "机载火控：机炮、S-8 火箭和旋风导弹可切换，副驾驶可释放干扰弹。"
};

const RARITY_IDS = ["common", "uncommon", "rare", "epic", "legendary", "mythic"];

/**
 * 抽奖系统管理器
 * 支持权重抽取、单抽/十连抽、欧皇广播与奖池预览
 */
export class LotteryManager {
 
 static sendHopePostSnapshot(player, request) {
  const match = /^(hp_[a-z0-9]+_[a-z0-9]+)(?: (\d{1,8}))?$/.exec(String(request));
  if (!match || match[1].length > 64) return;
  const products = [];
  for (const pool of this.getPools()) {
   const eligible = this.getEligibleItems(pool);
   const featured = eligible.filter(item => item.isPityTarget || item.key === pool.pityPrizeKey);
   for (const item of featured.length ? featured : eligible) products.push({ pool, item });
  }
  const day = Math.floor((Date.now() + 8 * 3600000) / 86400000);
  const count = products.length;
  const page = count ? (Number(match[2] ?? day) % count) : 0;
  const product = products[page];
  const title = product ? String(product.item.name || product.item.id).replace(/§./g, '').replace(/[\r\n]+/g, ' ').slice(0,120) : '本期暂无开放奖品';
  const subtitle = product ? WEAPON_FEATURES[product.item.id] || '' : '';
  const packet = {version:1, nonce:match[1], page, count, title, subtitle, body:subtitle || title, poolId:product?.pool.id};
  system.run(() => {
   try { player.runCommand(`scriptevent daily:hope_lottery_snapshot ${JSON.stringify(packet)}`); }
   catch (error) { console.warn(`[SAPI] Hope Post snapshot failed: ${error}`); }
  });
 }

 static getActiveEpicPresetId() {
  try {
   const val = world.getDynamicProperty(ACTIVE_EPIC_PRESET_KEY);
   if (val === "") return "";
   if (typeof val === "string" && EPIC_PRESET_POOLS.some(p => p.id === val)) return val;
  } catch {}
  return EPIC_PRESET_POOLS[0]?.id || "";
 }
 static setActiveEpicPresetId(id) {
  try { world.setDynamicProperty(ACTIVE_EPIC_PRESET_KEY, String(id || "")); return true; } catch { return false; }
 }

 static getActiveLegPresetId() {
  try {
   const val = world.getDynamicProperty(ACTIVE_LEG_PRESET_KEY);
   if (val === OLD_DBSS_POOL_ID) {
    // Promote once. Never reopen a mythic event an admin has explicitly closed.
    if (world.getDynamicProperty(DBSS_OPEN_KEY) === undefined) world.setDynamicProperty(DBSS_OPEN_KEY,true);
    this.setActiveLegPresetId("");
    return "";
   }
   if (val === BAIZHAN_MYTHIC_PRESET.id) {
    world.setDynamicProperty("sapi:lottery:baizhan_open",true);
    this.setActiveLegPresetId("");
    return "";
   }
   if (val === "") return "";
   if (typeof val === "string" && LEGENDARY_PRESET_POOLS.some(p => p.id === val)) return val;
  } catch {}
  return LEGENDARY_PRESET_POOLS[0]?.id || "";
 }
 static setActiveLegPresetId(id) {
  if (id && !LEGENDARY_PRESET_POOLS.some(p => p.id === id)) return false;
  try { world.setDynamicProperty(ACTIVE_LEG_PRESET_KEY, String(id || "")); return true; } catch { return false; }
 }

 static isMythicOctoOpen() {
  try { return world.getDynamicProperty(MYTHIC_OCTO_OPEN_KEY) === true; } catch { return false; }
 }
 static setMythicOctoOpen(open) {
  try { world.setDynamicProperty(MYTHIC_OCTO_OPEN_KEY, Boolean(open)); return true; } catch { return false; }
 }

 static isDroneEpicOpen() {
  try { return world.getDynamicProperty(DRONE_EPIC_OPEN_KEY) === true; } catch { return false; }
 }
 static setDroneEpicOpen(open) {
  try { world.setDynamicProperty(DRONE_EPIC_OPEN_KEY, Boolean(open)); return true; } catch { return false; }
 }

 static isDroneLegendaryOpen() {
  try { return world.getDynamicProperty(DRONE_LEGENDARY_OPEN_KEY) === true; } catch { return false; }
 }
 static setDroneLegendaryOpen(open) {
  try { world.setDynamicProperty(DRONE_LEGENDARY_OPEN_KEY, Boolean(open)); return true; } catch { return false; }
 }

 static getDroneFeaturedLegendary() {
  const candidates = DRONE_LEGENDARY_FEATURED_CANDIDATES || [];
  let key = DRONE_LEGENDARY_LIMITED_POOL.defaultFeaturedKey;
  try {
   const saved = world.getDynamicProperty(DRONE_LEGENDARY_FEATURED_KEY);
   if (saved) key = String(saved);
  } catch {}
  return candidates.find(c => c.key === key) || candidates[0];
 }
 static setDroneFeaturedLegendary(key) {
  try { world.setDynamicProperty(DRONE_LEGENDARY_FEATURED_KEY, String(key)); return true; } catch { return false; }
 }

 static getCustomPools() {
  try {
   const raw = world.getDynamicProperty(CUSTOM_POOLS_KEY);
   const pools = typeof raw === "string" ? JSON.parse(raw) : [];
   return Array.isArray(pools) ? pools.filter(pool => pool?.id?.startsWith("custom_")) : [];
  } catch {
   return [];
  }
 }

 static saveCustomPools(pools) {
  const normalized = pools.slice(0, 20);
  const raw = JSON.stringify(normalized);
  if (raw.length > 28000) throw new Error("自定义奖池数据超过世界存储上限");
  world.setDynamicProperty(CUSTOM_POOLS_KEY, raw);
 }

 static getPools() {
  const presets = [];
  const activeEpicId = this.getActiveEpicPresetId();
  if (activeEpicId) {
   const ep = EPIC_PRESET_POOLS.find(p => p.id === activeEpicId);
   if (ep) presets.push({ ...ep, builtIn: true });
  }
  const activeLegId = this.getActiveLegPresetId();
  if (activeLegId) {
   const lp = LEGENDARY_PRESET_POOLS.find(p => p.id === activeLegId);
   if (lp) presets.push({ ...lp, builtIn: true });
  }
  if (world.getDynamicProperty(DBSS_OPEN_KEY) === true) presets.push({...DBSS_MYTHIC_PRESET,builtIn:true});
  if (world.getDynamicProperty("sapi:lottery:baizhan_open") === true) presets.push({...BAIZHAN_MYTHIC_PRESET,builtIn:true});
  if (world.getDynamicProperty("sapi:lottery:ka52_open") === true) presets.push({...KA52_POOL,builtIn:true});
  if (this.isMythicOctoOpen()) {
   presets.push({ ...MYTHIC_PRESET_POOL, builtIn: true });
  }
  const custom = this.getCustomPools().filter(pool => pool.enabled !== false && Array.isArray(pool.items) && pool.items.length > 0);
  return [...presets.map(withMaterials), ...custom];
 }

 static getPityMap(player) {
  try {
   const raw = player.getDynamicProperty(PLAYER_PITY_KEY);
   const data = typeof raw === "string" ? JSON.parse(raw) : {};
   if (!data || typeof data !== "object" || Array.isArray(data)) return {};
   // Read old counters lazily. The next successful draw persists the new key.
   if (OLD_DBSS_POOL_ID in data) {
    data[DBSS_MYTHIC_PRESET.id] ??= data[OLD_DBSS_POOL_ID];
    delete data[OLD_DBSS_POOL_ID];
   }
   return data;
  } catch {
   return {};
  }
 }

 static savePityMap(player, data) {
  try { player.setDynamicProperty(PLAYER_PITY_KEY, JSON.stringify(data)); } catch {}
 }

 static getPityStatus(player, pool) {
  const threshold = Math.max(0, Math.floor(pool.pityThreshold || 0));
  if (!threshold || (!pool.pityPrizeKey && !pool.pityMode)) return null;
  const current = Math.max(0, Math.floor(this.getPityMap(player)[pool.id] || 0));
  return { current, threshold, remaining: Math.max(1, threshold - current) };
 }

 static getFeaturedLegendary(pool = Config.lottery.pools.find(value => value.pityMode === "featured")) {
  const candidates = pool?.featuredCandidates || [];
  let key = pool?.defaultFeaturedKey;
  try { key = String(world.getDynamicProperty(FEATURED_LEGENDARY_KEY) || key); } catch {}
  return candidates.find(value => value.key === key) || candidates[0];
 }

 static setFeaturedLegendary(key) {
  const pool = Config.lottery.pools.find(value => value.pityMode === "featured");
  const candidate = pool?.featuredCandidates?.find(value => value.key === key);
  if (!candidate) return false;
  try { world.setDynamicProperty(FEATURED_LEGENDARY_KEY, candidate.key); return true; } catch { return false; }
 }

 static prizeKey(pool, item, index) {
  return item.key || `${pool.id}_prize_${index}`;
 }

 static getEligibleItems(pool) {
  return pool.items
   .map((item, index) => ({ ...item, key: this.prizeKey(pool, item, index) }))
   .filter(item => (!item.id.startsWith("lotm:") || Integration.isLotmAvailable()) && this.getMaxStack(item.id) > 0);
 }

 /**
  * 打开抽奖大厅（奖池列表）
  * @param {import("@minecraft/server").Player} player 
  * @param {Function} [onBack] 
  */
 static openLotteryMainUI(player, onBack = null, page = 0) {
  if (!allowOrdinaryAction(player)) return false;
  const pools=this.getPools();
  const pages=Math.max(1,Math.ceil(pools.length/2));
  page=Math.max(0,Math.min(page,pages-1));
  const shown=pools.slice(page*2,page*2+2);
  const progress=this.getPityMap(player);
  const form=new ActionFormData().title("§l§d幸运抽奖大厅")
   .body("§6"+Utils.formatCurrency(EconomyManager.getBalance(player))+"   §f"+(page+1)+" / "+pages);
  for(let i=0;i<2;i++){
   const pool=shown[i];
   if(!pool){form.button("§7暂无开放奖池","textures/ui/apocalypse/lottery");continue;}
   const target=pool.items.find(row=>row.isPityTarget || (pool.pityPrizeKey && row.key===pool.pityPrizeKey));
   const counter=target && pool.pityThreshold>0 ? "保底 "+(Number(progress[pool.id])||0)+"/"+pool.pityThreshold : "无保底";
   const icon=rewardIcons[target?.id] || pool.icon || "textures/ui/apocalypse/lottery";
   const title=String(pool.name).replace(/§./g,"");
   form.button("§l§f"+(title.length>24?title.slice(0,23)+"…":title)+"§r\n§6"+pool.singleCost+" 金币 / 抽   §b"+counter,icon);
  }
  form.button(page?"§e上一组":"§7首组");
  form.button(page+1<pages?"§e下一组":"§7末组");
  form.button(onBack?"§f返回":"§f关闭");
  const refresh=()=>this.openLotteryMainUI(player,onBack,page);
  Utils.showForm(player,form,res=>{
   if(res.canceled || !allowOrdinaryAction(player))return;
   const n=res.selection;
   if(n===4)return onBack?.();
   if(shown[n])return this.openPoolActionUI(player,shown[n],refresh);
   this.openLotteryMainUI(player,onBack,page+(n===2?-1:n===3?1:0));
  });
 }

 /**
  * 打开特定奖池的抽奖界面
  * @param {import("@minecraft/server").Player} player 
  * @param {object} pool 
  * @param {Function} [onBack] 
  */
 static openPoolActionUI(player, pool, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const balance = EconomyManager.getBalance(player);
  const pity = this.getPityStatus(player, pool);
  const form = new ActionFormData()
   .title("§l§6奖池详情")
   .body(
    `§l§f${pool.name}§r\n` +
    `§e当前资产: ${Utils.formatCurrency(balance)}\n` +
    `§f${pool.description}\n` +
    (pool.id === DBSS_MYTHIC_PRESET.id ? "§7" + WEAPON_FEATURES["test_gun:blueprint_dbss"] + "\n" : "") +
    (pool.activeFeatured ? `§e本期 UP: §6${pool.activeFeatured.name}\n` : "") +
    (pool.materialRates ? "§7半成品总概率  §6传说 "+pool.materialRates.legendary+"%  §c神话 "+pool.materialRates.mythic+"%§7（抽中继续累计保底）\n" : "") +
    (pity ? `§e保底进度: §d${pity.current}/${pity.threshold} §7（再抽 ${pity.remaining} 次必出保底蓝图）\n` : "§7该奖池未启用保底\n")
   )
   .button(`§l§a单抽 1 次\n§r§7消耗 ${pool.singleCost} 金币`, "textures/ui/generic_single_coin")
   .button(`§l§6十连抽取\n§r§7消耗 ${pool.tenCost} 金币`, "textures/ui/generic_ten_coins")
   .button(`§l§b奖池内容与概率\n§r§7查看全部可抽取物品`, "textures/ui/book_metas_default");

  form.button(onBack ? "§f返回奖池" : "§f关闭", "textures/ui/undo");

  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   if (res.canceled) return;
   if (res.selection === 0) {
    this.executeDraw(player, pool, 1, () => this.openPoolActionUI(player, pool, onBack));
   } else if (res.selection === 1) {
    this.executeDraw(player, pool, 10, () => this.openPoolActionUI(player, pool, onBack));
   } else if (res.selection === 2) {
    this.openPoolPrizesPreviewUI(player, pool, () => this.openPoolActionUI(player, pool, onBack));
   } else if (res.selection === 3 && onBack) {
    onBack();
   }
  });
 }

 /**
  * 执行抽奖逻辑
  * @param {import("@minecraft/server").Player} player 
  * @param {object} pool 
  * @param {number} count 抽取次数 (1 或 10)
  * @param {Function} [onComplete] 
  */
 static executeDraw(player, pool, count = 1, onComplete = null) {
  if (!allowOrdinaryAction(player)) return false;
  const active = this.getPools().find(candidate => candidate.id === pool.id);
  if (!active) {
   Utils.tell(player, "§e此奖池已关闭，请重新选择。");
   return this.openLotteryMainUI(player);
  }
  pool = active;
  if(count!==1 && count!==10)return;
  const cost = count === 1 ? pool.singleCost : pool.tenCost;

  if (!EconomyManager.hasBalance(player, cost)) {
   Utils.tell(player, `§c金币不足！抽奖需要 ${Utils.formatCurrency(cost)}。`);
   Utils.sound.fail(player);
   if (onComplete) onComplete();
   return;
  }

  // 计算奖品
  const items = this.getEligibleItems(pool);
  if (items.length === 0) {
   Utils.tell(player, "§c当前奖池没有可用奖品，未扣除金币。");
   if (onComplete) onComplete();
   return;
  }
  const totalWeight = items.reduce((sum, it) => sum + it.weight, 0);

  // 确认存在可用奖品后再扣款。
  EconomyManager.removeBalance(player, cost);

  const results = [];
  const pityMap = this.getPityMap(player);
  let pityCount = Math.max(0, Math.floor(pityMap[pool.id] || 0));
  const pityThreshold = Math.max(0, Math.floor(pool.pityThreshold || 0));
  const pityTargets = pityThreshold > 0 ? items.filter(item => item.isPityTarget || item.key === pool.pityPrizeKey) : [];

  for (let i = 0; i < count; i++) {
   const forcedPity = pityTargets.length > 0 && pityCount + 1 >= pityThreshold;
   let chosen = forcedPity ? pityTargets[Math.floor(Math.random() * pityTargets.length)] : null;
   if (!forcedPity) {
    let rnd = Math.random() * totalWeight;
    chosen = items[0];
    for (const item of items) {
     if (rnd < item.weight) {
      chosen = item;
      break;
     }
     rnd -= item.weight;
    }
   }

   if(!Utils.giveItem(player,chosen.id,chosen.amount)){
    const refund=Math.round(cost*(count-i)/count);
    EconomyManager.addBalance(player,refund);
    Utils.tell(player,"§c奖品未能发放，已退还未完成抽取的 "+refund+" 金币。");
    break;
   }
   if (pityTargets.some(target => target.key === chosen.key)) pityCount = 0;
   else if (pityTargets.length) pityCount += 1;
   results.push({ item: chosen, forcedPity });



   // 稀有度判断与全服广播
   const rarityInfo = Config.lottery.rarities[chosen.rarity] || { name: "普通", broadcast: false };
   if (rarityInfo.broadcast) {
    if (chosen.rarity === "mythic") {
     Utils.broadcast(`§l§6[神话欧皇降临 ] §e玩家 §b${player.name} §e一发入魂抽中了限定神话奖励：${chosen.name} §e！！！`);
    } else {
     Utils.broadcast(`§e玩家 §b${player.name} §e在【${pool.name}】中欧气爆发，抽中了 ${rarityInfo.name} §e奖品：${chosen.name}！`);
    }
   }
  }
  if(!results.length)return onComplete?.();
  if (pityTargets.length) {
   pityMap[pool.id] = pityCount;
   this.savePityMap(player, pityMap);
  }

  // Settlement is complete. Closing the reel cannot cancel, replay or duplicate a grant.
  this.playDrawAnimation(player, results);
  const rank = {common:0,uncommon:1,rare:2,epic:3,legendary:4,mythic:5};
  const colors = ["§f","§a","§b","§d","§6","§c"];
  const best = results.reduce((a,b) => (rank[b.item.rarity] ?? 0) > (rank[a.item.rarity] ?? 0) ? b : a);
  const lines = results.map(({item,forcedPity},i) => {
   const name = String(item.name || item.id).replace(/§./g,"").replace(/\s*[x×]\s*\d+$/i,"");
   return `§7${String(i+1).padStart(2,"0")}  ${colors[rank[item.rarity] ?? 0]}${name} §f×${item.amount}${forcedPity ? " §d保底" : ""}`;
  });
  const form = new ActionFormData()
   .title("§l§6抽奖结果揭晓！")
   .body(`§f${pool.name}§r  §7· 已发放 ${results.length} 份\n\n${lines.join("\n")}`)
   .button(`§6再抽 ${count} 次   ·   ${Utils.formatCurrency(cost)}`,rewardIcons[best.item.id] || pool.icon || "textures/ui/apocalypse/welfare")
   .button(onComplete ? "返回奖池" : "关闭", "textures/ui/undo");
  Utils.showForm(player, form, res => {
   if (res.canceled || !allowOrdinaryAction(player)) return;
   if (res.selection === 0) {
    const latest = this.getPools().find(candidate => candidate.id === pool.id);
    if (!latest || (count === 1 ? latest.singleCost : latest.tenCost) !== cost) return this.openLotteryMainUI(player);
    this.executeDraw(player, latest, count, onComplete);
   } else if (res.selection === 1) onComplete?.();
  });
 }

 static playDrawAnimation(player, results) {
  // The resource pack animates once. No inventory polling or reopening the form per frame.
  for (const [tick,pitch] of [[2,1.35],[6,1.18],[12,1],[20,.85]]) {
   system.runTimeout(() => {
    try { player.playSound("random.click",{volume:.38,pitch}); } catch {}
   },tick);
  }
  // The shared card queue merges equal items, plays one sound per kind and starts after 10 ticks.
  system.runTimeout(() => {
   const grade = {epic:"§d",legendary:"§6",mythic:"§c"};
   for (const {item} of results) {
    const label = (grade[item.rarity] || "") + (item.name || "");
    rewardNotice(player,"item",item.amount,item.id,label,item.rarity);
   }
  },20);
 }

 /**
  * 查看奖池全部可抽取物品与概率公示
  * @param {import("@minecraft/server").Player} player 
  * @param {object} pool 
  * @param {Function} [onBack] 
  */
 static openPoolPrizesPreviewUI(player, pool, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const eligibleItems = this.getEligibleItems(pool);
  const totalWeight = eligibleItems.reduce((sum, it) => sum + it.weight, 0);

  let content = `§8═════════ 奖池概率公示 ═════════\n\n`;
  for (const it of eligibleItems) {
   const rarityInfo = Config.lottery.rarities[it.rarity] || { name: "普通", color: "§8" };
   const chance = totalWeight > 0 ? ((it.weight / totalWeight) * 100).toFixed(2) : "0.00";
   content += `[${rarityInfo.color}${rarityInfo.name}§r] ${it.name} §8- 概率: §e${chance}%\n`;
  }
  if (pool.materialRates) content += "\n§7以上为非保底抽取概率。抽中半成品不会重置蓝图保底。\n";
  if (!eligibleItems.length) content += "§8当前没有可用奖品。\n";
  const pityTargets = eligibleItems.filter(item => item.isPityTarget || item.key === pool.pityPrizeKey);
  if (pityTargets.length && pool.pityThreshold > 0) {
   const targetText = pool.pityMode === "random_target" ? (pityTargets.length === 1 ? pityTargets[0].name : "随机限定蓝图") : pool.activeFeatured?.name || pityTargets[0].name;
   content += `\n§d保底规则：若前 ${Math.max(0, pool.pityThreshold - 1)} 抽未获得保底目标，第 ${pool.pityThreshold} 抽必定获得 ${targetText}。\n`;
  }
  content += `\n§8══════════════════════════════`;

  const form = new ActionFormData()
   .title(`§r§l奖池概率: ${pool.name}`)
   .body(content)
   .button("§l§a确定并返回", "textures/ui/confirm");

  Utils.showForm(player, form, () => {
   if (!allowOrdinaryAction(player)) return;
   if (onBack) onBack();
  });
 }

 static cleanText(value, fallback, maxLength = 80) {
  const text = String(value ?? "").trim();
  return (text || fallback).slice(0, maxLength);
 }

 static number(value, fallback, min, max) {
  const parsed = Math.floor(Number(value));
  return Number.isFinite(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback;
 }

 static getMaxStack(itemId) {
  try {
   const sample = new ItemStack(itemId, 1);
   return Math.max(1, Math.floor(sample.maxAmount || 64));
  } catch {
   return 0;
  }
 }

 static mutateCustomPool(poolId, mutator) {
  const pools = this.getCustomPools();
  const index = pools.findIndex(pool => pool.id === poolId);
  if (index < 0) return null;
  const clone = JSON.parse(JSON.stringify(pools[index]));
  mutator(clone);
  pools[index] = clone;
  this.saveCustomPools(pools);
  return clone;
 }

 static openAdminPoolManager(player, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  if (!Utils.isAdmin(player)) {
   Utils.tell(player, "§c需要管理员权限。");
   return;
  }
  const pools = this.getCustomPools();
  const actions = [];
  const activeEpic = EPIC_PRESET_POOLS.find(p => p.id === this.getActiveEpicPresetId());
  const activeLeg = LEGENDARY_PRESET_POOLS.find(p => p.id === this.getActiveLegPresetId());
  const mythicOpen = this.isMythicOctoOpen();

  const form = new ActionFormData()
   .title("§l§d奖池预设与自定义管理")
   .body(
    `§5Epic 奖池（单开）：${activeEpic ? activeEpic.name : "§c已关闭"}\n` +
    `§6传说奖池（单开）：${activeLeg ? activeLeg.name : "§c已关闭"}\n` +
    `§c神话奖池（章鱼博士）：${mythicOpen ? "§a已开启" : "§8未开启"}\n` +
    `§e自定义奖池: §e${pools.length}/20`
   );
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };

  add(
   `§l§5【Epic 奖池预设】切换开放\n§r§f当前：${activeEpic ? activeEpic.name : "已关闭"}`,
   "textures/items/amethyst_shard",
   () => this.openPresetSelectorAdmin(player, "epic", () => this.openAdminPoolManager(player, onBack))
  );
  add(
   `§l§6【传说奖池预设】切换开放\n§r§f当前：${activeLeg ? activeLeg.name : "已关闭"}`,
   "textures/items/nether_star",
   () => this.openPresetSelectorAdmin(player, "legendary", () => this.openAdminPoolManager(player, onBack))
  );
  add(
   `§l§c【神话奖池】章鱼博士·深渊机械\n§r§f状态：${mythicOpen ? "§a已开启（点击关闭）" : "§f未开启（点击手动开启）"}`,
   "textures/items/nether_star",
   () => {
    const next = !mythicOpen;
    this.setMythicOctoOpen(next);
    if (next) Utils.broadcast("§l§c[神话军备] §e管理员已手动开启「神话限定·章鱼博士深渊机械」卡池！40抽必出唯一神话蓝图！");
    else Utils.broadcast("§c[神话军备] 「神话限定·章鱼博士深渊机械」卡池已关闭。");
    this.openAdminPoolManager(player, onBack);
   }
  );
  for (const [key,preset] of [["sapi:lottery:ka52_open",KA52_POOL],["sapi:lottery:baizhan_open",BAIZHAN_MYTHIC_PRESET],[DBSS_OPEN_KEY,DBSS_MYTHIC_PRESET]]) {
   const open=world.getDynamicProperty(key)===true;
   add(`${preset.name} §r（${open?"已开启":"已关闭"}）`,preset.icon,()=>{
    world.setDynamicProperty(key,!open);
    Utils.broadcast(`${preset.name} §r${open?"已关闭":"已开放"}。`);
    this.openAdminPoolManager(player,onBack);
   });
  }
  for (const pool of pools) {
   const pity = pool.pityThreshold > 0 && pool.pityPrizeKey ? `保底${pool.pityThreshold}抽` : "无保底";
   add(
    `${pool.enabled === false ? "§8" : "§d"}${pool.name}\n§r§8${pool.items?.length || 0}奖品 | ${pity} | ${pool.enabled === false ? "已停用" : "已发布"}`,
    pool.icon || "textures/ui/gift_square",
    () => this.openCustomPoolEditor(player, pool.id, () => this.openAdminPoolManager(player, onBack))
   );
  }
  if (pools.length < 20) add("§l§a＋ 创建自定义奖池", "textures/ui/gift_square", () => this.openCreatePoolUI(player, () => this.openAdminPoolManager(player, onBack)));
  add("§l§8返回管理员菜单", "textures/ui/undo", () => onBack?.());
  Utils.showForm(player, form, (res) => actions[res.selection]?.());
 }

 static openPresetSelectorAdmin(player, category, onBack = null) {
  if (!allowOrdinaryAction(player) || !Utils.isAdmin(player)) return;
  const isEpic = category === "epic";
  const candidates = isEpic ? EPIC_PRESET_POOLS : LEGENDARY_PRESET_POOLS;
  const currentId = isEpic ? this.getActiveEpicPresetId() : this.getActiveLegPresetId();
  const actions = [];
  const form = new ActionFormData()
   .title(isEpic ? "§l§5选择开放 Epic 奖池" : "§l§6选择开放 传说 奖池")
   .body("§f同类型奖池一次仅开放 1 个，切换后将自动关闭同类型其余预设并同步更新希望报广告。");
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };

  for (const preset of candidates) {
   const active = preset.id === currentId;
   add(
    `${active ? "§a[当前开放] " : ""}${preset.name}\n§r§f${preset.description}`,
    preset.icon || "textures/ui/gift_square",
    () => {
     if (isEpic) this.setActiveEpicPresetId(preset.id);
     else this.setActiveLegPresetId(preset.id);
     Utils.broadcast(`§6[101商会] §e当期 ${isEpic ? "§5史诗" : "§6传说"} 军备卡池已轮替为：${preset.name}§e！`);
     Utils.sound.rareWin(player);
     onBack?.();
    }
   );
  }
  add("§l§c关闭此类预设奖池", "textures/ui/cancel", () => {
   if (isEpic) this.setActiveEpicPresetId("");
   else this.setActiveLegPresetId("");
   Utils.broadcast(`§e[101商会] ${isEpic ? "史诗" : "传说"}预设奖池已暂时关闭。`);
   onBack?.();
  });
  add("§l§f返回", "textures/ui/undo", () => onBack?.());
  Utils.showForm(player, form, res => actions[res.selection]?.());
 }

 static openFeaturedLegendaryAdmin(player, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  if (!Utils.isAdmin(player)) return;
  const pool = Config.lottery.pools.find(value => value.pityMode === "featured");
  const current = this.getFeaturedLegendary(pool);
  const candidates = pool?.featuredCandidates || [];
  const form = new ModalFormData()
   .title("§l§6切换 Legendary 当期卡池")
   .dropdown("当期唯一 Legendary 蓝图（同时也是 30 抽保底）", candidates.map(value => value.name), Math.max(0, candidates.findIndex(value => value.key === current?.key)));
  Utils.showForm(player, form, res => {
   if (!allowOrdinaryAction(player)) return;
   if (!res.canceled) {
    const selected = candidates[Number(res.formValues?.[0]) || 0];
    if (selected && this.setFeaturedLegendary(selected.key)) Utils.broadcast(`§6[限定军备] 当期 UP 已切换为：${selected.name}`);
    else Utils.tell(player, "§c当期卡池切换失败。");
   }
   onBack?.();
  });
 }

 static openCreatePoolUI(player, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const form = new ModalFormData()
   .title("§l§a创建自定义奖池")
   .textField("奖池名称", "例如：周末限定池")
   .textField("奖池说明", "输入展示给玩家的说明")
   .textField("按钮图标路径", "textures/ui/gift_square", "textures/ui/gift_square")
   .textField("单抽价格", "200")
   .textField("十连价格", "1800");
  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   if (res.canceled) return onBack?.();
   const [name, description, icon, singleCost, tenCost] = res.formValues;
   const pools = this.getCustomPools();
   if (pools.length >= 20) return onBack?.();
   const id = `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
   pools.push({
    id,
    name: this.cleanText(name, "自定义奖池", 50),
    description: this.cleanText(description, "管理员自定义奖池", 200),
    icon: this.cleanText(icon, "textures/ui/gift_square", 120),
    singleCost: this.number(singleCost, 200, 0, 100000000),
    tenCost: this.number(tenCost, 1800, 0, 1000000000),
    enabled: false,
    pityThreshold: 0,
    pityPrizeKey: null,
    items: [],
   });
   try {
    this.saveCustomPools(pools);
    Utils.tell(player, "§a奖池已创建。添加奖品并启用后才会向玩家展示。");
    this.openCustomPoolEditor(player, id, onBack);
   } catch (error) {
    Utils.tell(player, `§c创建失败：${error}`);
    onBack?.();
   }
  });
 }

 static openCustomPoolEditor(player, poolId, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const pool = this.getCustomPools().find(entry => entry.id === poolId);
  if (!pool) return onBack?.();
  const pityPrize = pool.items?.find(item => item.key === pool.pityPrizeKey);
  const actions = [];
  const form = new ActionFormData()
   .title(`§l§d${pool.name}`)
   .body(
    `§e状态: ${pool.enabled === false ? "§8未发布" : "§a已发布"}\n` +
    `§e价格: §e${pool.singleCost} / ${pool.tenCost}\n` +
    `§e奖品: §b${pool.items?.length || 0}/40\n` +
    `§e保底: ${pityPrize && pool.pityThreshold > 0 ? `§d${pool.pityThreshold}抽必出 ${pityPrize.name}` : "§8未启用"}`
   );
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };
  add("§l§e编辑名称、说明与价格", "textures/items/book_writable", () => this.openEditPoolBasicsUI(player, poolId, () => this.openCustomPoolEditor(player, poolId, onBack)));
  add("§l§a＋ 添加奖品", "textures/ui/gift_square", () => this.openAddPrizeUI(player, poolId, () => this.openCustomPoolEditor(player, poolId, onBack)));
  add("§l§b管理现有奖品", "textures/items/chest_minecart", () => this.openPrizeListUI(player, poolId, () => this.openCustomPoolEditor(player, poolId, onBack)));
  add("§l§d配置指定奖品保底", "textures/ui/gift_square", () => this.openPityConfigUI(player, poolId, () => this.openCustomPoolEditor(player, poolId, onBack)));
  add(pool.enabled === false ? "§l§a发布奖池" : "§l§8停用奖池", "textures/ui/confirm", () => {
   if (!pool.items?.length && pool.enabled === false) {
    Utils.tell(player, "§c至少添加一个奖品后才能发布。");
   } else {
    this.mutateCustomPool(poolId, current => { current.enabled = current.enabled === false; });
   }
   this.openCustomPoolEditor(player, poolId, onBack);
  });
  add("§l§4删除奖池", "textures/ui/trash", () => this.openDeletePoolUI(player, poolId, onBack));
  add("§l§8返回奖池列表", "textures/ui/undo", () => onBack?.());
  Utils.showForm(player, form, (res) => actions[res.selection]?.());
 }

 static openEditPoolBasicsUI(player, poolId, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const pool = this.getCustomPools().find(entry => entry.id === poolId);
  if (!pool) return onBack?.();
  const form = new ModalFormData()
   .title("§l编辑奖池基础信息")
   .textField("奖池名称", "名称", pool.name)
   .textField("奖池说明", "说明", pool.description)
   .textField("按钮图标路径", "textures/ui/gift_square", pool.icon)
   .textField("单抽价格", "200", String(pool.singleCost))
   .textField("十连价格", "1800", String(pool.tenCost));
  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   if (!res.canceled) {
    const [name, description, icon, singleCost, tenCost] = res.formValues;
    try {
     this.mutateCustomPool(poolId, current => {
      current.name = this.cleanText(name, current.name, 50);
      current.description = this.cleanText(description, current.description, 200);
      current.icon = this.cleanText(icon, current.icon, 120);
      current.singleCost = this.number(singleCost, current.singleCost, 0, 100000000);
      current.tenCost = this.number(tenCost, current.tenCost, 0, 1000000000);
     });
    } catch (error) { Utils.tell(player, `§c保存失败：${error}`); }
   }
   onBack?.();
  });
 }

 static openAddPrizeUI(player, poolId, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const pool = this.getCustomPools().find(entry => entry.id === poolId);
  if (!pool || (pool.items?.length || 0) >= 40) {
   Utils.tell(player, "§c奖品数量已达上限或奖池不存在。");
   return onBack?.();
  }
  const form = new ModalFormData()
   .title("§l§a添加奖品")
   .textField("物品标识符", "minecraft:diamond")
   .textField("显示名称", "钻石 x1")
   .textField("发放数量（1–64）", "1")
   .textField("抽取权重（正整数）", "10")
   .dropdown("稀有度", ["普通", "优良", "稀有", "史诗", "传说", "神话"]);
  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   if (res.canceled) return onBack?.();
   const [itemId, displayName, amount, weight, rarityIndex] = res.formValues;
   const normalizedId = String(itemId || "").trim().toLowerCase();
   if (!/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(normalizedId)) {
    Utils.tell(player, "§c物品标识符格式无效，应类似 minecraft:diamond。");
    return onBack?.();
   }
   const maxStack = this.getMaxStack(normalizedId);
   if (!maxStack) {
    Utils.tell(player, "§c当前世界没有注册该物品。请检查标识符或先启用提供该物品的 Add-on。");
    return onBack?.();
   }
   try {
    this.mutateCustomPool(poolId, current => {
     current.items ||= [];
     current.items.push({
      key: `prize_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      id: normalizedId,
      name: this.cleanText(displayName, normalizedId, 80),
      amount: this.number(amount, 1, 1, maxStack),
      weight: this.number(weight, 10, 1, 1000000),
      rarity: RARITY_IDS[this.number(rarityIndex, 0, 0, RARITY_IDS.length-1)],
     });
    });
   } catch (error) { Utils.tell(player, `§c保存失败：${error}`); }
   onBack?.();
  });
 }

 static openPrizeListUI(player, poolId, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const pool = this.getCustomPools().find(entry => entry.id === poolId);
  if (!pool) return onBack?.();
  const actions = [];
  const form = new ActionFormData().title("§l§b奖品管理").body(pool.items?.length ? "§8选择奖品进行编辑或删除。" : "§8尚未添加奖品。");
  const add = (label, icon, action) => { form.button(label, icon); actions.push(action); };
  for (const prize of pool.items || []) {
   add(`${prize.name}\n§r§8${prize.id} x${prize.amount} | 权重${prize.weight}`, "textures/items/emerald", () => this.openPrizeEditorUI(player, poolId, prize.key, () => this.openPrizeListUI(player, poolId, onBack)));
  }
  add("§l§8返回奖池编辑", "textures/ui/undo", () => onBack?.());
  Utils.showForm(player, form, (res) => actions[res.selection]?.());
 }

 static openPrizeEditorUI(player, poolId, prizeKey, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const pool = this.getCustomPools().find(entry => entry.id === poolId);
  const prize = pool?.items?.find(item => item.key === prizeKey);
  if (!prize) return onBack?.();
  const form = new ActionFormData()
   .title(`§l${prize.name}`)
   .body(`§eID: §8${prize.id}\n§e数量: §e${prize.amount}\n§e权重: §e${prize.weight}\n§e稀有度: §d${prize.rarity}`)
   .button("§l§e编辑奖品", "textures/items/book_writable")
   .button("§l§4删除奖品", "textures/ui/trash")
   .button("§l§8返回", "textures/ui/undo");
  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   if (res.selection === 0) this.openEditPrizeUI(player, poolId, prizeKey, onBack);
   else if (res.selection === 1) {
    try {
     this.mutateCustomPool(poolId, current => {
      current.items = current.items.filter(item => item.key !== prizeKey);
      if (current.pityPrizeKey === prizeKey) {
       current.pityPrizeKey = null;
       current.pityThreshold = 0;
      }
     });
    } catch (error) { Utils.tell(player, `§c删除失败：${error}`); }
    onBack?.();
   } else onBack?.();
  });
 }

 static openEditPrizeUI(player, poolId, prizeKey, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const pool = this.getCustomPools().find(entry => entry.id === poolId);
  const prize = pool?.items?.find(item => item.key === prizeKey);
  if (!prize) return onBack?.();
  const form = new ModalFormData()
   .title("§l编辑奖品")
   .textField("物品标识符", "minecraft:diamond", prize.id)
   .textField("显示名称", "奖品名称", prize.name)
   .textField("发放数量", "1", String(prize.amount))
   .textField("抽取权重", "10", String(prize.weight))
   .dropdown("稀有度", ["普通", "优良", "稀有", "史诗", "传说", "神话"], RARITY_IDS.indexOf(prize.rarity));
  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   if (!res.canceled) {
    const [itemId, displayName, amount, weight, rarityIndex] = res.formValues;
    const normalizedId = String(itemId || "").trim().toLowerCase();
    const maxStack = this.getMaxStack(normalizedId);
    if (/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(normalizedId) && maxStack) {
     try {
      this.mutateCustomPool(poolId, current => {
       const target = current.items.find(item => item.key === prizeKey);
       if (!target) return;
       target.id = normalizedId;
       target.name = this.cleanText(displayName, normalizedId, 80);
       target.amount = this.number(amount, target.amount, 1, maxStack);
       target.weight = this.number(weight, target.weight, 1, 1000000);
       target.rarity = RARITY_IDS[this.number(rarityIndex, 0, 0, RARITY_IDS.length-1)];
      });
     } catch (error) { Utils.tell(player, `§c保存失败：${error}`); }
    } else Utils.tell(player, "§c物品标识符格式无效，或当前世界没有注册该物品。");
   }
   onBack?.();
  });
 }

 static openPityConfigUI(player, poolId, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const pool = this.getCustomPools().find(entry => entry.id === poolId);
  if (!pool?.items?.length) {
   Utils.tell(player, "§c请先添加奖品。");
   return onBack?.();
  }
  const options = ["禁用保底", ...pool.items.map(item => item.name)];
  const currentIndex = Math.max(0, pool.items.findIndex(item => item.key === pool.pityPrizeKey) + 1);
  const form = new ModalFormData()
   .title("§l§d配置指定奖品保底")
   .dropdown("保底奖品", options, currentIndex)
   .textField("触发抽数（1–10000）", "例如：80", String(pool.pityThreshold || 80));
  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   if (!res.canceled) {
    const [selectedIndex, threshold] = res.formValues;
    try {
     this.mutateCustomPool(poolId, current => {
      if (selectedIndex === 0) {
       current.pityPrizeKey = null;
       current.pityThreshold = 0;
      } else {
       current.pityPrizeKey = current.items[selectedIndex - 1]?.key || null;
       current.pityThreshold = this.number(threshold, 80, 1, 10000);
      }
     });
    } catch (error) { Utils.tell(player, `§c保存失败：${error}`); }
   }
   onBack?.();
  });
 }

 static openDeletePoolUI(player, poolId, onBack = null) {
  if (!allowOrdinaryAction(player)) return false;
  const pool = this.getCustomPools().find(entry => entry.id === poolId);
  if (!pool) return onBack?.();
  const form = new MessageFormData()
   .title("§l§4删除自定义奖池")
   .body(`§c确定永久删除【${pool.name}】吗？玩家在该奖池的保底计数将不再使用。`)
   .button1("§4确认删除")
   .button2("§8取消");
  Utils.showForm(player, form, (res) => {
   if (!allowOrdinaryAction(player)) return;
   if (res.selection === 0) {
    try { this.saveCustomPools(this.getCustomPools().filter(entry => entry.id !== poolId)); }
    catch (error) { Utils.tell(player, `§c删除失败：${error}`); }
   }
   onBack?.();
  });
 }
}
