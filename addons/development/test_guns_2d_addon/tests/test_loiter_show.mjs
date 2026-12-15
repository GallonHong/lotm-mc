import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getGunById} from '../test_guns_bp/scripts/data/guns.js';
import * as pvp from '../test_guns_bp/scripts/feature/utils/pvpRules.js';
import {isProtectedTeammate} from '../test_guns_bp/scripts/feature/utils/teamRules.js';
const read=file=>readFileSync(new URL('../test_guns_bp/scripts/'+file+'.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replaceAll('export const ','const ');
const load=(file,name)=>Function(...Object.keys(env),read(file)+';return '+name)(...Object.values(env));
const gun=getGunById('test_gun:javelin'),held={gun,item:{typeId:gun.id}};
let ammo=1,wall=false,fail=false,clears=0,health=100,pos,dir={x:0,y:0,z:1};
const effects=[],hits=[],tags=new Set();
const dim={id:'world',getBlock:()=>({}),getEntitiesFromRay:()=>[],spawnParticle:id=>effects.push(id),getEntities:()=>pool};
const models=new Set(),sounds=[],ribbons=[];
dim.spawnEntity=(kind,at)=>{
 const obj={kind,at,teleport(to,{rotation}){this.at=to;this.rot=rotation;},remove(){models.delete(this);}};
 models.add(obj);return obj;
};
dim.playSound=id=>sounds.push(id);
const player={id:'p',typeId:'minecraft:player',selectedSlotIndex:0,isValid:true,dimension:dim,isSneaking:true,
 location:{x:0,y:0,z:0},getHeadLocation:()=>({x:0,y:1.6,z:0}),getViewDirection:()=>dir,getRotation:()=>({x:0,y:0}),
 camera:{setCamera(mode,o){assert.equal(mode,'minecraft:free');if(fail)throw Error();pos=o.location},clear(){clears++}},
 getTags:()=>[...tags],hasTag:k=>tags.has(k),addTag:k=>!!tags.add(k),removeTag:k=>tags.delete(k),
 getComponent:()=>({currentValue:health})};
const zombie={...player,id:'z',typeId:'minecraft:zombie',hasComponent:()=>false,matches:q=>q.families.includes('monster')};
const pool=[player,zombie,{...zombie,id:'npc',typeId:'minecraft:npc'},{...zombie,id:'ally',typeId:'minecraft:player'}];
let jobs=[];
const system={currentTick:1,runTimeout(fn,d){jobs.push({fn,tick:this.currentTick+d})}},cooldowns=new Map();
function advance(n){
 while(n--){
  system.currentTick++;
  const due=jobs.filter(j=>j.tick<=system.currentTick);
  jobs=jobs.filter(j=>j.tick>system.currentTick);
  for(const j of due)j.fn();
 }
}
const env={...pvp,isProtectedTeammate,system,clipSegment:(_,at,end)=>{
 if(wall&&end.z>at.z)return {location:at,blocked:true,reason:'collision'};
 if(end.y<0){
  const t=at.y/(at.y-end.y);
  return {location:{x:at.x+(end.x-at.x)*t,y:.04,z:at.z+(end.z-at.z)*t},blocked:true,reason:'collision'};
 }
 return {location:end,blocked:false};
},
 getHeldGun:()=>held,getCurrentAmmo:()=>ammo,setCurrentAmmo:(_,g,n)=>ammo=n,
 ShootManager:{playerCooldowns:cooldowns,setTriggerState(){},deductDurability(){}},
 SkillManager:{isOverdriveActive:()=>false,javelinLocks:new Map()},
 ReloadManager:{isReloading:()=>false},GunVisuals:{fire(){}},updateActionBar(){},tracerStyle(){return {}},drawTracerSegment(_,a,b,s){ribbons.push(s.particle);},
 DamageHandler:{handleHit(_,p,e,g){hits.push([e.id,g.stats.damage]);return true}}};
env.LegendaryGunSkills=load('feature/legendaryGunSkills','LegendaryGunSkills');
const show=load('feature/loiterShow','LoiterShow');
const begin=()=>{ammo=1;cooldowns.clear();system.currentTick+=10;show.begin(player,gun)};
assert(!show.use(player));
begin();assert.equal(ammo,0);assert(show.active(player));assert(show.tick(player,held));assert.equal(pos.z,.55);
assert.equal([...models][0].kind,'test_gun:loiter_body');
dir={x:1,y:0,z:0};assert(show.tick(player,held));assert.equal(pos.x,.55);
assert(show.use(player));assert(show.use(player));assert(!show.active(player));assert.equal(clears,1);
assert(!effects.includes('test_gun:loiter_cloud'));
advance(8);
assert(clears>=2);
assert.equal(models.size,0);
assert(ribbons.includes('test_gun:loiter_ribbon'));
assert(sounds.includes('test_gun.loiter_split')&&sounds.includes('test_gun.loiter_pass'));
for(const type of ['dust','cloud']) assert.equal(effects.filter(id=>id==='test_gun:loiter_'+type).length,7);
assert.equal(hits.length,1);assert.equal(hits[0][0],'z');assert.equal(gun.loiter.damage,32);assert(hits[0][1]>20&&hits[0][1]<=32);
assert(!tags.size);
for(const interrupt of [()=>player.selectedSlotIndex++,()=>player.dimension={id:'other'},()=>health=0,
 ()=>tags.add('apoc:downed'),()=>tags.add('pvp:participant'),()=>system.currentTick+=160,
 ()=>fail=true,()=>show.cancel(player)]) {
 begin();assert(show.active(player));interrupt();show.tick(player,held);
 advance(4);assert(!show.active(player));assert(!tags.has('test_gun:loiter_camera'));
 tags.clear();player.dimension=dim;health=100;fail=false;
}
assert.equal(hits.length,1);
begin();show.leave(player.id);assert(!show.active(player));show.recover(player);advance(4);assert(!tags.size);
fail=true;begin();assert.equal(ammo,1);assert(!show.active(player));fail=false;
effects.length=0;
begin();wall=true;dir={x:0,y:0,z:1};show.tick(player,held);assert(!show.active(player));assert.equal(hits.length,2);
assert(hits[1][1]>200);
assert.equal(effects.filter(id=>id==='test_gun:loiter_cloud').length,1);
assert(pos.z< -1,'collision camera moved clear of wall');
advance(5);
for(const id of ['test_gun:loiter_cloud','test_gun:mgl_explosion','test_gun:mgl_shockwave','test_gun:loiter_bloom'])
 assert.equal(effects.filter(x=>x===id).length,1);
assert.equal(hits.length,2,'second visual beat must not damage twice');
begin();wall=false;
dim.getEntitiesFromRay=()=>[{distance:.4,entity:{...zombie,hasComponent:()=>true}}];
show.tick(player,held);assert(!show.active(player));assert.equal(hits.length,3);
assert(!read('feature/loiterShow').includes('createExplosion'));
begin();const count=clears;advance(4);assert.equal(clears,count);
advance(162);assert(!show.active(player));assert(!tags.size);
show.recover(player,true);advance(5);assert(clears>count+2);
// An air split above the old 48-block cutoff still reaches the floor.
dim.getEntitiesFromRay=()=>[];
player.getHeadLocation=()=>({x:0,y:75,z:0});
effects.length=0;
begin();show.use(player);advance(3);
assert.equal(models.size,7);
assert([...models].every(m=>m.kind==='test_gun:loiter_shard'));
advance(56);
assert.equal(models.size,0);
assert.equal(effects.filter(id=>id==='test_gun:loiter_cloud').length,7);
assert.equal(hits.length,4);
begin();show.use(player);advance(3);health=0;advance(1);
assert.equal(models.size,0);assert.equal(hits.length,4);
health=100;
const passive={...zombie,id:'sheep',typeId:'minecraft:sheep',matches:()=>false};
pool.push(passive);
env.LegendaryGunSkills.loiterPulse(player,gun,player.location,5,8,new Set());
assert.equal(hits.at(-1)[0],'sheep');
const blocked=hits.length;
wall=true;
env.LegendaryGunSkills.loiterPulse(player,gun,{x:0,y:0,z:-1},5,8,new Set());
assert.equal(hits.length,blocked);
wall=false;
for(const tag of ['pvp:participant','pvp:active','pvp:guns_ready','pvp:match:test','pvp:team:red'])tags.add(tag);
function bot(id,team) {
 const t=new Set([...tags,'pvp:bot']);t.delete('pvp:team:red');t.add('pvp:team:'+team);
 return {...zombie,id,typeId:'apoc:pvp_bot',hasTag:k=>t.has(k),getTags:()=>[...t]};
}
pool.splice(0,pool.length,bot('friend','red'),bot('enemy','blue'),{...bot('opponent','blue'),typeId:'minecraft:player'});
const seen=new Set();
for(let i=0;i<7;i++)env.LegendaryGunSkills.loiterPulse(player,gun,player.location,5,8,seen);
assert.deepEqual(hits.slice(blocked).map(([id])=>id),['enemy','opponent']);
// Exercise a missed face on a short step and distinguish unloaded space.
for(const tag of [...tags])if(tag.startsWith('pvp:'))tags.delete(tag);
dir={x:0,y:0,z:1};
dim.getEntitiesFromRay=()=>[];
dim.getBlock=pos=>({isSolid:pos.z>=.35,isAir:pos.z<.35});
effects.length=0;
begin();assert.equal(show.tick(player,held),false);
assert.equal(effects.filter(x=>x==='minecraft:huge_explosion_emitter').length,1);
assert.equal(effects.filter(x=>x==='test_gun:loiter_cloud').length,1);
assert(!show.active(player));advance(11);assert(!tags.has('test_gun:loiter_camera'));
dim.getBlock=()=>undefined;effects.length=0;
begin();show.tick(player,held);assert(!show.active(player));
assert(!effects.includes('test_gun:loiter_cloud'));
console.log('Loiter camera, HUD inputs, one cluster hit per target, visual clusters, interruption and recovery passed.');
