import {system,world} from "@minecraft/server";
import {forPlayersOnLoad} from "../runtime/online.js";
import {ManualControlSession} from "../drones/ManualControlSession.js";
import {canPlayerAct,canDamage,locked} from "../pvp/PvpLifePolicy.js";
import {loadVehicleMagazine,traceVehicleShot,traceVehicleSegment,resolveVehicleShot} from "./ArmoredVehicles.js";
import {FuelManager} from "./FuelManager.js";
import {specialUpgrades} from "./VehicleConstants.js";

class PilotControl extends ManualControlSession {
 static key="ab_ve:ka52_pilot";
 static itemId="ab_ve:ka52_control";
 static categories=[];
}

const weapons=[
 {label:"30mm 机炮",ammo:"test_gun:ammo_40mm",capacity:12,interval:12,reload:80},
 {label:"S-8 火箭弹",ammo:"test_gun:ammo_rocket",capacity:8,interval:8,reload:80},
 {label:"旋风导弹",ammo:"test_gun:ammo_rocket",capacity:2,interval:24,reload:100}
];
const pilots=new Map();
const storage="ab_ve:ka_loadout";

function authorised(s) {
 return s?.vehicle.isValid && s.player.isValid && !locked(s.player) && canPlayerAct(s.player) &&
  s.player.getComponent("riding")?.entityRidingOn?.id===s.vehicle.id &&
  s.vehicle.getComponent("rideable").getRiders()[0]?.id===s.player.id;
}
function giveControl(s) {
 try {s.session=PilotControl.begin(s.player);}
 catch(error){s.player.sendMessage(String(error.message));}
}
export function releasePilot(state) {
 const s=state.pilot;
 if (s && pilots.get(s.id)===s) {
  pilots.delete(s.id);
  if(s.player.isValid) PilotControl.recover(s.player);
 }
 state.pilot=undefined;
}
function status(s) {
 const w=weapons[s.mode],mag=s.loadout[s.mode];
 const now=world.getAbsoluteTime();
 const phase=mag.loading>now?"装填":mag.ready>now?"发射":"就绪";
 return "机载"+phase+" · "+w.label+" 弹药:"+mag.rounds+"/"+w.capacity+
  (mag.loading>now?" · 装填中":s.notice || "");
}
export function pilotHud(player) {
 const s=pilots.get(player.id);
 return s ? " §7| §e"+status(s) : "";
}

function flaring(target) {
 return target?.typeId==="ab_ve:ka52" && target.getProperty("ab_ve:flares_active");
}

function deployFlares(vehicle,player) {
 if (vehicle.getComponent("rideable").getRiders()[1]?.id!==player.id || locked(player) || !canPlayerAct(player)) return;
 const now=world.getAbsoluteTime();
 const remaining=(vehicle.getDynamicProperty("ab_ve:flares_ready") ?? 0)-now;
 const hud=player.onScreenDisplay;
 if (remaining>0) return hud.setActionBar("干扰弹冷却 "+Math.ceil(remaining/20)+" 秒");
 const fuel=FuelManager.getFuel(vehicle);
 if (fuel<5) return hud.setActionBar("干扰弹需要 5% 燃油");
 vehicle.triggerEvent("ab_ve:flares_start");
 FuelManager.setFuel(vehicle,fuel-5);
 vehicle.setDynamicProperty("ab_ve:flares_ready",now+160);
 hud.setActionBar("干扰弹已释放 · 剩余燃油 "+Math.floor(fuel-5)+"%");
 const {x,y,z}=vehicle.location;
 const yaw=vehicle.getRotation().y*Math.PI/180;
 for (const side of [-1,1]) {
  for (const offset of [1.6,2.3,3]) {
   const pos={x:x+side*offset*Math.cos(yaw)+offset*Math.sin(yaw),y:y+2-offset*0.3,z:z+side*offset*Math.sin(yaw)-offset*Math.cos(yaw)};
   vehicle.dimension.spawnParticle("minecraft:basic_flame_particle",pos);
   vehicle.dimension.spawnParticle("minecraft:basic_smoke_particle",pos);
  }
 }
}

function launch(s,riders,aim,upgrade) {
 const guided=s.mode===2, target=guided?aim.hit:null;
 const view=s.player.getViewDirection(),side=guided?0:(s.loadout[1].rounds%2?0.8:-0.8);
 let pos={x:aim.muzzle.x+side*view.z,y:aim.muzzle.y,z:aim.muzzle.z-side*view.x};
 const end=aim.alongRay(aim.end),dim=s.vehicle.dimension;
 // A blocked launch rail falls back to the clipped muzzle on the camera ray.
 if(!dim.getBlock(pos)?.isAir) pos=aim.muzzle;
 dim.playSound("test_gun.rpg_shoot",pos,{volume:2});
 dim.spawnParticle("test_gun:muzzle_flash_heavy",pos);
 let remaining=64;
 const damage=guided?upgrade.missileDamage:upgrade.rocketDamage;
 const step=()=>{
  if(!s.vehicle.isValid || !s.player.isValid || s.vehicle.dimension.id!==dim.id ||
     s.player.dimension.id!==dim.id || locked(s.player) || !canPlayerAct(s.player)) return;
  if(target && (!target.isValid || target.dimension.id!==dim.id || !canDamage(s.player,target) || flaring(target))) return;
  const dest=target?target.getHeadLocation():end;
  const dx=dest.x-pos.x,dy=dest.y-pos.y,dz=dest.z-pos.z;
  const distance=Math.hypot(dx,dy,dz);
  const dir=distance>0.001?{x:dx/distance,y:dy/distance,z:dz/distance}:view;
  const travel=Math.min(6,remaining,Math.max(.1,distance+.08));
  const segment=traceVehicleSegment(s.vehicle,s.player,riders,pos,dir,travel);
  dim.spawnParticle("test_gun:he_tracer",pos);
  if(segment.cover || segment.nearest){
   resolveVehicleShot(s.vehicle,s.player,riders,segment,{damage,penetration:upgrade.penetration,explosive:true,radius:guided?2.5:4.2});
   return;
  }
  pos=segment.alongRay(travel);
  remaining-=travel;
  if(remaining>.1 && distance>travel) system.runTimeout(step,2);
 };
 step();
}

