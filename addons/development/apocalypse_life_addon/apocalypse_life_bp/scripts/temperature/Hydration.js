import { world, system } from "@minecraft/server";
import { participant } from "../pvp/PvpLifePolicy.js";

// Life owns the persistent value. Only this compact integer HUD tag leaves the pack.
const KEY = "apoc:water_v1";
const HUD = "apoc_vital:";
const UNCANNY = "apoc_water:uncanny";
const runs = new Map();
const drinks = {
 // Small incidental gains on completed consumption, separate from medical healing.
 "ab_ve:first_aid":10, "ab_ve:antidote":8, "ab_ve:painkiller":3,
 "ab_ve:canned_beans":8, "ab_ve:canned_spaghetti":8, "ab_ve:canned_tuna":5,
 "ab_ve:canned_chicken":5, "ab_ve:canned_sardine":4, "ab_ve:mre":6,
 "ab_ve:tactical_sandwich":3, "minecraft:apple":6, "minecraft:golden_apple":6,
 "minecraft:enchanted_golden_apple":6, "minecraft:sweet_berries":4, "minecraft:glow_berries":4,
 "minecraft:carrot":3, "minecraft:beetroot":3, "minecraft:suspicious_stew":15,
 "minecraft:water_bottle":30, "minecraft:milk_bucket":35, "minecraft:honey_bottle":25,
 "minecraft:mushroom_stew":15, "minecraft:rabbit_stew":15, "minecraft:beetroot_soup":15,
 "minecraft:melon_slice":8, "minecraft:melon":8,
 "ab_ve:bottle_water":50, "ab_ve:energy_drink":40, "ab_ve:popsi_cola":35, "ab_ve:exp_coke":35,
 "ab_ve:ramen_cup":15, "ab_ve:canned_beef_stew":15, "ab_ve:canned_fruit":10,
 "ab_ve:canned_tomato":8, "xp_backrooms:almond_water":60
};
const CLEAN = {gain:10, cap:100};
const FRESH = {gain:8, cap:80, chance:0.08, effect:"hunger"};
const POLLUTED = {gain:6, cap:60, chance:0.20, effect:"weakness"};
const SEA = {gain:3, cap:60, salt:true};
const INDUSTRIAL = {gain:4, cap:60, chance:0.3, effect:"weakness"};
const STRANGE = {gain:5, cap:60, uncanny:true};
const waters = {
 "私人营地":CLEAN, "营地":CLEAN, "快乐101":CLEAN, "秋日森林":FRESH,
 "远星城":POLLUTED, "密斯卡大学":POLLUTED, "圣托帕尼":SEA,
 "沙石堡":{gain:5,cap:80,chance:0.15,effect:"hunger"},
 "白树高地":{gain:8,cap:80,cold:2}, "多贝雪山":{gain:10,cap:80,cold:4},
 "茅斯沼泽":{gain:4,cap:60,chance:0.15,effect:"poison"},
 "茅斯沼泽深腹":{gain:3,cap:60,chance:0.3,effect:"poison",fumes:true}
};

export function waterProfile(dim, zone, pos) {
 if (dim === "apoc_backrooms:liminal") return STRANGE;
 if (dim === "apoc_extract:city") return INDUSTRIAL;
 if (zone.type === "safe") return CLEAN;
 if (waters[zone.name]) return waters[zone.name];
 // Same unzoned island landmark as DailyEvents.regionalCrateLoot.
 if (dim === "minecraft:overworld" && (pos.x-306)**2+(pos.z-3775)**2<=128**2) return SEA;
 return FRESH;
}
export function drinkValue(item) {
 if (item.typeId !== "minecraft:potion") return drinks[item.typeId] || 0;
 try {
  const potion = item.getComponent("minecraft:potion");
  const delivery = potion?.potionDeliveryType?.id || "";
  if (/splash|lingering/i.test(delivery)) return 0;
  const effect = (potion?.potionEffectType?.id || "").toLowerCase().replace(/^minecraft:/,"");
  if (effect === "water" || effect === "water_bottle") return 30;
  if (/long|extended/.test(effect)) return 25;
 } catch {}
 return 20;
}
function exempt(p) {
 const mode = String(p.getGameMode?.()).toLowerCase();
 return mode === "creative" || mode === "spectator";
}
function state(p) {
 let s = runs.get(p.id);
 if (!s) {
  const value = p.getDynamicProperty(KEY);
  const water = Number.isFinite(value) ? Math.max(0,Math.min(100,value)) : 100;
  s = {water,saved:water,dry:0,salt:0,cooldown:0,tag:"",lastDrink:-1};
  runs.set(p.id,s);
 }
 return s;
}
function persist(p,s,force=false) {
 // Avoid writes for sub-point decay. Flush the fraction on PvP admission and on drinking.
 if (s.water !== s.saved && (force || Math.ceil(s.water)!==Math.ceil(s.saved))) {
  p.setDynamicProperty(KEY,s.water);
  s.saved=s.water;
 }
}
function publish(p,s,temp) {
 const value=temp<42 ? Math.floor(temp) : temp>58 ? Math.ceil(temp) : 50;
 const tag=HUD+Math.ceil(s.water)+":"+value;
 if (tag===s.tag) return;
 if (s.tag) p.removeTag(s.tag);
 else for (const prior of p.getTags()) if (prior.startsWith(HUD) && prior!==tag) p.removeTag(prior);
 if (p.hasTag(tag) || p.addTag(tag)) s.tag=tag;
}

