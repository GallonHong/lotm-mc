import { EquipmentSlot, system } from '@minecraft/server';
import { machineDamageMultiplier, point, distance, unit } from '../data/baizhan.js';
import { GunVisuals } from './gunVisuals.js';
import { showAmmoActionBar } from './ui.js';
import { countAmmoInInventory, consumeAmmoFromInventory, isCreativePlayer } from './utils/inventoryUtils.js';
import { pvpCanAttack, pvpMatch, pvpWeaponAllowed } from './utils/pvpRules.js';
import { isProtectedTeammate } from './utils/teamRules.js';
import { recordImpact } from './utils/manorImpact.js';
import { clipSegment } from './utils/muzzleUtils.js';

// One selection per player. Arrow types share vanilla arrows, not five new items.
const arrows = [
 {id:'hunt', name:'§f猎杀箭', cost:1},
 {id:'blast', name:'§6爆裂箭', cost:3},
 {id:'frost', name:'§b冰霜箭', cost:2},
 {id:'emp', name:'§d电磁箭', cost:2},
 {id:'scout', name:'§a侦察箭', cost:2}
];
const states = new Map();
function state(p) {
 let s=states.get(p.id);
 if (!s) {
  s={index:0,nextHud:0,lastLeft:-10};
  states.set(p.id,s);
 }
 return s;
}
function cue(p, name) {
 try { p.playSound('test_gun.night_owl.'+name); } catch {}
}
function effect(channel, name, location) {
 try { channel.spawnParticle(name.includes(':') ? name : 'minecraft:'+name,location); } catch {}
}
function usable(p,h) {
 return h?.gun.nightOwl && pvpCanAttack(p) && pvpWeaponAllowed(p,h.item) &&
  p.getComponent('minecraft:health')?.currentValue>0 && String(p.getGameMode()).toLowerCase()!=='spectator';
}
function hud(p,h,s,message) {
 const t=system.currentTick, a=arrows[s.index];
 const dur=h.item.getComponent('minecraft:durability');
 let status=message;
 if (!status && s.draw) {
  const delta=t-s.draw.start-h.gun.chargeTicks;
  status=delta<0 ? '§e拉弓 '+Math.floor(100*(1+delta/h.gun.chargeTicks))+'%' : delta<7 ? '§b完美释放' : '§f满弓';
 }
 if (!status) status='§7潜行+左键 切箭';
 const wear=dur?'\n§d耐久 §f'+(dur.maxDurability-dur.damage)+'/'+dur.maxDurability:'';
 showAmmoActionBar(p,'§5'+h.gun.name+'§r\n'+a.name+' §7消耗 '+a.cost+wear+'\n'+status+'§r');
 s.nextHud=t+(s.draw?3:message?15:10);
}
function cancel(p,s) {
 s.draw=undefined;
 s.nextHud=0;
 GunVisuals.reset(p);
}
function inContext(p,shot) {
 return p.isValid && states.get(p.id)===shot.state && p.dimension.id===shot.dim.id &&
  pvpCanAttack(p) && pvpMatch(p)===shot.match && p.getComponent('minecraft:health')?.currentValue>0 &&
  String(p.getGameMode()).toLowerCase()!=='spectator';
}
function hostile(p,e) {
 return e.typeId==='minecraft:player' || e.typeId==='apoc:pvp_bot' || e.typeId.startsWith('apoc:infected_') ||
  e.hasTag('daily_dungeon_enemy') || e.hasTag('weekly:boss') || e.matches({families:['monster']}) || e.target?.id===p.id;
}
function clearScan(s) {
 if (!s?.markers) return;
 for (const entity of s.markers) try { if (entity.isValid) entity.remove(); } catch {}
 s.markers=undefined;
}
function scan(p,shot,loc) {
 // The visor's native pulse and through-wall skulls expire after 1.5 and 5 seconds.
 // Replace the last scan so rapid shots cannot accumulate marker entities.
 clearScan(shot.state);
 const markers=shot.state.markers=[];
 const contacts=shot.dim.getEntities({location:loc,maxDistance:12,closest:20}).filter(e=>{
  try { return e.id!==p.id && !isProtectedTeammate(p,e) && e.getComponent('minecraft:health')?.currentValue>0 &&
   !['spectator','creative'].includes(String(e.getGameMode?.()).toLowerCase()) && hostile(p,e); }
  catch {return false;}
 }).slice(0,6);
 function mark(type,at){
  try { markers.push(shot.dim.spawnEntity('xp_backrooms:'+type,at)); }
  catch { effect(p,'endrod',at); }
 }
 try { p.playSound('xp_backrooms:visor.scan'); } catch {}
 mark('spectral_visor_pulse',loc);
 if(!contacts.length)return;
 try { p.playSound('xp_backrooms:visor.mob_detect'); } catch {}
 for(const e of contacts){
  const at=e.location;
  mark('marker_dot',{x:at.x,y:at.y+.5,z:at.z});
 }
}
function impact(p,shot,target,loc) {
 const {handler,gun,dim,a,damage}=shot;
 const boosted=a.id==='emp' ? damage*machineDamageMultiplier(target) : damage;
 if (target && !isProtectedTeammate(p,target)) {
  const result=handler.handleHit(null,p,target,{...gun,stats:{...gun.stats,damage:boosted}},loc);
  if (result===true && target.isValid && a.id==='frost') {
   const freeze=target.typeId.startsWith('apoc:infected_') && !target.hasTag('weekly:boss') &&
    !target.hasComponent('minecraft:boss') && !target.hasTag('apoc_extraction_boss');
   target.addEffect('slowness',freeze?35:50,{amplifier:freeze?6:1,showParticles:false});
   effect(dim,'test_gun:baizhan_hit_frost',loc);
  }
 }
 if (a.id==='scout') scan(p,shot,loc);
 if (a.id==='emp') effect(dim,'electric_spark_particle',loc);
 if (a.id!=='blast') return;
 effect(dim,'large_explosion',loc);
 try { dim.playSound('random.explode',loc,{volume:.6,pitch:1.3}); } catch {}
 // Visual explosion only. Direct hits are not counted a second time.
 const splash={...gun,disableHeadshot:true,disableCritical:true,stats:{...gun.stats,damage:damage*.55}};
 for (const e of dim.getEntities({location:loc,maxDistance:3.5,closest:12})) {
  if (e.id===target?.id || e.id===p.id || !e.isValid || !e.getComponent('minecraft:health') || isProtectedTeammate(p,e)) continue;
  if (!clipSegment(dim,loc,e.getHeadLocation()).blocked) handler.handleHit(null,p,e,splash,loc);
 }
}
function flight(p,shot,draw) {
 const {dim,gun,perfect}=shot;
 let pos=p.getHeadLocation(), left=gun.stats.maxRange;
 const velocity=point({x:0,y:0,z:0},p.getViewDirection(),2.8+draw*3.2);
 // Only live arrows schedule work. One swept segment per tick prevents tunneling.
 function step() {
  try {
   if (!inContext(p,shot)) return;
   const dir=unit(velocity), size=Math.min(left,Math.hypot(velocity.x,velocity.y,velocity.z));
   const wall=clipSegment(dim,pos,point(pos,dir,size));
   if (wall.reason==='unavailable') return;
   let stop=wall.blocked ? distance(pos,wall.location) : size;
   let target;
   if (stop>0) for (const hit of dim.getEntitiesFromRay(pos,dir,{maxDistance:Math.ceil(stop),ignoreBlockCollision:true})) {
    const e=hit.entity;
    if (!(hit.distance>=0 && hit.distance<=stop) || !e?.isValid || e.id===p.id ||
        ['minecraft:item','minecraft:xp_orb','test_gun:nano_hive_display'].includes(e.typeId)) continue;
    target=e; stop=hit.distance;
   }
   pos=point(pos,dir,stop);
   effect(dim,perfect?'endrod':'basic_smoke_particle',pos);
   if(!target && wall.blocked && wall.blockCell && (p.hasTag('sapi_manor_raider')||p.hasTag('pvp:active'))){
    recordImpact(p,wall.blockCell,{damage:shot.damage,damageDropOff:0},0);
   }
   if (target || wall.blocked) return impact(p,shot,target,pos);
   left-=size;
   velocity.y-=.055;
   if (left>.001) system.run(step);
  } catch(error) { if (p.isValid) console.warn('[NightOwl] flight ended: '+error); }
 }
 step();
}

