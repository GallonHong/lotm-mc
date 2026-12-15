import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = path => readFileSync(new URL(path, import.meta.url),"utf8");
const system = { currentTick: 1, runInterval: () => 1, clearRun() {} };
const context = vm.createContext({
 system, InputButton: {Jump:"Jump"}, ButtonState: {Pressed:"Pressed"},
 canPlayerAct: () => true, canDamage: () => true, locked: () => false
});
vm.runInContext(read("../apocalypse_life_bp/scripts/vehicles/VehicleConstants.js").replace(/^export /gm,""),context);
const module = read("../apocalypse_life_bp/scripts/vehicles/ArmoredVehicles.js");
vm.runInContext(module.replace(/^import .*;$/gm,"").replace(/^export /gm,""),context);
const runtime = vm.runInContext("({ tickArmored, armorVehicles })",context);
for (const [id,spec] of Object.entries(runtime.armorVehicles)) {
 const type = id.split(":")[1];
 const entity = JSON.parse(read("../apocalypse_life_bp/entities/ab_ve/"+type+".json"))["minecraft:entity"];
 assert.equal(entity.description.properties["ab_ve:bullet_factor"].default,spec.bulletFactor);
 assert.equal(entity.components["minecraft:rideable"].seat_count,spec.capacity);
 const values = new Map([["ab_ve:gunner","gunner"],["ab_ve:layout","gunner"]]);
 const bag = [{typeId:"test_gun:ammo_belt_100",amount:32}];
 const container = {size:1,getItem:i=>bag[i],setItem:(i,item)=>{bag[i]=item;}};
 let held = true, hits = 0, damage = 0;
 const target = {id:"target",typeId:"minecraft:zombie",getComponent:()=>true,applyDamage:value=>{hits++; damage=value;}};
 const gunner = {id:"gunner",inputInfo:{getButtonState:()=>held?"Pressed":"Released"},
  getRotation:()=>({x:12,y:90}),getHeadLocation:()=>({x:0,y:2,z:0}),
  getComponent:()=>({container}),onScreenDisplay:{setActionBar(){}}};
 let riders=[gunner];
 const splashCommands=[];
 const neighbor={...target,id:"neighbor"};
 const vehicle = {id:"hull",typeId:id,runCommand:cmd=>{
  assert.ok(cmd.startsWith("scriptevent tg:vehicle_impact "));
  const impact=JSON.parse(cmd.slice(cmd.indexOf("{")));
  assert.equal(impact.penetration,(20+5*(values.get("ab_ve:special") ?? 0))/100);
  if (impact.direct===target.id) target.applyDamage(impact.damage);
  if (impact.targets) splashCommands.push(cmd);
 },getRotation:()=>({x:0,y:30}),
  getProperty:k=>values.get(k),setProperty:(k,v)=>values.set(k,v),
  getDynamicProperty:k=>values.get(k),setDynamicProperty:(k,v)=>values.set(k,v),
  getComponent:()=>({getRiders:()=>riders}),dimension:{
   getEntities:()=>[vehicle,...riders,target,neighbor],
   getBlockFromRay:(_origin,_dir,options)=>{
    assert.ok(options.excludeTypes.includes("minecraft:tall_grass") && options.excludeTypes.includes("minecraft:short_grass"));
    assert.ok(!options.excludeTypes.includes("minecraft:grass_block"));
   },
   getEntitiesFromRay:(_origin,_dir,options)=>options.ignoreBlockCollision
    ? [{entity:gunner,distance:0},{entity:vehicle,distance:0},{entity:target,distance:5}] : [],
   playSound(){},spawnParticle(){}}};
 system.currentTick=1;runtime.tickArmored(vehicle,riders);
 assert.equal(values.get("ab_ve:rounds"),spec.magazine);
 assert.equal(bag[0].amount,31);
 assert.equal(values.get("ab_ve:turret_yaw"),60);
 system.currentTick=80;runtime.tickArmored(vehicle,riders); assert.equal(hits,0);
 system.currentTick=81;runtime.tickArmored(vehicle,riders); assert.equal(hits,1);
 system.currentTick=82;runtime.tickArmored(vehicle,riders); assert.equal(hits,1);
 held=false;system.currentTick=85;runtime.tickArmored(vehicle,riders); assert.equal(hits,1);
 held=true;riders=[];system.currentTick=90;runtime.tickArmored(vehicle,riders);assert.equal(hits,1);
 assert.equal(values.get("ab_ve:rounds"),spec.magazine-1);
 riders=[gunner];
 const fast = type === "tigr_m";
 const interval = fast ? 2 : 4;
 for (const [level,expected] of (fast ? [8,9,10,11] : [16,18,20,22]).entries()) {
  values.set("ab_ve:special",level);
  system.currentTick=100+level*10;
  const start=hits;
  runtime.tickArmored(vehicle,riders);
  assert.equal(damage,expected);
  assert.equal(hits,start+1);
  system.currentTick+=interval-1;
  runtime.tickArmored(vehicle,riders);
  assert.equal(hits,start+1);
  system.currentTick++;
  runtime.tickArmored(vehicle,riders);
  assert.equal(hits,start+2);
 }
 if (!fast) {
  const cannonBag = [{typeId:"test_gun:ammo_40mm",amount:5},{typeId:"test_gun:ammo_40mm",amount:9}];
  const artillery = {...gunner,id:"cannon",getRotation:()=>({x:0,y:180}),
   getComponent:()=>({container:{size:cannonBag.length,getItem:i=>cannonBag[i],setItem:(i,v)=>{cannonBag[i]=v;}}})};
  riders=[gunner,artillery];
  values.set("ab_ve:layout","gunner_cannon"); values.set("ab_ve:artillery",artillery.id);
  system.currentTick=200;runtime.tickArmored(vehicle,riders);
  assert.equal(values.get("ab_ve:cannon_rounds"),12);
  assert.equal(cannonBag[0],undefined);
  assert.equal(cannonBag[1].amount,2);
  const mgRounds=values.get("ab_ve:rounds");
  const before=hits;
  system.currentTick=280;runtime.tickArmored(vehicle,riders);
  assert.equal(values.get("ab_ve:cannon_rounds"),11);
  assert.equal(values.get("ab_ve:rounds"),mgRounds-1);
  assert.equal(values.get("ab_ve:turret_yaw"),150);
  assert.equal(damage,66);assert.equal(hits,before+2);
  assert.equal(splashCommands.length,1);
  assert.deepEqual(JSON.parse(splashCommands[0].split(" ").slice(2).join(" ")).targets,["neighbor"]);
  for (const [level,expected] of [48,54,60,66].entries()) {
   values.set("ab_ve:special",level);
   const upgrade = vm.runInContext("specialUpgrades",context)[id][level];
   assert.ok(upgrade.menu_name.includes("机枪 "+upgrade.damage+" / 30mm 机炮 "+expected));
   system.currentTick += 12;
   const count = hits;
   runtime.tickArmored(vehicle,riders);
   assert.equal(hits,count+2);
   assert.equal(damage,expected);
  }
  values.set("ab_ve:cannon_rounds",0);
  system.currentTick+=12;runtime.tickArmored(vehicle,riders);
  assert.equal(values.get("ab_ve:cannon_rounds"),2);
  assert.equal(cannonBag[1],undefined);
 }
 // A solid face in front of the target must still stop the direct hit.
 vehicle.dimension.getBlockFromRay=()=>({block:{location:{x:0,y:2,z:1}},faceLocation:{x:0,y:0,z:0}});
 const beforeWall=hits;
 system.currentTick+=100;
 runtime.tickArmored(vehicle,riders);
 assert.equal(hits,beforeWall);
}
// Exercise native layout selection and the script's boarding order, including a gunner boarding first.
const arrangeSeats = vm.runInContext("arrangeSeats",context);
context.VC = vm.runInContext("({vehicles,maxSpeedUpgrades,accelerationUpgrades})",context);
vm.runInContext(read("../apocalypse_life_bp/scripts/runtime/ActiveMap.js").replace(/^import .*;$/gm,"").replace(/^export /gm,""),context);
vm.runInContext(read("../apocalypse_life_bp/scripts/vehicles/VehicleClass.js").replace(/^import .*;$/gm,"").replace(/^export /gm,""),context);
const VehicleClass = vm.runInContext("VehicleClass",context);
context.InputPermissionCategory = {Dismount:8};
context.FuelManager = {updateFuelAndHud:() => true};
system.waitTicks = async () => {};
for (const id of Object.keys(runtime.armorVehicles)) {
 const def = JSON.parse(read("../apocalypse_life_bp/entities/ab_ve/"+id.split(":")[1]+".json"))["minecraft:entity"];
 const properties = new Map();
 const movement = {currentValue:0,setCurrentValue(value){this.currentValue=value;}};
 const riders = [];
 let exits=0;const mount = {getRiders:()=>[...riders],ejectRiders(){exits++;riders.length=0;},addRider(r){riders.push(r);return true;}};
 const base = {isValid:true,dimension:{id:"overworld"},location:{x:0,y:0,z:0}};
 const vehicle = {...base,typeId:id,id:"vehicle",getProperty:()=>0,getDynamicProperty:key=>properties.get(key),getVelocity:()=>({x:0,z:0}),
  getComponent:key=>key==="movement"?movement:mount,triggerEvent(key){assert.ok(def.events[key]);},
  setDynamicProperty:(key,value)=>properties.set(key,value)};
 function player(id) {
  const props=new Map();
  return {...base,id,getComponent:k=>k==="riding"&&riders.some(r=>r.id===id)?{entityRidingOn:vehicle}:undefined,
   getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v),
   inputPermissions:{enabled:true,isPermissionCategoryEnabled(){return this.enabled;},setPermissionCategory(k,v){this.enabled=v;}}};
 }
 const driver=player("driver"),gunner=player("gunner"),passenger=player("passenger");
 assert.equal(await arrangeSeats(vehicle,driver,null,[]),true);
 const beforeJoin=exits;
 assert.equal(await arrangeSeats(vehicle,driver,gunner,[]),true);
 assert.deepEqual(riders,[driver,gunner]);assert.equal(exits,beforeJoin);
 assert.equal(await arrangeSeats(vehicle,driver,gunner,[passenger]),true);
 assert.deepEqual(riders,[driver,gunner,passenger]);assert.equal(exits,beforeJoin);
 for(const group of [def.components,...Object.values(def.component_groups)]){
  const ride=group["minecraft:rideable"];if(!ride)continue;
  assert(ride.seats.every(s=>s.position[1]<def.components["minecraft:collision_box"].height));
 }
 for (const [d,g,p,mode] of [[null,gunner,[],"gunner"],[driver,gunner,[passenger],"crew"],[driver,null,[gunner],"driver"],[null,null,[passenger],"passengers"]]) {
  assert.equal(await arrangeSeats(vehicle,d,g,p),true);
  assert.deepEqual(riders,[d,g,...p].filter(Boolean));
  const layout=def.component_groups["ab_ve:layout_"+mode];
  assert.equal(Boolean(layout["minecraft:input_ground_controlled"]),Boolean(d));
  const slots=layout["minecraft:rideable"].seats.map(s=>s.position);
  const all=def.components["minecraft:rideable"].seats.map(s=>s.position);
  assert.deepEqual(slots,[...(d?[all[0]]:[]),...(g?[all[1]]:[]),...all.slice(2)]);
  if (g) assert.equal(g.inputPermissions.enabled,true);
  if (p.includes(gunner)) assert.equal(gunner.inputPermissions.enabled,true);
 }
 if (id === "ab_ve:btr4e") {
  for (const [d,g,mode] of [[null,null,"passengers"],[driver,null,"driver"],[null,gunner,"gunner"],[driver,gunner,"crew"]]) {
   const artillery=player("artillery");
   assert.equal(await arrangeSeats(vehicle,d,g,[passenger],artillery),true);
   assert.deepEqual(riders,[d,g,artillery,passenger].filter(Boolean));
   const all=def.components["minecraft:rideable"].seats;
   const layout=def.component_groups["ab_ve:layout_"+mode+"_cannon"]["minecraft:rideable"];
   const cannonSeat=def.component_groups["ab_ve:layout_passengers_cannon"]["minecraft:rideable"].seats[0];
   assert.deepEqual(layout.seats,[...(d?[all[0]]:[]),...(g?[all[1]]:[]),cannonSeat,...all.slice(2,5)]);
  }
 }
 VehicleClass.updateDrive(vehicle,driver,{kind:"cars",speed:0},true);
 assert.ok(movement.currentValue>0);
}
console.log("Both armored vehicles passed aim, load, cadence, release, dismount and hull configuration checks.");

