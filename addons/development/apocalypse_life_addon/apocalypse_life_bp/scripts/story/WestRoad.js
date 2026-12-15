import { world, system } from "@minecraft/server";

const center={x:2225,y:23,z:2027}, tag="hope_101_escape";
const spots=[[2220,22,2029],[2224,22,2030],[2228,23,2028]];
const active=new Map();
let waveNeeded=false, nextWave=0;
export function roadside(p,range=36){
 if(p.dimension.id!=="minecraft:overworld")return false;
 const a=p.location;
 return (a.x-center.x)**2+(a.z-center.z)**2+(a.y-center.y)**2<=range**2;
}
function remove(e){try{if(e.isValid)e.remove();}catch{}}
function source(d){
 const p=d?.damagingEntity;
 if(p?.typeId==="minecraft:player")return p;
 try{return d?.damagingProjectile?.getComponent("minecraft:projectile")?.owner;}catch{}
}
export function initRoad(eligible,credit){
 // A saved or unloaded encounter must never count as a victory.
 world.afterEvents.entityLoad?.subscribe(({entity:e})=>{
  if(e.typeId==="apoc:infected_basic" && e.hasTag(tag) && !active.has(e.id))remove(e);
 });
 world.afterEvents.entityHurt.subscribe(({hurtEntity:e,damageSource:d})=>{
  if(!active.size)return;
  const row=active.get(e.id);if(!row)return;
  const p=source(d);
  if(p?.isValid && p.typeId==="minecraft:player" && roadside(p) && eligible(p))
   row.hits.set(p.id,{p,at:system.currentTick});
 });
 world.afterEvents.entityDie.subscribe(({deadEntity:e,damageSource:d})=>{
  if(!active.size)return;
  const row=active.get(e.id);if(!row)return;
  active.delete(e.id);
  const killer=source(d);
  if(killer?.isValid && killer.typeId==="minecraft:player" && roadside(killer))
   row.hits.set(killer.id,{p:killer,at:system.currentTick});
  // Scripted finishing damage may have no attacking entity. In that case
  // require a player hit in this same tick. No credit on ambient deaths.
  else if(killer || !Array.from(row.hits.values()).some(hit=>hit.at===system.currentTick))return;
  for(const {p,at} of row.hits.values()){
   if(system.currentTick-at<=200 && p.isValid && roadside(p) && eligible(p))credit(p);
  }
 });
}
export function refreshRoad(dim,needed){
 if(!needed && !waveNeeded && !active.size)return;
 waveNeeded=!!needed;
 for(const [id,{entity}] of active){
  if(!needed || !entity.isValid || !roadside(entity,42)){active.delete(id);remove(entity);}
 }
 if(!needed)return;
 // Renew only while the local encounter is active. Mob pack expires it on its own.
 system.sendScriptEvent?.("hope:west_road","active");
 if(active.size || system.currentTick<nextWave)return;
 nextWave=system.currentTick+120;
 for(const [x,y,z] of spots.slice(0,needed)){
  try{
   const pos={x,y,z};
   if(!dim.getBlock(pos)?.isAir || !dim.getBlock({x,y:y+1,z})?.isAir)continue;
   const entity=dim.spawnEntity("apoc:infected_basic",{x:x+.5,y:y+.05,z:z+.5});
   entity.addTag(tag);entity.addTag("daily_event_entity");entity.addTag("daily_allow_safe_zone");
   entity.nameTag="§c逃逸感染者 §7· 101-073";
   active.set(entity.id,{entity,hits:new Map()});
  }catch{} // Next local visit retries unloaded road cells.
 }
}
