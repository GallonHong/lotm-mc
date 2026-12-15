import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as policy from '../apocalypse_life_bp/scripts/pvp/PvpLifePolicy.js';
import {DRONE_REGISTRY} from '../apocalypse_life_bp/scripts/drones/DroneConstants.js';
const load=(file,name)=>Function(...Object.keys(env),readFileSync(new URL('../apocalypse_life_bp/scripts/'+file+'.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export ','')+';return '+name)(...Object.values(env));
let active,uses=0,choose=()=>({selection:0}),spawnFailed=false;
const tags=new Set(['pvp:participant','pvp:match:m','pvp:team:red','pvp:active']),data=new Map(),noop=()=>{};
class Form{
 constructor(){this.buttons=[];}title(){return this;}body(){return this;}button(t){this.buttons.push(t);return this;}
 show(){assert.equal(this.buttons.length,2);return choose();}
}
const DroneClass={getActiveDrone:()=>active,registerActiveDrone(player,entity,droneId,info){active={...info,entity,entityId:entity.id,droneId,player};},
 unregisterActiveDrone(){active=undefined;},exitManualControl:noop};
const env={...policy,ActionFormData:Form,DroneClass,DRONE_REGISTRY,DroneCargoGuard:{read:()=>null,isCargo:()=>false,unloadToOwner:noop},
 world:{getEntity:()=>undefined,getDynamicProperty:noop},system:{},ManualControlSession:{recover:()=>true},console:{error:noop,warn:noop}};
const Garage=env.DroneGarageManager=load('drones/DroneGarageManager','DroneGarageManager');
const Life=load('pvp/PvpLifeManager','PvpLifeManager');
const dim={id:'minecraft:overworld',spawnEntity(typeId){
 if(spawnFailed)throw Error('unloaded');
 uses++;const labels=new Set();
 return {typeId,id:'unit'+uses,dimension:dim,isValid:true,remove(){this.isValid=false;},getTags:()=>[...labels],hasTag:t=>labels.has(t),addTag:t=>labels.add(t),removeTag:t=>labels.delete(t),getComponent:()=>({currentValue:30})};
}};
const p={id:'p',isValid:true,location:{x:0,y:0,z:0},dimension:dim,getRotation:()=>({y:0}),hasTag:t=>tags.has(t),getTags:()=>[...tags],getComponent:()=>({currentValue:20}),sendMessage:noop,runCommand:noop,getDynamicProperty:k=>data.get(k),setDynamicProperty:(k,v)=>data.set(k,v)};
const item={fuel:82,durability:91,maxDurability:100};
Garage.saveHangarData(p,{currentDrone:'camel',drones:{camel:item,hummingbird:item,lifeline:{...item,fuel:0},aurora:{...item,scrapped:true}}});
policy.saveLifeState(p,{matchId:'m',status:'active',available:true,disabled:true});
assert(!Garage.summonDrone(p,'hummingbird'));assert(!Garage.summonDrone(p,'camel',{matchId:'m'}));
await Life.showDeployment(p,'stale');assert.equal(uses,0);
choose=()=>{tags.add('pvp:downed');return {selection:0};};
await Life.showDeployment(p,'m');assert(!active);tags.delete('pvp:downed');
choose=()=>({selection:0});spawnFailed=true;
await Life.showDeployment(p,'m');assert(policy.lifeState(p).available);assert(!active);
spawnFailed=false;await Life.showDeployment(p,'m');assert.equal(uses,1);
assert.equal(active.pvpMatchId,'m');assert(policy.canOperateDrone(p,active));
assert(active.entity.hasTag('pvp:team:red')&&active.entity.hasTag('pvp:match:m'));
await Life.showDeployment(p,'m');assert.equal(uses,1);
active.fuel=66;active.durability=80;Life.disableDrone(p,'death');assert(!active);
assert.equal(Garage.getHangarData(p).drones.hummingbird.fuel,66);assert.equal(Garage.getHangarData(p).drones.hummingbird.durability,80);
await Life.showDeployment(p,'m');assert.equal(uses,1);
console.log('Arena hangar, eligibility, failed spawn rollback, real wear, team and single-use lock passed.');
