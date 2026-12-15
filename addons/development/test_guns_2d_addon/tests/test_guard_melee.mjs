import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as shields from '../test_guns_bp/scripts/feature/utils/shieldRules.js';
import {bulletFilterFor} from '../test_guns_bp/scripts/feature/utils/raycastUtils.js';
import {pvpBlocksDamage,isCombatDowned} from '../test_guns_bp/scripts/feature/utils/pvpRules.js';
const read=id=>readFileSync(new URL('../test_guns_bp/scripts/feature/'+id+'.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace(/^export \{.*$/gm,'').replaceAll('export ','');
const slots={Mainhand:'Mainhand',Offhand:'Offhand'};
const deferred=[];let callback,wear=0;
const env={JETPACK_COMBAT:{armorPoints:0},...shields,EquipmentSlot:slots,isCombatDowned,isProtectedTeammate:(a,b)=>!!pvpBlocksDamage(a,b),
 EquipmentWear:{isShield:i=>shields.CUSTOM_SHIELDS.includes(i.typeId),snapshot:()=>[1],commit:()=>wear++},
 world:{beforeEvents:{entityHurt:{subscribe:fn=>callback=fn}}},system:{currentTick:1,run:f=>deferred.push(f)},
 MeleeTechniquesClient:{init(){}},ComboTracker:class{},pvpCanAttack:()=>true,pvpWeaponAllowed:()=>true};
const load=(file,result)=>Function(...Object.keys(env),read(file)+';return '+result)(...Object.values(env));
env.DamageHandler=load('damageHandler','DamageHandler');
const M=load('survivalMeleeEngine','SurvivalMeleeEngine');
M.init();
let main,off;
const dim={id:'minecraft:overworld',playSound(){},spawnParticle(){}};
const body=(id,typeId,z)=>({id,typeId,dimension:dim,isValid:true,hasTag:()=>false,getTags:()=>[],
 location:{x:0,y:0,z},getViewDirection:()=>({x:0,z:1}),getComponent:id=>id==='minecraft:health'?{currentValue:20}:{
  getEquipment:k=>({Mainhand:main,Offhand:off}[k])}});
const target=body('t','minecraft:player',0),source=body('s','apoc:infected_basic',1);
const run=(n,cause='entityAttack')=>{
 const event={damage:n,hurtEntity:target,damageSource:{damagingEntity:source,cause}};
 callback(event);
 for(const f of deferred.splice(0))f();
 return event.cancel?0:event.damage;
};
const scripted=n=>env.DamageHandler.resolveShieldHit(target,source,n,target.location,{category:'melee'}).damage;
assert.equal(run(20),20);
main={typeId:'test_gun:tactical_axe'};
assert.equal(run(12),0);assert.equal(run(20),8);assert.equal(scripted(20),8);
source.location.z=-1;assert.equal(run(18),6);
source.location.z=1;env.DamageHandler.axeGuard=()=>true;
assert.equal(run(32),7);assert.equal(scripted(32),7);
assert.equal(run(32,'override'),32);assert.equal(run(32,'magic'),32);
env.DamageHandler.axeGuard=()=>false;
off={typeId:'test_gun:riot_shield'};assert.equal(run(30),8,'take best, not both');
main=undefined;
for(const id of ['test_gun:riot_shield','test_gun:flash_shield','minecraft:shield']){
 off={typeId:id};
 for(const sneak of [false,true]){
  target.isSneaking=sneak;
  const expected=shields.calculateShieldBlock(25,id,sneak).damage;
  assert.equal(run(25),expected);assert.equal(scripted(25),expected);
  source.location.z=-1;assert.equal(run(25),25);source.location.z=1;
 }
}
assert.equal(wear,5);
assert.equal(run(40,'fall'),40);
for(const type of ['sniper','dmr','rifle','pistol','shotgun']){
 const filter=bulletFilterFor({type},{hasTag:t=>t==='pvp:active'}).excludeTypes;
 assert(filter.includes('sapi:front_grate'));assert(!filter.includes('sapi:front_panel'));
 assert(!filter.includes('minecraft:light_blue_stained_glass'));
 assert(!bulletFilterFor({type}).excludeTypes.includes('sapi:front_grate'));
}
console.log('Native and scripted guard, 12 flat, held reduction, wear once, grass and grate filters passed.');

