import { MolangVariableMap, ButtonState, InputButton, InputPermissionCategory, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { forPlayersOnLoad } from "../runtime/online.js";
import { FuelManager } from "./FuelManager.js";
import { specialUpgrades } from "./VehicleConstants.js";
import { canDamage, canPlayerAct, locked } from "../pvp/PvpLifePolicy.js";

export const armorVehicles = {
 "ab_ve:tigr_m": { capacity: 4, magazine: 50, bulletFactor: 0.20, sound:"ab_ve.tigr.kord" },
 "ab_ve:btr4e": { capacity: 6, magazine: 75, bulletFactor: 0.10, sound:"ab_ve.btr4e.pkm" }
};
const menus = new Set();
const ammoKey = "ab_ve:rounds";
const ammoItem = "test_gun:ammo_belt_100";
const shotCoverOptions = {
 maxDistance:64, includeLiquidBlocks:false, includePassableBlocks:false,
 excludeTypes:["minecraft:short_grass","minecraft:tall_grass","minecraft:fern","minecraft:large_fern","minecraft:short_dry_grass","minecraft:tall_dry_grass"]
};
const wrap = degrees => ((degrees + 540) % 360) - 180;

function stopped(vehicle) {
 const v = vehicle.getVelocity();
 return Math.hypot(v.x, v.z) < 0.08;
}

function seatHolder(vehicle, role, riders) {
 const id = vehicle.getDynamicProperty("ab_ve:" + role);
 return riders.find(rider => rider.id === id);
}

function nearby(player, vehicle) {
 if (!player.isValid || !vehicle.isValid || player.dimension.id !== vehicle.dimension.id) return false;
 const a = player.location, b = vehicle.location;
 return Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z) <= 7;
}

const seating = new Set();
const jumpTaps = new Set();
const cannon = {
 magazine:12, ammo:"test_gun:ammo_40mm", rounds:"ab_ve:cannon_rounds", ready:"ab_ve:cannon_ready",
 intervalTicks:12, label:"30mm 机炮", missing:"需要40mm榴弹", sound:"ab_ve.btr4e.cannon", flash:"test_gun:muzzle_flash_heavy"
};
const machineGun = {ammo:ammoItem, rounds:ammoKey, ready:"ab_ve:ready_tick", label:"机枪", missing:"需要机枪弹链箱", flash:"test_gun:muzzle_flash_circle"};

function restoreDismount(player) {
 if (!player.getDynamicProperty("ab_ve:restore_dismount")) return;
 player.inputPermissions.setPermissionCategory(InputPermissionCategory.Dismount,true);
 player.setDynamicProperty("ab_ve:restore_dismount",undefined);
}

function layoutFor(driver, gunner, artillery) {
 const base = driver ? (gunner ? "crew" : "driver") : (gunner ? "gunner" : "passengers");
 return artillery ? base+"_cannon" : base;
}

async function tryAddRider(vehicle, rider, attempts = 3) {
 for (let i = 0; i < attempts; i++) {
  if (!vehicle.isValid || !nearby(rider, vehicle)) return false;
  if (rider.getComponent("riding")?.entityRidingOn?.id === vehicle.id) return true;
  const seats=vehicle.getComponent("rideable");
  if (seats?.addRider(rider)){
   await system.waitTicks(1);
   if(vehicle.isValid && rider.isValid && (!seats.getRiders || vehicle.getComponent("rideable").getRiders().some(r=>r.id===rider.id)))return true;
  }
  if (i + 1 < attempts) await system.waitTicks(1);
 }
 return false;
}

function applySeatState(vehicle, rider, driver, gunner, artillery) {
 if (rider === gunner || rider === artillery) {
  const weapon = rider === artillery ? cannon : machineGun;
  const capacity = weapon.magazine ?? armorVehicles[vehicle.typeId].magazine;
  rider.onScreenDisplay?.setActionBar(ammoHud(weapon.label, vehicle.getDynamicProperty(weapon.rounds) ?? 0, capacity));
 }
 if (rider === driver) vehicle.setDynamicProperty("ab_ve:driver", rider.id);
 if (rider === gunner) vehicle.setDynamicProperty("ab_ve:gunner", rider.id);
 if (rider === artillery) vehicle.setDynamicProperty("ab_ve:artillery", rider.id);
 restoreDismount(rider);
 jumpTaps.delete(rider.id);
}

