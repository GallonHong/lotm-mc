import { Demon } from './possession.js';
import { FieldCare } from './fieldCare.js';
import { Guts } from './guts.js';
import { BloodPact } from './bloodPact.js';
import { Heavy } from './heavySkills.js';
import { LegendaryGunSkills } from './legendaryGunSkills.js';
import { EquipmentSlot } from '@minecraft/server';
import { DamageHandler } from './damageHandler.js';
import { BaizhanWear } from './baizhanWear.js';
import { FlamethrowerWear, FLAME_ITEM_KEY } from './flamethrowerWear.js';

import {isPvpParticipant,reserveRounds} from './utils/pvpRules.js';
import * as hudApi from '@minecraft/server';

// The UI pack consumes the same private actionbar packet as the ammo display.
// Store numbers only; never retain a Player or an equipment snapshot between frames.
const vitals = new Map();
function setNative(player,hide,items){
 const keys=items.map(k=>hudApi.HudElement?.[k]).filter(k=>k!==undefined);
 const mode=hide?hudApi.HudVisibility?.Hide:hudApi.HudVisibility?.Reset;
 if(keys.length && mode!==undefined)player.onScreenDisplay.setHudVisibility(mode,keys);
}
function transmit(player,state,text){
 // Expose the three literal numeric rows to the actionbar label. No client string slicing.
 state.lastText=text;
 const rows=text?text.split('\n').length:0;
 const padding=text?'\n'.repeat(Math.max(1,7-rows)):'';
 player.onScreenDisplay.setActionBar(state.header+padding+text);
 state.sent=hudApi.system.currentTick;
}
// Four sections share a single numeric sample. The HUD overprints at x+1
// to join the narrow stems without drawing a panel for every unit.
const barUnits=(value,max)=>value<=0?0:value>=max?20:
 Math.max(1,Math.min(19,Math.round(value/Math.max(1,max)*20)));
