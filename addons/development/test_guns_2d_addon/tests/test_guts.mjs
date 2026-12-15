import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUNS} from '../test_guns_bp/scripts/data/guns.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const gun=GUNS.find(g=>g.guts);
let fall,ammo=1,cd=0,push,knocks=0;
const env={system:{currentTick:0},isCombatDowned:()=>false,pvpCanAttack:()=>true,pvpMatch:()=>'',isPvpParticipant:p=>p.pvp,
 isProtectedTeammate:()=>false,applyKnockback2D:()=>knocks++,clipSegment:()=>({blocked:false}),
 getCurrentAmmo:()=>ammo,setCurrentAmmo:(p,g,n)=>ammo=n};
const guts=Function(...Object.keys(env),read('test_guns_bp/scripts/feature/guts.js').replace(/^import .*$/gm,'').replace('export const Guts','const Guts')+';return Guts')(...Object.values(env));
guts.install({beforeEvents:{entityHurt:{subscribe:f=>fall=f}}});
const mob=id=>({id,isValid:true,hp:20,typeId:'minecraft:zombie',hasTag:()=>false,matches:q=>q.families.includes('monster'),
 location:{x:1,y:0,z:0},getComponent(k){if(k==='minecraft:health')return {currentValue:this.hp}}});
const p={...mob('me'),typeId:'minecraft:player',selectedSlotIndex:0,isOnGround:true,
 getDynamicProperty:()=>cd,setDynamicProperty:(k,v)=>cd=v,getVelocity:()=>({x:0,y:0,z:0}),
 getViewDirection:()=>({x:0,y:-1,z:0}),applyImpulse:v=>push=v,
 dimension:{id:'overworld',getEntities:()=>[mob('a'),{...mob('b'),typeId:'apoc_boss:worm'},p]}};
const hits=[],handler={handleHit:(u,p,e,g)=>{hits.push(g.stats.damage);return true}};
const tick=n=>{env.system.currentTick=n;guts.tick(p,gun,handler)};
const protectedFall=()=>{const ev={hurtEntity:p,damageSource:{cause:'fall'}};fall(ev);return !!ev.cancel};
assert.equal(guts.shot(p,gun),gun);
const splash=[];
const floor={x:1,y:0,z:0};
const blast=(round=gun)=>guts.ground(p,round,{handleHit:(u,p,e,g)=>{splash.push(g.stats.damage);return true}},floor);
blast();assert.deepEqual(splash,[36,36]);
p.pvp=true;blast();assert.equal(splash.length,2);p.pvp=false;
guts.cast(p);
assert(protectedFall());
assert.equal(guts.shot(p,gun).stats.damage,8);
blast();assert.equal(splash.at(-1),54);
assert(push.y>0);
p.isOnGround=false;
tick(6);
const shot=guts.shot(p,gun);
assert.equal(shot.stats.damage,14.4);
blast(shot);assert.equal(splash.at(-1),90);
const target=mob('z');
shot.gutsHit(target,()=>false);assert.equal(ammo,1);
shot.gutsHit(target,()=>{target.hp=0;return true});
assert.equal(ammo,3);
assert.match(guts.status(p),/8.7/);
for(let i=0;i<5;i++){const z=mob(i);shot.gutsHit(z,()=>{z.hp=0;return true})}
assert.equal(ammo,6);assert.match(guts.status(p),/11.7/);
guts.cast(p);assert(guts.diving(p)&&push.y<0);
p.isOnGround=true;tick(10);tick(11);
assert.deepEqual(hits,[220,220]);assert.equal(knocks,1);
assert(protectedFall());tick(14);assert(!protectedFall());
guts.cast(p);assert(!protectedFall());
cd=0;p.pvp=true;guts.cast(p);assert(!cd);
p.pvp=false;guts.cast(p);p.selectedSlotIndex=2;tick(16);assert(!protectedFall());
cd=0;p.isOnGround=false;p.getVelocity=()=>({x:0,y:-.8,z:0});
guts.cast(p);tick(19);p.isOnGround=true;tick(20);tick(21);
assert.deepEqual(hits,[220,220,60,60]);
// Impact eligibility is independent of monster families.
{
 const previous=p.dimension.getEntities;
 const villager={...mob('villager'),typeId:'minecraft:villager_v2',matches:()=>false};
 const modded={...villager,typeId:'sample:neutral',id:'modded'};
 const pet={...villager,id:'pet',getComponent:k=>k==='minecraft:tameable'?{isTamed:true}:villager.getComponent(k)};
 const vendor={...villager,id:'vendor',hasTag:t=>t==='vendor'};
 const observer={...villager,id:'observer',typeId:'minecraft:player',getGameMode:()=>'spectator'};
 p.dimension.getEntities=()=>[p,villager,modded,pet,vendor,observer];
 const result=[];
 guts.ground(p,gun,{handleHit:(_,owner,e)=>result.push(e.id)},floor);
 assert.deepEqual(result,['villager','modded']);
 p.dimension.getEntities=previous;
}
const src=read('test_guns_bp/scripts/feature/utils/shootUtils.js');
let normal=1,bursts=0,rays=0,trails=0;
p.getHeadLocation=()=>({x:1,y:2,z:0});
p.dimension.getBlockFromRay=()=>{rays++;return {}};
p.dimension.getEntitiesFromRay=()=>[];
const mocks={...env,DamageHandler:handler,FireMode:{SHOTGUN:gun.mode},bulletFilterFor:()=>({}),
 getMuzzle:()=>({location:p.getHeadLocation(),blocked:false}),legendaryTrails:new Map(),
 resolveBlockRaycastHit:()=>({faceNormal:{y:normal},surface:floor,visual:floor}),
 LegendaryGunSkills:{supports:()=>false},drawBulletTracer(){trails++},Guts:{ground(){bursts++}},RecoilManager:{beginShot(){},getShotDirection:()=>p.getViewDirection()}};
const fire=Function(...Object.keys(mocks),src.slice(src.indexOf('function processBulletRay')).replaceAll('export ','')+';return fireBullet')(...Object.values(mocks));
fire(p,gun);assert.equal(rays,10);assert.equal(trails,5);assert.equal(bursts,1);
normal=0;fire(p,gun);assert.equal(bursts,1);
normal=1;fire(p,{...gun,guts:false});assert.equal(bursts,1);
const rp=f=>JSON.parse(read('test_guns_rp/'+f));
const geo=s=>rp('models/entity/tg3d_cyber/cyber_guts'+s+'.geo.json')['minecraft:geometry'][0].bones;
const tp=geo('_tp');assert.match(tp[0].binding,/item_slot_to_bone_name/);
assert(tp.slice(2).every(b=>b.parent==='weapon'&&b.name.startsWith('guts_tp_')));
const bones=new Set(geo('').map(b=>b.name));
const anim=rp('animations/cyber_guts.animation.json').animations;
for(const a of Object.values(anim))for(const k in a.bones)assert(bones.has(k),k);
for(const n of ['reload_intro','reload_intro_empty','reload_loop','reload_end','inspect','inspect_empty']){
 const a=anim['animation.tg3d.cyber_guts.'+n];
 assert(a.bones.cy43_righthand && a.bones.cy43_lefthand);
}
console.log('Guts overdrive, dive, cooldown, slot, PvP, rig and animation checks passed.');