// Bedrock fills seats in order. Install the occupied front seats first, then board the crew in that order.
async function arrangeSeats(vehicle, driver, gunner, passengers, artillery) {
 if (seating.has(vehicle.id)) return false;
 const id = vehicle.id;
 seating.add(id);
 try {
  const layout = layoutFor(driver, gunner, artillery);
  const currentLayout = vehicle.getDynamicProperty("ab_ve:layout");
  const sameFront = currentLayout === layout &&
   vehicle.getDynamicProperty("ab_ve:driver") === driver?.id &&
   vehicle.getDynamicProperty("ab_ve:gunner") === gunner?.id &&
   vehicle.getDynamicProperty("ab_ve:artillery") === artillery?.id;

  if (sameFront) {
   for (const rider of passengers.filter(Boolean)) {
    if (!await tryAddRider(vehicle, rider)) return false;
    applySeatState(vehicle, rider, driver, gunner, artillery);
   }
   return true;
  }

  const mount = vehicle.getComponent("rideable");
  // Existing occupants stay seated when the new layout appends a free seat.
  const desired=[driver,gunner,artillery,...passengers].filter(Boolean);
  const previous=mount.getRiders?.()??[];
  const append=previous.length>0 && previous.length<desired.length &&
   previous.every((r,i)=>r.id===desired[i].id);
  if(!append)mount.ejectRiders();
  vehicle.getComponent("movement").setCurrentValue(0);
  vehicle.triggerEvent("ab_ve:layout_" + layout);
  await system.waitTicks(2);
  if (!vehicle.isValid) return false;

  if(append){
   const kept=vehicle.getComponent("rideable").getRiders();
   if(!kept.every((r,i)=>r.id===desired[i].id)){
    vehicle.getComponent("rideable").ejectRiders();
    await system.waitTicks(2);
   }
  }
  for (const role of ["driver", "gunner", "artillery"]) vehicle.setDynamicProperty("ab_ve:" + role, undefined);
  let actualDriver, actualGunner, actualArtillery;
  let failedFront = false;
  for (const rider of [driver, gunner, artillery, ...passengers].filter(Boolean)) {
   if (!await tryAddRider(vehicle, rider)) {
    // A missing front rider would shift every following rider into the wrong seat.
    if (rider === driver || rider === gunner || rider === artillery) {
     failedFront = true;
     break;
    }
    continue;
   }
   if (rider === driver) actualDriver = rider;
   if (rider === gunner) actualGunner = rider;
   if (rider === artillery) actualArtillery = rider;
   applySeatState(vehicle, rider, driver, gunner, artillery);
  }
  const actualLayout = layoutFor(actualDriver, actualGunner, actualArtillery);
  if (actualLayout !== layout && vehicle.isValid) {
   vehicle.triggerEvent("ab_ve:layout_" + actualLayout);
  }
  if (vehicle.isValid) vehicle.setDynamicProperty("ab_ve:layout", actualLayout);
  const seated=vehicle.getComponent("rideable")?.getRiders?.();
  return !failedFront && (!seated || desired.every(r=>seated.some(q=>q.id===r.id)));
 } finally { seating.delete(id); }
}

async function selectSeat(player, vehicle) {
 if (menus.has(player.id) || !nearby(player, vehicle) || locked(player, true)) return;
 menus.add(player.id);
 try {
  const mount = vehicle.getComponent("rideable");
  const riders = mount.getRiders();
  const form = new ActionFormData().title("装甲车座位");
  const hasCannon = vehicle.typeId === "ab_ve:btr4e";
  const roles = hasCannon ? ["driver","gunner","artillery","passenger"] : ["driver","gunner","passenger"];
  if (riders.some(r => r.id === player.id)) roles.push("exit");
  const labels = {driver:"驾驶位",gunner:"机枪手位",artillery:"30mm 机炮位",passenger:"乘员位",exit:"下车"};
  for (const role of roles) {
   const occupant = role !== "exit" && role !== "passenger" && seatHolder(vehicle,role,riders);
   form.button(occupant ? labels[role]+" · "+occupant.name : labels[role]);
  }
  const answer = await form.show(player);
  if (answer.canceled || !nearby(player, vehicle)) return;
  const role = roles[answer.selection];
  if (role === "exit") {
   if (player.getComponent("riding")?.entityRidingOn?.id === vehicle.id) {
    vehicle.getComponent("rideable").ejectRider(player);
    player.onScreenDisplay.setActionBar("");
   }
   return;
  }
  if (!role || locked(player,true) || !canPlayerAct(player)) return;
  if (seating.has(vehicle.id)) return player.sendMessage("座位调整中，请稍后再试。");
  if (!stopped(vehicle)) return player.sendMessage("车辆停稳后才能选座。");
  const current = vehicle.getComponent("rideable").getRiders();
  let driver = seatHolder(vehicle,"driver",current);
  let gunner = seatHolder(vehicle,"gunner",current);
  let artillery = hasCannon && seatHolder(vehicle,"artillery",current);
  const holder = {driver,gunner,artillery}[role];
  if (holder && holder.id !== player.id) return player.sendMessage("这个座位刚被占用。");
  const passengers = current.filter(r => r.id !== driver?.id && r.id !== gunner?.id && r.id !== artillery?.id && r.id !== player.id);
  if (passengers.length + (role === "passenger" ? 1 : 0) > armorVehicles[vehicle.typeId].capacity - (hasCannon ? 3 : 2)) return player.sendMessage("普通乘员位已满。");
  if (role === "artillery") artillery = player;
  else if (artillery?.id === player.id) artillery = undefined;
  if (role === "driver") driver = player;
  else if (driver?.id === player.id) driver = undefined;
  if (role === "gunner") gunner = player;
  else if (gunner?.id === player.id) gunner = undefined;
  if (role === "passenger") passengers.push(player);
  if (!await arrangeSeats(vehicle,driver,gunner,passengers,artillery)) return player.sendMessage("登车未完成，请重新选座。");
  if (role === "driver" || role === "passenger") player.onScreenDisplay.setActionBar("");
  player.sendMessage((role === "gunner" || role === "artillery") ? labels[role]+"就位。转动视角瞄准，按住跳跃开火，空仓装填约4秒。按潜行或从座位菜单下车。" : role === "driver" ? "驾驶就位。转动视角转向，使用前进／后退控制车速。" : "乘员就位。");
 } finally { menus.delete(player.id); }
}

