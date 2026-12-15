import { drawBaizhanTracer } from './baizhanFeedback.js';
import { ButtonState, InputButton, ItemStack, system, world } from '@minecraft/server';
import { consumeAmmoFromInventory, countAmmoInInventory } from './utils/inventoryUtils.js';
import { pvpCanAttack, isPvpParticipant } from './utils/pvpRules.js';
import { isProtectedTeammate } from './utils/teamRules.js';
import { bulletBlockFilter, resolveBlockRaycastHit } from './utils/raycastUtils.js';
import { DamageHandler } from './damageHandler.js';
import { GrenadeEngine } from './grenadeEngine.js';

const zu = { item:'test_gun:zu23', name:'ZU-23-2', ammo:'test_gun:ammo_belt_100', sound:'test_gun.zu23_fire' };
const howitzer = { item:'test_gun:m777', name:'M777', ammo:'test_gun:ammo_40mm', sound:'test_gun.m777_fire' };
const mounts = new Map([zu,howitzer].map(spec => [spec.item+'_mount',spec]));
const shell = {id:'test_gun:m79',stats:{heRadius:5,heSplashDamage:180,armorPenetration:0.20}};
const roundsKey='tg:field_rounds', readyKey='tg:field_ready', ownerKey='tg:field_owner';
const sessions = new Map();
let activeTick;

function inReach(player,location) {
 const p=player.location;
 return Math.hypot(p.x-location.x,p.y-location.y,p.z-location.z)<=7;
}

// Overworld footprints reserved by the dungeon, PvP, weekly and Backrooms packs.
const reservedGround = [
 [5904,6831,976,3439], [6240,6463,6240,6527],
 [5920,6079,3552,3711], [6176,6303,3552,3679],
 [25001,32499,25001,32499], [-131072,-24962,-131071,-24962]
];
const activityTags = ['daily_in_dungeon','weekly:admission','weekly:participant','pvp:admission','pvp:participant',
 'extract:admission','apoc_extraction_active','apoc_backrooms:in_backrooms'];

function onReservedGround(pos,margin) {
 const x=Math.floor(pos.x), z=Math.floor(pos.z);
 return reservedGround.some(([left,right,front,back]) =>
  x+margin>=left && x-margin<=right && z+margin>=front && z-margin<=back);
}

// The SAPI item-use component checks placement permissions before dispatch.
system.afterEvents.scriptEventReceive.subscribe(({id,sourceEntity:player,message})=>{
 if (id!=='tg:place_field_gun' || player?.typeId!=='minecraft:player') return;
 const [item,x,y,z]=message.split(' ');
 const spec=mounts.get(item+'_mount');
 const pos={x:Number(x)+0.5,y:Number(y)+1,z:Number(z)+0.5};
 if (!spec || ![x,y,z].every(v=>Number.isInteger(Number(v))) || !inReach(player,pos)) return;
 if (player.dimension.id!=='minecraft:overworld' || activityTags.some(tag=>player.hasTag(tag)) ||
     onReservedGround(player.location,0) || onReservedGround(pos,1)) {
  return player.sendMessage('炮台只能在主世界普通区域架设。');
 }
 if (!pvpCanAttack(player)) return;
 const bag=player.getComponent('inventory').container, slot=player.selectedSlotIndex, held=bag.getItem(slot);
 if (held?.typeId!==item || held.amount!==1) return;
 const dim=player.dimension;
 for (let dx=-1;dx<=1;dx++) for (let dz=-1;dz<=1;dz++) {
  const base=dim.getBlock({x:pos.x+dx,y:pos.y-1,z:pos.z+dz});
  if (!base || !base.above()?.isAir || !base.above(2)?.isAir ||
      !dim.getBlockFromRay({x:pos.x+dx,y:pos.y+0.1,z:pos.z+dz},{x:0,y:-1,z:0},
       {maxDistance:1,includePassableBlocks:false,includeLiquidBlocks:false})) return player.sendMessage('需要一块 3×3 的平地，上方留两格净空。');
 }
 if (dim.getEntities({families:['tg_field_gun'],location:pos,maxDistance:3}).length) return player.sendMessage('此处已有炮架。');
 const gun=dim.spawnEntity(item+'_mount',pos);
 try {
  gun.setRotation({x:0,y:player.getRotation().y});
  gun.setDynamicProperty(ownerKey,player.id);
  gun.setDynamicProperty(roundsKey,held.getDynamicProperty(roundsKey) ?? 0);
  gun.setDynamicProperty(readyKey,held.getDynamicProperty(readyKey) ?? 0);
  bag.setItem(slot,undefined);
 } catch (err) { gun.remove(); throw err; }
 player.sendMessage('已放置。交互入座，主人可在空座时潜行交互收回。');
},{namespaces:['tg']});

