import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getGunById} from '../test_guns_bp/scripts/data/guns.js';
import * as rules from '../test_guns_bp/scripts/feature/utils/pvpRules.js';
const read=name=>readFileSync(new URL('../test_guns_bp/scripts/'+name+'.js',import.meta.url),'utf8');
const system={currentTick:100};
const gun=getGunById('test_gun:deagle');
const user=(id,group='sapi_team_one')=>{
 const tags=new Set([group]),hp={currentValue:30,effectiveMax:420,setCurrentValue(v){this.currentValue=v;}};
 return {id,hp,tags,typeId:'minecraft:player',isValid:true,name:id,selectedSlotIndex:0,ammo:6,fx:0,
  getComponent:t=>t==='minecraft:health'?hp:null,getTags:()=>[...tags],hasTag:t=>tags.has(t),
  dimension:{id:'minecraft:overworld',spawnParticle(){}},playSound(){this.fx++;},
  getEntitiesFromViewDirection(options){assert.equal(options.ignoreBlockCollision,false);return this.hits??[];},
  item:{typeId:gun.id,getLore(){return this.lore||[];}}};
};
const env={...rules,system,getHeldGun:p=>({gun:p.held??gun,item:p.item}),getCurrentAmmo:p=>p.ammo,
 setCurrentAmmo:(p,g,n)=>p.fail?undefined:p.ammo=n};
const compile=(body,locals)=>Function(...Object.keys(locals),body)(...Object.values(locals));
const care=compile(read('feature/fieldCare').replace(/^import .*$/gm,'').replace('export const','const')+'; return FieldCare;',env);
const self=user('healer'),other=user('other'),enemy=user('other2','sapi_team_two');
const aim=(p,t)=>p.hits=t?[{entity:t,distance:4}]:[];
const advance=(n=42)=>system.currentTick+=n;
self.isSneaking=true;
assert(care.self(self,gun));assert.equal(self.hp.currentValue,70);assert.equal(self.ammo,5);
advance(20);assert(!care.self(self,gun));assert.equal(self.ammo,5);assert.match(care.status(self),/冷却/);
self.isSneaking=false;
aim(self,other);advance(4);
assert(care.ally(self,gun));assert.equal(other.hp.currentValue,40);assert.equal(self.ammo,4);
assert(!care.ally(self,gun));assert.equal(other.hp.currentValue,40);
advance(10);assert(!care.ally(self,gun));assert.equal(self.ammo,4);
advance();other.hp.effectiveMax=90;other.hp.currentValue=84;
assert(care.ally(self,gun));assert.equal(other.hp.currentValue,90);
advance();assert.equal(care.ally(self,gun),false);assert.equal(self.ammo,3);
advance();other.hp.currentValue=12;assert(care.ally(self,gun));assert.equal(other.hp.currentValue,22);
advance();aim(self,enemy);assert.equal(care.ally(self,gun),null);
aim(self,null);assert.equal(care.ally(self,gun),null);
aim(self,other);self.hits.push({entity:enemy,distance:1});assert.equal(care.ally(self,gun),null);
aim(self,other);assert.equal(care.ally(self,gun,'different'),null);
other.tags.add('apoc:downed');assert.equal(care.ally(self,gun),false);other.tags.delete('apoc:downed');
advance();other.hp.currentValue=0;assert(!care.ally(self,gun));
advance();other.hp.currentValue=60;self.fail=true;assert(!care.ally(self,gun));assert.equal(other.hp.currentValue,60);delete self.fail;
advance();other.hp.setCurrentValue=()=>{};assert(!care.ally(self,gun));assert.equal(self.ammo,2);
advance(410);self.isSneaking=true;self.hp.effectiveMax=75;self.hp.currentValue=10;
assert(care.self(self,gun));assert.equal(self.hp.currentValue,50);assert.equal(self.ammo,1);
advance(410);self.hp.currentValue=70;assert(care.self(self,gun));assert.equal(self.hp.currentValue,75);
advance(410);self.hp.currentValue=10;assert(!care.self(self,gun));assert.equal(self.hp.currentValue,10);
const red=user('red'),blue=user('blue'),bot=user('friend','sapi_team_two');
for(const who of [red,blue,bot]){
 for(const t of ['pvp:participant','pvp:active','pvp:match:M','pvp:guns_ready',who===blue?'pvp:team:blue':'pvp:team:red'])who.tags.add(t);
 who.item.lore=['PVP_MATCH:M'];
}
assert(!care.friendly(red,blue));assert(!care.friendly(red,self));assert(care.friendly(red,bot));
bot.typeId='apoc:pvp_bot';aim(red,bot);assert(care.ally(red,gun));assert.equal(bot.hp.currentValue,40);
advance();bot.tags.add('pvp:downed');assert(!care.ally(red,gun));bot.tags.delete('pvp:downed');
advance();red.item.lore=['PVP_MATCH:other'];assert(!care.ally(red,gun));assert.equal(red.ammo,5);
red.item.lore=['PVP_MATCH:M'];bot.tags.delete('pvp:match:M');bot.tags.add('pvp:match:other');assert(!care.friendly(red,bot));
const a=user('A'),b=user('B');aim(a,b);
const source=read('feature/shoot');
const code=source.slice(source.indexOf(' static tryCare('),source.indexOf('  const currentAmmo = getCurrentAmmo',source.indexOf(' static executeShot(')));
let shown=0,visuals=0,normal=0;
const controller=compile('return class Test { static setTriggerState(p,v){p.trigger=v;}'+code+'normal();}}',
 {...env,normal:()=>normal++,showAmmoHUD:()=>shown++,GunVisuals:{care(){visuals++;}},FieldCare:care,ReloadManager:{isReloading:()=>false},SkillManager:{isOverdriveActive:()=>false}});
controller.executeShot(a,gun);assert.equal(b.hp.currentValue,40);assert.equal(a.trigger,false);
assert.equal(visuals,1);assert.equal(shown,1);assert.equal(normal,0);
controller.executeShot(a,gun);assert.equal(normal,0);assert.equal(visuals,1);assert.equal(a.ammo,5);
aim(a,enemy);controller.executeShot(a,gun);assert.equal(normal,1);
const main=read('main');
const left=main.slice(main.indexOf(' leftClickGun(player, gun) {'),main.indexOf('  if (gun.nightOwl) {',main.indexOf(' leftClickGun(player, gun) {')));
const mock={...env,FieldCare:care,ShootManager:controller,ReloadManager:{isReloading:()=>false},SkillManager:{isOverdriveActive:()=>false},GunVisuals:{care:()=>{}},showAmmoHUD:()=>{}};
const leftClick=compile('return ({'+left+'}}).leftClickGun',mock);
a.isSneaking=true;advance();leftClick(a,gun);assert.equal(a.hp.currentValue,70);
const start=main.indexOf("  subscribeBefore(world.beforeEvents, 'playerInteractWithEntity'");
let near,run;
compile(main.slice(start,main.indexOf('\n  });',start)+6),{...mock,world:{beforeEvents:{}},subscribeBefore:(_,k,cb)=>near=cb,system:{run:fn=>run=fn}});
a.isSneaking=false;aim(a,b);advance();const event={player:a,itemStack:a.item,target:b};
near(event);assert(event.cancel);run();assert.equal(b.hp.currentValue,50);
advance();near(event);a.selectedSlotIndex++;run();assert.equal(b.hp.currentValue,50);
console.log('MK.VI: fixed 40/10, caps, cooldown, team isolation, AI, duplicate inputs, nearby interaction, failed write and normal-use paths passed.');