export function installArmoredSeats() {
 world.beforeEvents.entityHurt?.subscribe(event => {
  const target = event.hurtEntity;
  if (target.typeId !== "minecraft:player" || event.damageSource.cause !== "projectile") return;
  const hull = target.getComponent("riding")?.entityRidingOn;
  const armor = hull && armorVehicles[hull.typeId];
  const projectile = event.damageSource.damagingProjectile?.typeId ?? "";
  if (armor && !/rocket|grenade|missile|bomb/.test(projectile)) event.damage *= armor.bulletFactor;
 }, { allowedDamageCauses: ["projectile"], entityFilter: {type:"minecraft:player"} });
 world.afterEvents.playerButtonInput.subscribe(({player,button,newButtonState}) => {
  if (newButtonState !== ButtonState.Pressed || (button !== InputButton.Jump && button !== InputButton.Sneak)) return;
  const vehicle = player.getComponent("riding")?.entityRidingOn;
  if (!vehicle || !armorVehicles[vehicle.typeId]) return;
  if (button === InputButton.Sneak) {
   vehicle.getComponent("rideable").ejectRider(player);
   player.onScreenDisplay.setActionBar("");
  } else if (["gunner","artillery"].some(role => vehicle.getDynamicProperty("ab_ve:"+role) === player.id)) {
   jumpTaps.add(player.id);
  }
 });
 world.afterEvents.playerLeave.subscribe(({playerId}) => jumpTaps.delete(playerId));
 world.afterEvents.playerSpawn.subscribe(({player}) => restoreDismount(player));
 forPlayersOnLoad(restoreDismount);
 world.beforeEvents.playerInteractWithEntity.subscribe(ev => {
  if (!armorVehicles[ev.target.typeId]) return;
  const player = ev.player, vehicle = ev.target;
  ev.cancel = true;
  if (ev.isFirstEvent === false) return;
  system.run(() => {
   if (!nearby(player, vehicle) || locked(player, true)) return;
   if (FuelManager.tryRefuel(vehicle, player)) return;
   selectSeat(player, vehicle).catch(error => console.warn("[装甲车选座]", error));
  });
 });
}

function reload(vehicle, gunner, capacity, weapon) {
 const loaded=loadVehicleMagazine(gunner,capacity,weapon.ammo,weapon !== cannon);
 if (loaded) vehicle.setDynamicProperty(weapon.rounds,loaded);
 return loaded;
}

export function loadVehicleMagazine(gunner,capacity,ammo,belt=false) {
 const bag = gunner.getComponent("inventory").container;
 let loaded = 0;
 for (let i=0; i<bag.size && loaded<capacity; i++) {
  const item = bag.getItem(i);
  if (item?.typeId !== ammo) continue;
  const spent = belt ? 1 : Math.min(item.amount,capacity-loaded);
  if (item.amount === spent) bag.setItem(i,undefined);
  else { item.amount -= spent; bag.setItem(i,item); }
  loaded += belt ? capacity : spent;
 }
 return loaded;
}

