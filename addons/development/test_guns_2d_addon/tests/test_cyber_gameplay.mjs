import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getGunById} from '../test_guns_bp/scripts/data/guns.js';
import {FireMode} from '../test_guns_bp/scripts/data/types.js';
import * as pvp from '../test_guns_bp/scripts/feature/utils/pvpRules.js';
import * as raycast from '../test_guns_bp/scripts/feature/utils/raycastUtils.js';
import {isProtectedTeammate} from '../test_guns_bp/scripts/feature/utils/teamRules.js';

function load(file,name,deps) {
 const source=readFileSync(new URL('../test_guns_bp/scripts/feature/'+file+'.js',import.meta.url),'utf8')
  .replace(/^import .*$/gm,'').replace(/^export \{.*$/gm,'').replace(/^export /gm,'');
 return Function(...Object.keys(deps),source+';return '+name)(...Object.values(deps));
}
const mal=getGunById('test_gun:malorian_3516'), ow=getGunById('test_gun:overwatch');
assert.equal(mal.stats.armorPenetration,.50);
assert.equal(mal.stats.damage,50);
const hits=[],events=[],timers=[];
let pool=[],blocked=false,scans=0,target=null,wall=null;
const system={currentTick:1,runTimeout(fn,t){timers.push({fn,t})}};
const dimension={id:'world',getEntities(){scans++;return pool.slice()},playSound(){},
 spawnParticle(id){events.push(id)},getBlockFromRay:()=>wall,
 getEntitiesFromRay:()=>target?[{entity:target,distance:5}]:[]};
function actor(id,x,z,typeId='minecraft:zombie',tags=[]) {
 return {id,typeId,isValid:true,dimension,location:{x,y:0,z},isSneaking:true,selectedSlotIndex:0,
  hasTag:t=>tags.includes(t),getTags:()=>tags,getHeadLocation:()=>({x,y:1.6,z}),
  getViewDirection:()=>({x:0,y:0,z:1}),hasComponent:()=>false,
  getComponent:k=>k==='minecraft:health'?{currentValue:99}:null,
  matches:q=>q.families.includes('monster'),setOnFire(t){this.fire=t}};
}
const p=actor('p',0,0,'minecraft:player'), a=actor('a',-1,5), b=actor('b',1,5);
const deps={...pvp,...raycast,system,isProtectedTeammate,FireMode,tracerStyle:()=>({}),
 clipSegment:()=>({blocked}),drawTracerSegment(){},MolangVariableMap:class{setFloat(){}},
 DamageHandler:{handleHit(_,p,e,g){hits.push([e.id,g.stats.damage]);return true}},
 RecoilManager:{getShotDirection:(p,g,d)=>d},EpicGunPassives:{beginShot(){},endShot(){}},
 SkillManager:{isOverdriveActive:()=>false,isSmartAimActive:()=>false},
 getMuzzle:()=>({location:p.getHeadLocation(),blocked:false})};
const skills=deps.LegendaryGunSkills=load('legendaryGunSkills','LegendaryGunSkills',deps);
const fire=deps.fireBullet=load('utils/shootUtils','fireBullet',deps);
pool=[a,b,actor('npc',0,5,'minecraft:npc'),actor('passerby',0,5,'minecraft:player')];
assert.equal(skills.lockCount(p),2);
const aim=()=>skills.guidedDirection(p,p.getHeadLocation(),p.getViewDirection(),36);
assert(aim().x<0 && aim().x>0);
blocked=true; assert.equal(aim(),undefined); blocked=false;
assert.equal(scans,1);
system.currentTick+=6;
pool=[a,b,actor('c',.5,6),actor('d',-.5,6)];
assert.equal(skills.lockCount(p),3);
const hud=load('ui','showAmmoHUD',{...deps,Heavy:{supports:()=>false}});
let label='';
p.onScreenDisplay={setActionBar:s=>label=s};
hud(p,getGunById('test_gun:yinglong'),40);
assert(label.includes('锁定 3/3') && label.startsWith('【弹药栏】'));
const properties=new Map();
p.getProperty=k=>properties.get(k);
p.setProperty=(k,v)=>properties.set(k,v);
assert.equal(getGunById('test_gun:dualblade_saint').stats.damage,26);
const prism=getGunById('test_gun:vector');
assert.deepEqual([prism.stats.damage,prism.skillDurationSec,prism.skillCooldownSec],[24,5,25]);
const team=color=>['pvp:participant','pvp:active','pvp:guns_ready','pvp:match:1','pvp:team:'+color];
const arena=actor('owner',0,0,'minecraft:player',team('red'));
pool=[actor('ally',0,5,'minecraft:player',team('red')),actor('opp',1,5,'minecraft:player',team('blue')),
 actor('bot',-1,5,'apoc:pvp_bot',[...team('blue'),'pvp:bot']),actor('down',1,5,'minecraft:player',[...team('blue'),'pvp:downed'])];
assert.equal(skills.lockCount(arena),2);
pool=[a,b,actor('edge',3.4,5)];
fire(p,mal);
assert.equal(hits.length,0);
wall={block:{location:{x:0,y:1,z:5}},face:'North',faceLocation:{x:0,y:.6,z:0}};
fire(p,mal); assert.deepEqual(hits.map(h=>h[0]),['a','b']);
const riff=[];
p.playSound=(id,opt)=>riff.push([id,opt.pitch]);
assert.equal(mal.ammoTypeId,'test_gun:ammo_50cal');
assert(skills.activate(p,mal)); assert(!skills.activate(p,mal));
assert(events.includes('test_gun:silver_ignite'));
assert.equal(skills.getRemainingCooldown(p,mal),30);
assert.equal(properties.get('test_gun:cyber_light'),6);
wall=null; target=a;
for(let i=0;i<6;i++) fire(p,mal);
assert.equal(a.fire,3);assert.equal(pool[2].fire,3);
assert.equal(timers.length,1);assert.equal(timers[0].t,6);
assert.equal(mal.stats.damage,50);
assert.equal(properties.get('test_gun:cyber_light'),0);
assert(!events.includes('minecraft:explosion_manual'));
assert.equal(events.filter(id=>id==='test_gun:cyber_core').length,7);
assert.equal(events.filter(id=>id==='test_gun:cyber_blast').length,6);
timers[0].fn();
assert(events.includes('test_gun:cyber_finale'));
for (const [key,count] of [['kindle',2],['blaze',4],['encore',1]]) {
 assert.equal(events.filter(id=>id==='test_gun:silver_'+key).length,count);
}
assert.equal(riff[0][0],'test_gun.silver_ignite');
const notes=riff.filter(([k])=>k==='test_gun.silver_chord');
assert.equal(notes.length,6);
assert(notes.every(([,pitch],i)=>i===0||pitch>notes[i-1][1]));
assert.equal(events.filter(id=>id==='test_gun:cyber_embers').length,8);
assert(!skills.malorianShot(p,mal).finale);
system.currentTick+=600;assert(skills.activate(p,mal));
system.currentTick+=160;assert(!skills.malorianShot(p,mal).finale);

let ammo=4,reloading=false;
const held={gun:ow,item:{typeId:ow.id}};
const shoot=load('shoot','ShootManager',{...deps,getHeldGun:()=>held,Heavy:{shot:(_,g)=>g},
 getCurrentAmmo:()=>ammo,setCurrentAmmo:(_,g,n)=>ammo=n,ReloadManager:{isReloading:()=>reloading},
 GunVisuals:{cancelInspect(){},fire(){}},finishWeaponAudio(){},playWeaponAudio:()=>true,showAmmoHUD(){}});
const begin=()=>shoot.beginOverwatch(p,ow),release=()=>shoot.updateOverwatch(p,held,true);
begin();p.selectedSlotIndex++;release();
begin();reloading=true;release();reloading=false;
begin();p.isSneaking=false;release();p.isSneaking=true;
assert.equal(ammo,4);
const audio=[],stops=[];
p.playSound=id=>audio.push(id);
dimension.playSound=id=>audio.push(id);
p.runCommand=cmd=>stops.push(cmd);
begin();p.isSneaking=false;shoot.updateOverwatch(p,held);
assert(stops.includes('stopsound @s test_gun.cyber_charge_rise'));
assert.deepEqual(audio,['test_gun.cyber_charge_rise']);
p.isSneaking=true;audio.length=0;
begin();system.currentTick+=30;shoot.updateOverwatch(p,held);assert.equal(ammo,4);
release();release();assert.equal(ammo,3);
assert.equal(hits.at(-1)[1],480);
assert.deepEqual(audio.filter(id=>id.startsWith('test_gun.cyber_charge_')),
 ['test_gun.cyber_charge_rise','test_gun.cyber_charge_ready','test_gun.cyber_charge_release']);
assert(events.includes('test_gun:cyber_charge_impact'));
target=arena;fire(p,{...ow,chargeProgress:1});assert.equal(hits.at(-1)[1],96*1.35);
assert.equal(ow.stats.damage,96);
assert.equal(properties.get('test_gun:cyber_light'),0);
shoot.playerCooldowns.clear();
target=a;
shoot.toggleOverwatch(p,ow);
shoot.toggleOverwatch(p,ow);
assert.equal(ammo,3);
for(let stage=1;stage<=5;stage++){
 system.currentTick+=6;shoot.updateOverwatch(p,held);
 assert.equal(properties.get('test_gun:cyber_light'),stage);
}
shoot.toggleOverwatch(p,ow);
assert.equal(hits.at(-1)[1],480);
assert.equal(ammo,2);
assert.equal(properties.get('test_gun:cyber_light'),0);
shoot.playerCooldowns.clear();
shoot.toggleOverwatch(p,ow);
system.currentTick+=12;shoot.updateOverwatch(p,held);
p.isSneaking=false;shoot.updateOverwatch(p,held);
assert.equal(properties.get('test_gun:cyber_light'),0);
assert.equal(ammo,2);p.isSneaking=true;
console.log('Cyber gameplay passed: cached locks, PvP, cover, impacts, burn, cooldown, charge and cancellation.');

// Run the actual left-click branch, including match equipment validation and HUD.
const main=readFileSync(new URL('../test_guns_bp/scripts/main.js',import.meta.url),'utf8');
let shown,rounds,success,attempts=0,lore=[];
const inputs={...pvp,COMMANDER:'other',ShootManager:{setTriggerState(){}},Heavy:{supports:()=>false},
 GunVisuals:{supportsInspect:()=>true,cancelInspect(){}},ReloadManager:{isReloading:()=>false},
 SkillManager:{isOverdriveActive:()=>false},getHeldGun:()=>({gun:mal,item:{getLore:()=>lore}}),
 getCurrentAmmo:()=>rounds,setCurrentAmmo:(_,g,n)=>rounds=n,showAmmoHUD:(_,g,n)=>shown=n,
 LegendaryGunSkills:{supports:()=>true,activate(){attempts++;return success},status:()=>'',getRemainingCooldown:()=>0}};
const ctrl=Function(...Object.keys(inputs),'return new class {preparedSkills = new Map();'+
 main.slice(main.indexOf(' leftClickGun(player, gun) {'),main.indexOf(' registerEvents() {'))+'}')(...Object.values(inputs));
for(const [before,ok,after] of [[0,true,6],[4,true,6],[8,true,8],[3,false,3]]){
 rounds=before;success=ok;ctrl.leftClickGun(p,mal);
 assert.equal(rounds,after);assert.equal(shown,after);
}
inputs.ShootManager.toggleOverwatch=(player,gun)=>shoot.toggleOverwatch(player,gun);
shoot.playerCooldowns.clear();
target=a;ctrl.leftClickGun(p,ow);system.currentTick+=30;ctrl.leftClickGun(p,ow);
assert.equal(ammo,1);assert.equal(hits.at(-1)[1],480);
rounds=2;success=true;arena.isSneaking=true;
ctrl.leftClickGun(arena,mal);assert.equal(attempts,4);assert.equal(rounds,2);
lore=['PVP_MATCH:1'];ctrl.leftClickGun(arena,mal);assert.equal(rounds,6);assert.equal(attempts,5);
console.log('Finale magazine floor, active cooldown, HUD and match equipment checks passed.');
