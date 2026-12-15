import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getGunById} from '../test_guns_bp/scripts/data/guns.js';
import * as pvp from '../test_guns_bp/scripts/feature/utils/pvpRules.js';
import {getArmorHealthBonus} from '../test_guns_bp/scripts/data/armorHealth.js';
import {readGeneCombatAttributes} from '../test_guns_bp/scripts/feature/utils/geneCombatBuff.js';
const noop=()=>{},system={currentTick:0,run:f=>f()};
const env={...pvp,system,EntityDamageCause:{override:1},isProtectedTeammate:(p,e)=>e.friend,
 EquipmentSlot:{Head:'Head',Chest:'Chest',Legs:'Legs',Feet:'Feet'},getArmorHealthBonus,readGeneCombatAttributes,
 dragonBreath:noop,pactTrails:()=>noop,offeringFx:noop,veilAsh:noop,burnEmbers:noop};
const load=(name,expr)=>Function(...Object.keys(env),readFileSync(new URL('../test_guns_bp/scripts/feature/'+name+'.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replaceAll('export ','')+';return '+expr)(...Object.values(env));
const {Demon,harvestRates,offeringValue}=load('possession','{Demon,harvestRates,offeringValue}');
env.Demon=Demon;
const B=load('bloodPact','BloodPact');
const gun=getGunById('test_gun:dbss');
let cb;
const world={getAllPlayers:()=>[],beforeEvents:{entityHurt:{subscribe:f=>cb=f}}};
Demon.init(world);
function actor(id,health,typeId='minecraft:player',tags=[]){
 const h={currentValue:health,effectiveMax:health,setCurrentValue(n){this.currentValue=n;return true;}};
 const props={},set=new Set(tags);
 return {id,h,typeId,props,selectedSlotIndex:1,isValid:true,location:{x:0,y:1,z:0},dimension:{id:'overworld',spawnParticle:noop,getEntities:()=>[]},
  getComponent(k){return k==='minecraft:health'?h:k==='minecraft:equippable'?this.armor:null;},matches:()=>false,
  setDynamicProperty:(k,v)=>props[k]=v,getDynamicProperty:k=>props[k],setProperty:(k,v)=>props[k]=v,
  getTags:()=>[...set],addTag:k=>set.add(k),removeTag:k=>set.delete(k),hasTag:k=>set.has(k),
  getEffect:noop,addEffect:noop,triggerEvent:noop,playSound:noop,sendMessage:noop};
}
const immune=p=>{const ev={hurtEntity:p,cancel:false};cb(ev);return ev.cancel;};
function hit(p,e,n=1,base=1,accepted=true){
 const series=[];
 B.fire(p,gun,g=>{
  for(let i=0;i<n && e.h.currentValue>0;i++){
   g.pact.multiplier(e);
   g.pact.apply(e,d=>{series.push(Number(d.toFixed(6)));if(accepted)e.h.currentValue-=d;return accepted;},base);
  }
 });
 return series;
}
const p=actor('p',140),w=actor('w',10000,'apoc_boss:siren_head',['weekly:boss']);
assert.equal(B.activate(p),'');assert.equal(p.h.currentValue,1);assert(immune(p));assert.equal(B.level(p),12);
assert.equal(hit(p,w,1,1,false)[0],896);
assert.equal(w.h.currentValue,10000);
assert.deepEqual(hit(p,w,8),[896,1,1,1,1,1,1,1]);
assert.equal(+p.h.currentValue.toFixed(6),5.2);
system.currentTick=10;hit(p,w);assert.equal(+p.h.currentValue.toFixed(6),9.4);
const b=actor('b',10000,'apoc_boss:mutant_zombie');b.h.currentValue=6000;
assert.equal(hit(p,b,8)[0],6000);
assert(b.h.currentValue<=0 && p.h.currentValue>79);
const m=actor('m',80,'apoc:infected_basic');assert.equal(hit(p,m)[0],80);
const unknown=actor('d',5000,'minecraft:cow');assert.equal(hit(p,unknown)[0],1);
const other=actor('other',100);other.h.currentValue=11;
assert.equal(hit(p,other)[0],11);
system.currentTick=119;assert(immune(p));assert.equal(Demon.remaining(Demon.live(p)),'0.1');
system.currentTick=120;assert(!immune(p));assert(B.tick(p,gun));assert.equal(B.level(p),0);
assert(!p.hasTag('tg:dbss_possessed'));assert(Demon.cooldown(p)>0);
const healed=p.h.currentValue;assert(B.activate(p).includes('冷却'));assert.equal(p.h.currentValue,healed);
const c=actor('c',20,'minecraft:player',['gene:hp:8']);c.getGameMode=()=>'creative';
c.armor={getEquipment:k=>({typeId:({Chest:'octo:arreio',Legs:'test_gun:armor_mob_pants',Head:'test_gun:armor_mob_mask',Feet:'apoc_island:diving_boots'})[k],getComponent:noop})};
assert.equal(offeringValue(c),555);assert.equal(B.activate(c),'');assert.equal(c.h.currentValue,20);
c.selectedSlotIndex++;assert(!immune(c));assert(B.tick(c,gun));
const v=actor('a',20,'minecraft:player',['pvp:participant','pvp:active','pvp:guns_ready','pvp:match:123']);
assert.equal(B.activate(v),'');assert.equal(Demon.live(v).end-system.currentTick,30);
assert.deepEqual(harvestRates('boss',999,true),[.3,.45]);
assert.deepEqual(harvestRates('weekly',999,true),[.1,.15]);
const low=actor('low',1);assert(B.activate(low));assert(!immune(low));
const partial=actor('partial',140);partial.h.currentValue=80;assert.equal(offeringValue(partial),79);
console.log('Possession: sacrifice, creative armor+gene, 120/30 ticks, cooldown, protected hits, 8 pellets, execute and healing passed');

const file=f=>readFileSync(new URL('../test_guns_bp/scripts/'+f+'.js',import.meta.url),'utf8');
const main=file('main'),body=main.slice(main.indexOf(' leftClickGun(player, gun) {'),main.indexOf(' registerEvents() {'));
const testPlayer=actor('caster',80);
testPlayer.isSneaking=true;
const controllerEnv={...env,Demon,BloodPact:B,getHeldGun:()=>({gun,item:{typeId:gun.id}}),getCurrentAmmo:()=>0,Heavy:{supports:()=>false},
 GunVisuals:{plantDbss:(p,g,t)=>assert.equal(t,30),supportsInspect:()=>true,cancelInspect:noop,fire:noop},ShootManager:{setTriggerState:noop},ReloadManager:{isReloading:()=>false},SkillManager:{isOverdriveActive:()=>false},showAmmoHUD:noop};
const Controller=Function(...Object.keys(controllerEnv),'return class {preparedSkills=new Map();'+body+'}')(...Object.values(controllerEnv));
new Controller().leftClickGun(testPlayer,gun);
assert.equal(testPlayer.h.currentValue,80);assert(!immune(testPlayer));
const start=system.currentTick;
for(let i=1;i<=29;i++){system.currentTick=start+i;B.tick(testPlayer,gun);assert(!immune(testPlayer));assert(!B.ready(testPlayer));}
assert.equal(testPlayer.h.currentValue,80);
system.currentTick++;B.tick(testPlayer,gun);assert.equal(testPlayer.h.currentValue,1);
assert.equal(Demon.live(testPlayer).end-system.currentTick,120);
const interrupted=actor('interrupted',80);
assert.equal(B.beginCast(interrupted),'');interrupted.selectedSlotIndex++;B.tick(interrupted,gun);
assert(!B.casting(interrupted));assert.equal(interrupted.h.currentValue,80);assert.equal(Demon.cooldown(interrupted),0);
let shots=0;
const shoot=file('feature/shoot'),scope={...controllerEnv,fireBullet:()=>shots++,FireMode:{SEMI:'SEMI'},playWeaponAudio:()=>true};
const Manager=Function(...Object.keys(scope),'return class { static playerCooldowns=new Map(); static deductDurability(){} static refreshTriggerHeartbeat(){} '+shoot.slice(shoot.indexOf(' static executeShot(player, gun) {')))(...Object.values(scope));
Manager.executeShot(testPlayer,gun);
assert.equal(shots,1);assert.equal(testPlayer.h.currentValue,1);
assert.equal(B.balance(testPlayer).loaded,0);
B.tick(testPlayer,null);assert(!immune(testPlayer));
console.log('Sneak + left click, empty-magazine firing and switching away passed');

const hunter=actor('hunter',124),weekly=actor('weekly',100000,'apoc_boss:sandworm',['weekly:boss']);
hunter.h.currentValue=50;
for(let i=0;i<12;i++)hit(hunter,weekly,8);
assert.equal(B.level(hunter),12);
assert.equal(hunter.h.currentValue,50,'the shot earning stack 12 does not qualify');
hit(hunter,weekly,8,1,false);
hit(hunter,actor('normal',10000,'apoc_boss:abomination'),8);
assert.equal(hunter.h.currentValue,50);
hit(hunter,weekly,8);
assert.equal(hunter.h.currentValue,52.48);
const second=actor('second',10000,'apoc_boss:abomination');
second.getProperty=key=>key==='apoc_boss:weekly_instance';
B.fire(hunter,gun,g=>{
 for(const [e,ok] of [[weekly,false],[second,true],[weekly,true]]){
  g.pact.multiplier(e);g.pact.apply(e,()=>ok,1);
 }
});
assert.equal(+hunter.h.currentValue.toFixed(3),54.96);
weekly.applyDamage=n=>{weekly.h.currentValue-=n;return true};
system.currentTick+=20;B.tick(hunter,gun);
assert.equal(+hunter.h.currentValue.toFixed(3),54.96,'burns do not heal on hit');
hunter.h.currentValue=123;hit(hunter,weekly,8);assert.equal(hunter.h.currentValue,124);
assert.equal(B.activate(hunter),'');
hit(hunter,weekly,8);
assert.equal(+hunter.h.currentValue.toFixed(3),9.06,'earned full pact stacks with existing possession recovery');
console.log('Devour: per discharge, HP cap, multi-target, rejected hits, burns, possession and weekly-only passed');
