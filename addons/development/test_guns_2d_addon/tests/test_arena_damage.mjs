import assert from 'node:assert/strict';
import {legendaryImpact,prepareFeedback,confirmFeedback} from '../test_guns_bp/scripts/feature/paintingExecution.js';
import * as shieldRules from '../test_guns_bp/scripts/feature/utils/shieldRules.js';
import {readFileSync} from 'node:fs';
import {deployBarrier,intercept} from '../test_guns_bp/scripts/feature/baizhanBarrier.js';
import {getArmorHealthProfile} from '../test_guns_bp/scripts/data/armorHealth.js';
import {readGeneCombatAttributes} from '../test_guns_bp/scripts/feature/utils/geneCombatBuff.js';
import {MathUtils} from '../test_guns_bp/scripts/feature/utils/mathUtils.js';
import {getGunById} from '../test_guns_bp/scripts/data/guns.js';
const src=file=>readFileSync(new URL('../test_guns_bp/scripts/feature/'+file+'.js',import.meta.url),'utf8');
const noop=()=>{};
let damage,shield,blocked=[],responses=0;
const env={legendaryImpact,prepareFeedback,confirmFeedback,system:{},isCombatDowned:()=>false,...shieldRules,MathUtils,readGeneCombatAttributes,getArmorHealthProfile,EquipmentSlot:{Head:'Head',Chest:'Chest',Legs:'Legs',Feet:'Feet',Offhand:'Offhand'},JETPACK_COMBAT:{armorPoints:0},isEntityValid:()=>true,isProtectedTeammate:()=>false,
 EpicGunPassives:{prepareHit:noop,applyHit:(x,f)=>f()},getEquipmentCombatBonuses:()=>({damageBonus:0,critBonus:0}),readDroneCombatBuff:()=>({damage:0,critRate:0}),Heavy:{armor:()=>1},intrinsicArmorPoints:()=>0,getInnateArmorPoints:()=>null,ArmorEngine:{getKnockbackResistance:()=>0},EntityDamageCause:{override:'override'},EquipmentWear:{isShield:()=>true,block:(t,slot,amount)=>blocked.push([slot,amount]),
 apply:(t,n,opts,wear,slot,amount)=>{damage=n;if(amount)blocked.push([slot,amount]);return false;}}};
const D=Function(...Object.keys(env),src('damageHandler').replace(/^import .*$/gm,'').replace(/^export \{.*$/gm,'').replaceAll('export ','')+';return DamageHandler;')(...Object.values(env));
const active=t=>t==='pvp:active';
let armor,genes=[];
const victim={id:'p',typeId:'minecraft:player',location:{x:0,y:0,z:0},getTags:()=>genes,hasTag:active,getRotation:()=>({y:0}),isSneaking:true,getComponent:id=>id==='minecraft:equippable'?{getEquipment:s=>s==='Offhand'&&shield?{typeId:shield}:s==='Chest'&&armor?{typeId:armor}:undefined}:undefined};
const bot={id:'b',typeId:'apoc:pvp_bot',location:{x:0,y:0,z:5},hasTag:active,getTags:()=>[]};
victim.dimension=bot.dimension={id:'arena'};
victim.getViewDirection=()=>({x:0,y:0,z:1});
victim.onScreenDisplay={setActionBar(){responses++;}};
bot.isValid=true;
const gun={...getGunById('test_gun:scarh'),disableHeadshot:true,disableCritical:true};
const hit=(pen=.32,g=gun)=>{damage=0; D.handleHit(null,bot,victim,{...g,stats:{...g.stats,armorPenetration:pen}},victim.location);return damage;};
const originalComponent=victim.getComponent;
victim.getComponent=id=>id==='minecraft:health'?{currentValue:55,effectiveMax:100}:originalComponent(id);
const activeSilver={...gun,id:'test_gun:malorian_3516',finale:true,stats:{...gun.stats,damage:46,damageDropOff:0}};
assert.equal(hit(1,activeSilver),55);
assert.equal(hit(1,{...activeSilver,finale:false}),46);
assert.equal(hit(1,{...activeSilver,id:'test_gun:type19_scroll'}),46);
victim.getComponent=originalComponent;
const bare=hit();armor='test_gun:armor_assault_vest';const protectedHp=hit(),pierced=hit(1);
assert(bare>pierced&&pierced>protectedHp&&protectedHp>0);
genes=['gene:dr:0.05'];assert(hit()<protectedHp);
const state={player:victim,mount:{bank:null,readyAt:0,origin:victim.location}};
deployBarrier(state,0);
const engine=src('baizhanEngine');
Function('DamageHandler','valid','distance','intercept','system',engine.slice(engine.indexOf('  DamageHandler.guardArenaShot='),engine.indexOf('  world.beforeEvents'))).call({players:new Map([['p',state]]),same:()=>true},D,()=>true,MathUtils.distance,intercept,{currentTick:20});
const expected=hit(1);
bot.location.z=-5;const unguarded=hit(1);bot.location.z=5;
assert.equal(expected,Math.max(0,unguarded-10));
assert(state.mount.bank.charge<600);
bot.location.z=-5;const back=hit();assert(back>0);bot.location.z=5;
state.mount.bank.charge=2;assert.equal(hit(),back-2);assert.equal(hit(),back);
genes=[];armor=undefined;
const shot=(n,opts={})=>hit(1,{...gun,...opts,stats:{...gun.stats,damage:n,damageDropOff:0}});
Object.assign(state.mount.bank,{charge:600,reboot:0});
assert.equal(shot(80),70);assert.equal(state.mount.bank.charge,590);
for(const k of ['baizhan','liegui']){
 const g=getGunById('test_gun:'+k);
 const flags={id:g.id,isBaizhan:g.isBaizhan,isRailCannon:g.isRailCannon};
 assert.equal(shot(80,flags),70);
 assert.equal(shot(80,{...flags,skipArenaBarrier:true}),80);
}
assert.equal(shot(80,{skillDamage:true}),80);
assert.equal(state.mount.bank.charge,570);
shield='test_gun:flash_shield';
assert.equal(shot(95),10); // (95-15) * .25 - 10
assert.equal(state.mount.bank.charge,560);
assert.equal(shot(35),0); // remaining five consumed by the mounted barrier
assert.equal(state.mount.bank.charge,555);assert.equal(responses,1);
assert.equal(shot(12),0);assert.equal(state.mount.bank.charge,555);assert.equal(responses,2);
assert.deepEqual(blocked,[['Offhand',75],['Offhand',30],['Offhand',12]]);
shield='minecraft:shield';
assert(Math.abs(shot(100)-5)<1e-6);
assert.equal(state.mount.bank.charge,545);
console.log({bare,protectedHp,pierced,back,front:expected});

// An ordinary overworld hit should consume the same bank once, without arena tags.
victim.hasTag=bot.hasTag=()=>false;
armor=shield=undefined;genes=[];
Object.assign(state.mount.bank,{charge:600,reboot:0});
bot.location.z=5;
assert.equal(shot(8),0);assert.equal(state.mount.bank.charge,592);
bot.location.z=-5;
assert.equal(shot(8),8);assert.equal(state.mount.bank.charge,592);