const fills=Array.from({length:21},(_,n)=>'|'.repeat(n).match(/.{1,5}/g)?.join(' ')||'');
function vitalBar(color,units,trail=0){
 const fill=fills[units];
 const loss=trail>units?'§f§l'+fills[trail].slice(fill.length):'';
 return color+'§l'+(fill||(!loss?' ':''))+loss+'§r';
}
function readSurvival(player,state,tick){
 const pvp=!!player.hasTag?.('pvp:participant');
 const mind=!pvp&&player.dimension?.id==='apoc_backrooms:liminal';
 if(pvp===state.pvp&&mind===state.inBackrooms&&tick<state.readAt)return;
 state.inBackrooms=mind;
 state.pvp=pvp;
 state.extra='';
 if(pvp){
  state.readAt=tick+20;
  state.armor=DamageHandler.estimateArmorPoints(player);
  return;
 }
 // Life and Backrooms own dynamic properties in separate packs. Sample their
 // public tags together and never query armor outside a match.
 const tags=player.getTags?.()||[];
 const vital=tags.find(tag=>tag.startsWith('apoc_vital:'))?.split(':');
 const valid=value=>/^\d{1,3}$/.test(value)&&Number(value)<=100;
 state.water=valid(vital?.[1])?Number(vital[1]):undefined;
 state.readAt=tick+(mind||state.water===undefined?10:20);
 const parts=[];
 if(mind){
  const info=tags.find(tag=>tag.startsWith('br_mind:'))?.split(':');
  if(valid(info?.[1])){
   const sanity=Number(info[1]),color=sanity<20?'§c':sanity<40?'§6':'§d';
   let notice='';
   try{notice=decodeURIComponent(info[2]||'');}catch{}
   parts.push(color+'理智 '+sanity+'/100  '+vitalBar(color,barUnits(sanity,100))+(notice?'  '+notice:''));
  }
 }
 const temp=valid(vital?.[2])?Number(vital[2]):50;
 if(temp<42||temp>58){
  const color=temp<20?'§9':temp<42?'§b':temp>80?'§c':'§6';
  // Display scale only. Life still owns cold/heat thresholds and debuffs.
  parts.push(color+(temp<42?'低温 ':'高温 ')+(36.5+(temp-50)/10).toFixed(1)+'°C§r');
 }
 state.extra=parts.join('  ');
}
export function clearVitals(id){vitals.delete(id);}
export function tickVitals(player,held,tick){
 let state=vitals.get(player.id);
 try{
  const weapon=!!held;
  if(!state){
   state={sent:-100,header:'',next:0,weapon:false,hidden:false};
   vitals.set(player.id,state);
  }
  if(weapon!==state.weapon){
   // The hotbar tooltip is suppressed independently of slot type, including empty slots.
   state.weapon=weapon;state.lastText='';
   state.sent=-100;
   state.next=0;
  }
  if(tick<state.next)return;
  state.next=tick+2;
  const hp=player.getComponent('minecraft:health');
  const food=player.getComponent('minecraft:player.hunger');
  if(!Number.isFinite(hp?.currentValue)||!Number.isFinite(hp?.effectiveMax)||!Number.isFinite(food?.currentValue)||hp.currentValue<=0){
   if(state.hidden)setNative(player,false,['Health','Armor','Hunger']);
   state.hidden=false;state.header='';return;
  }
  readSurvival(player,state,tick);
  const hpNow=Math.ceil(hp.currentValue),hpMax=Math.ceil(hp.effectiveMax);
  const healthUnits=barUnits(hpNow,hpMax);
  if(state.max!==hpMax || hpNow>state.hp)state.lossUntil=0;
  else if(hpNow<state.hp){
   state.lossUntil=tick+8;
   state.lossUnits=barUnits(state.hp,hpMax);
  }
  const trail=tick<state.lossUntil?state.lossUnits:0;
  const second=state.pvp?state.armor:state.water;
  const warning=!state.pvp&&second<20;
  const flash=warning&&Math.floor(tick/10)%2===0;
  const foodNow=Math.ceil(food.currentValue);
  const age=hudApi.system.currentTick-state.sent;
  if(state.header&&state.hidden&&age<20&&state.hp===hpNow&&state.max===hpMax&&
     state.trail===trail&&state.food===foodNow&&state.second===second&&state.lastPvp===state.pvp&&
     state.lastExtra===state.extra&&state.flash===flash)return;
  Object.assign(state,{hp:hpNow,max:hpMax,trail,food:foodNow,second,lastPvp:state.pvp,lastExtra:state.extra,flash});
  const value=state.pvp?String(Math.ceil(second)):(flash?'§c':'')+(second??'--')+'/100'+(flash?'§r':'');
  const header=[hpNow+'/'+hpMax,value,foodNow+'/20',
   vitalBar('§c',healthUnits,trail),vitalBar(flash?'§c':'§b',barUnits(second??0,state.pvp?50:100)),
   vitalBar('§6',barUnits(foodNow,20)),'【弹药栏】~V~'+(state.pvp?'':'~W~')+state.extra].join('\n');
  const changed=state.header!==header;
  state.header=header;
  if(!state.hidden||changed||age>=20)transmit(player,state,weapon&&age<20?state.lastText||'':'');
  if(!state.hidden){setNative(player,true,['Health','Armor','Hunger','ItemText']);state.hidden=true;}
 }catch{
  if(state){
   state.header='';
   try{if(state.hidden)setNative(player,false,['Health','Armor','Hunger']);state.hidden=false;}catch{}
  }
 }
}

export function updateActionBar(player, text) {
 try { player.onScreenDisplay.setActionBar(text); } catch {}
}

// The HUD removes this plain-text prefix when rendering the ammo label.
export function showAmmoActionBar(player, text) {
 const state=vitals.get(player.id);
 if(state?.header){
  try{transmit(player,state,text);return;}catch{}
 }
 updateActionBar(player, '【弹药栏】' + text);
}

