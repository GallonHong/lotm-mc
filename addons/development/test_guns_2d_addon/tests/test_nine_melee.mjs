import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SURVIVAL_MELEE,meleeDamageProfile} from '../test_guns_bp/scripts/data/survivalMelee.js';
import {guardEquipment} from '../test_guns_bp/scripts/data/guardEquipment.js';
import {unit,traceCover,distance} from '../test_guns_bp/scripts/data/baizhan.js';
const read=f=>readFileSync(new URL('../test_guns_bp/scripts/'+f+'.js',import.meta.url),'utf8');
const jobs=[],hits=[],blocks=[],events={};
const system={currentTick:1,run:fn=>jobs.push(fn),runInterval:()=>1,clearRun(){}};
const signal=k=>({subscribe:fn=>(events[k]??=[]).push(fn)});
const world={beforeEvents:{entityHurt:signal('hurt'),playerInteractWithBlock:signal('block')},afterEvents:new Proxy({},{get:(_,k)=>signal(k)}),getAbsoluteTime:()=>system.currentTick};
const eq={getEquipment:k=>k==='Mainhand'?item:null,setEquipment:(k,v)=>item=v};
const health={currentValue:90,effectiveMax:100,setCurrentValue(v){this.currentValue=v;}};
const bag={getSlot:()=>item};
const dim={id:'minecraft:overworld',getBlock:()=>({isAir:true,typeId:'minecraft:air'}),getEntities:()=>[mob],playSound(){}};
const props=new Map();let item,raiding=false;
const p={id:'p',typeId:'minecraft:player',location:{x:0,y:0,z:0},isValid:true,selectedSlotIndex:0,dimension:dim,getTags:()=>[],hasTag:k=>k==='sapi_manor_raider'&&raiding,getGameMode:()=>'survival',getComponent:k=>k.endsWith('equippable')?eq:k.endsWith('inventory')?{container:bag}:health,getViewDirection:()=>({x:0,y:0,z:1}),getHeadLocation:()=>({x:0,y:1.6,z:0}),playSound(){},onScreenDisplay:{setActionBar(){}},getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v),removeTag(){},getBlockFromViewDirection:()=>({block:{location:{x:0,y:1,z:1}}}),runCommand:c=>{blocks.push(c);return {successCount:1}}};
const mob={...p,id:'mob',typeId:'apoc:infected_runner',location:{x:0,y:0,z:2.5},getHeadLocation:()=>({x:0,y:1.6,z:2.5}),getComponent:k=>k.endsWith('health')?health:null,addEffect(){}};
let hud;
const env={world,system,showAmmoActionBar:(player,text)=>hud=text,system10:system,unit,traceCover,distance,EquipmentSlot:{Mainhand:'Mainhand',Offhand:'Offhand'},guardEquipment,combatAuthority:()=>'local',SURVIVAL_MELEE,meleeDamageProfile,ScriptEventSource:{Server:1},playerById:()=>p,framePlayers:()=>[p],pvpCanAttack:()=>true,pvpWeaponAllowed:()=>true,isPvpParticipant:()=>false,isProtectedTeammate:()=>false,DamageHandler:{handleHit:(_,p,t,g)=>{hits.push(g.stats.damage);return true;}},GunVisuals:{meleeStrike(){}},EquipmentWear:{identity:i=>JSON.stringify([i.typeId,i.getLore(),i.values]),context:()=>''}};
function load(file,keys){
 const code=read(file).replace(/^import .*$/gm,'').replace(/^export \{.*$/gm,'').replaceAll('export ','');
 Object.assign(env,Function(...Object.keys(env),code+';return {'+keys+'};')(...Object.values(env)));
}
load('vendor/fieryCombatCore','ComboTracker:_0x10117,createHeavyAttack:_0x10113,createComboAttack:_0x10112');
load('feature/localMeleeTechniques','LocalMeleeTechniques');
load('feature/meleeTechniquesClient','MeleeTechniquesClient');
load('feature/survivalMeleeEngine','SurvivalMeleeEngine,charge');
function equip(id){const typeId='test_gun:'+id;item={typeId,dur:{damage:0,maxDurability:2000},lore:[],values:{},getLore(){return this.lore},setLore(l){this.lore=l},getComponent(k){return k.endsWith('durability')?this.dur:null},getDynamicProperty(k){return this.values[k]},setDynamicProperty(k,v){this.values[k]=v}};}
const M=env.SurvivalMeleeEngine;
function tick(n){while(n--){system.currentTick++;for(const fn of jobs.splice(0))fn();M.tick();}}
equip('combat_knife');tick(1);
for(let i=0;i<4;i++){M.light(p);M.light(p);tick(6);}
assert.equal(hits.length,4);assert.equal(item.dur.damage,4);assert(hits[3]>15);
equip('tactical_axe');M.use(p,item);assert(env.DamageHandler.axeGuard(p));
events.itemStopUse[0]({source:p});assert(!env.DamageHandler.axeGuard(p));
equip('breach_hammer');raiding=true;M.light(p);tick(20);assert.equal(blocks.length,1);assert.equal(hits.length,4);
equip('chainsaw');M.use(p,item);tick(11);assert.equal(blocks.length,1);tick(11);assert.equal(blocks.length,4);assert.equal(item.dur.damage,3);assert.equal(env.charge(item,system.currentTick),97);
events.itemStopUse[0]({source:p});tick(40);assert.equal(blocks.length,4);assert.equal(env.charge(item,system.currentTick),100);
p.isSneaking=true;M.use(p,item);tick(14);assert.match(blocks.at(-1),/chainsaw 1$/);assert.equal(env.charge(item,system.currentTick),98);
events.itemStopUse[0]({source:p});tick(10);M.use(p,item);tick(20);assert.equal(blocks.length,5);
console.log('PASS nine melee inputs, block dispatch, fuel-free battery and cooldown');
// Raid bridge checks
const raid=readFileSync(new URL('../../sapi_server_addon/sapi_server_bp/scripts/modules/manorRaid.js',import.meta.url),'utf8');
const record={},powers=[];
let material='minecraft:oak_planks';
const strike=(_,p,rows)=>powers.push(rows[0][3]);
const bridge=Function('system','SURVIVAL_MELEE','member','inside','strike',raid.slice(raid.indexOf('function meleeImpact('),raid.indexOf('function strike('))+';return meleeImpact')(system,SURVIVAL_MELEE,()=>record,()=>true,strike);
const owner={selectedSlotIndex:0,getComponent:()=>({container:{getItem:()=>item}}),getBlockFromViewDirection:()=>({block:{location:{x:2,y:3,z:4},typeId:material}})};
for(const [id,type,hot,expected]of [['chainsaw','oak_planks',1,126],['chainsaw','chest',0,50.4],['breach_hammer','iron_block',0,270],['tactical_axe','oak_door',0,112.5],['combat_knife','stone',0,9.6]]){
 equip(id);material='minecraft:'+type;tick(25);
 const text='2 3 4 test_gun:'+id+' '+hot,n=powers.length;
 bridge({},owner,text);bridge({},owner,text);assert.equal(powers.length,n+1);assert(Math.abs(powers.at(-1)-expected)<.001);
}

// Slot identity never consumes lore space. An attack is allowed through grass but not stone.
p.isSneaking=false;raiding=false;M.clear(p.id);equip('combat_knife');
item.lore=['sign','SM_ID:persisted','PVP_MATCH:m'];
M.display(p,item,SURVIVAL_MELEE[item.typeId]);
assert.equal(item.values['tg:melee_id'],'persisted');assert.deepEqual(item.lore,['sign','PVP_MATCH:m']);
assert.match(hud,/猎犬·双持短刃[\s\S]*连击[\s\S]*耐久/);
const identity=item.values['tg:melee_id'];M.prepareIdentity(p,item);assert.equal(identity,item.values['tg:melee_id']);
item.lore=[];M.clear(p.id);
for(const material of ['short_grass','tall_grass','tallgrass','fern','large_fern','stone','grass_block','glass']){
 dim.getBlock=({z})=>z===1?{typeId:'minecraft:'+material,isSolid:true}:{typeId:'minecraft:air',isAir:true};
 const before=hits.length;M.light(p);tick(15);
 assert.equal(hits.length-before,['stone','grass_block','glass'].includes(material)?0:1,material);
}
for(const id of Object.keys(SURVIVAL_MELEE)){
 equip(id.split(':')[1]);M.display(p,item,SURVIVAL_MELEE[id]);
 assert(hud.startsWith('§6'+SURVIVAL_MELEE[id].name));assert(hud.includes('耐久:'));
 assert(!item.getLore().some(row=>row.includes('SM_ID:')));
 if(id==='test_gun:chainsaw')assert(hud.includes('动力'));
 if(id==='test_gun:tactical_axe')assert(hud.includes('格挡 §a12'));
}
// First pulse uses the listed base damage. Continued contact retains the infected bonus.
dim.getBlock=()=>({isAir:true,typeId:'minecraft:air'});
for(const [hot,expected] of [[false,22],[true,32]]){
 M.clear(p.id);props.clear();equip('chainsaw');p.isSneaking=hot;
 const n=hits.length;
 M.use(p,item);tick(18);
 assert.equal(hits.length,n+2);
 assert.equal(hits[n],expected);
 assert.equal(hits[n+1],expected*1.06);
 assert.equal(item.dur.damage,2);
 events.itemStopUse[0]({source:p});tick(30);
}
p.isSneaking=false;
const entry=read("main"),start=entry.indexOf("subscribeBefore(world.beforeEvents, 'playerBreakBlock'");
const bind=entry.slice(start,entry.indexOf("\n  });",start)+6);
let cancel;
Function("subscribeBefore","SURVIVAL_MELEE","world","getGunById",bind)((_,ev,fn)=>{assert.equal(ev,"playerBreakBlock");cancel=fn;},SURVIVAL_MELEE,world,()=>null);
for(const typeId of [...Object.keys(SURVIVAL_MELEE),'minecraft:iron_pickaxe']){
 for(const id of ['minecraft:overworld','minecraft:nether']){
  const ev={player:{dimension:{id}},itemStack:{typeId},cancel:false};cancel(ev);
  assert.equal(ev.cancel,id==='minecraft:overworld'&&!!SURVIVAL_MELEE[typeId]);
 }
}
console.log('Chainsaw pulse damage, consecutive bonus and all nine mining restrictions passed');
// An actual arena copy dispatches the same nine attacks into the district channel.
p.hasTag=k=>['pvp:participant','pvp:active','pvp:match:m'].includes(k);
p.getTags=()=>['pvp:participant','pvp:active','pvp:match:m'];
p.getBlockFromViewDirection=()=>({block:{typeId:'sapi:front_panel',location:{x:0,y:1,z:1}}});
for(const id of Object.keys(SURVIVAL_MELEE)){
 M.clear(p.id);equip(id.split(':')[1]);item.lore=['PVP_MATCH:m'];
 if(id==='test_gun:chainsaw')M.use(p,item);else M.light(p);
 tick(15);assert(blocks.at(-1).startsWith('scriptevent sapi:arena_melee 0 1 1 '+id),id);
}
console.log('All nine HUD rows, hidden identity, vegetation and match-copy melee routing passed.');

