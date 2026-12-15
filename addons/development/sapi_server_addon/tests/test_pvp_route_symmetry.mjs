import * as deployment from '../sapi_server_bp/scripts/modules/pvp/deployment.js';
import * as rules from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG as C,inBounds,onPoint,teamFor} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import {route,patrolPath} from '../sapi_server_bp/scripts/modules/pvp/botRoutes.js';
import {detour} from '../sapi_server_bp/scripts/modules/pvp/botDetour.js';
import {botLoadout} from '../sapi_server_bp/scripts/modules/pvp/botLoadouts.js';

const read=file=>readFileSync(new URL(file,import.meta.url));
const source=read('../sapi_server_bp/scripts/modules/pvp/bots.js').toString().replace(/^import .*$/gm,'').replace('export class Bots','class Bots');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const length=(start,path)=>path.reduce((sum,q,i)=>sum+distance(q,path[i-1]??start),0);

// Read only the primary block indices and the palette from these little-endian
// 48 × 30 × 40 district tiles. Fail if the exported surface format changes.
const tiles=new Map();
function tile(x,z){
 const key=x*512+z;
 if(tiles.has(key))return tiles.get(key);
 const raw=read('../sapi_server_bp/structures/sapi/district_'+x+'_'+z+'.mcstructure');
 const index=raw.indexOf('block_indices')+13;
 assert.equal(raw.readUInt8(index+5),3);
 assert.equal(raw.readInt32LE(index+6),48*30*40);
 let at=raw.indexOf('block_palette')+13;
 assert.equal(raw[at++],10);
 const count=raw.readInt32LE(at);at+=4;
 function string(){
  const n=raw.readUInt16LE(at);at+=2;
  const s=raw.toString('utf8',at,at+n);at+=n;return s;
 }
 function compound(){
  const data={};
  while(raw[at]){
   const type=raw[at++],name=string();
   if(type===10)data[name]=compound();
   else if(type===8)data[name]=string();
   else if(type===1)data[name]=!!raw[at++];
   else if(type===3){data[name]=raw.readInt32LE(at);at+=4;}
   else assert.fail('unexpected palette tag '+type);
  }
  at++;return data;
 }
 const palette=Array.from({length:count},compound);
 const lookup=(i,j,k)=>palette[raw.readInt32LE(index+10+4*((i*30+j)*40+k))];
 tiles.set(key,lookup);return lookup;
}
function block(x,y,z){
 x=Math.floor(x)-6304;z=Math.floor(z)-6336;
 const a=48*Math.floor(x/48),b=40*Math.floor(z/40);
 return tile(a,b)(x-a,Math.floor(y)-280,z-b);
}

