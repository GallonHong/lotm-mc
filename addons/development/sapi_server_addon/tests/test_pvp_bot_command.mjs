import * as deployment from '../sapi_server_bp/scripts/modules/pvp/deployment.js';
import * as rules from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PVP_CONFIG as C, inBounds, onPoint } from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import { route, patrolPath } from '../sapi_server_bp/scripts/modules/pvp/botRoutes.js';

const source=readFileSync(new URL('../sapi_server_bp/scripts/modules/pvp/bots.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replace('export class Bots','class Bots');
const system={currentTick:0};
const env={probeWall:()=>null,...rules,...deployment,botFortify(){},C,inBounds,onPoint,route,patrolPath,system,R:{radius:2.8,rescueTicks:100},
 PvpRescue:{clearLine:()=>true},visible:()=>false};
const {Bots,bind,update,turn,glance,rescue,finishLife,directedGoal}=Function(...Object.keys(env),source+
 '\nreturn {Bots,bind:s=>arena=s,update,turn,glance,rescue,finishLife,directedGoal};')(...Object.values(env));
function person(id,typeId='minecraft:player'){
 const tags=new Set(['pvp:active']);
 return {id,typeId,tags,location:{...C.red},dimension:{id:C.dimension,getBlock:()=>({isAir:false})},
  runCommand:()=>({successCount:1}),addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),hasTag:t=>tags.has(t),isValid(){return !this.removed;},remove(){this.removed=true;},
  getComponent:()=>({currentValue:17,effectiveMax:24,setCurrentValue(){}}),
  getHeadLocation(){return {...this.location,y:this.location.y+1.6};},
  setProperty(){},setRotation(r){this.rotation=r;},getRotation:()=>({x:0,y:0}),
  tryTeleport(v){this.location=v;return true;},triggerEvent(){},removeTag:t=>tags.delete(t)};
}
function fixture(size){
 system.currentTick=0;
 const live=Array.from({length:size},(_,i)=>person('p'+i));
 const m={phase:'ACTIVE',players:live.map(e=>e.id),points:rules.freshFronts(),remaining:600,stats:{},botStats:{},downed:{}};
 for(const p of live)m.stats[p.id]={team:'red',kills:0};
 const bots=Array.from({length:4-size},(_,index)=>{
  const id='bot_red_'+index,e=person('entity'+index,'apoc:pvp_bot');
  m.botStats[id]={name:'队友'+index,team:'red',deaths:0,rescues:0};
  return {id,e,index,team:'red',kit:{gun:"test_gun:ak47",magazine:30},entityId:e.id,holdUntil:0,depart:0,rest:0,stuck:0,next:10000};
 });
 const s={m,bots,live,jobs:new Map(),requests:new Map(),waves:{},radio:{}};
 bind(s);return s;
}
{
 const s=fixture(1),{m,live:[p],bots}=s;
 assert.match(Bots.command(m,p,'move',{x:0,y:0,z:0}),/战区/);
 assert.match(Bots.command(m,p,'follow'),/^3/);
 p.location={...C.red,z:C.red.z+5};
 update(s);assert.ok(bots.every(b=>b.e.location.z>C.red.z));
 assert.equal(Bots.status(m).length,3);
 assert.equal(Bots.status(m)[0].health,17);
 assert.equal(Bots.actorId(bots[0].e),bots[0].id);
 assert.equal(Bots.actorId(p),null);
 Bots.command(m,p,'free');assert.ok(bots.every(b=>!b.order));
 Bots.command(m,p,'support');assert.equal(bots.filter(b=>b.order).length,1);
 p.tags.add('pvp:dead');update(s);assert.ok(bots.every(b=>!b.order));
}
{
 const s=fixture(2),{m,bots:[a,b],live:[p,q]}=s;
 Bots.command(m,p,'follow');Bots.command(m,q,'move',C.points[1]);
 assert.equal(a.order.owner,p);assert.equal(b.order.owner,q);
 for(const kind of ['attack','defend','gather']){
  Bots.command(m,q,kind);assert.equal(a.order.kind,'follow');assert.equal(b.order.kind,kind);
 }
 Bots.command(m,q,'attack');m.points[0]=C.points[1];update(s);assert.equal(b.order,null);
 m.players.shift();update(s);assert.equal(a.order,null);
 assert.match(Bots.command(m,q,'follow'),/^2/);
}
{
 const s=fixture(3),{m,bots:[b],live:[p,q]}=s;
 Bots.command(m,p,'follow');system.currentTick=299;Bots.command(m,q,'follow');assert.equal(b.order.owner,p);
 system.currentTick=300;Bots.command(m,q,'follow');assert.equal(b.order,null);
 Bots.command(m,p,'follow');assert.equal(b.order.owner,p);
 p.tags.add('pvp:downed');m.downed[p.id]={stage:'DOWNED'};p.location={...C.red,z:C.red.z+25};
 assert.match(Bots.command(m,p,'rescue'),/救援/);
 update(s);assert.ok(b.rescuing);assert.equal(b.order,null);
 p.tags.delete('pvp:downed');update(s);assert.equal(s.requests.size,0);assert.equal(b.rescuing,false);
 assert.equal(Bots.status({}).length,0);
}
{
 const {m,live:[p]}=fixture(4);
 assert.match(Bots.command(m,p,'attack'),/真人/);
}
{
 const s=fixture(1),{bots:[b,h],m}=s;
 b.downUntil=600;b.e.tags.add('pvp:downed');b.baseName='倒地队友';
 let revived,eliminated;
 s.onRevive=id=>revived=id;s.onElimination=(id,k)=>eliminated=[id,k];
 rescue(s,[b,h],0);system.currentTick=50;
 assert.equal(Bots.status(m)[0].rescueTicks,50);assert.equal(Bots.status(m)[0].bleedTicks,550);
 rescue(s,[b,h],100);assert.equal(revived,b.id);
 b.attacker='winner';m.stats.winner={team:'blue',kills:0};
 finishLife(m,b);assert.deepEqual(eliminated,[b.id,'winner']);
 assert.equal(m.stats.winner.kills,1);assert.equal(Bots.status(m)[0].dead,true);
}
{
 const {bots:[b]}=fixture(1);
 b.look={x:0,y:179};assert.equal(turn(b,0,-178).y,-178);
 b.lookAt={x:25,y:0};glance(b,0);assert.equal(b.e.rotation.x,13);assert.equal(b.e.rotation.y,-148);
 b.level={pitch:10,yaw:21};b.look={x:0,y:0};assert.deepEqual(turn(b,25,90),{x:10,y:21});
 b.level={pitch:19,yaw:46};b.look={x:0,y:0};assert.deepEqual(turn(b,25,90),{x:19,y:46});
 const goal=directedGoal(b,C.points[1],0);
 assert.ok(goal.road.length>10);assert.equal(directedGoal(b,C.points[1],100),goal);
 assert.deepEqual(goal.road.at(-1),C.points[1]);
}
{
 const s=fixture(3),b=s.bots[0],hp={currentValue:6,effectiveMax:30,setCurrentValue(v){this.currentValue=v;}};
 b.e.getComponent=()=>hp;b.e.nameTag='队友';b.kit.regen=1;b.healAt=0;b.bandageReady=0;
 update(s);assert.equal(hp.currentValue,6+30*.004);assert.match(b.e.nameTag,/包扎/);
 system.currentTick=28;update(s);assert.equal(hp.currentValue,6+30*.004);
 system.currentTick=30;update(s);assert.equal(hp.currentValue,6+30*.004+8+30*.08);assert.equal(b.e.nameTag,'队友');
 hp.currentValue=4;system.currentTick=340;update(s);assert.ok(b.bandage);
 b.healAt=442;system.currentTick=342;update(s);assert.ok(!b.bandage);assert.equal(hp.currentValue,4+30*.004);
}
console.log('PvP AI radio: team sizes 1–4, overrides, rescue priority, status, callbacks, bandaging and animation passed');