function swim(p,s,zone) {
 if (!p.isInWater || !p.isSwimming) { s.swim=undefined; return 0; }
 const pos=p.location, dim=p.dimension.id, prev=s.swim;
 const profile=waterProfile(dim,zone,pos);
 let duration=0;
 if (prev && prev.dim===dim && prev.profile===profile) {
  const distance=(prev.x-pos.x)**2+(prev.z-pos.z)**2;
  if (distance>=0.35**2 && distance<=14**2) duration=prev.duration+1;
 }
 s.swim={x:pos.x,z:pos.z,dim,profile,duration};
 if (duration<3 || (duration-3)%5!==0 || s.water>=profile.cap) return 0;
 const old=Math.ceil(s.water);
 s.water=Math.min(profile.cap,s.water+profile.gain);
 if (Math.ceil(s.water)===old) return 0;
 if (profile.uncanny) p.addTag(UNCANNY);
 if (profile.salt) s.salt=60;
 if (!s.cooldown && profile.chance && Math.random()<profile.chance) {
  s.cooldown=30;
  try {
   p.addEffect(profile.effect,profile.effect==="poison"?60:120,{amplifier:0,showParticles:false});
   if (profile.fumes) p.addEffect("nausea",140,{amplifier:0,showParticles:false});
  } catch {}
  p.sendMessage("§6[水质] 水源受到污染，建议换用瓶装水。");
 } else if (duration===3) {
  const hint=profile.uncanny?"异常水源消耗理智":profile.salt?"海水令水分消耗加快":profile.cold?"冰水加速失温":profile.chance?"生水可能引起不适":"水质洁净";
  p.sendMessage("§b[水质] "+hint+"，游泳最多补至 "+profile.cap+"。");
 }
 return profile.cold || 0;
}

export class Hydration {
 static init() {
  world.afterEvents?.playerLeave?.subscribe(({playerId})=>runs.delete(playerId));
  world.afterEvents?.itemStartUse?.subscribe(({source:p,itemStack:item})=>{
   if (!p?.isValid || !item || participant(p)) return;
   const s=runs.get(p.id);
   if(!s)return;
   s.food=undefined;
   if (s.water>=40 || exempt(p) || !item.hasComponent?.("minecraft:food")) return;
   const before=p.getComponent("minecraft:player.saturation")?.currentValue;
   if(Number.isFinite(before)) s.food={before,type:item.typeId,tick:system.currentTick};
  });
 }
 static pause(p) {
  const s=runs.get(p.id);
  if (!s || s.paused) return;
  persist(p,s,true);
  s.swim=s.food=undefined;
  s.paused=true;
 }
 static consume(p,item) {
  if (!p?.isValid || !item || participant(p) || exempt(p)) return;
  const s=state(p), now=system.currentTick;
  if (s.lastDrink===now) return;
  s.lastDrink=now;
  const food=s.food;
  s.food=undefined;
  if (s.water<40 && food?.type===item.typeId && now-food.tick<=200) {
   const sat=p.getComponent("minecraft:player.saturation");
   const gain=sat?.currentValue-food.before;
   if(gain>0) try { sat.setCurrentValue(food.before+gain*(s.water<20?0.65:0.85)); } catch {}
  }
  const gain=drinkValue(item);
  if (!gain) return;
  s.water=Math.min(100,s.water+gain);
  s.dry=0;
  if (item.typeId==="ab_ve:bottle_water") s.salt=0;
  persist(p,s,true);
  publish(p,s,s.temp??50);
 }
 static update(p,zone,temp,heavy=false) {
  const s=state(p);
  if(s.paused){s.paused=false;s.tag="";}
  if(p.dimension.id!=="apoc_backrooms:liminal" && p.hasTag(UNCANNY))p.removeTag(UNCANNY);
  if (!exempt(p)) {
   const old=s.water;
   const rate=(zone.type==="safe"?0.2:1)*(p.isSprinting?1.5:1)*(temp>65?2:1)*(heavy?1.2:1)*(s.salt?1.5:1);
   s.water=Math.max(0,s.water-rate/27);
   if(s.cooldown>0)s.cooldown--;
   if(s.salt>0)s.salt--;
   temp=Math.max(0,temp-swim(p,s,zone));
   persist(p,s);
   if (old>=20 && s.water<20) p.sendMessage("§6[水分] 严重缺水，请尽快补充水分。");
   if (s.water===0) {
    if (++s.dry>=10) {
     s.dry=0;
     const hp=p.getComponent("minecraft:health");
     if (hp?.currentValue>1) hp.setCurrentValue(Math.max(1,hp.currentValue-1));
    }
   } else s.dry=0;
  } else s.swim=undefined;
  s.temp=temp;
  publish(p,s,temp);
  return temp;
 }
 static heatPenalty(p) {return runs.get(p.id)?.water<20?4:0;}
}
