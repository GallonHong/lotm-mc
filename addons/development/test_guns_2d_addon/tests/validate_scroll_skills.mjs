import assert from 'node:assert/strict';
import {canTargetPvpBot,pvpMatch,isCombatDowned} from '../test_guns_bp/scripts/feature/utils/pvpRules.js';
import {isProtectedTeammate} from '../test_guns_bp/scripts/feature/utils/teamRules.js';
import { readFileSync } from 'node:fs';
import { getGunById } from '../test_guns_bp/scripts/data/guns.js';
import { legendaryImpact } from '../test_guns_bp/scripts/feature/paintingExecution.js';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const src=read('test_guns_bp/scripts/feature/legendaryGunSkills.js').replace(/^import .*$/gm,'').replace('export const','const');
const system={currentTick:1};
let pool=[],scans=0,beams=0,unavailable=false,wall=Infinity;
class Vars{
 setVector3(k,v){this[k]=v;}
 setFloat(k,v){this[k]=v;}
}
const effects=[];
const dim={id:'city',spawnParticle(id,pos,vars){ effects.push({id,pos,vars}); },getEntities(q){ assert.equal(q.closest,24); scans++; return pool.slice(); }};
function actor(id,typeId='apoc:infected_city_swarm',hp=100,tags=[]){
 const health={currentValue:hp,effectiveMax:100,setCurrentValue(x){this.currentValue=x;}};
 const movement={currentValue:.1,setCurrentValue(x){this.currentValue=x;}};
 return {id,typeId,dimension:dim,location:{x:0,y:0,z:4},health,movement,isValid:true,props:{},
  getTags:()=>tags,hasTag:t=>tags.includes(t),getProperty(k){return this.props[k]},setProperty(k,v){this.props[k]=v},
  matches:({families})=>families.includes('monster'),hasComponent:()=>false,
  getComponent:k=>k==='minecraft:health'?health:movement,
  getHeadLocation(){return {...this.location,y:1.5}},getViewDirection:()=>({x:0,y:0,z:1}),
  getEntitiesFromViewDirection:()=>pool.map(entity=>({entity})),addEffect(name,ticks,options){this.slow=options.amplifier}};
}
const scrollHit=(e,d,roll=0)=>legendaryImpact(e,getGunById('test_gun:type19_scroll'),d,()=>roll);
const silverHit=(e,d,extra={})=>legendaryImpact(e,{id:'test_gun:malorian_3516',finale:true,...extra},d);
const infected=actor('infected',undefined,40);
assert.equal(scrollHit(infected,11,.05),11);
assert.equal(scrollHit(infected,1,.04999),40);
assert.equal(silverHit(infected,10),10);
assert.equal(silverHit(infected,11),40);
assert.equal(legendaryImpact(infected,{id:'test_gun:type19_scroll',skillDamage:true},11,()=>0),11);
for(const id of ['abomination','mutant_drowned','mutant_enderman','mutant_iron_golem','mutant_lobber','mutant_skeleton','mutant_zombie','sandworm','siren_head']){
 const boss=actor('boss','apoc_boss:'+id,35,['daily_insured_guard:test']);
 assert.equal(scrollHit(boss,6,.05),6);
 assert.equal(scrollHit(boss,6),6);
 assert.equal(scrollHit(boss,2),5);
 assert.equal(silverHit(boss,5),5);
 assert.equal(silverHit(boss,6),35);
 assert.equal(silverHit(boss,6,{skillDamage:true}),35);
 assert.equal(silverHit(boss,6,{finale:false}),6);
 assert.equal(silverHit(boss,6,{damageOverTime:true}),6);
 boss.props['apoc_boss:weekly_instance']=true;
 assert.equal(scrollHit(boss,2),2);
 assert.equal(silverHit(boss,25),25);
 assert.equal(silverHit(boss,26),35);
}
for(const tag of ['daily_imperial_captain','apoc_patrol_captain','apoc_extraction_boss']){
 const e=actor('captain','apoc:imperial_patrol',101,[tag]);e.health.effectiveMax=320;
 assert.equal(silverHit(e,5),5);
 assert.equal(silverHit(e,6),101);
 assert.equal(scrollHit(e,6),16);
}
for(const e of [actor('weekly','apoc:infected_basic',20,['weekly:boss']),actor('p','minecraft:player',20,['apoc_extraction_boss'])]){
 assert.equal(scrollHit(e,1),1);
 assert.equal(silverHit(e,10),10);
 assert.equal(silverHit(e,11),20);
}
const tyrant=actor('tyrant','apoc:infected_tyrant',90);
tyrant.matches=({families})=>['apoc_boss','infected'].includes(families[0]);
assert.equal(scrollHit(tyrant,2),5);
assert.equal(silverHit(tyrant,61),90);
assert.equal(silverHit(tyrant,0),0);
assert.equal(Array.from({length:100},(_,n)=>scrollHit(infected,1,n/100)).filter(n=>n===40).length,5);
for(const id of ['minecraft:cow','apoc_boss:visual_probe']){
 const e=actor('n',id,10);e.matches=()=>false;assert.equal(scrollHit(e,1),1);assert.equal(silverHit(e,1),1);
}
const skills=new Function('canTargetPvpBot','MolangVariableMap','system','DamageHandler','isCombatDowned','pvpCanAttack','pvpMatch','isProtectedTeammate','clipSegment','drawTracerSegment','tracerStyle','applyKnockback2D',src+';return Object.assign(LegendaryGunSkills,{testVolley:volley});')(
 canTargetPvpBot,Vars,system,{handleHit(_,p,t,g){if(t.reject||isProtectedTeammate(p,t))return false;t.health.currentValue-=g.stats.damage;return true;}},isCombatDowned,()=>true,pvpMatch,isProtectedTeammate,(_,a,b)=>unavailable?{location:a,blocked:true,reason:'unavailable'}:b.z>=wall?{location:{...b,z:wall-.04},blocked:true,reason:'collision'}:{location:b,blocked:false},()=>beams++,()=>({}),()=>{});