function ammoHud(label, rounds, capacity) {
 const ratio = rounds / capacity;
 const color = ratio <= 0.25 ? "§c" : ratio <= 0.5 ? "§e" : "§a";
 return `§6[${label}]§r§e弹药:§r${color}${rounds}§r/§f${capacity}§r`;
}

function operate(vehicle, gunner, riders, spec, weapon, animate) {
 const rotation = gunner.getRotation();
 const yaw = Math.round(wrap(rotation.y-vehicle.getRotation().y));
 const pitch = Math.round(Math.max(-70,Math.min(70,rotation.x)));
 if (animate && vehicle.getProperty("ab_ve:turret_yaw") !== yaw) vehicle.setProperty("ab_ve:turret_yaw",yaw);
 if (animate && vehicle.getProperty("ab_ve:turret_pitch") !== pitch) vehicle.setProperty("ab_ve:turret_pitch",pitch);
 const isCannon = weapon === cannon;
 const capacity = isCannon ? cannon.magazine : spec.magazine;
 const level = vehicle.getProperty("ab_ve:special") ?? 0;
 const upgrade = specialUpgrades[vehicle.typeId][level];
 const damage = isCannon ? upgrade.cannonDamage : upgrade.damage;
 const interval = isCannon ? cannon.intervalTicks : upgrade.intervalTicks;
 const rounds = vehicle.getDynamicProperty(weapon.rounds) ?? 0;
 const ready = vehicle.getDynamicProperty(weapon.ready) ?? 0;
 const now = system.currentTick;
 const label = weapon.label+" Lv."+level;
 const refreshHud = () => {
  if (now % 5 !== 0) return;
  const remaining = ready-now;
  if (rounds > 0 && remaining <= 80 && (remaining > interval || (rounds === capacity && remaining > 0))) {
   const filled = Math.floor((80-remaining)/8);
   gunner.onScreenDisplay.setActionBar(ammoHud(label,rounds,capacity)+" §c[换弹中]§r§e"+"■".repeat(filled)+"§f"+"□".repeat(10-filled)+"§r");
  } else {
   gunner.onScreenDisplay.setActionBar(ammoHud(label,rounds,capacity)+" §7"+(!rounds && remaining > 0 ? weapon.missing : "跳跃开火"));
  }
 };
 const tapped = jumpTaps.delete(gunner.id);
 if ((!tapped && gunner.inputInfo.getButtonState(InputButton.Jump) !== ButtonState.Pressed && !gunner.isJumping) || (ready > now && ready-now <= 80)) return refreshHud();
 if (!rounds) {
  const loaded = reload(vehicle,gunner,capacity,weapon);
  vehicle.setDynamicProperty(weapon.ready,now+(loaded ? 80 : 20));
  gunner.onScreenDisplay.setActionBar(ammoHud(label,loaded,capacity)+(loaded ? " §c[换弹中]§r§f□□□□□□□□□□§r" : " §c[弹夹打空]§r "+weapon.missing));
  return;
 }
 vehicle.setDynamicProperty(weapon.rounds,rounds-1);
 vehicle.setDynamicProperty(weapon.ready,now+interval);
 gunner.onScreenDisplay.setActionBar(ammoHud(label,rounds-1,capacity));
 const shot = traceVehicleShot(vehicle,gunner,riders,pitch);
 resolveVehicleShot(vehicle,gunner,riders,shot,{damage,penetration:upgrade.penetration,explosive:isCannon,
  sound:weapon.sound ?? spec.sound,flash:weapon.flash});
}

export function traceVehicleShot(vehicle,gunner,riders,pitch) {
 const origin = gunner.getHeadLocation();
 const rotation=gunner.getRotation();
 const angle = pitch*Math.PI/180, azimuth=rotation.y*Math.PI/180;
 const direction = {x:-Math.sin(azimuth)*Math.cos(angle), y:-Math.sin(angle), z:Math.cos(azimuth)*Math.cos(angle)};
 return traceVehicleSegment(vehicle,gunner,riders,origin,direction,64);
}

