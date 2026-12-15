import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as rules from '../sapi_server_bp/scripts/modules/manorRules.js';
import * as catalogs from '../sapi_server_bp/scripts/data/propertyCatalog.js';
import {materialInfo} from '../sapi_server_bp/scripts/data/industry.js';
import {PVP_CONFIG as C} from '../sapi_server_bp/scripts/modules/pvp/rules.js';

const data=new Map(),jobs=new Map(),blocks=new Map(),subs={},people=[],drops=[];
let now=1771000000000,uid=0,fail="",unavailable=false,throwDrop=false;
const DateMock=class extends Date{static now(){return now;}};
const MathMock=Object.assign(Object.create(Math),{random:()=>.01});
const system={currentTick:100,run:fn=>fn(),runTimeout(fn,n){jobs.set(++uid,fn);return uid;},clearRun(id){jobs.delete(id);},afterEvents:{}};
const signal=k=>({subscribe:fn=>{subs[k]=fn;}});
system.afterEvents.scriptEventReceive=signal("script");
const props=map=>({getDynamicProperty:k=>map.get(k),setDynamicProperty(k,v){
 if(k===fail){fail="";throw Error("store failure");}if(v===undefined)map.delete(k);else map.set(k,v);
}});
const bag=(size=36)=>({size,slots:[],get emptySlotsCount(){return size-this.slots.filter(Boolean).length},clearAll(){this.slots=[]},getItem(i){return this.slots[i]?.clone()},setItem(i,t){this.slots[i]=t?.clone();}});
const item=(typeId,amount,flags={})=>({typeId,amount,...flags,clone(){return {...this}}});
const snapshots=new Map(),audio=[];
function mockStructure(cmd){
 const [,verb,id,...args]=cmd.split(" ");
 if(verb==="save"){
  assert.deepEqual(args.slice(-3),["false","disk","true"]);
  const [x,y,z,X,Y,Z]=args.map(Number);
  const cells=[];
  for(let a=x;a<=X;a++)for(let c=z;c<=Z;c++)cells.push(overworld.getBlock({x:a,y,z:c}));
  const inv=cells[0].getComponent("minecraft:inventory").container;
  snapshots.set(id,{cells,inv,type:cells[0].typeId,slots:inv.slots.map(t=>t?.clone())});
 }else if(verb==="load"){
  const {cells,inv,type,slots}=snapshots.get(id);
  for(const cell of cells)cell.setType(type);
  inv.slots=slots.map(t=>t?.clone());
 }else if(verb==="delete"){assert(snapshots.delete(id));}
 else throw Error("bad command");
 return {successCount:1};
}
const overworld={id:rules.OVER,heightRange:{min:-64,max:320},getTopmostBlock:()=>({location:{y:8}}),
 getBlock(p){if(unavailable)return;const k=rules.keyOf(p);
  if(!blocks.has(k))blocks.set(k,makeBlock(p,p.y<9?'minecraft:stone':'minecraft:air'));
  return blocks.get(k);
 },
 spawnItem(it,p){if(throwDrop)throw Error("mock drop failure");drops.push(it);return {id:'drop'};},
 runCommand(cmd){commands.push(cmd);
  if(cmd.startsWith("scriptevent sapi:reward_toast "))receiveDropPacket(cmd.slice("scriptevent sapi:reward_toast ".length));
  if(cmd.startsWith("structure "))return mockStructure(cmd);return {successCount:unavailable?0:1}}
};
const commands=[];
function makeBlock(pos,id,inv){
 const b={location:pos,dimension:overworld,typeId:id,get isAir(){return this.typeId==='minecraft:air'},permutation:{getAllStates:()=>({test:3})},
  setType(type){this.typeId=type},setPermutation(q){this.typeId=q.id;this.states=q.states},
  getComponent:()=>inv?{container:inv}:undefined};
 blocks.set(rules.keyOf(pos),b);return b;
}
const world={...props(data),getDynamicPropertyIds:()=>[...data.keys()],getDimension:()=>overworld,getAllPlayers:()=>people,getEntity:id=>people.find(p=>p.id===id),
 beforeEvents:{playerBreakBlock:signal("break"),playerInteractWithBlock:signal("use"),itemUseOn:signal("on")},
 afterEvents:{playerLeave:signal("leave"),playerSpawn:signal("spawn"),entityDie:signal("die")}};
const Utils={isValid:p=>p?.valid,getPlotKey:(d,x,z)=>'plt_overworld_'+x+'_'+z,actionbar:(p,t)=>p.action=t};
const env={blockLabel(){},clearLabels(){},...rules,lootRows:inv=>rules.lootRows(inv,MathMock.random),...catalogs,world,system,Utils,C,Math:MathMock,Date:DateMock,allowOrdinaryAction:p=>!p.locked,
 SocialStore:{guildForPlayer:()=>null},BlockPermutation:{resolve:(id,states)=>({id,states})},
 EconomyManager:{getBalance:p=>p.money,setBalance:(p,n)=>p.money=n,removeBalance:(p,n)=>{p.money-=n;return true;}},
 console:{warn:console.log}};