// Reproduce a 0.6 x 1.8 body, support under gravity and open wooden doors.
// Combat, native entity pushing and arbitrary block collision shapes are out
// of scope. Do not infer win rates from these uncontested travel times.
function surface(){
 const opened=new Set();
 const key=(x,z)=>Math.floor(x)*200000+Math.floor(z);
 const dim={id:C.dimension,getBlock({x,y,z}){
  const {name,states}=block(x,y,z);
  return {typeId:name,isAir:name==='minecraft:air',isLiquid:/:(water|lava)$/.test(name),
   permutation:{getState:k=>k==='open_bit'&&opened.has(key(x,z))?true:states[k],withState:()=>true},
   setPermutation(){opened.add(key(x,z));}};
 }};
 function top(x,y,z){
  const {name,states}=block(x,y,z);
  if(/:air$|:ladder$|_sign$|_banner$|_button$|_pressure_plate$|:light_block/.test(name))return 0;
  if(name.endsWith('_door')&&(states.open_bit||opened.has(key(x,z))||
     states.upper_block_bit&&block(x,y-1,z).states.open_bit))return 0;
  if(name.endsWith('_trapdoor'))return states.open_bit?0:states.upside_down_bit?1:.1875;
  if(name.endsWith('_carpet'))return .0625;
  if(states['minecraft:vertical_half']==='bottom'&&!name.includes('double'))return .5;
  return /_wall$|_fence$/.test(name)?1.5:1;
 }
 let seq=0;
 dim.spawnEntity=(typeId,location)=>{
  const tags=new Set(),hp={effectiveMax:20,setCurrentValue(v){this.currentValue=v;}};
  return {id:String(++seq),typeId,dimension:dim,location,isValid:()=>true,
   addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),hasTag:t=>tags.has(t),getComponent:()=>hp,
   setProperty(){},triggerEvent(){},runCommand(){},addEffect(){},clearVelocity(){},
   tryTeleport({x,y,z},opts){
    assert(opts.checkForBlocks);
    let floor=0;
    for(let i=Math.floor(x-.3);i<=Math.floor(x+.3);i++)for(let k=Math.floor(z-.3);k<=Math.floor(z+.3);k++)
     for(let j=Math.floor(y)-2;j<y+1.8;j++){
      const h=top(i,j,k);
      if(!h)continue;
      if(j+h>y+.001)return false;
      floor=Math.max(floor,j+h);
     }
    if(![y,y-1].some(j=>block(x,j,z).name==='minecraft:ladder'))y=floor||y;
    this.location={x,y,z};return true;
   }};
 };
 return dim;
}

const teams=['red','blue'];
const sites=C.points.map(q=>({...q,site:q.id}));
assert.equal(teamFor(0,0),'red');
for(const team of teams)assert([0,1,2,3].filter(i=>botLoadout(team,i,'qa').shield).length<=1);
for(const [i,p] of sites.slice(0,2).entries()){
 const a=route(C.red,sites[i+3]),b=route(C.blue,p);
 assert.equal(a.length,b.length,'forward travel distance');
 assert.equal(route(C.red,p).length,route(C.blue,sites[i+3]).length,'return distance');
}