export const NightOwl={
 clear(id) { clearScan(states.get(id)); states.delete(id); },
 drawing(p) { return !!states.get(p?.id)?.draw; },
 left(p,h) {
  if (!usable(p,h)) return;
  const s=state(p), t=system.currentTick;
  if (s.draw || t-s.lastLeft<3) return;
  s.lastLeft=t;
  if (!p.isSneaking) return GunVisuals.inspect(p,h.gun,1);
  GunVisuals.cancelInspect(p);
  s.index=(s.index+1)%arrows.length;
  cue(p,'bolt_move');
  hud(p,h,s);
 },
 begin(p,h) {
  if (!usable(p,h)) return;
  const s=state(p), t=system.currentTick;
  if (s.draw) return;
  GunVisuals.cancelInspect(p);
  s.draw={slot:p.selectedSlotIndex,start:t,dim:p.dimension,match:pvpMatch(p),state:s};
  GunVisuals.charge(p,h.gun,h.gun.chargeTicks,255);
  cue(p,'pull');
  hud(p,h,s);
 },
 release(p,h,handler,itemId) {
  const s=states.get(p.id), shot=s?.draw;
  if (!shot) return;
  s.draw=undefined; // StopUse and ReleaseUse can both arrive for one draw.
  const t=system.currentTick, elapsed=t-shot.start;
  if (!h?.gun.nightOwl || (itemId && itemId!==h.gun.id) || shot.slot!==p.selectedSlotIndex ||
      elapsed>=240 || !inContext(p,shot) || !pvpWeaponAllowed(p,h.item)) return cancel(p,s);
  const {gun,item}=h, a=arrows[s.index], dur=item.getComponent('minecraft:durability');
  if (!dur || dur.damage>=dur.maxDurability) return cancel(p,s);
  // Preflight prevents the shared inventory helper from spending a partial stack.
  if (countAmmoInInventory(p,gun.ammoTypeId)<a.cost || consumeAmmoFromInventory(p,gun.ammoTypeId,a.cost)!==a.cost) {
   cancel(p,s); cue(p,'bolt_collapse');
   return hud(p,h,s,'§c箭矢不足');
  }
  if (!isCreativePlayer(p)) {
   const broken=dur.damage+1>=dur.maxDurability;
   if (!broken) dur.damage++;
   p.getComponent('minecraft:equippable').setEquipment(EquipmentSlot.Mainhand,broken?undefined:item);
   if (broken) try {p.playSound('random.break');} catch {}
  }
  const draw=Math.min(1,elapsed/gun.chargeTicks);
  const perfect=elapsed>=gun.chargeTicks && elapsed<gun.chargeTicks+7;
  const damage=(28+(gun.stats.damage-28)*draw)*(perfect?1.3:1);
  GunVisuals.fire(p,gun);
  try { p.dimension.playSound(gun.shootSound,p.location); } catch {}
  if (perfect) try { p.playSound('note.bell',{volume:.45,pitch:1.7}); } catch {}
  flight(p,{...shot,gun,handler,a,damage,perfect},draw);
  hud(p,h,s,perfect?'§b完美释放':'');
 },
 tick(p,h,changed) {
  if (!h?.gun.nightOwl) {
   const s=states.get(p.id);
   if (s?.draw) cancel(p,s);
   return;
  }
  const s=state(p), t=system.currentTick;
  if (changed && !s.draw) cue(p,'draw');
  if (s.draw && (s.draw.slot!==p.selectedSlotIndex || t-s.draw.start>=240 || !inContext(p,s.draw))) cancel(p,s);
  if (changed || t>=s.nextHud || s.draw && t-s.draw.start===h.gun.chargeTicks) hud(p,h,s);
 }
};