const p=actor('p','minecraft:player',50);p.location.z=0;
const gun=k=>getGunById('test_gun:'+k);
const kc=gun('kc17_creation'),blade=gun('dualblade_saint'),scroll=gun('type19_scroll');
for (const type of ['minecraft:villager','minecraft:villager_v2','minecraft:wandering_trader','minecraft:cow','minecraft:zombie']) {
 for (const g of [blade,kc,scroll]) {
  const mob=actor('mob',type);
  mob.matches=({families})=>families.includes(type==='minecraft:zombie'?'monster':type==='minecraft:cow'?'animal':'npc');
  skills.directShot(p,g,mob,p.location,mob.location,{});
  assert.equal(mob.health.currentValue,100-g.stats.damage,g.id+' '+type);
 }
 for (const tag of ['vendor','sapi_npc']) {
  const shop=actor('shop',type,100,[tag]);
  skills.directShot(p,scroll,shop,p.location,shop.location,{});
  assert.equal(shop.health.currentValue,100);
 }
}
skills.clearEntity(p);
const shots=(g,n,hp=5000)=>{const e=actor('dummy',undefined,hp);for(let i=0;i<n;i++)skills.directShot(p,g,e,p.location,e.location,{});};
const tick=(g,n)=>{for(let i=0;i<n;i++){skills.tick(p,g);system.currentTick++;}};
pool=[actor('a',undefined,5000)];
for(let i=0;i<15;i++) skills.directShot(p,kc,pool[0],p.location,pool[0].location,{});assert.equal(p.props['test_gun:creation_chips'],3);
assert(skills.activate(p,kc));assert(!skills.activate(p,kc));
tick(kc,241);assert.equal(scans,15);assert.equal(beams,60);
assert.equal(pool[0].health.currentValue,5000-15*kc.stats.damage-60*16);
assert.equal(p.props['test_gun:creation_workshop'],false);
{
 const siren=actor('siren','apoc_boss:siren_head',900,['daily_archive_boss']);
 siren.location.z=18;
 siren.getHeadLocation=()=>({...siren.location,y:19});
 pool=[siren];
 const fire=()=>skills.testVolley(p,kc,{guns:2,focusUntil:system.currentTick+40,focus:siren});
 fire();assert.equal(siren.health.currentValue,868);
 wall=10;fire();assert.equal(siren.health.currentValue,868);
 wall=Infinity;siren.location.z=21;fire();assert.equal(siren.health.currentValue,868);
 siren.location.z=19.9;fire();assert.equal(siren.health.currentValue,836);
}
scans=0;effects.length=0;
const front=actor('near'),far=actor('far'),behind=actor('rear'),wide=actor('wide'),beyond=actor('beyond');
far.location.z=16;behind.location.z=-1;wide.location.x=3;beyond.location.z=21;
pool=[front,front,far,behind,wide,beyond];
shots(blade,6);assert.equal(scans,0);
assert.equal(effects[0].vars['variable.saint_speed'],23);
assert.equal(effects[0].vars['variable.saint_dir'].z,1);
p.getViewDirection=()=>({x:1,y:0,z:0});
tick(blade,3);assert.equal(front.health.currentValue,74);assert.equal(far.health.currentValue,100);
tick(blade,8);assert.equal(far.health.currentValue,74);assert.equal(scans,5);
assert.equal(front.health.currentValue,74);
for(const e of [behind,wide,beyond])assert.equal(e.health.currentValue,100);
assert.deepEqual(effects.filter(e=>e.id==='test_gun:saint_slash').map(e=>e.pos.z),[1.7,4,8,12,16]);
p.getViewDirection=()=>({x:0,y:0,z:1});
wall=6;effects.length=0;shots(blade,6);tick(blade,11);assert.equal(far.health.currentValue,74);
assert.equal(effects.filter(e=>e.id==='test_gun:saint_reverse').length,2);
wall=Infinity;effects.length=0;shots(blade,6);tick(blade,11);
assert.equal(effects.filter(e=>e.id==='test_gun:saint_reverse').length,5);
assert.equal(effects.filter(e=>e.id==='test_gun:saint_slash').length,5);
assert.equal(far.health.currentValue,48);
assert(skills.activate(p,blade));assert.equal(p.movement.currentValue,.125);
pool=Array.from({length:12},(_,i)=>actor('e'+i,undefined,40));
shots(blade,3);tick(blade,3);assert.equal(p.health.currentValue,58);
assert.equal(pool.filter(e=>e.health.currentValue<=0).length,8);
for(let i=0;i<10;i++)shots(blade,1,10);
tick(blade,277);assert.equal(p.props['test_gun:saint_active'],true);
tick(blade,1);assert.equal(p.movement.currentValue,.1);
assert.equal(p.props['test_gun:saint_active'],false);
pool=[actor('b',undefined,5000),actor('ally','minecraft:player')];scans=0;
shots(scroll,5);assert(skills.activate(p,scroll));tick(scroll,121);
assert.equal(scans,6);assert.equal(pool[0].slow,2);assert.equal(pool[0].health.currentValue,5000-144);
assert.equal(pool[1].health.currentValue,100);
tick(blade,300);assert(skills.activate(p,blade));tick(kc,1);assert.equal(p.movement.currentValue,.1);
for(const fail of [false,true]){
 const caster=actor('ink'+fail,'minecraft:player');caster.location.z=0;
 pool=[];effects.length=0;unavailable=fail;scans=0;
 if(fail)caster.getEntitiesFromViewDirection=()=>{throw Error('target despawned')};
 assert(skills.activate(caster,scroll));
 assert(!skills.activate(caster,scroll));
 assert.equal(scans,1);
 const center=effects.find(e=>e.id==='test_gun:ink_landscape').pos;
 assert.equal(center.z,fail?0:15.65);
 assert(effects.some(e=>e.id==='test_gun:ink_ring'));
 for(let i=0;i<=120;i++){skills.tick(caster,scroll);system.currentTick++;}
 assert.equal(scans,6);
}
// PvP bots have no monster family or vanilla mob target.
{
 unavailable=false;
 const tags=['pvp:participant','pvp:active','pvp:guns_ready','pvp:match:m'];
 const owner=actor('owner','minecraft:player',100,[...tags,'pvp:team:red']);
 owner.location.z=0;
 function bot(id,team='blue',extra=[]){
  const flags=[...tags,'pvp:bot','pvp:team:'+team,...extra];
  const e=actor(id,'apoc:pvp_bot',5000,flags);
  e.matches=()=>false;
  return e;
 }
 const enemy=bot('enemy'),ally=bot('ally','red'),protectedBot=bot('protected','blue',['pvp:protected']);
 const down=bot('down','blue',['pvp:downed']),other=bot('other'),backup=bot('backup');
 other.getTags().splice(3,1,'pvp:match:other');
 const seek=(...entities)=>{
  pool=entities;
  return skills.assistDirection(owner,owner.getHeadLocation(),owner.getViewDirection(),32);
 };
 assert.equal(kc.stats.damage,34);
 const human=actor('human','minecraft:player',100,[...tags,'pvp:team:blue']);
 const teammate=actor('teammate','minecraft:player',100,[...tags,'pvp:team:red']);
 const priorWall=wall;
 wall=Infinity;
 for(const e of [human,teammate,ally,protectedBot,down,other,enemy]) e.location={x:.45,y:0,z:12};
 assert.equal(seek(ally,protectedBot,down,other,teammate),undefined);
 assert(seek(human).x>0 && seek(enemy).x>0);
 wall=6;
 assert.equal(seek(human,enemy),undefined);
 wall=Infinity;
 for(const [x,z] of [[1,18],[.45,-12],[.45,33],[.45,3]]) {
  human.location={x,y:0,z};
  assert.equal(seek(human),undefined);
 }
 wall=priorWall;
 for(const e of [ally,protectedBot,down,other,enemy]) e.location={x:0,y:0,z:4};
 pool=[ally,protectedBot,down,other,backup,enemy];
 const shoot=(e,g=kc,n=1)=>{while(n--)skills.directShot(owner,g,e,owner.location,e.location,{});};
 for(const e of [ally,protectedBot,down,other])shoot(e,kc,5);
 enemy.reject=true;shoot(enemy,kc,5);enemy.reject=false;
 shoot(enemy,kc,4);assert.equal(owner.props['test_gun:creation_chips'],0);
 shoot(enemy);assert.equal(owner.props['test_gun:creation_chips'],1);
 assert(skills.activate(owner,kc));const hp=enemy.health.currentValue;
 skills.tick(owner,kc);assert.equal(enemy.health.currentValue,hp-32);
 enemy.getTags().push('pvp:protected');system.currentTick+=16;skills.tick(owner,kc);
 assert.equal(enemy.health.currentValue,hp-32);assert.equal(backup.health.currentValue,4968);
 for(const e of [ally,protectedBot,other])assert.equal(e.health.currentValue,5000);
 assert.equal(down.health.currentValue,5000-5*kc.stats.damage); // manual hits only
 skills.clearEntity(owner);
 shoot(backup,blade,6);const before=backup.health.currentValue;
 system.currentTick+=2;skills.tick(owner,blade);assert.equal(backup.health.currentValue,before-26);
 shoot(backup,scroll,5);const inkHp=backup.health.currentValue;
 assert(skills.activate(owner,scroll));assert.equal(backup.health.currentValue,inkHp-24);
 assert.equal(backup.slow,2);assert.equal(ally.slow,undefined);
 assert.equal(scrollHit(bot('no-execution'),4999),4999);
}
for(const key of ['saint_slash','saint_reverse','saint_cinders','saint_ring','ink_ring','ink_flock','ink_landscape']){
 const fx=JSON.parse(read('test_guns_rp/particles/test_gun_'+key+'.particle.json')).particle_effect;
 assert.equal(fx.description.identifier,'test_gun:'+key);
 assert(readFileSync(new URL('../test_guns_rp/'+fx.description.basic_render_parameters.texture+'.png',import.meta.url)).length);
}
const geometry=JSON.parse(read('test_guns_rp/models/entity/tg3d_trio/scroll.geo.json'))['minecraft:geometry'][0];
const bones=new Set(geometry.bones.map(x=>x.name));
for(const [name,clip] of Object.entries(JSON.parse(read('test_guns_rp/animations/tg3d_scroll.animation.json')).animations)){
 if(!name.endsWith('orbit')) for(const b of Object.keys(clip.bones)) assert(bones.has(b),name+' '+b);
}
console.log('Forward slash distance, walls, crossed strike deduplication, execution boundaries, weekly exclusions, skill timing, caps, cleanup and scroll rig passed.');