function run(start,goal,{legacy=false,reverse=false,human='red',id='qa',posts=false}={}){
 const dim=surface(),system={currentTick:0},world={getDimension:()=>dim};
 let queries=0;
 const env={probeWall:()=>null,...rules,...deployment,C,inBounds,onPoint,botLoadout,world,system,patrolPath,detour,
  route:(...args)=>{queries++;return route(...args);}};
 const {Bots,planPushes:advance,advanceSquad,bind}=Function(...Object.keys(env),source+
  ';return {Bots,planPushes,advanceSquad,bind:s=>arena=s};')(...Object.values(env));
 const m={id,players:human?['user']:[],stats:{user:{team:human}},botStats:{},points:[goal,goal],remaining:600};
 const s={m,bots:[],waves:{},radio:{},live:[]};
 bind(s);Bots.tick(m,[]);
 assert.equal(s.bots.length,human?7:8);
 if(reverse)s.bots.reverse();
 for(const b of s.bots){
  if(start)b.e.location={...(posts&&b.index?patrolPath(start.site||start.id,b.index-1).at(-1):start)};
  b.start=b.e.location;b.wait=0;
  // Omit combat, including target acquisition, but keep all navigation logic.
  b.next=Infinity;
 }
 const assigned=new Map();
 function planPushes(s,goal,assigned,now){
  m.points=[goal,goal]; // Stress both teams converging on the same destination.
  for(const b of s.bots)b.objective=goal;
  return advance(s,assigned,now);
 }
 planPushes(s,goal,assigned,0);
 const budget=queries;planPushes(s,goal,assigned,0);assert.equal(queries,budget,'no per-update lane scans');
 assert.notEqual(s.waves.red,s.waves.blue);
 for(const b of s.bots){
  if(legacy)b.lane=b.team==='red'?0:1;
  const path=route(b.start,goal,b.lane);
  b.length=length(b.start,path);
  b.shortest=length(b.start,route(b.start,goal,-1));
  if(!posts)assert(distance(b.start,path[0])<=3);
  for(let i=1;i<path.length;i++)assert(distance(path[i-1],path[i])<1.6,'unverified route seam');
 }
 for(let now=2;now<=1800&&s.bots.some(b=>!b.arrived);now+=2){
  system.currentTick=now;
  const orders=planPushes(s,goal,assigned,now);
  for(const b of s.bots){
   if(b.arrived||now<b.depart)continue;
   if(now>=b.safeUntil)b.e.removeTag('pvp:protected');
   if(orders.get(b)==='wait')b.wait+=2;
   advanceSquad(b,[],goal,now,false,orders.get(b));
   if(onPoint(b.e.location,goal))b.arrived=now;
  }
 }
 const result=teams.map(team=>{
  const bots=s.bots.filter(b=>b.team===team).sort((a,b)=>a.index-b.index);
  assert(bots.every(b=>[-1,0,1,2].includes(b.lane)));
  for(const b of bots){
   assert(b.arrived,b.id+' failed '+(start?.site??'spawn')+'->'+goal.site+' at '+JSON.stringify(b.e.location));
   assert(b.wait<=40,[start?.site,goal.site,b.wait,b.id,posts].join('/'));
  }
  const avg=field=>Math.round(bots.reduce((n,b)=>n+b[field],0)/bots.length);
  if(!legacy)assert(avg('length')<=avg('shortest')+4);
  return {lane:bots[0].lane,metres:avg('length'),first:Math.min(...bots.map(b=>b.arrived))/20,
   last:Math.max(...bots.map(b=>b.arrived))/20,wait:Math.max(...bots.map(b=>b.wait))/20};
 });
 // The new base lobby is within four seconds of spawn. Expire protected arrivals
 // only after checking that they are excluded from both counts and contribution.
 const early=Bots.occupants(m,goal);
 for(const b of s.bots){
  assert.equal(m.botStats[b.id].contribution,b.e.hasTag('pvp:protected')?0:1);
  m.botStats[b.id].contribution=0;b.e.removeTag('pvp:protected');
 }
 const occupants=Bots.occupants(m,goal);
 assert.equal(occupants.red,human==='red'?3:4);
 assert.equal(occupants.blue,human==='blue'?3:4);
 assert(Object.values(m.botStats).every(row=>row.contribution===1));
 // Two seats are busy during rotation. Neither personal orders nor rescue
 // should be interrupted, and both must join the new wave once released.
 const [helper,escort]=s.bots,prior=helper.wave;
 assigned.set(helper.id,null);escort.order={direct:true};
 const rotated=C.points.find(q=>q.id!==goal.id);
 planPushes(s,rotated,assigned,1900);
 assert.equal(helper.wave,prior);assert(escort.order.direct);
 assigned.clear();escort.order=null;
 planPushes(s,rotated,assigned,1902);
 for(const bot of [helper,escort])assert.equal(bot.wave,s.waves[bot.team]);
 return result;
}

const summary=[];
for(const start of [null,...sites])for(const goal of sites){
 if(start?.id===goal.id)continue;
 const old=run(start,goal,{legacy:true}),fixed=run(start,goal);
 assert.deepEqual(run(start,goal,{reverse:true}),fixed);
 const other=run(start,goal,{human:'blue',id:'qb'});
 const full=run(start,goal,{human:null});
 if(start)run(start,goal,{posts:true});
 if(start)for(const result of [fixed,other,full])assert(Math.abs(result[0].first-result[1].first)<2);
 const fmt=pair=>pair.map(t=>t.metres+'m '+t.first+'-'+t.last+'s').join(' / ');
 summary.push({route:(start?.site??'spawn')+'->'+goal.site,old:fmt(old),updated:fmt(fixed),
  lanes:fixed.map(t=>t.lane).join('/'),wait:fixed.map(t=>t.wait).join('/')});
}
console.table(summary);
console.log('Seven and eight bot travel, team reversal, slot order, rally timeout and lane budgets passed.');
