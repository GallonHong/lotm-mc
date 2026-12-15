import { system, EquipmentSlot, EntityDamageCause } from '@minecraft/server';
import { getArmorHealthBonus } from '../data/armorHealth.js';
import { readGeneCombatAttributes } from './utils/geneCombatBuff.js';
import { isPvpParticipant, pvpCanAttack, pvpMatch, isCombatDowned } from './utils/pvpRules.js';
import { isProtectedTeammate } from './utils/teamRules.js';
import { offeringFx } from './dbssFx.js';

const active=new Map();
const cooldownKey='test_gun:dbss_possession_ready';
const aura='tg:dbss_possessed';
const prop='test_gun:dbss_demon';
const hp=e=>e.getComponent('minecraft:health');
const mode=p=>String(p.getGameMode?.()??'survival').toLowerCase();
const match=p=>isPvpParticipant(p)?'arena:'+pvpMatch(p):'world';
const safe=fn=>{try{return fn();}catch{}};
const human=e=>e.typeId==='minecraft:player'||e.typeId==='apoc:pvp_bot';
const boss=k=>k==='boss'||k==='weekly';
const particle=(dim,id,pos)=>safe(()=>dim.spawnParticle('test_gun:dbss_'+id,pos));
let subscribed=false;

// Snapshot once, before the sacrifice. Effective red HP already includes armor.
// Creative mode can report stale current health; build its capacity from equipped slots.
export function offeringValue(p) {
 if(mode(p)!=='creative')return Math.max(0,hp(p).currentValue-1);
 const armor=getArmorHealthBonus(p.getComponent('minecraft:equippable'),EquipmentSlot);
 return 19+4*Math.floor((armor+readGeneCombatAttributes(p).maxHp)/4);
}

function category(e) {
 if(human(e))return 'player';
 if(e.hasTag('weekly:boss') || (e.typeId.startsWith('apoc_boss:') && e.getProperty?.('apoc_boss:weekly_instance')===true))return 'weekly';
 if(e.hasTag('daily_archive_boss') || e.hasTag('daily:boss_steady') || e.hasTag('apoc_extraction_boss') ||
    e.typeId.startsWith('apoc_boss:') || e.hasComponent?.('minecraft:boss') ||
    e.matches({families:['boss']}) || e.matches({families:['apoc_boss']}))return 'boss';
 if(e.hasTag('daily_imperial_captain') || e.hasTag('apoc_patrol_captain') ||
    e.matches({families:['imperial_captain']}) || /imperial_(elite|captain)/.test(e.typeId))return 'officer';
 if(e.typeId==='apoc:imperial_patrol'||e.typeId==='minecraft:pillager')return 'troop';
 if(e.hasTag('elite')||e.hasTag('daily_elite')||e.matches({families:['elite']}) ||
    /infected_(heavy|mutant|charger|hunter|shrieker|spitter)/.test(e.typeId))return 'elite';
 if(e.typeId.startsWith('apoc:infected_')||e.matches({families:['infected']}) ||
    ['minecraft:zombie','minecraft:husk','minecraft:drowned','minecraft:zombie_villager'].includes(e.typeId))return 'infected';
 return 'other';
}

