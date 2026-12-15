import { world, system } from "@minecraft/server";

// Indexed by runtime ID, not by spawn position. A mob may cross a cell boundary
// or change dimensions during play. Only the live position is used for range.
const combatTypes=new Set(["apoc:infected_spitter","apoc:raider_rifleman","apoc:shelter_guard"]);
const specialTypes=new Set(["apoc:infected_shrieker","apoc:infected_charger","apoc:infected_hunter",
 "apoc:infected_tyrant","apoc:infected_broodmother"]);
const bossTypes=new Set(["mutant_drowned","mutant_zombie","mutant_skeleton","mutant_lobber",
 "mutant_enderman","mutant_iron_golem","siren_head","fog_man","goatman"].map(name=>"apoc_boss:"+name));
const groups={combat:new Map(),special:new Map(),infected:new Map(),boss:new Map()};
const seeded=new Set(), retrying=new Set();
const initialQueries=[{families:["apoc_hostile"]},{type:"apoc:shelter_guard"},{families:["apoc_boss"]}];
let fallback=false;
let frame=-1,roster,positions;
const cell=n=>Math.floor(n/48);
const key=(dim,x,z)=>dim+":"+x+":"+z;

// One player snapshot shared across AI, building, spawn and zone checks on
// this tick only. No references survive an online roster change.
export function tickPlayers(){
 if(frame!==system.currentTick){
  roster=world.getAllPlayers();
  frame=system.currentTick;
  positions=undefined;
 }
 return roster;
}

export function playerCandidates(dimensionId,location){
 const players=tickPlayers();
 if(!positions){
  positions=new Map();
  for(const player of players){
   try{
    const pos=player.location,dim=player.dimension.id,row={player,pos};
    // Insert players into their nine neighboring cells once. Each actor then
    // reads one bucket and checks the exact 3D radius, even at negative X/Z.
    const x=cell(pos.x),z=cell(pos.z);
    for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
     const k=key(dim,i,j);
     if(!positions.has(k))positions.set(k,[]);
     positions.get(k).push(row);
    }
   }catch{}
  }
 }
 return positions.get(key(dimensionId,cell(location.x),cell(location.z)));
}

const activity = new Map();
function insert(name, entity) {
 const group = groups[name], empty = group.size === 0;
 group.set(entity.id, entity);
 if (empty) activity.get(name)?.();
}
function track(entity){
 try{
  const type=entity.typeId;
  if(combatTypes.has(type))insert("combat",entity);
  if(specialTypes.has(type))insert("special",entity);
  if(type.startsWith("apoc:infected_"))insert("infected",entity);
  if(bossTypes.has(type))insert("boss",entity);
 }catch{}
}

// Align to the global clock so existing 8/20/200-tick mechanics still run
// even if an actor wakes its controller on an odd tick.
export function whileActors(names, period, callback) {
 let timer;
 const needed = () => fallback || names.some(name => groups[name].size);
 function update() {
  try { if (needed()) callback(); }
  finally {
   if (!needed()) {
    system.clearRun(timer);
    timer = undefined;
   }
  }
 }
 function wake() {
  if (timer !== undefined || !needed()) return;
  const phase = system.currentTick % period;
  if (!phase) {
   timer = system.runInterval(update, period);
   return;
  }
  timer = system.runTimeout(() => {
   timer = undefined;
   if (!needed()) return;
   timer = system.runInterval(update, period);
   update();
  }, period - phase);
 }
 for (const name of names) activity.set(name, wake);
 wake();
}

function seed(dimension){
 if(!dimension||seeded.has(dimension.id)||retrying.has(dimension.id))return;
 try{
  for(const query of initialQueries)for(const entity of dimension.getEntities(query))track(entity);
  seeded.add(dimension.id);
 }catch(error){
  console.warn("[Apocalypse] Retry entity index initialization: "+error);
  retrying.add(dimension.id);
  system.runTimeout(()=>{retrying.delete(dimension.id);seed(dimension);},100);
 }
}
function joined({player}){
 frame=-1;
 try{seed(player.dimension);}catch{}
}
export function installActorIndex(){
 const events=world.afterEvents;
 try{
  events.entityLoad.subscribe(({entity})=>track(entity));
  events.entitySpawn.subscribe(({entity})=>track(entity));
  events.playerSpawn.subscribe(joined);
  events.playerDimensionChange.subscribe(joined);
 }catch(error){
  fallback=true;
  console.warn("[Apocalypse] Falling back to dimension queries: "+error);
 }
 events.playerLeave?.subscribe(()=>{frame=-1;});
 const lists=Object.values(groups);
 events.entityRemove?.subscribe(({removedEntityId:id})=>{
  for(const group of lists){
   const old=group.get(id);
   if(old&&!live(old))group.delete(id);
  }
 });
 system.run(()=>{for(const player of tickPlayers())try{seed(player.dimension);}catch{}});
}
function live(entity){
 try{return entity.isValid();}catch{return false;}
}

let fallbackFrame=-1;
function refreshFallback(){
 if(fallbackFrame===system.currentTick)return;
 fallbackFrame=system.currentTick;
 seeded.clear();
 for(const player of tickPlayers())seed(player.dimension);
}

export function forActive(groupName,exclude,handle,perViewer=false){
 if(fallback)refreshFallback();
 const group=groups[groupName];
 if(!group.size||!tickPlayers().length)return;
 // Take the current IDs only: a handler may summon more of the same type.
 const size=group.size;
 let visited=0;
 for(const [id,entity] of group){
  if(visited++>=size)break;
  if(!live(entity)){group.delete(id);continue;}
  let position,dim;
  try{position=entity.location;dim=entity.dimension.id;}catch{continue;}
  const candidates=playerCandidates(dim,position);
  if(!candidates)continue;
  for(const {player,pos} of candidates){
   const dx=pos.x-position.x,dy=pos.y-position.y,dz=pos.z-position.z;
   if(dx*dx+dy*dy+dz*dz>48*48||exclude?.(player))continue;
   handle(entity,player);
   if(!perViewer)break;
  }
 }
}