function fire(s) {
 const now=world.getAbsoluteTime(),w=weapons[s.mode],mag=s.loadout[s.mode];
 if(now<mag.ready || now<mag.loading) return;
 const riders=s.vehicle.getComponent("rideable").getRiders();
 let shot;
 if(s.mode===2){
  shot=traceVehicleShot(s.vehicle,s.player,riders,s.player.getRotation().x);
  if(!shot.direct || flaring(shot.hit)){s.notice=" · 请瞄准有效目标";return;}
 }
 if(!mag.rounds){
  mag.rounds=loadVehicleMagazine(s.player,w.capacity,w.ammo);
  if(!mag.rounds){s.firing=false;s.notice=s.mode===0?" · 需要40mm榴弹":" · 需要火箭弹";return;}
  mag.loading=now+w.reload;
 }else{
  shot??=traceVehicleShot(s.vehicle,s.player,riders,s.player.getRotation().x);
  mag.rounds--;
  mag.ready=now+w.interval;
 }
 s.vehicle.setDynamicProperty(storage,JSON.stringify(s.loadout));
 s.notice="";
 if(mag.loading>now)return;
 const upgrade=specialUpgrades["ab_ve:ka52"][s.vehicle.getProperty("ab_ve:special")??0];
 if(s.mode===0)resolveVehicleShot(s.vehicle,s.player,riders,shot,{damage:upgrade.cannonDamage,
  penetration:upgrade.penetration,explosive:true,sound:"ab_ve.btr4e.cannon",volume:2,flash:"test_gun:muzzle_flash_heavy"});
 else launch(s,riders,shot,upgrade);
}

export function tickPilot(vehicle,player,state) {
 if(state.pilot?.id!==player.id || pilots.get(player.id)!==state.pilot || !state.pilot){
  releasePilot(state);
  const saved=vehicle.getDynamicProperty(storage);
  const s={id:player.id,vehicle,player,mode:0,firing:false,notice:"",loadout:saved?JSON.parse(saved):weapons.map(()=>({rounds:0,ready:0,loading:0}))};
  state.pilot=s;pilots.set(player.id,s);giveControl(s);
 }
 const s=state.pilot;
 if(s.firing){
  if(authorised(s) && PilotControl.held(player,s.session)) fire(s);
  else s.firing=false;
 }
}
function selectWeapon(s,mode){
 s.mode=mode;s.firing=false;s.notice="";s.player.onScreenDisplay.setActionBar(status(s));
}
export function pilotMenu(player){
 const s=pilots.get(player.id);
 if(!authorised(s))return;
 if(!s.session)giveControl(s);
 return s;
}
export function cyclePilotWeapon(player){
 const s=pilotMenu(player);
 if(s)selectWeapon(s,(s.mode+1)%weapons.length);
}
world.afterEvents.playerSwingStart?.subscribe(({player,heldItemStack,swingSource})=>{
 if (!heldItemStack && ["Attack","Mine","None"].includes(swingSource)) {
  const aircraft=player.getComponent("riding")?.entityRidingOn;
  if (aircraft?.typeId==="ab_ve:ka52") deployFlares(aircraft,player);
  return;
 }
 const s=pilots.get(player.id);
 if(heldItemStack?.typeId!==PilotControl.itemId || !["Attack","Mine","None"].includes(swingSource) ||
    !authorised(s) || !PilotControl.held(player,s.session))return;
 selectWeapon(s,(s.mode+1)%weapons.length);
});
function start({source,itemStack}){
 if(itemStack.typeId!==PilotControl.itemId)return;
 const s=pilots.get(source.id);
 if(s?.pressed || !authorised(s) || !PilotControl.held(source,s.session))return;
 s.pressed=true;
 s.firing=s.mode!==2;
 fire(s);
}
world.afterEvents.itemStartUse.subscribe(start);
world.afterEvents.itemUse.subscribe(start);
function stop({source}){const s=pilots.get(source.id);if(s){s.firing=false;s.pressed=false;}}
world.afterEvents.itemStopUse.subscribe(stop);
world.afterEvents.itemReleaseUse.subscribe(stop);
world.afterEvents.playerHotbarSelectedSlotChange?.subscribe(({player})=>stop({source:player}));
world.afterEvents.playerLeave.subscribe(({playerId})=>pilots.delete(playerId));
world.afterEvents.playerSpawn.subscribe(({player})=>{pilots.delete(player.id);PilotControl.recover(player);});
forPlayersOnLoad(player=>PilotControl.recover(player));