export function getWeaponDurability(player, gun) {
 if (!player || !player.isValid || !gun) return null;
 try {
  const equippable = player.getComponent('minecraft:equippable');
  if (!equippable) return null;

  const mainhand = equippable.getEquipment(EquipmentSlot.Mainhand);
  if (!mainhand || mainhand.typeId !== gun.id) return null;

  const durComp = mainhand.getComponent('minecraft:durability');
  if (!durComp) return null;

  const maxDur = durComp.maxDurability || 500;
  let damage = durComp.damage || 0;
  const tokenKey = gun.isBaizhan ? 'tg_baizhan_identity' : gun.isFlamethrower ? FLAME_ITEM_KEY : null;
  const token = tokenKey ? mainhand.getDynamicProperty(tokenKey) : null;
  if (token) {
   const pending = gun.isBaizhan ? BaizhanWear.pending(player, token) : FlamethrowerWear.pending(player, token);
   damage += Number.isFinite(pending) ? pending : maxDur;
  }
  const current = Math.max(0, maxDur - damage);
  return { current, max: maxDur, ratio: current / maxDur };
 } catch {
  return null;
 }
}

function formatDurabilityString(player, gun) {
 const dur = getWeaponDurability(player, gun);
 if (!dur) return '';

 let durColor = '§a';
 if (dur.ratio <= 0.25) durColor = '§c';
 else if (dur.ratio <= 0.55) durColor = '§e';

 return ` §f|§r§d耐久:§r${durColor}${dur.current}§r/§f${dur.max}§r`;
}