export function harvestRates(kind,s,full) {
 switch(kind){
  case 'boss': return [Math.min(.30,.05+.0015*s),Math.min(full ? .45:.40,.10+.002*s)];
  case 'weekly': return [Math.min(.10,.02+.0005*s),Math.min(full ? .15:.12,.03+.0005*s)];
  case 'officer': return [.30,.40];
  case 'elite': return [.35,.50];
  case 'player': return [0,.10];
  case 'infected': case 'troop': return [0,1];
  default: return [0,0];
 }
}
function live(p) {
 const a=active.get(p.id);
 return a && system.currentTick<a.end && p.selectedSlotIndex===a.slot &&
  p.dimension.id===a.dimension && match(p)===a.match && mode(p)===a.mode ? a : undefined;
}
function release(p) {
 safe(()=>p.setProperty(prop,0));
 if(!safe(()=>p.hasTag(aura)))return;
 safe(()=>p.removeTag(aura));
 safe(()=>p.triggerEvent('test_gun:dbss_release'));
 if(isPvpParticipant(p))safe(()=>p.triggerEvent('test_gun:arena_enter'));
}
function heal(p,n) {
 const h=hp(p);
 if(h.currentValue>0 && !isCombatDowned(p))h.setCurrentValue(Math.min(h.effectiveMax,h.currentValue+n));
}
function pulse(p,a,victim) {
 const point=victim.location;
 const dim=p.dimension;
 particle(dim,'execution',{...point,y:point.y+1.15});
 safe(()=>offeringFx(p,true,point));
 safe(()=>p.playSound('note.bell',{volume:.52,pitch:.61}));
 if(!a.full || system.currentTick<a.nextBurst || a.arena)return;
 a.nextBurst=system.currentTick+5;
 particle(dim,'eclipse',point);
 // Bounded non-recursive impact. Neutral creatures can take damage but cannot grant pact stacks.
 safe(()=>{
  for(const e of dim.getEntities({location:point,maxDistance:3,excludeTypes:['minecraft:item','minecraft:xp_orb','minecraft:player'],closest:8})){
   safe(()=>{
    if(e.id===victim.id||human(e)||isProtectedTeammate(p,e)||e.hasTag('sapi_npc')||e.hasTag('vendor')||
       e.typeId==='minecraft:npc'||e.typeId==='minecraft:armor_stand'||e.typeId.startsWith('daily:lore_npc_')||
       e.hasTag('daily_managed_npc')||e.hasTag('quest_npc')||e.getTags?.().some(t=>t.startsWith('daily_merchant_'))||
       e.getComponent('minecraft:tameable')?.isTamed||!(hp(e)?.currentValue>0))return;
    e.applyDamage(24,{cause:EntityDamageCause.override,damagingEntity:p});
   });
  }
 });
}
export const Demon={
 remaining(a){return (Math.max(0,a.end-system.currentTick)/20).toFixed(1);},
 init(world) {
  if(subscribed || !world.beforeEvents?.entityHurt)return;
  try {world.beforeEvents.entityHurt.subscribe(ev=>{
   if(active.has(ev.hurtEntity.id) && live(ev.hurtEntity))ev.cancel=true;
  });} catch {return;}
  subscribed=true;
  system.run(()=>{for(const p of world.getAllPlayers())if(!active.has(p.id)&&p.hasTag(aura))release(p);});
 },
 live,
 cooldown(p){return Math.max(0,Math.ceil(((p.getDynamicProperty(cooldownKey)||0)-Date.now())/1000));},
 check(p) {
  if(!subscribed)return '§c伤害保护不可用，未献祭';
  if(live(p))return '§4夺舍中';
  const cd=this.cooldown(p);
  if(cd)return '§7恶魔夺舍 冷却 '+cd+'秒';
  if(!pvpCanAttack(p)||isCombatDowned(p)||mode(p)==='spectator'||p.hasTag('apoc:true_death'))return '§c当前无法献祭';
  const h=hp(p),s=offeringValue(p);
  if(!Number.isFinite(s)||s<=0||!(h.currentValue>0))return '§c至少需要超过半颗心才能献祭';
  return '';
 },
 activate(p,stacks) {
  const error=this.check(p);
  if(error)return error;
  const h=hp(p),s=offeringValue(p);
  const now=system.currentTick,arena=isPvpParticipant(p),duration=arena?30:120;
  const a={s,full:stacks===12,arena,mode:mode(p),end:now+duration,start:now,slot:p.selectedSlotIndex,
   dimension:p.dimension.id,match:match(p),seen:new Set(),nextHeal:0,nextBurst:0,
   recovery:stacks>=12?1.5:stacks>=8?1.4:stacks>=4?1.2:1};
  const before=h.currentValue;
  try {
   active.set(p.id,a);
   p.addTag(aura);
   p.setProperty(prop,a.full?2:1);
   p.triggerEvent('test_gun:dbss_enter');
   p.setDynamicProperty(cooldownKey,Date.now()+60000);
   if(a.mode!=='creative' && (h.setCurrentValue(1)===false||Math.abs(h.currentValue-1)>.01))throw Error('sacrifice rejected');
  } catch {
   active.delete(p.id);
   release(p);
   safe(()=>p.setDynamicProperty(cooldownKey,undefined));
   if(a.mode!=='creative' && h.currentValue>0)safe(()=>h.setCurrentValue(before));
   return '§c契约未生效，未消耗生命';
  }
  if(stacks>=8&&!p.getEffect('speed'))a.speed=safe(()=>p.addEffect('speed',duration,{amplifier:0,showParticles:false}));
  safe(()=>p.playSound('test_gun.dbss_vow',{pitch:.75,volume:1}));
  safe(()=>p.playSound('ambient.cave',{pitch:.75,volume:.42}));
  safe(()=>p.camera.fade({fadeColor:{red:.26,green:0,blue:.035},fadeTime:{fadeInTime:.06,holdTime:0,fadeOutTime:.22}}));
  particle(p.dimension,'eclipse',p.location);
  return '';
 },
 clear(p) {
  if(typeof p==='string'){active.delete(p);return;}
  const a=active.get(p.id);
  active.delete(p.id);
  if(a?.speed)safe(()=>{
   const speed=p.getEffect('speed');
   if(speed?.amplifier===0 && Math.abs(speed.duration-(a.end-system.currentTick))<=1)p.removeEffect('speed');
  });
  release(p);
 },
 tick(p,held) {
  const a=active.get(p.id);
  if(!a)return false;
  if(!held?.bloodPact||!live(p)||isCombatDowned(p)||!(hp(p)?.currentValue>0)||!pvpCanAttack(p)){
   this.clear(p);
   safe(()=>p.playSound('beacon.deactivate',{pitch:.72,volume:.65}));
   safe(()=>{ const h=hp(p);
    if(h.currentValue>0)p.sendMessage('§4[恶魔] §7'+(h.currentValue<=1?'你已经没有什么可以献给我了。':h.currentValue>=h.effectiveMax*.6?'不错的祭品。':'下一次，就轮到你了。'));});
   return true;
  }
  if((system.currentTick-a.start)%10===0)particle(p.dimension,'eclipse',p.location);
  for(const key of ['slowness','blindness','darkness','levitation','weakness','mining_fatigue']){
   if(p.getEffect(key))safe(()=>p.removeEffect(key));
  }
  return false;
 },
 // Plan the extra damage on the same protected hit. Only accepted hits consume the bonus.
 impact(p,e,amount,hit) {
  const a=live(p);
  if(!a || !hit.eligible)return amount;
  const h=hp(e), k=category(e);
  if(!h || !(h.currentValue>0) || !(h.effectiveMax>0))return amount;
  const [ratio,cutoff]=harvestRates(k,a.s,a.full);
  const extra=a.seen.has(e.id)?0:ratio*h.effectiveMax;
  hit.kind=k;
  hit.execute=cutoff>0 && h.currentValue-amount-extra<=h.effectiveMax*cutoff;
  return hit.execute?Math.max(amount,h.currentValue):amount+extra;
 },
 confirm(p,hit,killed){
  const a=live(p);
  if(!a || !hit.kind || hit.dot)return;
  a.seen.add(hit.id);
  if(boss(hit.kind) && system.currentTick>=a.nextHeal){
   a.nextHeal=system.currentTick+10;
   heal(p,hp(p).effectiveMax*.03*a.recovery);
  }
  if(killed && hit.execute && hit.kind!=='player')pulse(p,a,hit);
 },
 recovery(p,kind){
  const a=live(p);
  if(!a)return 4;
  const base=boss(kind)?hp(p).effectiveMax*.5:kind==='troop'?8:['elite','officer'].includes(kind)?15:6;
  return base*a.recovery;
 },
 category
};
