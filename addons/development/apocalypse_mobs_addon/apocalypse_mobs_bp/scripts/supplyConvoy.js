import { world,system } from "@minecraft/server";
import { ZoneRegistry } from "./zones.js";
import { isPvpArea,isPvpExcluded } from "./pvpIsolation.js";
import { isWeeklyArea,isWeeklyExcluded } from "./weeklyIsolation.js";
import { PATROL, equipConvoyGuard } from "./imperialPatrol.js";
import { deployPatrolArmor, resumePatrolArmor } from "./patrolArmor.js";

const crateType="daily:imperial_supply", marker="apoc_convoy";
const key="apoc:convoy_cooldowns_v1", active=new Map(), owners=new Map(), attempts=new Map();
const xy=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const slots=[[0,-3],[3,3],[-3,-3],[3,-3],[-3,3],[0,3],[2,0],[-2,0],[-2,2],[2,-2],[2,2],[-2,-2]];
const forbidden=(d,p)=>isPvpArea(d.id,p,40)||isWeeklyArea(d.id,p);
const area=(d,p)=>ZoneRegistry.resolve(d.id,p);
let cooldowns,lastAttempt=-1;
function live(e){
 try{return !!e && (typeof e.isValid==="function"?e.isValid():e.isValid===true);}catch{return false;}
}
function cooldown(name,ms){
 if(!cooldowns){
  try{cooldowns=new Map(JSON.parse(world.getDynamicProperty(key)||"[]"));}catch{cooldowns=new Map();}
 }
 const now=Date.now();
 if(ms){
  cooldowns.set(name,now+ms);
  for(const [n,end] of cooldowns)if(end<=now)cooldowns.delete(n);
  try{world.setDynamicProperty(key,JSON.stringify([...cooldowns]));}catch{}
 }
 return (cooldowns.get(name)||0)>now;
}
export function convoyExcludes(dimensionId,p){
 if(!active.size || dimensionId!=="minecraft:overworld")return false;
 for(const c of active.values())if(!c.unlocked && xy(c.center,p)<=1600)return true;
 return false;
}
// Personal exploration time is independent of the normal hostile population.
// Only the director advances it (once per eligible player every four seconds).
const journeys=new Map(), progressKey="apoc:convoy_journey_v1";
export function forgetConvoyPlayer(id){journeys.delete(id);}
function saveJourney(player,row){
 try{player.setDynamicProperty(progressKey,row.left);}catch{}
 row.saveAt=system.currentTick+600;
}
function due(player,now){
 let row=journeys.get(player.id);
 if(!row){
  let left;
  try{left=player.getDynamicProperty(progressKey);}catch{}
  if(!Number.isFinite(left)||left<0||left>3600)left=1200+80*Math.floor(Math.random()*31);
  row={left,last:now,saveAt:now+600};
  journeys.set(player.id,row);
 }
 const delta=now-row.last;
 row.last=now;
 const previous=row.left;
 if(delta>0 && delta<=80)row.left=Math.max(0,row.left-delta);
 if((previous>0&&!row.left)||(row.left>0&&now>=row.saveAt))saveJourney(player,row);
 return !row.left;
}
function notice(c,p){
 if(c.unlocked || c.informed.has(p.id))return;
 if(p.hasTag?.("daily_in_dungeon")||p.hasTag?.("apoc:downed")||String(p.getGameMode?.()).toLowerCase()==="spectator")return;
 const dist=xy(c.center,p.location)+(p.location.y-c.center.y)**2;
 if(dist>96**2 || area(p.dimension,p.location).name!==c.zone)return;
 c.informed.add(p.id);
 journeys.delete(p.id);
 try{p.setDynamicProperty(progressKey,undefined);}catch{}
 const t=c.center;
 try{p.sendMessage("§6【商队情报】§f"+c.zone+"附近发现帝国运输队，正在押送高价值军需物资。\n§7位置 §f"+Math.floor(t.x)+" "+Math.floor(t.y)+" "+Math.floor(t.z)+" §7· 距离约 §e"+Math.round(Math.sqrt(dist))+" 格");}catch{}
}
function nearSite(p){
 for(const c of active.values())if(xy(c.center,p)<4096)return true;
 return false;
}
function site(d,player,zone,find){
 let fallback;
 for(let n=0;n<4;n++){
  const pos=find(d,player.location,28,42,2);
  if(!pos||Math.abs(pos.y-player.location.y)>8||nearSite(pos)||forbidden(d,pos))continue;
  const here=area(d,pos);
  if(here.name!==zone.name || here.level!==zone.level)continue;
  let floor;
  try{floor=d.getTopmostBlock({x:Math.floor(pos.x),z:Math.floor(pos.z)});}catch{continue;}
  if(!floor || floor.location.y!==pos.y-1)continue;
  if(/concrete|asphalt|pavement|stonebrick|stone_brick|gravel|andesite|road|blackstone/.test(floor.typeId))return pos;
  fallback=pos;
 }
 return fallback;
}
function remove(e){try{if(live(e))e.remove();}catch{}}
function release(c){
 active.delete(c.zone);
 for(const [id,part] of c.parts){
  owners.delete(id);
  remove(part.entity);
 }
 c.parts.clear();
}
function track(c,e,kind,home){
 const part={kind,home,entity:e};
 c.parts.set(e.id,part);
 owners.set(e.id,c);
 e.addTag(marker);
 if(kind==="box")c.box=part;
 else if(kind==="vehicle")c.vehicle=part;
}
function refresh(c){
 const vehicle=c.parts.has(c.carId);
 const guards=c.parts.size-1-Number(vehicle);
 if(!vehicle && !guards && !c.unlocked){
  cooldown(c.zone,(20+Math.floor(Math.random()*11))*60000);
  c.unlocked=true;
  c.expires=system.currentTick+3600;
 }
 const box=c.box.entity;
 if(!live(box))return;
 box.nameTag=c.unlocked?"§6帝国军需箱\n§a已解锁 · 靠近开启":
  "§6帝国军需箱\n§f守卫 "+guards+"/"+c.size+(vehicle?"   §c装甲车存活":"   §7装甲车已毁")+"\n§c尚未解锁";
 if(c.unlocked){
  box.setProperty("daily:unsealed",true);
  box.addTag("apoc_convoy_open");
 }
}
export function convoyDeath(dead){
 const c=owners.get(dead.id);
 if(!c || !c.parts.has(dead.id))return;
 const part=c.parts.get(dead.id);
 owners.delete(dead.id);c.parts.delete(dead.id);
 if(part.kind==="box"){release(c);return;}
 refresh(c);
}
export function convoyLoaded(e){
 if(e.typeId!==PATROL && e.typeId!==crateType && e.typeId!=="daily:school_btr4e")return;
 if(!e.hasTag(marker))return;
 const c=owners.get(e.id),part=c?.parts.get(e.id);
 if(!part){remove(e);return;}
 part.entity=e;part.missing=undefined;
 if(part.kind==="vehicle")resumePatrolArmor(e);
 if(part.kind==="box")refresh(c);
}
// Reuse the director clock and its player snapshot. No scans of loaded entities here.
export function maintainConvoys(snapshot){
 if(!active.size)return;
 const players=snapshot();
 const now=system.currentTick;
 for(const c of active.values()){
  try{
   let nearest=Infinity;
   for(const p of players)if(live(p)&&p.dimension.id==="minecraft:overworld"&&!isPvpExcluded(p)&&!isWeeklyExcluded(p)&&!p.hasTag?.("daily_in_dungeon")){
    nearest=Math.min(nearest,xy(c.center,p.location)+(p.location.y-c.center.y)**2);
    try{notice(c,p);}catch{}
   }
   if(nearest<=96**2)c.seen=now;
   if(now-c.seen>=1200 || now>=c.expires){release(c);continue;}
   if(nearest>96**2)continue;
   if(c.unlocked && !live(c.box.entity)){release(c);continue;}
   if(now >= (c.checkZone||0) && area(c.dim,c.center).type==="safe"){release(c);continue;}
   if(now >= (c.checkZone||0))c.checkZone=now+100;
   for(const part of c.parts.values()){
    const e=part.entity;
    if(!live(e)){
     // A despawn cannot count as a kill. Allow a chunk to reload before retiring a broken site.
     if(nearest<40**2){
      part.missing??=now;
      if(now-part.missing>=400){release(c);break;}
     }
     continue;
    }
    part.missing=undefined;
    if(part.kind!=="guard")continue;
    const p=e.location,limit=nearest<=24**2 ? 24 : 12;
    if(xy(c.center,p)>limit*limit||Math.abs(p.y-c.center.y)>9||e.dimension.id!==c.dim.id){
     e.tryTeleport(part.home,{dimension:c.dim,checkForBlocks:true});
    }
   }
  }catch{release(c);}
 }
}
export function tryConvoy(player,zone,find,stand){
 const d=player.dimension,level=zone.level,name=zone.name,now=system.currentTick;
 const size=level===3?4:level===4?6:7;
 if(!name || !(level>=3&&level<=6) || d.id!=="minecraft:overworld" ||
    !["outlaw","severe"].includes(zone.type) || player.hasTag?.("apoc:downed") ||
    player.hasTag?.("apoc:downed_pending") || forbidden(d,player.location))return false;
 if(active.has(name) || cooldown(name))return false;
 // A failed site stays due. Bound site probes to one area per director pass.
 if(!due(player,now) || active.size>=6 || lastAttempt===now || now<(attempts.get(name)||0))return false;
 attempts.set(name,now+160);
 lastAttempt=now;
 let c;
 try{
  const center=site(d,player,zone,find);
  if(!center || d.getPlayers({location:center,maxDistance:16}).length)return false;
  // Check only a due convoy's landing site. An occupied site stays due.
  if(d.getEntities({location:center,maxDistance:16,families:["infected"],closest:1}).length)return false;
  const positions=[];
  for(const [dx,dz] of slots){
   const x=Math.floor(center.x)+dx,z=Math.floor(center.z)+dz;
   for(const dy of [0,-1,1]){
    const y=center.y+dy-1;
    const spot=stand(d,x,y,z,d.getBlock({x,y,z}),true);
    if(!spot || forbidden(d,spot))continue;
    const here=area(d,spot);if(here.name!==name || here.level!==level)continue;
    positions.push(spot);break;
   }
   if(positions.length===size)break;
  }
  if(positions.length!==size)return false;
  c={dim:d,zone:name,size,center,informed:new Set(),parts:new Map(),seen:now,expires:Infinity,unlocked:false};
  const box=d.spawnEntity(crateType,center);
  track(c,box,"box");box.addTag("apoc_convoy_lv"+level);
  const car=deployPatrolArmor(box);
  if(!car)throw Error("no vehicle space");
  track(c,car,"vehicle");c.carId=car.id;
  if(area(d,car.location).name!==name)throw Error("region boundary");
  for(let i=0;i<size;i++){
   const e=d.spawnEntity(PATROL,positions[i]);
   track(c,e,"guard",positions[i]);
   equipConvoyGuard(e,i);
  }
  refresh(c);active.set(name,c);
  try{notice(c,player);}catch{}
  return true;
 }catch{
  if(c)release(c);
  return false;
 }
}
