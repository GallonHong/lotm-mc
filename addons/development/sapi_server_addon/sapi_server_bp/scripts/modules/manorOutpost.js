import {visible} from "./pvp/botShots.js";
import {ItemStack} from "@minecraft/server";
import {catalog,book} from "./propertyRegistry.js";
import {inside,keyOf} from "./manorRules.js";

const TYPE="sapi:manor_keeper";
const home={x:1683.5,y:23,z:924.5};
const supplies=new Map([
 ["1686,23,912",[["redstone",4],["test_gun:part_mechanical",1],["copper_ingot",3]]],
 ["1677,23,922",[["bread",2],["baked_potato",4],["leather",2]]],
 ["1677,27,914",[["paper",5],["test_gun:part_fabric_rag",4],["book",2]]],
 ["1686,27,919",[["test_gun:part_plastic",2],["gold_ingot",2],["test_gun:part_nylon",2]]],
 ["1686,23,920",[["bread",3],["leather",3],["iron_ingot",2]]],
 ["1677,23,913",[["copper_ingot",5],["coal",6],["iron_ingot",3]]],
 ["1682,27,914",[["test_gun:part_nylon",2],["test_gun:part_plastic",2],["test_gun:part_mechanical",2]]]
]);
export function outpost(){
 const p=catalog.find(p=>p.id==="L04"&&p.outpost);
 if(!p||book(p).owner||book(p).frozen)return;
 const [x,z,X,Z]=p.bounds;
 return {id:p.id,owner:"npc:L04",name:"维克多",label:"渡口哨所",npc:true,estate:true,
  since:0,members:[],boxes:[[x,p.base,z,X,p.base+31,Z]],gate:p.gate};
}
// Scenery containers are never stocked or emptied by script. Only the registered
// coordinates can grant a raid reward, once per run and shared by both players.
export function outpostLoot(s,d,b,save,dropped){
 const k=keyOf(b.location),pool=supplies.get(k);
 if(!pool||b.typeId!=="minecraft:chest")return "请寻找哨所补给箱。";
 if(s.opened.includes(k))return "该补给箱已被搜过。";
 if(s.lesson){
  if(!s.brokeIn)return "先用枪射击门板或木墙，打出缺口。";
  if(s.opened.length)return "已拿到转运单，从动荡之城撤离。";
  // The story document stays in the journal. Never create regular raid drops on a free run.
  s.opened.push(k);
  try{save();}catch(e){s.opened.pop();throw e;}
  return "找到转运单 · 打开动荡之城，携带文件撤离";
 }
 const [id,n]=pool[Math.floor(Math.random()*pool.length)];
 const item=new ItemStack(id.includes(":")?id:"minecraft:"+id,n);
 s.opened.push(k);
 try{save();}catch(e){s.opened.pop();throw e;}
 const {x,y,z}=b.location;
 try{
  if(!d.spawnItem(item,{x:x+.5,y:y+1.1,z:z+.5}))throw Error("drop");
 }catch(e){s.opened.pop();save();throw e;}
 dropped(item);
 return "哨所补给 "+s.opened.length+"/"+supplies.size+" · 已掉落物资 ×"+n;
}
function residents(d){
 return d.getEntities({type:TYPE,location:home,maxDistance:55});
}
export function clearKeeper(s,d){
 if(!s.site.npc)return;
 try{for(const e of residents(d))e.remove();}catch(e){console.warn("[Manor] keeper cleanup "+e);}
}
export function prepareKeeper(s,d){
 clearKeeper(s,d);
 for(const k of supplies.keys()){
  const [x,y,z]=k.split(",").map(Number);
  if(d.getBlock({x,y,z})?.typeId!=="minecraft:chest")throw Error("哨所未安装或补给箱缺失");
 }
 const e=d.spawnEntity(TYPE,home);
 s.keeper=e;
 let held;
 try{held=e.getComponent("minecraft:equippable")?.getEquipment("Mainhand")?.typeId;}catch{}
 if(held!=="test_gun:shotgun"){
  const ok=e.runCommand("replaceitem entity @s slot.weapon.mainhand 0 test_gun:shotgun 1");
  if(!ok?.successCount)throw Error("守卫装备未加载");
 }
 e.nameTag="§6渡口守卫 · 维克多";
}
export function leashKeeper(s){
 if(!s.keeper)return;
 try{
  const e=s.keeper;
  if(!inside(s.site,e.location)||e.location.y<22)e.teleport(home);
 }catch{s.keeper=undefined;} // A defeated keeper stays down.
}

// Use the existing raid heartbeat. No actor search or idle combat timer.
export function defendOutpost(s,raiders,now){
 const e=s.keeper;
 if(!e||now<(s.readyAt??0))return;
 try{
  const origin=e.getHeadLocation(),d=e.dimension;
  let target,range=18;
  for(const p of raiders){
   if(!p.hasTag("sapi_manor_raider")||!inside(s.site,p.location))continue;
   const a=p.location,n=Math.hypot(a.x-origin.x,a.y+1.1-origin.y,a.z-origin.z);
   if(n<range&&visible(e,p)){target=p;range=n;}
  }
  if(!target||range<.01)return;
  const a=target.location,dx=a.x-origin.x,dy=a.y+1.1-origin.y,dz=a.z-origin.z;
  const heading=Math.atan2(-dx,dz)*180/Math.PI;
  e.setRotation({x:-Math.atan2(dy,Math.hypot(dx,dz))*180/Math.PI,y:heading});
  // Resolve the spread as a single damage event. Terrain and bystanders
  // block pellets, and only the selected raid participant can lose health.
  let hits=0;
  for(const [x,y] of [[0,0],[.038,.02],[-.038,.02],[.024,-.03],[-.024,-.03]]){
   const v={x:dx/range+x*dz/range,y:dy/range+y,z:dz/range-x*dx/range};
   let nearest=range+1,first;
   for(const hit of d.getEntitiesFromRay(origin,v,{maxDistance:range+1,ignoreBlockCollision:false})){
    if(hit.entity.id===e.id||!(hit.distance<nearest)||!hit.entity.getComponent("minecraft:health"))continue;
    first=hit.entity;nearest=hit.distance;
   }
   if(first?.id===target.id)hits++;
  }
  s.shells=(s.shells??8)-1;
  s.readyAt=now+(s.lesson?80:s.shells?40:80);
  if(!s.shells)s.shells=8;
  try{d.playSound("test_gun.hx_m1887",origin,{volume:1,pitch:1});}catch{}
  try{d.spawnParticle("minecraft:basic_flame_particle",{x:origin.x+dx/range*.65,y:origin.y-.15,z:origin.z+dz/range*.65});}catch{}
  // These hits are scripted rays, with no native damagingProjectile.
  if(hits)target.applyDamage((s.lesson?1:2)*hits,{cause:"entityAttack",damagingEntity:e});
 }catch(err){
  if(!s.keeperWarning){console.warn("[Manor] 守卫攻击失败 "+err);s.keeperWarning=true;}
 }
}
