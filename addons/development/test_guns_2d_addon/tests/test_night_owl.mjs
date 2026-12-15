import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUNS,getGunById} from '../test_guns_bp/scripts/data/guns.js';
import {point,unit,distance,machineDamageMultiplier} from '../test_guns_bp/scripts/data/baizhan.js';
import * as pvp from '../test_guns_bp/scripts/feature/utils/pvpRules.js';
import {isProtectedTeammate} from '../test_guns_bp/scripts/feature/utils/teamRules.js';

const read=f=>readFileSync(new URL('../test_guns_bp/'+f,import.meta.url),'utf8');
const gun=getGunById('test_gun:night_owl');
assert.equal(gun.tier,'epic');
assert.equal(GUNS.filter(g=>g.visualIndex===44).length,1);
assert.equal(JSON.parse(read('items/night_owl.json'))['minecraft:item'].components['minecraft:durability'].max_durability,2400);
const recipe=JSON.parse(read('recipes/recipe_night_owl.json'))['minecraft:recipe_shapeless'];
assert.equal(recipe.result.item,gun.id);
assert.equal(recipe.ingredients[0].item,'test_gun:blueprint_night_owl');
for (const {item} of recipe.ingredients) if (item.startsWith('test_gun:')) read('items/'+item.split(':')[1]+'.json');

const queue=[], messages=[], hits=[], sounds=[], particles=[], seen=[], warnings=[];
const system={currentTick:0,run:f=>queue.push(f),runTimeout:f=>queue.push(f)};
const impacts=[];
const env={recordImpact:(_,cell,stats)=>impacts.push({cell,stats}),...pvp,system,GUNS,getGunById,EquipmentSlot:{Mainhand:'Mainhand'},point,unit,distance,machineDamageMultiplier,isProtectedTeammate,
 showAmmoActionBar:(_,text)=>messages.push(text),console:{warn:(...args)=>warnings.push(args.join(' '))}};
const load=(file,expr)=>Function(...Object.keys(env),read('scripts/feature/'+file+'.js').replace(/^import .*$/gm,'').replaceAll('export ','')+';return '+expr)(...Object.values(env));
Object.assign(env,load('utils/inventoryUtils','{countAmmoInInventory,consumeAmmoFromInventory,isCreativePlayer}'));
env.GunVisuals=load('gunVisuals','GunVisuals');
let rays=0,scans=0,wall=false,contact=true,blocked=false;
const dim={id:'overworld',spawnEntity(id){seen.push(id);return {isValid:true,remove(){this.isValid=false}}},playSound:id=>sounds.push(id),spawnParticle:id=>particles.push(id),getEntitiesFromRay(){
 rays++;return contact?[{entity:other,distance:2},{entity:direct,distance:1}]:[];
},getEntities(){scans++;return [p,direct,other,friend];}};
env.clipSegment=(_,from,to)=>wall?{blocked:true,blockCell:{x:1,y:2,z:3},location:{...from,z:from.z+.1}}:{blocked:false,location:to};
const actor=(id,typeId)=>({id,typeId,isValid:true,dimension:dim,location:{x:0,y:10,z:1},getHeadLocation(){return {...this.location,y:11.6};},
 getComponent:k=>k==='minecraft:health'?{currentValue:30}:null,hasTag:()=>false,getTags:()=>[],matches:()=>true,hasComponent:()=>false,
 addEffect(name,t,opts){this.fx={name,t,...opts};}});
const direct=actor('npc','minecraft:villager'), other=actor('secondary','minecraft:zombie'), friend=actor('team','minecraft:player');
friend.getTags=()=>['sapi_team_one'];
const dur={damage:0,maxDurability:2400},item={typeId:gun.id,getLore:()=>[],getComponent:()=>dur};
let ammo=50,reads=0,slot=item,action,creative=false;
const bag={size:1,getItem(){reads++;return ammo?{typeId:'minecraft:arrow',amount:ammo}:undefined;},setItem(i,a){ammo=a?.amount??0;}};
const p={...actor('archer','minecraft:player'),selectedSlotIndex:1,getGameMode:()=>creative?'creative':'survival',
 getTags:()=>['sapi_team_one'],getComponent(k){return k==='minecraft:inventory'?{container:bag}:k==='minecraft:health'?{currentValue:20}:
  {getEquipment:()=>slot,setEquipment:(_,i)=>slot=i};},setProperty(k,v){action=v;},getViewDirection:()=>({x:0,y:0,z:1}),
 playSound:id=>sounds.push(id),spawnParticle:id=>seen.push(id)};
const held=()=>slot?{gun,item:slot}:null;
const owl=env.NightOwl=load('nightOwl','NightOwl');
const events={},none=new Proxy({},{get:()=>()=>false});
Object.assign(env,{SURVIVAL_MELEE:Object.fromEntries(["salvage_cleaver","breach_hammer","pulse_spear","tactical_axe","katana","kukri_machete"].map(k=>["test_gun:"+k,true])),clearRaidInput(){},world:{afterEvents:{}},DamageHandler:{handleHit:(_,p,e,g,l)=>{hits.push({e,g,l});return !blocked;}},
 getHeldGun:held,MeleeEngine:none,startUseSkillWeapons:new Set(),SkillManager:none,Heavy:none,FlamethrowerEngine:none,BaizhanEngine:none,ShootManager:{playerShooting:new Map(),overwatchCharges:new Map(),setTriggerState(){}},
 subscribeAfter:(_,id,callback)=>{events[id]=callback;return true;},subscribeBefore:()=>true});
