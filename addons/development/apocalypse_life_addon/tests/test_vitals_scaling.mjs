import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as VC from '../apocalypse_life_bp/scripts/vehicles/VehicleConstants.js';
import {participant,canPlayerAct} from '../apocalypse_life_bp/scripts/pvp/PvpLifePolicy.js';
import {getArmorHealthBonus,armorBoostAmplifier} from '../../test_guns_2d_addon/test_guns_bp/scripts/data/armorHealth.js';

const source=file=>readFileSync(new URL('../apocalypse_life_bp/scripts/'+file+'.js',import.meta.url),'utf8');
const load=(file,name,env)=>Function(...Object.keys(env),source(file).replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\nreturn '+name)(...Object.values(env));
const vehicles=load('vehicles/VehicleSpecificFunctions','VehicleSpecificFunctions',{VC,participant,canPlayerAct});
const food=load('food/FoodManager','FoodManager',{canPlayerAct});
const droneSource=source('drones/DroneClass');
const drones=Function('canPlayerAct','canOperateDrone','EntityComponentTypes','return class D { '+droneSource.slice(droneSource.indexOf('static handleSkillTriggers'),droneSource.indexOf('static applyDroneCombatBuff'))+' }')(canPlayerAct,()=>true,{Health:'minecraft:health'});
function actor(hp=100,tags=[]){
 const health={currentValue:hp,effectiveMax:500,setCurrentValue(n){this.currentValue=n}};
 return {health,hasTag:t=>tags.includes(t),getComponent:()=>health,onScreenDisplay:{setActionBar(){}},addEffect(){},sendMessage(){},runCommand(){},playSound(){},removeEffect(){}};
}
for(const [level,radius,gain] of [[0,4,50],[1,6,75],[2,8,100]]){
 const p=actor(),cap=actor(499),down=actor(1,['apoc:downed']),arena=actor(30,['pvp:participant','pvp:active']);
 let queries=0;
 const car={typeId:'ab_ve:ambulance',getProperty:()=>level,dimension:{getPlayers(q){queries++;assert.equal(q.maxDistance,radius);return [p,cap,down,arena]}},playAnimation(){}};
 vehicles.ambulanceAura(car,p);
 vehicles.ambulanceAura(car,arena);
 assert.equal(queries,1);
 assert.deepEqual([p,cap,down,arena].map(a=>a.health.currentValue),[100+gain,500,1,30]);
}
for(const [id,gain] of [['bandage',48],['first_aid',145],['mre',60]]){
 for(const p of [actor(),actor(499),actor(1,['apoc:downed'])]){
  const before=p.health.currentValue;
  food.handleConsumption(p,'ab_ve:'+id);
  assert.equal(p.health.currentValue,before===1?1:Math.min(500,before+gain));
 }
}
for(const [id,gain] of [['first_aid',85],['high_aid',145],['abyssal_heal',205]]){
 const p=actor(),dr={durability:10,cdReduction:1,skillCooldowns:new Map(),config:{skills:[{id,trigger:'owner_low_hp',cooldownTicks:60}]}};
 for(const [target,tick] of [[actor(1,['apoc:downed']),0],[p,1],[p,2]])drones.handleSkillTriggers(dr,target,{},tick);
 assert.equal(p.health.currentValue,100+gain);
 assert.equal(dr.durability,9);
}
const slots={Head:'test_gun:armor_mob_mask',Legs:'test_gun:armor_mob_pants',Feet:'apoc_island:diving_boots'};
for(const [Chest,expected] of [['test_gun:armor_mlt_hg2',484],['test_gun:armor_titan_chest',512],['octo:arreio',548]]){
 const bonus=getArmorHealthBonus({getEquipment:typeId=>({typeId})},{...slots,Chest});
 assert.equal(bonus+20,expected);
 assert.equal(20+4*(1+armorBoostAmplifier(bonus+80)),expected+80);
}
console.log('Healing, cooldown, downed protection, PvP exclusion and suit totals passed');