// Read the existing skill timers during normal ammo refreshes only.
let readCooldown=()=>0;
export function bindSkillCooldown(reader){readCooldown=reader;}
function skillLine(player,gun,status=''){
 if(gun.underbarrel){
  const sec=readCooldown(player,gun);
  return status|| (sec?'§7下挂榴弹 §e'+sec+'秒':'§a榴弹就绪 §7潜行＋左键');
 }
 if(gun.id==='test_gun:deagle')return status||FieldCare.status(player);
 if(gun.guts)return status||Guts.status(player);
 if (gun.bloodPact) {
  if(BloodPact.casting(player))return '§4恶魔夺舍 §c血契降临…';
  const a=Demon.live(player);
  if(a)return (a.full?'§4魔王降临':'§c恶魔夺舍')+' §f'+Demon.remaining(a)+'秒 §4献祭 '+Math.floor(a.s)+'§r';
  if(status)return status;
  const level=BloodPact.level(player);
  const {loaded}=BloodPact.balance(player);
  const last=!loaded && player.getComponent('minecraft:health')?.currentValue<=1;
  const due=player.getDynamicProperty('test_gun:dbss_debt')??0;
  const cd=Demon.cooldown(player);
  return last?'§4血契将索命 · 须直接击杀§r':
   (level===12?'§6满契 · 噬神 §a周本命中回2%':'§c猎魔血契 '+level+'/12')+(due?' §4血债 '+due:loaded?' §6猎物供奉 · 免耗':' §7自我供奉 · 换弹 -4及最大生命1%')+'§r\n'+(cd?'§7恶魔夺舍 '+cd+'秒':'§c恶魔夺舍 §a潜行左键');
 }
 if(!gun.hasSkill)return status;
 const heavy=Heavy.supports(gun),legend=LegendaryGunSkills.supports(gun);
 const detail=heavy?Heavy.status(player,gun):legend?LegendaryGunSkills.status(player,gun):'';
 const cd=heavy?Heavy.cooldown(player,gun):legend?LegendaryGunSkills.getRemainingCooldown(player,gun):readCooldown(player,gun);
 const lines=[];
 if(status && status!==detail && !status.includes('冷却'))lines.push(status);
 if(detail)lines.push(detail);
 if(cd&&!detail.includes('冷却'))lines.push('§7'+gun.skillName+' §e冷却 '+cd+'s§r');
 else if(!cd&&!detail&&!status)lines.push('§b'+gun.skillName+' §a就绪§r');
 return lines.join('\n');
}
export function showAmmoHUD(player, gun, currentAmmo, status = '') {
 status=skillLine(player,gun,status);
 const ammoRatio = currentAmmo / gun.maxAmmo;
 
 let ammoColor = '§a';
 if (ammoRatio <= 0.25) ammoColor = '§c';
 else if (ammoRatio <= 0.5) ammoColor = '§e';

 let passiveStr = '';
 if (gun && (gun.id === 'test_gun:m1014_ward' || gun.isArmorScaled)) {
  const armor = DamageHandler.estimateArmorPoints(player);
  const bonusPct = Math.round(Math.min(1.0, armor * 0.03) * 100);
  passiveStr = ` §f|§r§6重装:§r§e${armor}甲 §a+${bonusPct}%§r`;
 }

 const durStr = formatDurabilityString(player, gun);
 if (!status && player.isSneaking) {
  if (gun.id === 'test_gun:yinglong') status = '§b智能追踪 · 锁定 '+LegendaryGunSkills.lockCount(player)+'/3';
  if (gun.id === 'test_gun:overwatch') status = '§b左键蓄力再按发射 · 或长按右键';
 }
 const isScoped = player?.isSneaking && (gun.scopeZoom || gun.cyberRig || gun.id === 'test_gun:javelin');
 const scopeTag = isScoped ? (gun.scopeZoom ? ' §7['+gun.scopeZoom+'×]' : ' §7[开镜]') : '';
 const blood=gun.bloodPact ? BloodPact.balance(player) : null;
 let ammo = blood && Demon.live(player) ? '§4龙息 §f∞ §7无敌' : blood ? `§6龙息 §f${currentAmmo}/2 §6猎物弹 ${blood.loaded} §7储备 ${blood.reserve}/4§r` : `§e弹药:§r${ammoColor}${currentAmmo}§r/§f${gun.maxAmmo}§r`;
 if(!blood&&isPvpParticipant(player)){
  const left=reserveRounds(player,gun);
  ammo+=' §7备弹 '+(left<=gun.maxAmmo?'§c':'§f')+left;
 }
 if (status && gun.id!=='test_gun:deagle' && !gun.bloodPact && !gun.cyberRig && !gun.hasSkill && !gun.underbarrel && !gun.isBaizhan && !Heavy.supports(gun) && !LegendaryGunSkills.supports(gun)) {
  updateActionBar(player, `§6[${gun.name}]§r${ammo}${passiveStr}${durStr}${scopeTag} §f|§r${status}`);
  return;
 }
 const lines = [`§6${gun.name}§r${scopeTag}`, ammo, durStr.trim().replace(/^§f\|§r/, '') + passiveStr, status];
 showAmmoActionBar(player, lines.filter(Boolean).join('\n'));
}

export function showReloadingHUD(player, gun, progressRatio, offering) {
 const totalBars = 10;
 const filled = Math.min(totalBars, Math.floor(progressRatio * totalBars));
 const empty = totalBars - filled;
 const barStr = '§e' + '■'.repeat(filled) + '§f' + '□'.repeat(empty) + '§r';
 const durStr = formatDurabilityString(player, gun);
 showAmmoActionBar(player, `§f${gun.name}§r\n${gun.bloodPact?(Demon.live(player)?'§6[夺舍 · 免耗]':offering?.mixed?'§6[猎物§7·§4自身 -4]':offering?.units?'§6[猎物供奉]':'§4[自我供奉 -4]'):'§c[换弹中]'}§r${barStr}${durStr}${gun.hasSkill||gun.underbarrel ? "\n"+skillLine(player,gun) : ""}`);
}

export function showOutOfAmmoHUD(player, gun) {
 const durStr = formatDurabilityString(player, gun);
 showAmmoActionBar(player, `§c[弹夹打空 0/${gun.maxAmmo}]§r\n§7左键换弹§r${durStr}${gun.hasSkill||gun.underbarrel ? "\n"+skillLine(player,gun) : ""}`);
}