const main=read('scripts/main.js');
const body=main.slice(main.indexOf(' leftClickGun(player, gun) {'),main.indexOf("  subscribeAfter(world.afterEvents, 'entityHurt'"));
const C=Function(...Object.keys(env),'return class {loiter={active:()=>false};'+body+'}}')(...Object.values(env));
new C().registerEvents();
// Real event dispatch, including an air swing and immediate use override.
for(const [index,id] of ['salvage_cleaver','breach_hammer','pulse_spear','tactical_axe','katana','kukri_machete'].entries()){
 const heldItemStack={typeId:'test_gun:'+id};
 system.currentTick+=40;p.isSneaking=false;
 events.playerSwingStart({player:p,heldItemStack,swingSource:'Attack'});
 env.GunVisuals.meleeStrike(p,heldItemStack.typeId,0,false,11);
 assert.equal(action%64,45+index);assert.equal((action>>6)&7,1);
 p.isSneaking=true;
 events.itemStartUse({source:p,itemStack:heldItemStack});
 env.GunVisuals.meleeStrike(p,heldItemStack.typeId,0,true,14);
 assert.equal((action>>6)&7,4);
}
p.isSneaking=false;
const event={source:p,itemStack:item};
const wait=t=>system.currentTick+=t;
const swing=sneak=>{p.isSneaking=sneak;events.playerSwingStart({player:p,heldItemStack:item,swingSource:'Attack'});};
const cycle=()=>{wait(3);swing(true);swing(true);};
const start=()=>events.itemStartUse(event);
const release=t=>{wait(t);events.itemStopUse(event);events.itemReleaseUse(event);events.itemUse(event);};
const shot=t=>{start();assert(owl.drawing(p));release(t);};
for(let i=0;i<500;i++){wait(1);owl.tick(p,held(),!i);}
assert.deepEqual([rays,scans,reads],[0,0,0]);
swing(false);assert.equal((action>>6)&7,5);assert.equal(action%64,44);
start();assert.equal((action>>6)&7,3);
events.itemStopUseOn(event);assert(owl.drawing(p));
release(17);assert.equal(hits.length,1);assert.equal(hits[0].e,direct);assert.equal(hits[0].g.stats.damage,162.5);
assert.equal(dur.damage,1);assert.equal(ammo,49);assert.equal((action>>6)&7,1);assert(sounds.includes('note.bell'));
shot(24);assert.equal(hits.at(-1).g.stats.damage,125);
shot(0);assert.equal(hits.at(-1).g.stats.damage,28);
cycle();assert.match(messages.at(-1),/爆裂/);
wait(11);ammo=2;shot(17);assert.equal(ammo,2);assert.equal(dur.damage,3);assert.match(messages.at(-1),/不足/);
ammo=10;hits.length=0;shot(17);assert.deepEqual(hits.map(h=>h.e.id),['npc','secondary']);assert.equal(ammo,7);
ammo+=3;shot(1);assert.equal(ammo,7);assert.equal(hits.length,4);cycle();assert.match(messages.at(-1),/冰霜/);
direct.typeId='apoc:infected_runner';shot(24);assert.equal(direct.fx.amplifier,6);assert.equal(ammo,5);
wait(11);cycle();direct.typeId='makercamp_dr:laser_drone';shot(24);assert.equal(hits.at(-1).g.stats.damage,250);assert.equal(ammo,3);
wait(11);cycle();shot(24);assert.equal(ammo,1);assert.equal(scans,3);assert.deepEqual(seen,['xp_backrooms:spectral_visor_pulse','xp_backrooms:marker_dot','xp_backrooms:marker_dot']);
assert(sounds.includes('xp_backrooms:visor.scan')&&sounds.includes('xp_backrooms:visor.mob_detect'));
while(queue.length)queue.shift()();
assert.equal(seen.length,3);assert.equal(scans,3);
wait(11);cycle();assert.match(messages.at(-1),/猎杀/);
start();p.selectedSlotIndex++;release(17);assert.equal(ammo,1);
start();dim.id='other'; // dimension handle is replaced on transfer
p.dimension={...dim,id:'end'};release(17);assert.equal(ammo,1);p.dimension=dim;
start();owl.clear(p.id);release(17);assert.equal(ammo,1);
creative=true;hits.length=0;wall=true;
const originalTag=p.hasTag;p.hasTag=k=>k==='sapi_manor_raider'||originalTag(k);
shot(24);assert.equal(impacts.length,1);assert.equal(impacts[0].stats.damage,125);assert.equal(impacts[0].cell.z,3);
p.hasTag=originalTag;wait(11);shot(17);assert(!hits.length);assert.equal(ammo,1);
wait(11);wall=false;contact=false;shot(17);assert.equal(queue.length,1);
owl.clear(p.id);contact=true;queue.shift()();assert.equal(hits.length,0);
assert.deepEqual(warnings,[]);
console.log('Night Owl passed: recipe, controls, duplicate events, charge, guarded impacts, five arrows, bounded scan and teardown.');
