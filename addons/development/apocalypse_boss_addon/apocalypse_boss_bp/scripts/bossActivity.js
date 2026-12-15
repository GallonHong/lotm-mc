import { system,world } from '@minecraft/server';
import { isCombatExcluded } from './downedTarget.js';
import { isWeeklyBoss,weeklyRoom,isLiveEntity } from './weeklyRaid.js';

const SKILL_TYPES=new Set(['mutant_drowned','mutant_zombie','mutant_skeleton','mutant_lobber',
 'mutant_enderman','mutant_iron_golem','siren_head'].map(name=>'apoc_boss:'+name));

// Ordinary and raid bosses have the same cadence. Use one loaded-entity
// registry and one online snapshot; do not activate other rooms or spectators
// from a different dimension. Skill-specific target checks remain authoritative.
export function installBossActivity(raidTypes,onRegular,onRaid,onForget){
 const active=new Map(),seeded=new Set(),retry=new Set();
 let runId;
 function remove(id){
  if(!active.delete(id))return;
  onForget(id);
  if(!active.size&&runId!==undefined){system.clearRun(runId);runId=undefined;}
 }
 function track(entity){
  try{
   const type=entity.typeId;
   if(!raidTypes.has(type)&&!SKILL_TYPES.has(type))return;
   active.set(entity.id,entity);
   if(runId===undefined)runId=system.runInterval(tick,10);
  }catch{}
 }
 function tick(){
  // Group viewers once even when nearby players share multiple bosses.
  const viewers=new Map();
  for(const p of world.getAllPlayers()){
   try{
    if(!p.isValid()||isCombatExcluded(p))continue;
    const weekly=p.hasTag('weekly:participant');
    const room=weekly?weeklyRoom(p):null;
    if(weekly&&!room)continue;
    const key=p.dimension.id+'|'+(room||'');
    if(!viewers.has(key))viewers.set(key,[]);
    viewers.get(key).push({p,pos:p.location});
   }catch{}
  }
  const rooms=new Set();
  for(const [id,entity] of active){
   if(!isLiveEntity(entity)){remove(id);continue;}
   try{
    const raid=raidTypes.has(entity.typeId);
    const weekly=raid&&isWeeklyBoss(entity),room=weekly?weeklyRoom(entity):null;
    if(weekly&&!room)continue;
    const key=entity.dimension.id+'|'+(room||'');
    const group=viewers.get(key);
    if(!group||weekly&&rooms.has(key))continue;
    const a=entity.location,limit=raid?72*72:48*48;
    const near=group.find(({pos:b})=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2<=limit);
    if(!near)continue;
    if(weekly)rooms.add(key);
    if(raid)onRaid(entity,near.p,weekly ? group : undefined);else onRegular(entity);
   }catch(error){
    if(!isLiveEntity(entity))remove(id);
    else if(system.currentTick%100===0)console.warn('[Boss activity] '+error);
   }
  }
 }
 function seed(dim){
  if(!dim||seeded.has(dim.id)||retry.has(dim.id))return;
  try{
   for(const e of dim.getEntities({families:['apoc_boss']}))track(e);
   seeded.add(dim.id);
  }catch{
   retry.add(dim.id);
   system.runTimeout(()=>{retry.delete(dim.id);seed(dim);},100);
  }
 }
 function join({player}){try{seed(player.dimension);}catch{}}
 world.afterEvents.entitySpawn.subscribe(({entity})=>track(entity));
 world.afterEvents.entityLoad.subscribe(({entity})=>track(entity));
 world.afterEvents.entityRemove.subscribe(({removedEntityId:id})=>remove(id));
 world.afterEvents.playerSpawn.subscribe(join);
 world.afterEvents.playerDimensionChange.subscribe(join);
 system.run(()=>{for(const player of world.getAllPlayers())join({player});});
}
