import {createTeslaSkill} from '../test_guns_bp/scripts/feature/teslaSkill.js';
import {createFlyby} from '../test_guns_bp/scripts/feature/flyby.js';
import assert from 'node:assert/strict';
import {isProtectedTeammate} from '../test_guns_bp/scripts/feature/utils/teamRules.js';
import {canTargetPvpBot,isCombatDowned,pvpCanAttack} from '../test_guns_bp/scripts/feature/utils/pvpRules.js';
import {readFileSync} from 'node:fs';
import {getGunById,startUseSkillWeapons} from '../test_guns_bp/scripts/data/guns.js';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const src=read('test_guns_bp/scripts/feature/heavySkills.js').replace(/^import .*$/gm,'').replace('export const Heavy','const Heavy');
let hurt,targets=[],hits=[],removed=0,queries=0;
const system={currentTick:100},world={beforeEvents:{entityHurt:{subscribe(fn){hurt=fn}}}};
let roof=false,orbits=0,yaw=0;
const dim={id:'city',getTopmostBlock({x,z}){return {location:{y:roof||x===3&&z===10?6:-1}}},spawnParticle(k){if(k==='test_gun:nano_orbit')orbits++},playSound(){},spawnEntity(){return {teleport(){},remove(){removed++}}},getEntities(opts){
 queries++;if(!opts.closest)return targets;assert.equal(opts.closest,32);return targets.filter(e=>Math.hypot(...['x','y','z'].map(k=>e.location[k]-opts.location[k]))<=opts.maxDistance).slice(0,32);
}};
function actor(id,z=4){
 const hp={currentValue:10000},movement={currentValue:1,setCurrentValue(v){this.currentValue=v}};
 return {sendMessage(){},getRotation:()=>({y:yaw}),getVelocity:()=>({x:0,y:0,z:0}),id,dimension:dim,hp,movement,location:{x:0,y:0,z},isValid:true,typeId:'apoc:infected_runner',
 getHeadLocation(){return {...this.location,y:1.5}},getViewDirection(){return {x:0,y:0,z:1}},
 getEntitiesFromViewDirection:()=>targets.map(entity=>({entity})),getComponent(k){if(k.endsWith('health'))return hp;if(k.endsWith('movement'))return movement;},
 setProperty(k,v){this.stage=v},hasTag:()=>false,matches:()=>false,addEffect(k,t,o){this.amp=o.amplifier}};
}
const Heavy=new Function('canTargetPvpBot','createTeslaSkill','createFlyby','GunVisuals','MolangVariableMap','world','system','DamageHandler','isCombatDowned','pvpCanAttack','pvpMatch','isProtectedTeammate','clipSegment','drawTracerSegment','tracerStyle',src+';return Heavy;')(
 canTargetPvpBot,createTeslaSkill,createFlyby,{vent(){}},class{setFloat(){}},world,system,{handleHit(_,p,e,g){hits.push([e.id,g.stats.damage]);e.hp.currentValue-=g.stats.damage;return true;}},
 ()=>false,()=>true,()=>'',(_,e)=>e.ally,(_,a,b)=>({blocked:b.x===99,location:b}),()=>{},()=>{});
