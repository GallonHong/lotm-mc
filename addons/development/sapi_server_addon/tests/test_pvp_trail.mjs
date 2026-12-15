import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG as C,onPoint} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import {route} from '../sapi_server_bp/scripts/modules/pvp/botRoutes.js';
import {participant,matchId} from '../../apocalypse_life_addon/apocalypse_life_bp/scripts/pvp/PvpLifePolicy.js';

const load=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export class','class');
const trail=JSON.parse(readFileSync(new URL('../sapi_server_rp/particles/objective_trail.json',import.meta.url),'utf8')).particle_effect;
assert.equal(trail.description.basic_render_parameters.texture,'textures/particle/objective_zone');
const components=trail.components;
assert.equal(components['minecraft:particle_initial_speed'],0);
assert.equal(components['minecraft:emitter_rate_instant'].num_particles,1);
const billboard=components['minecraft:particle_appearance_billboard'];
assert.deepEqual(billboard.uv,{texture_width:256,texture_height:256,uv:[124,124],uv_size:[8,8]});
assert(billboard.size.every(n=>n>=.16&&n<=.22));
const [r,g,b,a]=components['minecraft:particle_appearance_tinting'].color;
assert(r>g&&g>b&&a===1);
const system={currentTick:100,run(){},afterEvents:{scriptEventReceive:{subscribe(fn){this.emit=fn;}}}};
const world={beforeEvents:{chatSend:{subscribe(){}}}};
const eventSource={Entity:'Entity'};
const life=load('../../apocalypse_life_addon/apocalypse_life_bp/scripts/pvp/PvpLifeManager.js');
const online=load('../../apocalypse_life_addon/apocalypse_life_bp/scripts/runtime/online.js').replaceAll('export ','');
const restore=Function('world','system',online+';return forPlayersOnLoad;')(world,system);
const Life=Function('participant','matchId','world','system','ScriptEventSource','forPlayersOnLoad',life+';return PvpLifeManager;')(participant,matchId,world,system,eventSource,restore);
Life.init();
const bots=load('../sapi_server_bp/scripts/modules/pvp/bots.js');
const guide=Function('system','C','route','onPoint',bots+';arena={m:{id:"live"}};return guide;')(system,C,route,onPoint);
const point=C.points[2],objective=['pvp:objective:live',point.id,point.x,point.y,point.z].join(':');
const tags=new Set(['pvp:participant','pvp:match:live','pvp:active',objective]);
let command;
const particles=[],bars=[];
const p={id:'-4294967293',isValid:true,typeId:'minecraft:player',dimension:{id:C.dimension},location:C.blue,
 hasTag:t=>tags.has(t),getTags:()=>[...tags],getRotation:()=>({x:0,y:0}),
 runCommand:c=>{command=c;},spawnParticle:(id,pos)=>particles.push({id,pos}),onScreenDisplay:{setActionBar:t=>bars.push(t)}};
guide(p,point);
assert.match(command,/^scriptevent pvp:trail v1:%5B[\w%.:-]+%5D$/);
const message=command.split(' ')[2];
const emit=(msg,patch={})=>system.afterEvents.scriptEventReceive.emit({id:'pvp:trail',sourceType:eventSource.Entity,sourceEntity:p,message:msg,...patch});
const data=JSON.parse(decodeURIComponent(message.slice(3)));
assert.deepEqual(data.slice(5),[p.id,system.currentTick]);
emit(message);
assert(particles.length>0&&particles.length<=10&&particles.every(x=>x.id==='sapi:objective_trail'));
assert.equal(bars.length,0);
const legacy=JSON.stringify(data.slice(0,5));
emit(legacy);
assert.equal(bars.length,0);
bars.length=particles.length=0;
const change=(index,value)=>'v1:'+encodeURIComponent(JSON.stringify(data.map((old,i)=>i===index?value:old)));
for(const input of ['[','v1:%GG','v2:'+message.slice(3),'v1:'+legacy.repeat(20),change(0,'stale'),change(1,'B'),
 change(2,-1),change(3,'§cincorrect'),change(4,Array(11).fill([0,0,0])),change(4,[data[4][0],['1',2,3]]),
 change(5,'another player'),change(6,79),change(6,101)])emit(input);
for(const patch of [{sourceType:'Server'},{sourceBlock:{}},{sourceEntity:{...p,typeId:'apoc:pvp_bot'}},
 {sourceEntity:{...p,isValid:false}},{sourceEntity:{...p,dimension:{id:'minecraft:nether'}}}])emit(message,patch);
for(const tag of ['pvp:dead','pvp:downed','pvp:downed_waiting']){
 tags.add(tag);emit(message);tags.delete(tag);
}
for(const tag of ['pvp:participant','pvp:active','pvp:match:live',objective]){
 tags.delete(tag);emit(message);emit(legacy);tags.add(tag);
}
assert.equal(bars.length,0);
assert.equal(particles.length,0);
emit(change(4,[[C.blue.x+25,C.blue.y,C.blue.z]]));
assert.equal(bars.length,0);assert.equal(particles.length,0);
// Verify all spawn/objective combinations and all rotations without changing
// the precomputed bot paths. The sidebar uses XZ, the trail uses the 3D walk.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
for(const start of [C.red,C.blue,...C.points])for(const goal of C.points){
 if(start===goal)continue;
 const path=route(start,goal),ahead=path[4];
 p.location=start;
 p.getRotation=()=>({x:0,y:-Math.atan2(ahead.x-start.x,ahead.z-start.z)*180/Math.PI});
 guide(p,goal);
 const [,id,length,hint,marks]=JSON.parse(decodeURIComponent(command.split('v1:')[1]));
 assert.equal(id,goal.id);
 assert.equal(length,Math.round(path.reduce((sum,q,i)=>sum+distance(q,path[i-1]??start),0)));
 assert(length>=Math.round(distance(start,goal)));
 assert(marks.length>0&&marks.length<=9);
 for(const [x,y,z] of marks){
  assert(path.slice(0,18).some(q=>q.x===x&&q.y+.68===y&&q.z===z&&distance(start,q)<23));
  assert(Math.hypot(x-start.x,y-start.y-1.6,z-start.z)>1.8);
 }
 if(start===C.red&&goal.id==='A'){
  assert.equal(length,98);
  assert.equal(hint,'沿金色光点前进');
  tags.delete(objective);
  tags.add(['pvp:objective:live',goal.id,goal.x,goal.y,goal.z].join(':'));
  emit(command.split(' ')[2]);
  assert.equal(bars.length,0);
  emit(JSON.stringify(['live','A',116,'沿青色光点前进',marks]));
  assert.equal(bars.length,0);
 }
}
console.log('PvP trail: command-safe payload, legacy path, sender, recipient, objective, expiry and bounded markers passed');
