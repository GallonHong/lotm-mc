import * as deployment from '../sapi_server_bp/scripts/modules/pvp/deployment.js';
import * as rules from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG as C,inBounds,onPoint} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
const source=readFileSync(new URL('../sapi_server_bp/scripts/modules/pvp/bots.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replace('export class Bots','class Bots');
const signal=()=>({subscribe(fn){this.fn=fn;},unsubscribe(fn){assert.equal(fn,this.fn);this.fn=null;}});
const afterEvents={entityDie:signal(),entityHurt:signal()};
let timer,blocked=true,shots=0;
const system={currentTick:0,runInterval(fn,period){assert.equal(period,2);timer=fn;return 1;},clearRun(){timer=null;}};
function advance(ticks){for(let i=0;i<ticks;i+=2){system.currentTick+=2;timer();}}
const entities=[];
const d={id:C.dimension,spawnEntity(typeId,location){
 const tags=new Set(),hp={effectiveMax:20,setCurrentValue(v){this.currentValue=v;}};
 const e={id:String(entities.length+1),typeId,location,dimension:d,events:[],commands:[],
  addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),hasTag:t=>tags.has(t),isValid:()=>!e.removed,
  remove(){e.removed=true;},triggerEvent(t){this.events.push(t);},runCommand(c){this.commands.push(c);},
  getComponent:()=>hp,addEffect(id,_,opts){if(id==='health_boost')hp.effectiveMax+=4*(opts.amplifier+1);},
  getHeadLocation(){return {...this.location,y:this.location.y+1.5};},setRotation(){},setProperty(){},
  tryTeleport(p){this.location=p;return true;}};
 entities.push(e);return e;
},getEntities:({type,tags})=>entities.filter(e=>e.isValid()&&e.typeId===type&&tags.every(t=>e.hasTag(t))),
 getBlock:()=>({isAir:false,isLiquid:false}),getBlockFromRay:()=>blocked,playSound(){},
 spawnParticle(name){assert.equal(name,'test_gun:directional_tracer');shots++;}};
const world={afterEvents,getDimension:()=>d};
const point={x:C.red.x,y:C.red.y,z:C.red.z+45};
const m={phase:'ACTIVE',id:'match',players:['1','2'],stats:{1:{team:'red',rescues:0},2:{team:'blue',kills:0}},points:[point,point],remaining:600,downed:{}};
const red=d.spawnEntity('minecraft:player',C.red),blue=d.spawnEntity('minecraft:player',C.blue);
for(const e of [red,blue])e.addTag('pvp:active');
const PvpRescue={clearLine:()=>!blocked,enemyId:source=>source?.id,revive(e){e.removeTag('pvp:downed');delete m.downed[e.id];}};
const env={probeWall:()=>null,...rules,...deployment,botFortify(){},C,inBounds,onPoint,world,system,PvpRescue,R:{rescueTicks:100,bleedTicks:600,radius:2.8},
 visible:()=>!blocked,findCover:()=>null,shoot:(b,actors,enemy)=>{shots++;b.e.triggerEvent('apoc:bot_fire');b.e.runCommand('scriptevent tg:bot_hit '+enemy.id);},
 route:(p,q)=>[q],Math:Object.assign(Object.create(Math),{random:()=>0}),
 MolangVariableMap:class{setVector3(){}setFloat(){}setColorRGB(){}},
 botLoadout:(team,index)=>({gun:'test_gun:ak47',armor:'test:vest',shield:index?'':'test:shield',tags:['gene:1'],healthBonus:8,regen:2,sound:'test',magazine:2,interval:4,reload:10,range:35})};
const Bots=Function(...Object.keys(env),source+'\nreturn Bots;')(...Object.values(env));
const seat=id=>entities.find(e=>e.isValid()&&e.hasTag('pvp:seat:'+id));
const kill=(deadEntity,damagingEntity)=>{afterEvents.entityDie.fn({deadEntity,damageSource:{damagingEntity}});deadEntity.remove();};
Bots.start(m,[red,blue]);
assert.equal(Object.keys(m.botStats).length,6);
for(const team of ['red','blue']){
 const seats=Object.values(m.botStats).filter(r=>r.team===team);
 assert.equal(seats.filter(r=>r.skill==='精英').length,1);
}
assert.equal(new Set(Object.values(m.botStats).map(r=>r.name)).size,6);
assert.equal(m.botStats.bot_blue_0.name,'拉扎罗夫');
const b=seat('bot_red_0');
assert.equal(b.nameTag,'§c阿列克谢');
assert.ok(b.hasTag('gene:1')&&b.hasTag('pvp:participant'));
assert.equal(b.commands.length,3);assert.equal(b.getComponent().currentValue,28);
assert.deepEqual(Bots.occupants(m,C.red),{red:0,blue:0});
for(const tag of ['tg_flash_stunned','tg:rail_stunned']){
 b.addTag(tag);advance(10);assert.deepEqual(b.location,C.red);b.removeTag(tag);
}
advance(340);
assert.deepEqual(Bots.occupants(m,point),{red:3,blue:3});
assert.equal(m.botStats.bot_red_0.contribution,1);assert.equal(shots,0);
blocked=false;advance(4);assert.equal(shots,0,'no immediate shot on acquiring a target');
advance(24);assert.ok(shots>0);
assert.ok(b.events.includes('apoc:bot_fire')&&b.events.includes('apoc:bot_reload')&&b.events.includes('apoc:bot_ready'));
for(const e of entities)for(const c of e.commands.filter(c=>c.startsWith('scriptevent'))){
 const target=entities.find(t=>t.id===c.split(' ')[2]);
 assert.ok(target.hasTag(e.hasTag('pvp:team:red')?'pvp:team:blue':'pvp:team:red'));
}
const fired=b.commands.length;
b.addTag('tg_flash_stunned');advance(40);assert.equal(b.commands.length,fired);b.removeTag('tg_flash_stunned');
b.getComponent().currentValue=10;
afterEvents.entityHurt.fn({hurtEntity:b});advance(98);assert.equal(b.getComponent().currentValue,10);
advance(2);assert.equal(b.getComponent().currentValue,10.196);
afterEvents.entityHurt.fn({hurtEntity:blue,damageSource:{damagingEntity:b}});advance(80);assert.equal(b.getComponent().currentValue,10.196);
for(const foe of entities.filter(e=>e.hasTag('pvp:team:blue')))foe.addTag('pvp:protected');
blue.addTag('pvp:protected');
advance(46);kill(b,blue);advance(2);
const fallen=seat('bot_red_0');
assert.ok(fallen.hasTag('pvp:downed'));assert.equal(Bots.occupants(m,point).red,2);
advance(50);afterEvents.entityHurt.fn({hurtEntity:fallen});advance(52);assert.ok(fallen.hasTag('pvp:downed'));
advance(50);assert.ok(!fallen.hasTag('pvp:downed'));assert.equal(m.botStats.bot_red_0.deaths,0);
red.location=fallen.location;red.addTag('pvp:downed');m.downed[red.id]={stage:'DOWNED'};
advance(20);assert.ok(m.downed[red.id].botHelper&&m.downed[red.id].botTicks>0);
afterEvents.entityHurt.fn({hurtEntity:red});assert.equal(m.downed[red.id].botHelper,undefined);
advance(104);assert.ok(!red.hasTag('pvp:downed'));
kill(fallen,blue);advance(2);kill(seat('bot_red_0'),blue);
assert.equal(m.stats[2].kills,1);assert.equal(m.botStats.bot_red_0.deaths,1);
advance(C.respawnSeconds*20-2);assert.ok(!seat('bot_red_0'));advance(2);assert.ok(seat('bot_red_0').hasTag('pvp:protected'));
// A crouching player can also rescue a downed bot. An interrupted
// attempt must not carry progress to another helper.
const friend=seat('bot_red_1');
red.location=friend.location;
seat('bot_red_2').location=friend.location;
kill(friend,blue);advance(20);
assert.ok(Bots.nearDownedAlly(red));
assert.ok(!Bots.nearDownedAlly(blue));
assert.match(seat('bot_red_1').nameTag,/救援/);
red.isSneaking=true;advance(52);
assert.match(seat('bot_red_1').nameTag,/50%/);
red.isSneaking=false;advance(2);
red.isSneaking=true;advance(100);
assert.ok(seat('bot_red_1').hasTag('pvp:downed'));
advance(2);
assert.ok(!Bots.nearDownedAlly(red));
assert.doesNotMatch(seat('bot_red_1').nameTag,/救援|倒地/);
assert.equal(m.stats[1].rescues,1);
assert.ok(!seat('bot_red_1').hasTag('pvp:downed'));
red.isSneaking=false;
blocked=true;kill(seat('bot_red_1'),blue);
advance(600);
assert.equal(m.stats[2].kills,2);assert.equal(m.botStats.bot_red_1.deaths,1);
// An isolated bot gives up only after three continuous seconds without help.
// A nearby player need not already be crouching to reset the grace period.
const isolated=seat('bot_red_2');
isolated.location={...point,x:point.x-40};
blue.location=isolated.location;
kill(isolated,blue);advance(58);
assert.ok(seat('bot_red_2').hasTag('pvp:downed'));
red.location={...isolated.location,x:isolated.location.x+12};advance(80);
assert.ok(seat('bot_red_2').hasTag('pvp:downed'));
red.location=point;advance(60);
assert.ok(seat('bot_red_2').hasTag('pvp:downed'));
advance(2);
assert.ok(!seat('bot_red_2'));
assert.equal(m.stats[2].kills,3);assert.equal(m.botStats.bot_red_2.deaths,1);
advance(C.respawnSeconds*20-2);assert.ok(!seat('bot_red_2'));
advance(2);assert.ok(seat('bot_red_2').hasTag('pvp:protected'));
// All teammates down: no grace period for bots, no forced player surrender.
red.addTag('pvp:downed');m.downed[red.id]={stage:'DOWNED'};
const redSeats=[0,1,2].map(i=>'bot_red_'+i);
for(const id of redSeats)kill(seat(id),blue);
advance(2);
assert.ok(redSeats.every(id=>!seat(id)));
assert.equal(m.stats[2].kills,6);
assert.ok(red.hasTag('pvp:downed'));
advance(C.respawnSeconds*20-2);assert.equal(m.stats[2].kills,6);
advance(2);assert.ok(redSeats.every(id=>seat(id)?.hasTag('pvp:protected')));
m.players.pop();Bots.tick(m,[red]);Bots.tick(m,[red]);assert.equal(Object.keys(m.botStats).length,7);
const outsider=d.spawnEntity('apoc:pvp_bot',C.blue);outsider.addTag('pvp:match:other');
Bots.clear(m);assert.ok(outsider.isValid());assert.equal(timer,null);assert.equal(afterEvents.entityDie.fn,null);
assert.ok(!entities.some(e=>e.isValid()&&e.hasTag('pvp:match:match')));
// Seven initial models must never materialize in a single update.
const stageMatch={...m,id:'stage',phase:'COUNTDOWN',botStats:{}};
const count=()=>entities.filter(e=>e.isValid()&&e.hasTag('pvp:match:stage')).length;
const start=system.currentTick;
let previous=0;
const staged=await Bots.stage(stageMatch,async n=>{
 assert(count()-previous<=1);previous=count();system.currentTick+=n;
},()=>assert.equal(stageMatch.phase,'COUNTDOWN'));
assert.equal(system.currentTick-start,20);assert.equal(staged.length,7);
assert(staged.every(b=>!b.e.hasTag('pvp:active')&&b.e.hasTag('pvp:protected')));
stageMatch.phase='ACTIVE';Bots.start(stageMatch,[red],null,null,staged);
assert.equal(count(),7);assert(staged.every(b=>b.e.hasTag('pvp:active')&&b.safeUntil===system.currentTick+80));
Bots.clear(stageMatch);assert.equal(count(),0);
stageMatch.phase='COUNTDOWN';
await assert.rejects(Bots.stage(stageMatch,async()=>{},()=>{if(count()===2)throw Error('cancel');}),/cancel/);
Bots.clear(stageMatch);assert.equal(count(),0);
console.log('PvP bots: composition, cover, fire/reload, regeneration, rescues, respawn, backfill and scoped cleanup passed');