const read=file=>readFileSync(new URL('../sapi_server_bp/scripts/modules/'+file+'.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
function load(file,names){
 const obj=Function(...Object.keys(env),read(file)+';return {'+names+'}').apply(null,Object.values(env));
 Object.assign(env,obj);
 return obj;
}
load('pvp/chunk_loading','chunkColumns,waitForColumns');
load('propertyRegistry','catalog,propertyAt,book,saveBook');
const store=load('manorStore','put,get,record,commit,stateKey,siteById,siteAt,indexPlot,indexPlots,homes,targets,transact,account,accountKey,track,safes,space');
env.ItemStack=class{constructor(id,n){this.typeId=id;this.amount=n;}};
env.visible=(_,p)=>!p.blocked;
// Use the actual crate queue on its own clock so delayed cards cannot be
// confused with the raid heartbeat or restoration callbacks.
const rewardJobs=[],cards=[],packets=[];
const rewardClock={runTimeout(fn){rewardJobs.push(fn);return rewardJobs.length;}};
const toastWorld={...world,afterEvents:{playerLeave:{subscribe(){}}}};
const toastApi=Function('system','world',read('rewardNames')+'\n'+read('rewardToast')+
 ';return {rewardNotice,receiveRewards};')(rewardClock,toastWorld);
env.rewardNotice=toastApi.rewardNotice;
function receiveDropPacket(message){
 packets.push(JSON.parse(message));
 toastApi.receiveRewards(message);
}
function flushCards(){
 for(let i=0;rewardJobs.length;i++){assert(i<30);rewardJobs.shift()();}
}
load('manorOutpost','outpost,prepareKeeper,leashKeeper,clearKeeper,outpostLoot,defendOutpost');
load('manorBreach','breach,restoreBlocks');
const raid=()=>load('manorRaid','startRaid,registerRaids,currentRaid,leaveRaid,recoverRaid,inRaid,affected');
function person(id){
 const tags=new Set(),inv=bag();return {...props(new Map()),id,name:id,typeId:'minecraft:player',location:{x:0,y:11,z:0},money:500000,valid:true,isValid:true,dimension:overworld,inv,playSound(t){audio.push(t)},
  onScreenDisplay:{setTitle(text){cards.push({id,text})}},
  getGameMode:()=>'survival',getHeadLocation(){return this.location},getRotation:()=>({x:0,y:0}),teleport(pos,opts){this.location=pos;this.opts=opts;},
  hasTag:t=>tags.has(t),addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),sendMessage(t){this.notice=t;},
  getComponent:k=>k==='minecraft:health'?{currentValue:20}:{container:inv}};
}
function claim(x,z,owner){
 const id='plt_overworld_'+x+'_'+z;
 const row={id,dimension:rules.OVER,chunkX:x,chunkZ:z,ownerId:owner,ownerName:owner,claimTime:now,members:[]};
 env.put(id,row);return row;
}
const a=person('alpha'),b=person('bravo'),offline=person('offline');people.push(a,b);
claim(50,50,'offline');claim(51,50,'offline');claim(4,3,'alpha');
const site=catalogs.properties.find(t=>t.id==='L13'),city=catalogs.properties.find(t=>t.kind==='city');
for(const unit of [site,city])env.saveBook(unit,env.book(unit),{owner:'bravo',ownerName:'bravo',since:now});
let R=raid();R.registerRaids();
const o=store.homes(offline.id)[0],villa=store.homes(b.id)[0];
assert.equal(o.boxes.length,2);assert.equal(villa.id,'L13');assert.equal([...store.targets()].length,3);
assert.equal(rules.capacity(villa,1),3);assert.equal(rules.capacity(o,1),1);
assert.equal(rules.policyPrice(villa,1),8000);
const safe={dimension:overworld,id:'x',location:{x:801,y:11,z:801}};
store.track(safe);store.track(safe);assert(!store.space(rules.OVER,safe.location));store.track(safe,true);assert(store.space(rules.OVER,safe.location));
const funds=offline.money;
assert.match(store.transact(offline,o,0,-1),/不足/);
function prepare(lvl){
 offline.inv.slots=Object.entries(rules.upgrades[lvl].parts).map(([k,n])=>{
  const id='test_gun:part_'+k;assert(materialInfo[id],id);return item(id,n);
 });
}
prepare(1);fail=store.stateKey(o);
assert.match(store.transact(offline,o,0,-1),/撤销/);assert.equal(offline.money,funds);assert.equal(offline.inv.getItem(0).amount,8);
for(let i=1;i<6;i++){
 prepare(i);assert.match(store.transact(offline,o,i-1,-1),/已升/);
 assert.equal(store.record(o).level,i+1);assert(offline.inv.slots.every(x=>!x));
}
assert.equal(offline.money,funds-290000);assert.match(store.transact(offline,o,0,0),/变更/);
assert.equal(store.siteAt(rules.OVER,{x:820,y:85,z:801}).id,o.id);
await R.startRaid([a,b]);assert(!R.currentRaid());assert.equal(store.account(a.id).count,0);
now+=4*rules.DAY;
assert.match(store.transact(offline,o,5,0),/续保/);await R.startRaid([a,b]);assert(!R.currentRaid());
now+=2*rules.DAY;
unavailable=true;await R.startRaid([a,b]);unavailable=false;assert(!R.currentRaid());assert.equal(store.account(a.id).count,0);
await R.startRaid([a,b]);const s=R.currentRaid();assert.equal(s?.phase,'active',a.notice);assert.equal(s.site.owner,'offline');
assert.equal(store.account(a.id).count,1);assert.equal(store.account(b.id).count,1);assert(a.hasTag('sapi_manor_raider'));
assert.match(store.transact(b,villa,1,0),/不能投保|变更/);
assert.equal(jobs.size,1);assert.equal(commands.filter(c=>c.startsWith('tickingarea add')).length,2);
function attack(p,x,type='siege',y=10,z=801){
 system.currentTick+=11;
 subs.script({sourceEntity:p,id:'sapi:manor_hit',message:[type,x,y,z,180,0].join(' ')});
}
const wall=makeBlock({x:802,y:10,z:801},'minecraft:stone');
attack(a,802);assert.equal(s.hp.get('802,10,801').hp,540);
attack(b,802,'burst');assert.equal(s.hp.get('802,10,801').hp,360);
attack(a,802);assert(wall.isAir);assert.equal(s.changes.length,1);
const out=makeBlock({x:799,y:10,z:801},'minecraft:glass');attack(a,799);assert(!out.isAir);
const inv=bag(54);
inv.setItem(0,item('minecraft:iron_ingot',64));
inv.setItem(1,item('test_gun:part_mech_chip',64));inv.setItem(2,item('minecraft:gold_ingot',64,{keepOnDeath:true}));
for(const x of [804,805])makeBlock({x,y:10,z:801},'minecraft:chest',inv);
attack(a,804);assert.equal(s.hp.get('804,10,801|805,10,801').hp,720);
for(let i=0;i<9;i++)attack(a,804);
for(let i=0;i<8;i++)attack(b,805);
assert.equal(drops.length,1);assert.equal(s.opened.length,1);assert.equal(inv.emptySlotsCount,54);
assert.equal(snapshots.size,1);
assert.deepEqual(packets,[[a.id,[['item',drops[0].amount,'minecraft:iron_ingot','','',true]]]]);
assert.equal(cards.length,0);assert.equal(audio.length,0);flushCards();
assert.deepEqual(audio,['apoc.reward.supplies']);assert.equal(cards.length,1);
assert.equal(cards[0].id,a.id);assert.match(cards[0].text,/^~rw~plain~textures\/items\/iron_ingot.*↓.*铁锭/);
assert(cards[0].text.endsWith('+'+drops[0].amount));
for(const x of [804,805])assert(overworld.getBlock({x,y:10,z:801}).isAir);
for(const id of ['test_gun:part_mech_chip','test_gun:part_superalloy','test_gun:part_mutation','minecraft:shulker_box','minecraft:written_book','daily:quest','sapi:menu_compass','test_gun:blueprint_glock','test_gun:rpg'])assert(!rules.eligibleItem(item(id,7)),id);
assert(rules.eligibleItem(item('test_gun:part_nylon',12)));
for(const x of [807,809,811]){
 const bag1=bag(27);bag1.setItem(0,item('minecraft:coal',60));makeBlock({x,y:10,z:801},'minecraft:barrel',bag1);
 throwDrop=x===807;
 for(let j=0;j<6;j++)attack(a,x);
 assert.equal(overworld.getBlock({x,y:10,z:801}).isAir,x!==811);
 assert.equal(bag1.getItem(0)?.amount,x===811?60:undefined);
}
assert.equal(drops.length,2);assert.equal(s.opened.length,3);
assert.equal(packets.length,2);flushCards();
assert.equal(cards.length,2);assert.match(cards.at(-1).text,/煤炭.*\+3$/);
R.leaveRaid(a);assert.equal(a.location.x,0);assert(!a.hasTag("sapi_manor_raider"));assert(R.currentRaid());
R.leaveRaid(b);assert(!R.currentRaid());assert(!jobs.size);assert.equal(wall.typeId,'minecraft:stone');assert.equal(wall.states.test,3);
assert.equal(store.record(o).history.length,1);
assert.equal(inv.getItem(0).amount+drops[0].amount,64);
assert.equal(inv.getItem(1).amount,64);assert.equal(inv.getItem(2).amount,64);
assert.equal(snapshots.size,0);assert.equal(audio.length,2);
for(const x of [804,805])assert.equal(overworld.getBlock({x,y:10,z:801}).typeId,'minecraft:chest');
for(const x of [807,809,811])assert.equal(overworld.getBlock({x,y:10,z:801}).getComponent('minecraft:inventory').container.getItem(0).amount,x===809?57:60);
now+=2*rules.DAY;
await R.startRaid([a,b]);assert(!R.currentRaid(),'same owner cooldown');
now+=2*rules.DAY;await R.startRaid([a,b]);assert(R.currentRaid());
for(let i=0;i<3;i++)attack(a,802);assert(wall.isAir);
for(let i=0;i<5;i++)attack(a,809);
assert.equal(snapshots.size,1);assert(overworld.getBlock({x:809,y:10,z:801}).isAir);
// Interrupt recovery after five cells. Only unresolved cells and one barrel
// should remain in the journal; another restart must not replay the loot.
const damaged=[];
for(let i=0;i<12;i++){
 damaged.push(makeBlock({x:805+i,y:14,z:812},'minecraft:andesite'));
 for(let n=0;n<3;n++)attack(a,805+i,'siege',14,812);
}
assert(damaged.every(cell=>cell.isAir));
const rewardCount=drops.length;
jobs.clear();R=raid();await R.recoverRaid();
assert.equal(R.currentRaid().phase,"restore");
assert.equal(damaged.filter(cell=>!cell.isAir).length,5);
assert.equal(JSON.parse(data.get('sapi:raid_live_v1')).changes.length,8);
assert.equal(jobs.size,1);
jobs.clear();R=raid();await R.recoverRaid();
assert.equal(damaged.filter(cell=>!cell.isAir).length,10);
assert.equal(JSON.parse(data.get('sapi:raid_live_v1')).changes.length,3);
assert.equal(jobs.size,1);
const [resumeId,resumeRestoration]=[...jobs][0];jobs.delete(resumeId);resumeRestoration();
assert(!R.currentRaid());assert(!wall.isAir);assert(!jobs.size);
assert(damaged.every(cell=>cell.typeId==="minecraft:andesite"));assert.equal(drops.length,rewardCount);
assert.equal(snapshots.size,0);assert.equal(overworld.getBlock({x:809,y:10,z:801}).typeId,'minecraft:barrel');assert.equal(store.record(o).history.length,2);
assert.equal(data.get('sapi:raid_live_v1'),undefined);assert.equal(commands.at(-1),'tickingarea remove sapi_manor_raid');

// Full journal, write failure, then an unloaded region and a later retry.
const cap={site:o,level:6,hp:new Map(),changes:[],opened:[]};
let saved=0;
for(let i=0;i<=60;i++){
 const wall=makeBlock({x:800+i%32,y:10,z:805+Math.floor(i/32)},'minecraft:glass');
 if(!i){
  assert.throws(()=>env.breach(cap,overworld,wall,1000,()=>{throw Error('no persistence')}),/persistence/);
  assert(!wall.isAir);assert.equal(cap.changes.length,0);
 }
 env.breach(cap,overworld,wall,1000,()=>{assert(!wall.isAir);saved++;});
 assert.equal(wall.isAir,i<60);
}
assert.equal(saved,60);
unavailable=true;
for(let j=0;j<12;j++)assert.equal(env.restoreBlocks(overworld,cap),60);
unavailable=false;
for(let j=1;j<=12;j++)assert.equal(env.restoreBlocks(overworld,cap),60-5*j);
assert.equal(overworld.getBlock({x:800,y:10,z:805}).states.test,3);


// Dynamic material classification, release-only neighbourhood checks and shared door hp.
const scene=()=>({site:o,level:1,hp:new Map(),changes:[],opened:[]});
const build=scene();
const included=['andesite','deepslate_tiles','smooth_stone','end_stone','quartz_stairs','spruce_stairs','mangrove_slab','cobblestone_wall','glass_pane','iron_bars','stone_slab','oxidized_copper','blue_concrete','sandstone','bamboo_mosaic','stone_bricks','iron_door','spruce_door','oak_fence_gate','iron_trapdoor','packed_mud','yellow_wool'];
for(const name of included)assert(rules.baseHp('minecraft:'+name)>0,name);
for(const name of ['bedrock','command_block','repeating_command_block','chain_command_block','barrier','end_portal_frame','structure_block','beehive','red_shulker_box','ender_chest','oak_hanging_sign','campfire','blast_furnace','hopper','dispenser','dropper','brewing_stand','lectern','bed','piston','sticky_piston','chiseled_bookshelf','mob_spawner','water','lava','decorated_pot','crafter','tnt'])assert.equal(rules.baseHp('minecraft:'+name),0,name);
for(const id of ['sapi:secure_safe','sapi:player_vending_machine','daily:archive_console','apoc:loot_crate'])assert.equal(rules.baseHp(id),0);
let reads=0;
const probeDim={...overworld,getBlock(pos){reads++;return overworld.getBlock(pos)}};
const step=makeBlock({x:812,y:18,z:804},'minecraft:quartz_stairs');
for(let j=0;j<99;j++)env.breach(build,probeDim,step,3,()=>{});
assert.equal(reads,0);assert(!step.isAir);
env.breach(build,probeDim,step,3,()=>{});assert(step.isAir);assert.equal(reads,6);
assert.equal(env.restoreBlocks(probeDim,build),0);assert.equal(step.states.test,3);
const blocked=makeBlock({x:813,y:18,z:804},'minecraft:calcite');
for(const name of ['gravel','blue_concrete_powder','ladder','iron_door','campfire']){
 makeBlock({x:813,y:19,z:804},'minecraft:'+name);
 env.breach(build,overworld,blocked,5000,()=>{throw Error('blocked support')});assert(!blocked.isAir);
}
const outer=makeBlock({x:832,y:18,z:804},'minecraft:andesite');
env.breach(build,overworld,outer,5000,()=>{throw Error('outside')});assert(!outer.isAir);
const publicGate=makeBlock({x:villa.gate[0],y:villa.gate[1],z:villa.gate[2]},'minecraft:spruce_door');
env.breach({...scene(),site:villa},overworld,publicGate,5000,()=>{throw Error('public gate')});assert(!publicGate.isAir);
function doorPart(y,upper){
 const b=makeBlock({x:818,y,z:803},'minecraft:iron_door');
 const states={upper_block_bit:upper,door_hinge_bit:true,open_bit:false,direction:1};
 b.permutation={getState:k=>states[k],getAllStates:()=>({...states})};return b;
}
const low=doorPart(14,false),high=doorPart(15,true);
const pairDim={...overworld,runCommand(cmd){
 assert.equal(cmd,'fill 818 14 803 818 15 803 air replace');
 assert.equal(build.changes.length,2);
 for(const b of [low,high])b.setType('minecraft:air');
 return {successCount:2};
}};
const split=scene();split.site={...o,boxes:[[816,15,800,831,30,815]]};
env.breach(split,pairDim,high,700,()=>{throw Error('outside bottom')});assert(!high.isAir);
env.breach(build,pairDim,high,350,()=>{});assert(!high.isAir);
assert.throws(()=>env.breach(build,pairDim,low,350,()=>{throw Error('journal full')}),/journal full/);
assert.equal(build.changes.length,0);assert(!low.isAir);
env.breach(build,pairDim,low,350,()=>{});assert(low.isAir&&high.isAir);
for(let i=0;i<4;i++)env.breach(build,pairDim,makeBlock({x:820+i,y:13,z:810},'minecraft:cobblestone_wall'),400,()=>{});
assert.equal(env.restoreBlocks(pairDim,build),2);assert(low.isAir&&high.isAir);
assert.equal(env.restoreBlocks(pairDim,build),0);assert(!low.isAir&&!high.isAir);
assert.equal(low.states.upper_block_bit,false);assert.equal(high.states.upper_block_bit,true);
assert.equal(high.states.door_hinge_bit,true);

// The two blocks of a vending machine must be in the owner's interior.
const feeCode=read('player_vending').match(/const room=propertyAt\(lower[\s\S]*?const cityFee = [^;]+;/)[0];
const fee=Function("player","lower","upper","zone","book","propertyAt",feeCode+"return cityFee;");
const floor=y=>({dimension:overworld,location:{x:2444,y,z:2030}});
function cost(p,y){return fee.call({settings:()=>({})},p,floor(y),floor(y+1),{type:'safe'},env.book,env.propertyAt);}
assert.equal(cost(b,17),0);assert.equal(cost(b,19),5000);assert.equal(cost(a,17),5000);

// Direct hits carry the current weapon damage. Pellets in one shot share a single event.
const impactSource=readFileSync(new URL('../../test_guns_2d_addon/test_guns_bp/scripts/feature/utils/manorImpact.js',import.meta.url),'utf8');
const {manorImpact,recordImpact,flushImpacts}=Function(impactSource.replaceAll('export ','')+';return {manorImpact,recordImpact,flushImpacts};')();
const sent=[];
a.runCommand=t=>{sent.push(t);return {successCount:1}};
a.removeTag('sapi_manor_raider');manorImpact(a,wall.location,'burst',{damage:10},true);assert.equal(sent.length,0);
a.addTag('sapi_manor_raider');manorImpact(a,wall.location,'siege',{damage:100,heSplashDamage:80,heRadius:6.5},true);
assert.match(sent.pop(),/^scriptevent sapi:manor_hit siege 802 10 801 180 /);
recordImpact(a,wall.location,{damage:42,damageDropOff:.02},10,null);
assert.equal(sent.pop(),'scriptevent sapi:manor_hit round 802 10 801 33.6');
a.removeTag('sapi_manor_raider');
// The practice route is always available even when no other player is ready.
R.registerRaids();
const guards=new Set();
overworld.getEntities=({type})=>[...guards].filter(e=>e.typeId===type);
overworld.spawnEntity=(typeId,location)=>{
 const e={typeId,location,dimension:overworld,getHeadLocation(){return {...this.location,y:this.location.y+1.6}},setRotation(r){this.r=r},
 getComponent:()=>undefined,runCommand(t){this.armed=t.includes('test_gun:shotgun');return {successCount:1}},remove(){guards.delete(this)},teleport(at){this.location=at}};
 guards.add(e);return e;
};
for(const [x,y,z]of [[1686,23,920],[1677,23,913],[1682,27,914],[1686,23,912],[1677,23,922],[1677,27,914],[1686,27,919]])makeBlock({x,y,z},"minecraft:chest",bag(27));
makeBlock({x:1713,y:21,z:931},"minecraft:grass_path");
makeBlock({x:1714,y:21,z:931},"minecraft:grass_path");
const boards=[];
for(const x of [1681,1682]){
 makeBlock({x,y:22,z:923},"minecraft:stone_bricks");makeBlock({x,y:25,z:923},"minecraft:red_terracotta");
 for(const y of [23,24])boards.push(makeBlock({x,y,z:923},"minecraft:spruce_planks"));
}
const newbie=person('newbie');people.push(newbie);
await R.startRaid([newbie],'outpost');
assert.equal(R.currentRaid()?.site.id,"L04",newbie.notice);
assert.equal(guards.size,1);
assert.equal(store.account(newbie.id).count,1);
assert(!store.account(newbie.id).banUntil);
assert.deepEqual(newbie.location,{x:1713.5,y:22,z:931.5});
assert.deepEqual(newbie.opts.facingLocation,{x:1711.5,y:23.5,z:931.5});
const door=makeBlock({x:1711,y:22,z:931},'minecraft:spruce_door');
const doorEvent={block:door,player:newbie,cancel:false};
subs.use(doorEvent);subs.on(doorEvent);assert(!doorEvent.cancel);
subs.break(doorEvent);assert(doorEvent.cancel);
const here=R.currentRaid(),keeper=here.keeper;
assert.equal(keeper.armed,true);
flushCards();
const lootBefore=drops.length,audioBefore=audio.length,priorCards=cards.length;
system.sendScriptEvent=(id,msg)=>{assert.equal(id,'sapi:reward_toast');receiveDropPacket(msg)};
let guardDamage=0,sounds=0;
// A scripted ray has no native projectile. Mirror Bedrock's rejection
// instead of counting every applyDamage call as successful.
newbie.applyDamage=(n,source)=>{
 if(source.cause==="projectile")throw Error("Unsupported functionality: Cause 'projectile' is not valid.");
 assert.equal(source.cause,"entityAttack");
 assert.equal(source.damagingEntity,keeper);
 guardDamage+=n;
 return true;
};
overworld.playSound=()=>sounds++;
overworld.getEntitiesFromRay=()=>[{entity:newbie,distance:4}];
env.defendOutpost(here,[newbie],10);assert.equal(guardDamage,0);
newbie.location={x:1681.5,y:22,z:928.5};newbie.blocked=true;
env.defendOutpost(here,[newbie],20);assert.equal(guardDamage,0);
newbie.blocked=false;env.defendOutpost(here,[newbie],40);assert.equal(guardDamage,10);
env.defendOutpost(here,[newbie],60);assert.equal(guardDamage,10);assert.equal(sounds,1);
overworld.getEntitiesFromRay=()=>[{entity:b,distance:2},{entity:newbie,distance:4}];
env.defendOutpost(here,[newbie],100);assert.equal(guardDamage,10);
let shots=0;
newbie.runCommand=cmd=>{
 shots++;
 subs.script({sourceEntity:newbie,id:'sapi:manor_hit',message:cmd.slice('scriptevent sapi:manor_hit '.length)});
 return {successCount:1};
};
for(let n=0;n<7;n++){
 const volley=new Map();
 for(let i=0;i<8;i++)recordImpact(newbie,boards[i%4].location,{damage:6,damageDropOff:.05},5,volley);
 flushImpacts(newbie,volley);
 if(!n)assert.equal(here.panelHp,204);
 if(n===5)assert(boards.every(b=>!b.isAir));
}
assert.equal(shots,7);assert(boards.every(b=>b.isAir));assert.equal(here.changes.length,4);

for(const [x,y,z]of [[1686,23,920],[1677,23,913],[1682,27,914],[1686,23,912],[1677,23,922],[1677,27,914],[1686,27,919]]){for(let j=0;j<7;j++)attack(newbie,x,"siege",y,z);flushCards();}
assert.equal(drops.length,lootBefore+7);assert.equal(R.currentRaid().opened.length,7);
delete system.sendScriptEvent;
assert.equal(audio.length,audioBefore+7);assert.equal(snapshots.size,0);
assert.equal(cards.length,priorCards+7);
for(const card of cards.slice(priorCards)){assert.equal(card.id,newbie.id);assert.match(card.text,/^~rw~.*↓/);}
for(const stack of drops.slice(lootBefore)){
 assert(cards.slice(priorCards).some(c=>c.text.endsWith('+'+stack.amount)&&c.text.includes(rulesName(stack.typeId))));
}
function rulesName(id){return Function(read('rewardNames')+';return rewardNames;')()[id][0];}
for(const [x,y,z]of [[1686,23,920],[1677,23,913],[1682,27,914],[1686,23,912],[1677,23,922],[1677,27,914],[1686,27,919]])assert(overworld.getBlock({x,y,z}).isAir);
R.leaveRaid(newbie);assert.equal(guards.size,0);assert(boards.every(b=>!b.isAir));
assert.equal(R.currentRaid().phase,'restore');assert.equal(R.currentRaid().stashes.length,6);
assert.equal(jobs.size,1);await R.recoverRaid();assert.equal(jobs.size,1);
for(let step=0;step<5&&jobs.size;step++){const [job,fn]=[...jobs][0];jobs.delete(job);fn();}assert(!R.currentRaid());
makeBlock({x:1713,y:22,z:931},'minecraft:cobblestone');
await R.startRaid([newbie],"outpost");assert.equal(newbie.location.x,1714.5);assert.equal(R.currentRaid().opened.length,0);assert.equal(guards.size,1);
R.leaveRaid(newbie);await R.startRaid([newbie],"outpost");assert(!R.currentRaid());assert.equal(guards.size,0);
// The third chapter uses the real L04 destruction/restore path, without account charges or repeatable loot.
const logs=[],oldCount=store.account(newbie.id).count,oldLoot=drops.length;
newbie.runCommand=cmd=>{logs.push(cmd);return {successCount:1};};
await R.startRaid([newbie],"lesson");assert(!R.currentRaid());
newbie.addTag("hope_l04_intro");
await R.startRaid([newbie,b],"lesson");assert(!R.currentRaid());
await R.startRaid([newbie],"lesson");
assert(R.currentRaid()?.lesson);assert.equal(store.account(newbie.id).count,oldCount);
newbie.location={x:1681.5,y:23,z:925};
for(let j=0;j<7;j++)attack(newbie,1686,"siege",23,920);
assert(!R.currentRaid().opened.length);
R.leaveRaid(newbie);assert(!newbie.hasTag("hope_l04_done"));
assert(logs.includes("scriptevent hope:lesson aborted"));
await R.startRaid([newbie],"lesson");assert(R.currentRaid()?.lesson);
newbie.location={x:1681.5,y:23,z:925};
attack(newbie,1681,"siege",23,923);
assert(R.currentRaid().brokeIn);
for(let j=0;j<7;j++)attack(newbie,1686,"siege",23,920);
assert.equal(R.currentRaid().opened.length,1);
assert.equal(drops.length,oldLoot);
assert(!newbie.hasTag("hope_l04_done"));
R.leaveRaid(newbie);assert(newbie.hasTag("hope_l04_done"));
assert.equal(store.account(newbie.id).count,oldCount);
assert(boards.every(b=>!b.isAir));assert(!overworld.getBlock({x:1686,y:23,z:920}).isAir);
assert.deepEqual(logs.filter(t=>t.startsWith("scriptevent hope:lesson ")).map(t=>t.split(" ").at(-1)),["entry","aborted","entry","wall","file","return"]);
await R.startRaid([newbie],"lesson");assert(!R.currentRaid());
newbie.removeTag("hope_l04_intro");flushCards();
subs.spawn({player:a});subs.spawn({player:b});
const ar=store.homes(a.id)[0];const arRecord=store.record(ar);
arRecord.insured=now+rules.DAY;store.commit(ar,arRecord);
await R.startRaid([a,b],"auto");
assert.equal(R.currentRaid()?.site.id,"L04",a.notice);
assert.equal(store.record(ar).insured,now+rules.DAY);
assert.equal(guards.size,1);
jobs.clear();R=raid();await R.recoverRaid();assert.equal(guards.size,0);assert(!R.currentRaid());

// Management and combat have separate routes, even for a player with both home types.
let page,pick;
env.ActionFormData=class{
 buttons=[];
 title(x){this.name=x;return this} body(x){this.text=x;return this}
 button(x){this.buttons.push(x);return this}
 button1(x){return this.button(x)} button2(x){return this.button(x)}
};
env.MessageFormData=env.ActionFormData;
Utils.showForm=(player,form,cb)=>{page=form;pick=i=>cb({selection:i});};
Utils.tell=(player,msg)=>player.last=msg;
env.retryReturn=()=>{};
const api=load("manor","Manors").Manors;
now+=2*rules.DAY;
api.open(b,()=>{});
assert.equal(page.name,"§6动荡之城");
assert(!page.buttons.some(t=>/保险|升级/.test(t)));
const plans=api.managementActions(b,()=>{});
assert.equal(plans.length,1);
assert.match(plans[0][0],/L13.*保险/);
plans[0][1]();
pick(page.buttons.findIndex(t=>t.startsWith("财产保险")));
assert.equal(page.name,"§6联盟财产保险");
assert(page.buttons[0].includes("1600"));
const oldBalance=b.money;
pick(0);assert.equal(b.money,oldBalance);pick(1);
assert.equal(b.money,oldBalance-1600);
assert(store.record(villa).insured>now);
assert.match(api.managementActions(a,()=>{})[0][0],/野外营地.*保险/);

// Exercise fireBullet through the cross-pack transport at the screenshot's entrance.
const srcGun=name=>readFileSync(new URL('../../test_guns_2d_addon/test_guns_bp/scripts/feature/utils/'+name+'.js',import.meta.url),'utf8');
const rayLib=Function(srcGun('raycastUtils').replaceAll("export ","")+";return {bulletFilterFor,resolveBlockRaycastHit}")();
const fireEnv={...rayLib,recordImpact,flushImpacts,FireMode:{SHOTGUN:1},pvpCanAttack:()=>true,
 getMuzzle:p=>({location:p.getHeadLocation()}),clipSegment:()=>({blocked:false}),
 RecoilManager:{beginShot:()=>({}),getShotDirection:(_,g,v)=>v},
 legendaryTrails:new Map(),LegendaryGunSkills:{supports:()=>false},drawBulletTracer:()=>{}};
const shootSource=srcGun("shootUtils");
const fire=Function(...Object.keys(fireEnv),shootSource.slice(shootSource.indexOf("function processBulletRay(")).replaceAll('export ','')+';return fireBullet;')(...Object.values(fireEnv));
const rayUser=person('ray-test');
rayUser.addTag('sapi_manor_raider');
rayUser.getViewDirection=()=>({x:0,y:0,z:-1});
rayUser.getHeadLocation=()=>({x:1681.5,y:24.5,z:928.5});
rayUser.runCommand=t=>{sent.push(t);return {successCount:1}};
let pellet=0;
overworld.getEntitiesFromRay=()=>[];
overworld.getBlockFromRay=()=>({block:boards[1+2*((pellet++)%2)],face:'south',faceLocation:{x:.5,y:.5,z:1}});
fire(rayUser,{id:'test_gun:usas12',type:'shotgun',stats:{damage:6,damageDropOff:.05,maxRange:35}});
assert.equal(pellet,8);
assert.equal(sent.length,1);
const rayMessage=sent.pop().split(' ');
assert.equal(rayMessage.length,11);
assert.equal(rayMessage[2],'round');
assert.equal(rayMessage[3],'1681');assert.equal(rayMessage[7],'1682');
assert(+rayMessage[6]>18&&+rayMessage[6]<20);
// Four pellets on each cell, one block farther sideways for the second group.
for(const [idx,dx] of [[6,0],[10,1]]){
 const predicted=4*6*(1-Math.hypot(dx,4.47)*.05);
 assert(Math.abs(+rayMessage[idx]-predicted)<1e-6);
}
// Bedrock consumes use on interactive blocks before normal item-start input.
const entry=readFileSync(new URL('../../test_guns_2d_addon/test_guns_bp/scripts/main.js',import.meta.url),'utf8');
const tapJobs=[],weapon={id:'test_gun:usas12',mode:'auto'};
const near={...rayUser,isValid:true,selectedSlotIndex:0};
near.getHeadLocation=()=>({x:1678,y:24.5,z:914});
const chest=overworld.getBlock({x:1677,y:23,z:913});
const tapEvent={player:near,block:chest,itemStack:{typeId:weapon.id}};
let spent=0,reloading=false,tapTrigger=false;
const manager={playerShooting:new Map(),playerCooldowns:new Map(),setTriggerState:(_,down)=>tapTrigger=down,
 tick(p,g){assert.equal(g,weapon);assert(tapTrigger);spent++;this.playerCooldowns.set(p.id,5)}};
const tapEnv={getGunById:id=>id===weapon.id?weapon:null,getHeldGun:()=>({gun:weapon,item:tapEvent.itemStack}),
 pvpCanAttack:()=>true,pvpWeaponAllowed:()=>true,ReloadManager:{isReloading:()=>reloading},FireMode:{AUTO:'auto'},
 ShootManager:manager,system:{run:fn=>tapJobs.push(fn)}};
const tap=Function(...Object.keys(tapEnv),entry.slice(entry.indexOf('function raidContainerInput'),entry.indexOf('class AddonController'))+';return Object.assign(raidContainerInput,{tickRaidInput});')(...Object.values(tapEnv));
const flush=()=>{while(tapJobs.length)tapJobs.shift()()};
assert(!tap({...tapEvent,block:wall}));near.removeTag('sapi_manor_raider');assert(!tap(tapEvent));
near.addTag('sapi_manor_raider');assert(tap(tapEvent));assert(tapEvent.cancel);assert.equal(spent,0);
tap(tapEvent);flush();assert.equal(spent,1);assert(!tapTrigger);
manager.playerCooldowns.clear();tap(tapEvent);near.selectedSlotIndex++;flush();assert.equal(spent,1);
tap(tapEvent);reloading=true;flush();assert.equal(spent,1);
reloading=false;tap(tapEvent);near.removeTag('sapi_manor_raider');flush();assert.equal(spent,1);
// A single repeated interaction keeps the ordinary firing tick running between block events.
near.addTag('sapi_manor_raider');near.selectedSlotIndex=0;manager.playerCooldowns.clear();
tapEnv.system.currentTick=20;
tap({...tapEvent,isFirstEvent:false});flush();assert(tapTrigger);
for(let tick=21;tick<25;tick++){
 tapEnv.system.currentTick=tick;tap.tickRaidInput(near,tapEnv.getHeldGun());assert(tapTrigger);
}
tapEnv.system.currentTick=25;tap.tickRaidInput(near,tapEnv.getHeldGun());assert(!tapTrigger);
near.removeTag('sapi_manor_raider');
// Snapshot failure preserves protected inventory. Neither an empty payout nor
// hitting an already processed container may play a reward sound.
const protectedBag=bag(27);
protectedBag.setItem(2,item('minecraft:written_book',1,{nameTag:'bound'}));
const protectedChest=makeBlock({x:813,y:10,z:806},'minecraft:chest',protectedBag);
const unavailableStore={...overworld,runCommand:()=>({successCount:0})};
const attempted={site:o,level:1,token:'failed',hp:new Map(),opened:[],changes:[]};
flushCards();const priorAudio=audio.length,priorPackets=packets.length;
env.breach(attempted,unavailableStore,protectedChest,1000,()=>{},false,a);
assert(!protectedChest.isAir);
assert.equal(protectedBag.getItem(2).nameTag,'bound');
env.breach(attempted,unavailableStore,protectedChest,1000,()=>{},false,a);
assert.equal(attempted.opened.length,1);assert.equal(audio.length,priorAudio);
const retryCache={site:o,level:1,token:'pending',hp:new Map(),opened:[],changes:[]};
env.breach(retryCache,overworld,protectedChest,1000,()=>{},false,a);
assert(protectedChest.isAir);assert.equal(snapshots.size,1);
assert.equal(env.restoreBlocks(unavailableStore,retryCache),1);
assert.equal(snapshots.size,1);assert(protectedChest.isAir);
assert.equal(env.restoreBlocks(overworld,retryCache),0);
assert.equal(snapshots.size,0);assert(!protectedChest.isAir);
assert.equal(protectedBag.getItem(2).nameTag,'bound');flushCards();
assert.equal(audio.length,priorAudio);assert.equal(packets.length,priorPackets);

// Feed the same two successful drops to the normal daily crate path and to
// the manor. Compare every card and sound including the rare-part cue.
const compareBag=bag(27);
compareBag.setItem(0,item('minecraft:iron_ingot',60));
compareBag.setItem(1,item('test_gun:part_kevlar_sheet',40));
const compareBox=makeBlock({x:815,y:12,z:803},'minecraft:chest',compareBag);
const compareRun={...scene(),token:"compare"};
const dailyBridge=readFileSync(new URL('../../daily_world_events_addon/daily_events_bp/scripts/rewards/toast.js',import.meta.url),'utf8');
const dailyJobs=[];
const dailyNotice=Function('system',dailyBridge.replace(/^import .*$/gm,'').replaceAll('export ','')+';return notice;')({
 run:fn=>dailyJobs.push(fn),sendScriptEvent:(id,msg)=>toastApi.receiveRewards(msg)
});
const mark=cards.length,soundMark=audio.length,packetMark=packets.length;
let firstRoll=true;
MathMock.random=()=>{if(firstRoll){firstRoll=false;return .5;}return .01;};
env.breach(compareRun,overworld,compareBox,1000,()=>{},false,b);
MathMock.random=()=>.01;flushCards();
assert.equal(packets.length,packetMark+1);assert.equal(packets.at(-1)[0],b.id);
assert.deepEqual(packets.at(-1)[1],[['item',3,'minecraft:iron_ingot','','',true],['item',2,'test_gun:part_kevlar_sheet','','',true]]);
assert.deepEqual(audio.slice(soundMark),['apoc.reward.mail','apoc.reward.supplies']);
assert.equal(cards.length,mark+2);
dailyNotice(b,3,{id:'minecraft:iron_ingot'},true,'common');
dailyNotice(b,2,{id:'test_gun:part_kevlar_sheet'},true,'common');
while(dailyJobs.length)dailyJobs.shift()();
flushCards();
assert.deepEqual(cards.slice(mark,mark+2),cards.slice(mark+2));
assert.deepEqual(audio.slice(soundMark,soundMark+2),audio.slice(soundMark+2));
assert.equal(env.restoreBlocks(overworld,compareRun),0);
assert.equal(compareBag.getItem(0).amount,57);assert.equal(compareBag.getItem(1).amount,38);
console.log('PASS AI outpost, offline owner, 2 raiders, cooldowns, tier/insurance, safe caps, transactions, protected loot, double chest, recovery, siege and cleanup');

// Simulate an isolated planar wall and check the per-impact work budget.
{
 const raidSrc=readFileSync(new URL('../sapi_server_bp/scripts/modules/manorRaid.js',import.meta.url),'utf8');
 const active={phase:'active',end:1000,site:{}}, touched=[];
 const scope={active,stamp:()=>1,member:()=>({}),canJoin:()=>true,nearby:()=>true,system:{currentTick:1},
  dim:()=>({getBlock:pos=>({location:pos,isAir:pos.z!==0})}),inside:()=>true,
  breach:(_,d,b,power)=>{touched.push({...b.location,power});return '建筑';},Utils:{actionbar(){}}};
 const strike=Function(...Object.keys(scope),raidSrc.slice(raidSrc.indexOf('function strike('),raidSrc.indexOf('function manual('))+';return strike;')(...Object.values(scope));
 strike(active,{},[[0,0,0,180]],'siege',75);
 assert.equal(touched.length,9);assert.equal(touched.filter(q=>q.power===60).length,4);
 touched.length=0;strike(active,{},[[0,0,0,180]],'burst',75);assert.equal(touched.length,3);
}