export function traceVehicleSegment(vehicle,gunner,riders,origin,direction,range) {
 const dimension = vehicle.dimension;
 const cover = dimension.getBlockFromRay(origin,direction,{...shotCoverOptions,maxDistance:range});
 let stop = range;
 if (cover) {
  const b = cover.block.location, f = cover.faceLocation;
  stop = Math.min(stop,Math.hypot(b.x+f.x-origin.x,b.y+f.y-origin.y,b.z+f.z-origin.z));
 }
 // The filtered block ray already determines cover for both damage and tracers.
 const hits = stop > 0 ? dimension.getEntitiesFromRay(origin,direction,{maxDistance:stop,ignoreBlockCollision:true}) : [];
 let nearest;
 for (const hit of hits) {
  if (hit.distance < stop && (!nearest || hit.distance < nearest.distance) && hit.entity.id !== vehicle.id && !riders.some(r => r.id === hit.entity.id)) nearest = hit;
 }
 const hit = nearest?.entity;
 const direct = hit && hit.typeId !== "minecraft:player" && hit.getComponent("health") && canDamage(gunner,hit);
 const end = Math.max(0,(nearest?.distance ?? stop)-0.03);
 const start = Math.min(1,end);
 const alongRay = d => ({x:origin.x+direction.x*d,y:origin.y+direction.y*d,z:origin.z+direction.z*d});
 const muzzle = alongRay(start);
 return {dimension,cover,nearest,hit,direct,end,start,alongRay,muzzle};
}

export function resolveVehicleShot(vehicle,gunner,riders,shot,{damage,penetration,explosive:isCannon,sound,volume=1,flash,radius=4.2}) {
 const {dimension,cover,nearest,hit,direct,end,start,alongRay,muzzle}=shot;
 if (direct || (isCannon && (cover || nearest))) {
  const loc = alongRay(end);
  // Apply the vehicle's weekly-room and combat rules before handing targets to Test Guns.
  const center = {...loc,y:loc.y+0.25};
  const targets = isCannon ? dimension.getEntities({location:center,maxDistance:radius}).filter(entity =>
   entity.id !== hit?.id && entity.id !== vehicle.id && entity.typeId !== "minecraft:player" &&
   !riders.some(r => r.id === entity.id) && entity.getComponent("health") && canDamage(gunner,entity)
  ).map(entity => entity.id) : undefined;
  const hull = armorVehicles[hit?.typeId]?.bulletFactor ?? 1;
  vehicle.runCommand("scriptevent tg:vehicle_impact "+JSON.stringify({loc,shooter:gunner.id,targets,
   direct:direct ? hit.id : undefined,damage:damage*(hull+(1-hull)*penetration),penetration:penetration}));
 }
 if (!sound) return;
 dimension.playSound(sound,muzzle,{volume,pitch:1});
 dimension.spawnParticle(flash,muzzle);
 try {
  const tip=alongRay(end),dx=tip.x-muzzle.x,dy=tip.y-muzzle.y,dz=tip.z-muzzle.z;
  const length=Math.hypot(dx,dy,dz);
  if(length>.1){
   const vars=new MolangVariableMap();
   vars.setVector3("variable.tracer_dir",{x:dx/length,y:dy/length,z:dz/length});
   vars.setFloat("variable.half_length",length/2);
   vars.setFloat("variable.half_width",isCannon ? .047:.035);
   vars.setColorRGB("variable.tracer_color",{red:1,green:isCannon ? .66:.94,blue:isCannon ? .1:.74});
   dimension.spawnParticle("test_gun:directional_tracer",alongRay((start+end)/2),vars);
  }
 }catch{}
 if (cover && !nearest) {
  const impact = alongRay(end);
  dimension.spawnParticle("test_gun:bullet_hit_spark",impact);
  dimension.spawnParticle("test_gun:bullet_hit_smoke",impact);
  if (isCannon) dimension.spawnParticle("test_gun:bullet_hit_heavy_flash",impact);
 }
}

export function tickArmored(vehicle, riders) {
 if (seating.has(vehicle.id)) return;
 if (!riders.length) return;
 const driver = seatHolder(vehicle,"driver",riders);
 const gunner = seatHolder(vehicle,"gunner",riders);
 const artillery = vehicle.typeId === "ab_ve:btr4e" && seatHolder(vehicle,"artillery",riders);
 if (vehicle.getDynamicProperty("ab_ve:layout") !== layoutFor(driver,gunner,artillery)) {
  arrangeSeats(vehicle,driver,gunner,riders.filter(r => r.id !== driver?.id && r.id !== gunner?.id && r.id !== artillery?.id),artillery).catch(err => console.warn("[装甲车座位]",err));
  return;
 }
 const canDrive = driver && canPlayerAct(driver) && !locked(driver);
 if (driver && !canDrive) {
  const movement = vehicle.getComponent("movement");
  if (movement.currentValue) movement.setCurrentValue(0);
 }
 if (gunner && canPlayerAct(gunner) && !locked(gunner)) operate(vehicle,gunner,riders,armorVehicles[vehicle.typeId],machineGun,!artillery);
 if (artillery && canPlayerAct(artillery) && !locked(artillery)) operate(vehicle,artillery,riders,armorVehicles[vehicle.typeId],cannon,true);
 return canDrive ? driver : undefined;
}