function pack(player,gun,spec) {
 const admin=player.hasTag('admin') || player.commandPermissionLevel>=2 || player.playerPermissionLevel>=2 || player.isOp?.()===true;
 if (!admin) {
  if (!pvpCanAttack(player) || isPvpParticipant(player)) return;
  if (gun.getDynamicProperty(ownerKey)!==player.id) return player.sendMessage('只有放置者或管理员可以收回这门炮。');
  if (gun.getComponent('rideable').getRiders().length) return player.sendMessage('请等炮手离座后再收回。');
 }
 const bag=player.getComponent('inventory').container;
 const slot=bag.firstEmptySlot();
 if (slot===undefined || slot<0) return player.sendMessage('背包需要一个空格才能收回。');
 const item=new ItemStack(spec.item,1);
 item.setDynamicProperty(roundsKey,gun.getDynamicProperty(roundsKey) ?? 0);
 item.setDynamicProperty(readyKey,gun.getDynamicProperty(readyKey) ?? 0);
 bag.setItem(slot,item);
 try { gun.remove(); } catch (err) { bag.setItem(slot,undefined);throw err; }
 player.sendMessage('已收回 '+spec.name+'。');
}

function hud(player,gun,spec,status='跳跃开火 · 潜行离座') {
 const remaining=spec===howitzer ? (gun.getDynamicProperty(readyKey) ?? 0)-world.getAbsoluteTime() : 0;
 const ammo=spec===zu ? (gun.getDynamicProperty(roundsKey) ?? 0)+'/30' :
  remaining>0 ? '装填中 '+Math.ceil(remaining/20)+' 秒' : '就绪 · 每炮 3 枚榴弹';
 player.onScreenDisplay.setActionBar('§6['+spec.name+'] §e弹药:§f'+ammo+' §7'+status);
}

function allowedTarget(player,entity) {
 return entity.typeId!=='minecraft:player' && !mounts.has(entity.typeId) &&
  entity.getComponent('health') && !isProtectedTeammate(player,entity);
}

function fireZu(player,gun,now,rounds) {
 if (!rounds) {
  if (consumeAmmoFromInventory(player,zu.ammo,1)!==1) {
   return '需要机枪弹链';
  }
  gun.setDynamicProperty(roundsKey,30);
  gun.setDynamicProperty(readyKey,now+80);
  return '装填中';
 }
 gun.setDynamicProperty(roundsKey,rounds-1);
 gun.setDynamicProperty(readyKey,now+3);
 const dim=gun.dimension, eye=player.getHeadLocation(), dir=player.getViewDirection();
 const point=d=>({x:eye.x+dir.x*d,y:eye.y+dir.y*d,z:eye.z+dir.z*d});
 const block=dim.getBlockFromRay(eye,dir,{...bulletBlockFilter,maxDistance:64,includePassableBlocks:false,includeLiquidBlocks:false});
 const surface=resolveBlockRaycastHit(block,dir)?.surface;
 let stop=surface ? Math.hypot(surface.x-eye.x,surface.y-eye.y,surface.z-eye.z) : 64;
 let target;
 if (stop>0) for (const hit of dim.getEntitiesFromRay(eye,dir,{maxDistance:stop,ignoreBlockCollision:true})) {
  if (hit.entity.id!==gun.id && hit.entity.id!==player.id && hit.distance<stop) {target=hit.entity;stop=hit.distance;}
 }
 const end=point(stop);
 if (target || surface) {
  const applyImpact=(entity,base)=>{
   const damage=DamageHandler.calculateArmorReduction(base,DamageHandler.estimateArmorPoints(entity),0.20);
   entity.applyDamage(damage,{cause:'override',damagingEntity:player});
  };
  // Combine both portions so the direct target receives them even during hurt immunity.
  if (target && allowedTarget(player,target)) applyImpact(target,30+12);
  for (const entity of dim.getEntities({location:end,maxDistance:2})) {
   if (entity.id!==target?.id && allowedTarget(player,entity)) applyImpact(entity,12);
  }
 }
 const muzzle=point(Math.min(1,stop));
 const side=rounds%2===0 ? 0.18 : -0.18;
 muzzle.x+=dir.z*side;muzzle.z-=dir.x*side;
 dim.playSound(zu.sound,muzzle);
 dim.spawnParticle('test_gun:muzzle_flash_heavy',muzzle);
 drawBaizhanTracer(dim,muzzle,end,'normal');
 if (surface && !target) dim.spawnParticle('test_gun:bullet_hit_spark',point(Math.max(0,stop-0.03)));
}