const [M,T,H]=['mgl','arc_emitter','m134'].map(k=>getGunById('test_gun:'+k));
for(const g of [M,T,H])assert(startUseSkillWeapons.has(g.id));
const p=actor('player',0);p.typeId='minecraft:player';
function tick(g,n){for(let i=0;i<n;i++){Heavy.tick(p,g);system.currentTick++;Heavy.maintain();}}
function launch(_,g){g.nanoImpact({x:0,y:0,z:4});return true;}
{
 const neutral={...actor('villager'),typeId:'minecraft:villager_v2'};
 const mod={...actor('custom'),typeId:'sample:neutral'};
 const merchant={...actor('vendor'),typeId:'minecraft:villager',getTags:()=>['daily_merchant_store']};
 const pet={...actor('pet'),typeId:'minecraft:wolf',getComponent:k=>k==='minecraft:tameable'?{isTamed:true}:neutral.getComponent(k)};
 targets=[neutral,mod,merchant,pet,p];
 Heavy.mark(p,neutral);assert.equal(Heavy.armor(neutral),.95);
 assert(!Heavy.valid(p,merchant));assert(!Heavy.valid(p,pet));assert(!Heavy.valid(p,p));
 Heavy.clear(p.id);
 assert(Heavy.cast(p,M,launch));tick(M,81);assert.deepEqual(hits,[],'autonomous hive should not chase bystanders');
 Heavy.clear(p.id);
 assert(Heavy.cast(p,T));tick(T,6);assert(Heavy.cast(p,T));tick(T,12);
 assert.deepEqual(hits.map(h=>h[0]),['villager','custom']);
 Heavy.clear(p.id);hits=[];removed=0;
 assert(Heavy.cast(p,H));tick(H,141);assert.deepEqual(hits.map(h=>h[0]),['villager','custom']);
 Heavy.clear(p.id);hits=[];removed=0;queries=0;
}
const ally=actor('ally');ally.ally=true;
const wall=actor('wall');wall.getHeadLocation=()=>({x:99,y:1,z:4});
targets=[ally,wall,p,...Array.from({length:25},(_,i)=>actor('a'+i))];
assert(Heavy.cast(p,M,launch));tick(M,80);assert.equal(hits.length,0);tick(M,1);
assert.equal(hits.length,18);assert(hits.every(([k,d])=>k.startsWith('a')&&d===105));
assert.equal(removed,1);assert.equal(orbits,48);assert(!Heavy.cast(p,M,launch));
Heavy.clear(p.id);targets=[actor('solo')];hits=[];
assert(Heavy.cast(p,M,launch));tick(M,20);
assert(Heavy.cast(p,M,launch));assert.equal(hits[0][1],236.25);
Heavy.clear(p.id);hits=[];
targets=[actor('frag')];targets[0].hp.currentValue=1;
Heavy.cast(p,M,launch);tick(M,8);targets.push(actor('echo'),actor('extra'));Heavy.cast(p,M,launch);
tick(M,16);assert.equal(hits.length,2);assert.equal(hits[1][1],hits[0][1]/2);
Heavy.clear(p.id);targets=[actor('carrier')];
for(let i=0;i<4;i++)Heavy.mark(p,targets[0]);
assert.equal(Heavy.armor(targets[0]),.85);tick(M,161);assert.equal(Heavy.armor(targets[0]),1);
Heavy.clear(p.id);hits=[];queries=0;targets=[actor('boss')];targets[0].hasTag=k=>k==='weekly:boss';
assert(Heavy.cast(p,T));tick(T,161);
assert.equal(queries,1);assert.equal(hits.length,0);assert.equal(targets[0].amp,0);
Heavy.clear(p.id);hits=[];targets=[actor('t')];
assert(Heavy.cast(p,T));tick(T,6);
const ev={damageSource:{damagingEntity:targets[0]}};hurt(ev);assert(ev.cancel);
assert(Heavy.cast(p,T));tick(T,12);assert.deepEqual(hits,[['t',100]]);
Heavy.clear(p.id);hits=[];targets=[actor('a'),actor('b')];
for(let i=0;i<3;i++)Heavy.electric(p,T,targets[0],targets[0].getHeadLocation());
assert.deepEqual(hits,[['b',22]]);
Heavy.clear(p.id);
for(let i=0;i<50;i++)Heavy.shot(p,H);
assert.equal(p.stage,4);roof=true;assert(!Heavy.cast(p,H));assert.equal(Heavy.cooldown(p,H),0);roof=false;
for (let heading=0;heading<360;heading+=45){
 Heavy.clear(p.id);hits=[];queries=0;yaw=heading;
 function point(id,x,z){
  const a=actor(id),rad=yaw*Math.PI/180;
  a.location.x=x*Math.cos(rad)-z*Math.sin(rad);a.location.z=x*Math.sin(rad)+z*Math.cos(rad);return a;
 }
 targets=[p,ally,point('far',0,60),point('edge',10.5,8),point('left',-10.5,30),point('outside',11,30),point('back',0,-1),point('too_far',0,61),point('center',0,15)];
 if(!heading)targets.push(point('covered',3,10));
 assert(Heavy.cast(p,H));yaw+=180;assert(!Heavy.cast(p,H));assert.equal(p.movement.currentValue,1);
 tick(M,141);assert.deepEqual(hits.map(h=>h[0]),['edge','center','left','far']);assert.equal(queries,24);assert(hits.every(h=>h[1]===175));
 assert.equal(Heavy.cooldown(p,H),53);assert(!Heavy.status(p,H).includes('∞'));
}
// One full pass with a skipped tick, a moving target and a rejected first hit.
{
 let time=0,tries=0,streaks=0;
 const audio=[],accepted=[],s={},runner=actor('runner',8),retry=actor('retry',1);
 const boss=actor('boss',22),weekly=actor('weekly',55);
 boss.typeId=weekly.typeId='apoc_boss:test';weekly.hasTag=k=>k==='weekly:boss';
 targets=[runner,retry,boss,weekly];yaw=0;
 const fly=createFlyby({now:()=>time,valid:()=>true,fx(){},streak(){streaks++},
  sound:(_,id)=>audio.push(id),hit:(_,g,e,d)=>{
   if(e===retry&&++tries===1)return false;
   accepted.push([e.id,d]);return true;
  }});
 assert(fly.start(p,s,H));
 for(time=1;time<=140;time++){
  if(time===6||time===45)continue;
  if(time===43)runner.location.z=4;
  fly.tick(p,s);
 }
 assert.deepEqual(accepted,[['runner',175],['retry',175],['boss',150],['weekly',30]]);
 assert.equal(tries,2);assert.equal(streaks,59);
 for(const key of ['engine','strafe'])assert.equal(audio.filter(x=>x==='test_gun.flyby_'+key).length,1);
}
{
 Heavy.clear(p.id);hits=[];yaw=0;
 function arena(e,team,extra=[]){
  const tags=['pvp:participant','pvp:active','pvp:guns_ready','pvp:match:m','pvp:team:'+team,...extra];
  if(e!==p){e.typeId='apoc:pvp_bot';tags.push('pvp:bot');}
  e.getTags=()=>tags;e.hasTag=t=>tags.includes(t);return e;
 }
 arena(p,'red');
 const enemy=arena(actor('enemy'),'blue'),ally=arena(actor('ally'),'red');
 targets=[ally,arena(actor('safe'),'blue',['pvp:protected']),arena(actor('down'),'blue',['pvp:downed']),enemy];
 // The nearest entities are invalid. A single automatic jump must reach the enemy.
 const arcSource=read('test_guns_bp/scripts/feature/arcEngine.js').replace(/^import .*$/gm,'').replace('export class','class');
 const deps={isProtectedTeammate,canTargetPvpBot,isCombatDowned,pvpCanAttack,
  RecoilManager:{getShotDirection:(_,g,v)=>v},getMuzzle:p=>({location:p.getHeadLocation()}),
  clipSegment:()=>({blocked:false}),bulletBlockFilter:{}};
 const Arc=Function(...Object.keys(deps),arcSource+';return ArcEngine;')(...Object.values(deps));
 const primary=arena(actor('primary',3),'blue');
 dim.getBlockFromRay=()=>null;dim.getEntitiesFromRay=()=>[{entity:primary,distance:3}];
 enemy.location.z=6;
 const jumps=[];Arc.drawLightningBeam=()=>{};Arc.applyElectricDamage=(_,e)=>jumps.push(e.id);
 Arc.fireArc(p,{stats:{maxChains:1}});assert.deepEqual(jumps,['primary','enemy']);
 Heavy.mark(p,enemy);assert.equal(Heavy.armor(enemy),.95);
 assert(Heavy.cast(p,T));tick(T,6);assert(Heavy.cast(p,T));tick(T,12);
 assert.deepEqual(hits,[['enemy',100]]);
 assert(Heavy.cast(p,H));tick(H,141);
 assert.deepEqual(hits,[['enemy',100],['enemy',175]]);
 assert(Heavy.cast(p,M,launch));tick(M,8);enemy.getTags().push('pvp:protected');tick(M,76);
 assert.equal(hits.length,2);
}
const run=JSON.parse(read('test_guns_rp/animations/tg3d_scroll.animation.json')).animations['animation.tg3d.scroll.run'];
assert(run.bones.pa_root&&!run.bones.pa_wrapper);
console.log('Hive timing, transfers, LOS, caps, Tesla reversal, heat, flyby bounds and cover, cleanup and sprint checks passed.');

