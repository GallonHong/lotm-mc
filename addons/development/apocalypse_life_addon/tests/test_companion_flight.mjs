import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DRONE_REGISTRY} from '../apocalypse_life_bp/scripts/drones/DroneConstants.js';
import {updateFlight} from '../apocalypse_life_bp/scripts/drones/CompanionFlight.js';
import {droneTargets} from '../apocalypse_life_bp/scripts/drones/DroneTargetCache.js';
import * as policy from '../apocalypse_life_bp/scripts/pvp/PvpLifePolicy.js';
const text=readFileSync(new URL('../apocalypse_life_bp/scripts/drones/DroneClass.js',import.meta.url),'utf8');
let seed=971, moves=0, writes=0, queries=0, probes=0, returns=0, low=false, down=false;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const system={currentTick:0,runInterval:()=>1,clearRun(){}};
const env={...policy,updateFlight,droneTargets,system,DRONE_REGISTRY,forPlayersOnLoad(){},clearDroneCombatBuffs(){},
 DroneCargoGuard:{isCargo:()=>false},DroneGarageManager:{notifyFuelDecile(){}},EntityComponentTypes:{Health:'hp'},
 DownedRescueManager:{isPlayerDowned:()=>down,startDroneRescue(){}}};
const D=Function(...Object.keys(env),text.replace(/^import .*$/gm,'').replace('export class','class')+';return DroneClass;')(...Object.values(env));
const dimension={id:'overworld',getEntities(){queries++;return []},playSound(){},getBlockFromRay(){probes++;return low?{}:undefined}};
const hp={currentValue:500,effectiveMax:500,setCurrentValue(n){this.currentValue=n}};
const player={id:'p',isValid:true,dimension,hasTag:()=>false,getComponent:()=>hp,location:{x:0,y:0,z:0},getRotation:()=>({x:0,y:0}),addEffect(){},sendMessage(){}};
const entity={id:'d',isValid:true,dimension,location:{x:0,y:2,z:0},triggerEvent(name){assert.equal(name,'apoc:companion_flight')},
 getComponent:()=>null,setProperty(){writes++},tryTeleport(pos,opt){assert(opt.checkForBlocks);assert(Object.values(pos).every(Number.isFinite));moves++;this.location=pos;return true},
 teleport(pos){this.location=pos;returns++}};
const run=n=>{for(let i=0;i<n;i++){system.currentTick++;D.updateAllDrones()}};
const ids=Object.keys(DRONE_REGISTRY);
assert.equal(ids.length,12);
let idle=0;
for(const id of ids){
 D.registerActiveDrone(player,entity,id,{durability:99,fuel:100});
 const d=D.getActiveDrone('p'), start=moves, q=queries, rays=probes;
 run(600);
 idle+=moves-start;
 assert.equal(d.flight.mode,'idle');assert(queries-q<=61);assert(probes-rays<=39);
 low=true;run(60);assert(entity.location.y<1.4);low=false;
 player.location.z+=18;run(1);assert.equal(d.flight.mode,'chase');run(70);
 assert(Math.abs(entity.location.z-player.location.z)<4);
 d.flightTarget={location:{x:5,y:0,z:player.location.z+4}};run(1);assert.equal(d.flight.mode,'combat');
 if(id==='guardian_angel'){
  hp.currentValue=50;run(2);assert.equal(hp.currentValue,195);assert.equal(d.flight.mode,'support');
  hp.currentValue=500;down=true;const before=moves;run(5);assert.equal(moves,before);assert.equal(returns,5);
  down=false;run(1);assert(!d.isRescuing);
 }
 D.unregisterActiveDrone('p');assert.equal(D.flightRun,undefined);
}
assert(idle<600*12*.65);
console.log({idle,baseline:600*12,queries,probes,writes});