function fireShell(player,gun,now) {
 const dim=gun.dimension, dir=player.getViewDirection();
 if (countAmmoInInventory(player,howitzer.ammo)<3 || consumeAmmoFromInventory(player,howitzer.ammo,3)!==3) return '需要 3 枚 40mm 榴弹';
 const eye=player.getHeadLocation();
 const point=d=>({x:eye.x+dir.x*d,y:eye.y+dir.y*d,z:eye.z+dir.z*d});
 gun.setDynamicProperty(readyKey,now+120);
 const shooterId=player.id, mountId=gun.id;
 // One scheduled segment at a time, stopping at the first occupied cell or living target.
 function fly(step){
  const owner=world.getEntity(shooterId);
  if (!owner?.isValid || owner.dimension.id!==dim.id || !pvpCanAttack(owner) || isPvpParticipant(owner)) return;
  const offset=step*64/6, start=point(offset), length=64/6;
  const wall=dim.getBlockFromRay(start,dir,{maxDistance:length,includePassableBlocks:false,includeLiquidBlocks:false});
  const surface=resolveBlockRaycastHit(wall,dir)?.surface;
  let stop=surface?Math.min(length,Math.hypot(surface.x-start.x,surface.y-start.y,surface.z-start.z)):length;
  let contact=false;
  if(stop>0)for(const hit of dim.getEntitiesFromRay(start,dir,{maxDistance:stop,ignoreBlockCollision:true})){
   const e=hit.entity;
   if(e.id===shooterId || e.id===mountId || hit.distance>stop || !allowedTarget(owner,e))continue;
   stop=hit.distance;contact=true;
  }
  const loc=point(offset+stop);
  drawBaizhanTracer(dim,step?start:point(Math.min(1,stop)),loc,'splash');
  if(contact || wall || step===5){
   // Existing PvE splash handles the contact target once, preserving friendly-fire rules.
   GrenadeEngine.explode(dim,loc,shooterId,shell,null,null,{owner,pveOnly:true},contact?undefined:wall?.block?.location);
  }else system.runTimeout(()=>fly(step+1),5);
 }
 system.runTimeout(()=>fly(0),5);
 dim.playSound(howitzer.sound,gun.location);
 dim.spawnParticle('test_gun:muzzle_flash_heavy',point(1));
 dim.spawnParticle('minecraft:basic_smoke_particle',point(1));
 return '已发射';
}

function operate(session) {
 const {player,gun,spec}=session;
 if (!pvpCanAttack(player) || isPvpParticipant(player)) {session.held=false;return;}
 const now=world.getAbsoluteTime();
 const remaining=(gun.getDynamicProperty(readyKey) ?? 0)-now;
 if (remaining>0) { session.nextShot=system.currentTick+remaining; return; }
 const status=spec===zu ? fireZu(player,gun,now,gun.getDynamicProperty(roundsKey) ?? 0) : fireShell(player,gun,now);
 const cooldown=(gun.getDynamicProperty(readyKey) ?? now)-now;
 session.nextShot=system.currentTick+cooldown;
 if (cooldown<=0) session.held=false;
 hud(player,gun,spec,status);
}

function sit(player,gun,spec) {
 sessions.set(player.id,{player,gun,spec,held:false,nextShot:0,baseYaw:gun.getRotation().y});
 hud(player,gun,spec);
 if (activeTick!==undefined) return;
 activeTick=system.runInterval(()=>{
  for (const [id,session] of sessions) {
   const {player,gun,spec}=session;
   try {
    if (!player.isValid || !gun.isValid || player.getComponent('riding')?.entityRidingOn?.id!==gun.id) {
     sessions.delete(id);
     if (player.isValid) player.onScreenDisplay.setActionBar('');
     continue;
    }
    if (system.currentTick%2===0) {
     const rot=player.getRotation();
     const yaw=Math.round(((rot.y-session.baseYaw+540)%360)-180), pitch=Math.round(rot.x);
     if (session.yaw!==yaw) {gun.setProperty('test_gun:yaw',yaw);session.yaw=yaw;}
     if (session.pitch!==pitch) {gun.setProperty('test_gun:pitch',pitch);session.pitch=pitch;}
    }
    if (session.held && system.currentTick>=session.nextShot) {
     operate(session);
    } else if (system.currentTick%20===0) hud(player,gun,spec);
   } catch (err) { sessions.delete(id);console.warn('[Field guns]',err); }
  }
  if (!sessions.size) {system.clearRun(activeTick);activeTick=undefined;}
 },1);
}

world.beforeEvents.playerInteractWithEntity.subscribe(ev=>{
 const spec=mounts.get(ev.target.typeId);
 if (!spec) return;
 const {player,target:gun}=ev, retrieve=player.isSneaking;
 ev.cancel=true;
 if (ev.isFirstEvent===false) return;
 system.run(()=>{
  if (!player.isValid || !gun.isValid || gun.dimension.id!==player.dimension.id || !inReach(player,gun.location)) return;
  if (retrieve) return pack(player,gun,spec);
  if (!pvpCanAttack(player) || isPvpParticipant(player)) return;
  const mount=gun.getComponent('rideable');
  if (mount.getRiders().length || player.getComponent('riding')?.entityRidingOn) return;
  if (mount.addRider(player)) sit(player,gun,spec);
 });
});

world.afterEvents.playerButtonInput.subscribe(({player,button,newButtonState})=>{
 if (button!==InputButton.Jump && button!==InputButton.Sneak) return;
 if (newButtonState!==ButtonState.Pressed) {
  if (button===InputButton.Jump && sessions.has(player.id)) sessions.get(player.id).held=false;
  return;
 }
 const gun=player.getComponent('riding')?.entityRidingOn, spec=mounts.get(gun?.typeId);
 if (!spec) return;
 if (button===InputButton.Sneak) {gun.getComponent('rideable').ejectRider(player);return;}
 if (!sessions.has(player.id)) sit(player,gun,spec);
 const session=sessions.get(player.id);
 session.held=spec===zu;
 operate(session);
});
