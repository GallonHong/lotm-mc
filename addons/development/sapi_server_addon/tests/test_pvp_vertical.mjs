import {botLoadout} from '../sapi_server_bp/scripts/modules/pvp/botLoadouts.js';
import {getGunById as playerGun} from '../../test_guns_2d_addon/test_guns_bp/scripts/data/guns.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG as C, freshFronts, inBounds,marker,onPoint} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import * as grid from '../sapi_server_bp/scripts/modules/pvp/district.generated.js';
import {route} from '../sapi_server_bp/scripts/modules/pvp/botRoutes.js';
import {getGunById} from '../sapi_server_bp/scripts/vendor/baizhan_damage/data/guns.js';
import * as spread from '../sapi_server_bp/scripts/vendor/baizhan_damage/feature/utils/spreadUtils.js';
const load=(name,env,ret)=>{
 const text=readFileSync(new URL('../sapi_server_bp/scripts/modules/pvp/'+name+'.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
 return Function(...Object.keys(env),text+';return '+ret)(...Object.values(env));
};
const env={C,marker,inBounds,onPoint,route,...grid,getGunById,...spread,sampleSpreadDirection:v=>{const n=Math.hypot(v.x,v.y,v.z);return {x:v.x/n,y:v.y/n,z:v.z/n};},
 blockLabel(){},world:{setDynamicProperty(){}},MolangVariableMap:class{setVector3(){}setFloat(){}setColorRGB(){}}};
Object.assign(env,load('cover',env,'{damageCover,isCover,obscured}'));
Object.assign(env,load('botShots',env,'{shoot,probeWall,visible}'));
const {bind,workCover,specialAction,advanceSquad,glance}=load('bots',env,'{advanceSquad,glance,specialAction,workCover,bind:m=>arena={m}}');
const panel='sapi:front_panel',grate='sapi:front_grate';
for(const pt of C.points){
 const place=grid.VERTICAL[pt.id];
 assert(place,pt.id);
 for(const home of [C.red,C.blue]){
  const path=route(home,place);
  assert(path.length>10);
  assert(!path.some(q=>onPoint(q,pt)),pt.id+" flank enters capture area");
  for(let i=1;i<path.length;i++)assert(Math.hypot(...['x','y','z'].map(k=>path[i][k]-path[i-1][k]))<1.6);
 }
 const m={id:'trial',phase:'ACTIVE',points:[{...pt,contested:true}],stats:{},botStats:{seat:{team:'red'}}};
 bind(m);
 const floor={typeId:panel,location:{x:Math.floor(pt.x),y:Math.max(pt.y,place.y)-1,z:Math.floor(pt.z)},setType(id){this.typeId=id;}};
 let count=0,landed=0;
 const d={id:C.dimension,getBlock:()=>floor,playSound(){},spawnParticle(){},
  getBlockFromRay(a,v,opt){
   assert(opt.excludeTypes.includes(grate));
   if(floor.typeId===panel && !Number.isFinite(opt.maxDistance))assert.fail('invalid floor probe');
   if(floor.typeId===grate)return null;
   assert.equal(Math.sign(v.y),Math.sign(pt.y-place.y));
   return {block:floor,faceLocation:{x:.5,y:v.y>0?0:1,z:.5}};
  },getEntitiesFromRay(){return floor.typeId===grate?[{entity:enemy,distance:5.8}]:[];}};
 floor.dimension=d;
 const e={dimension:d,id:'actor',location:place,isValid:()=>true,getTags:()=>['pvp:seat:seat'],
  getHeadLocation:()=>({...place,y:place.y+1.6}),hasTag:t=>['pvp:active','pvp:match:trial'].includes(t),
  triggerEvent(){},runCommand(s){
   if(s.startsWith('scriptevent tg:bot_hit')){assert.equal(floor.typeId,grate);landed++;return;}
   assert(s.startsWith('scriptevent sapi:arena_hit '));count++;
   assert(env.damageCover(m,e,s.split(' ').slice(2).map(Number)));
  }};
 const enemy={id:'enemy',dimension:d,location:pt,hasTag:t=>t==='pvp:active',getComponent:()=>({})};
 const b={e,index:0,team:'red',kit:{gun:'test_gun:scarh',range:35,interval:4,reload:30},ammo:25,opened:0};
 const actors=[b,{e:enemy,team:'blue'}],dest={...place,vertical:true};
 assert(!env.visible(e,enemy));
 for(let tick=0;tick<48&&floor.typeId===panel;tick+=2)workCover(b,actors,dest,tick);
 assert(count>0);assert.equal(b.ammo,25-count);assert.equal(floor.typeId,grate);
 assert.equal(m.botStats.seat.breaches,1);
 assert(env.visible(e,enemy));env.shoot(b,actors,enemy,50);assert.equal(landed,1);
 if(place.y>pt.y){
  const commands=[];e.runCommand=cmd=>commands.push(cmd);
  b.objective=dest;b.sideAmmo=1;b.index=0;
  assert(specialAction(b,actors[1],6,100));
  assert(commands[0].includes('test_gun:m79'));
  assert(specialAction(b,actors[1],6,112));
  assert(commands[1].includes('tg:bot_m79'));assert.equal(b.sideAmmo,0);
 }
 floor.typeId='minecraft:stone';b.wall=null;b.probeAt=0;
 assert(!workCover(b,actors,dest,80));assert.equal(floor.typeId,'minecraft:stone');
}
console.log('Both spawn routes, six opposing floors, actual wall damage, ammo, visibility, immutable structure and scoring OK.');


// Follow an actual simulated projectile across a deck and down to the next floor.
const engineSource=readFileSync(new URL('../../test_guns_2d_addon/test_guns_bp/scripts/feature/grenadeEngine.js',import.meta.url),'utf8');
const Engine=Function('pvpCanAttack','isPvpParticipant',engineSource.replace(/^import .*$/gm,'').replace('export class','class')+'; return GrenadeEngine;')(()=>true,()=>true);
for(const deck of [panel,grate,'minecraft:stone']){
 let impact=null,crossed=false;
 const dimension={id:C.dimension,spawnParticle(){},getEntitiesFromRay(){return [];},
  getBlockFromRay(o,v,opt){
   if(o.y>=294&&o.y+v.y*opt.maxDistance<=294){
    if(!opt.excludeTypes?.includes(deck))return {block:{typeId:deck,location:{y:293}}};
    crossed=true;
   }
   if(o.y+v.y*opt.maxDistance<=288)return {block:{typeId:'minecraft:stone',location:{y:287}}};
  }};
 Engine.explode=(dim,pos)=>impact=pos;
 const entity={dimension,isValid:true,location:{x:6351.5,y:294,z:6376.5},getHeadLocation(){return {...this.location,y:295.6};},getViewDirection:()=>({x:0,y:-1,z:0})};
 assert(Engine.launchGrenade(entity,{id:'test_gun:m79',botMatch:'pvp:match:trial'}));
 for(let tick=0;tick<10&&!impact;tick++)Engine.onTick();
 assert(impact);assert.equal(crossed,deck===grate);assert.equal(impact.y<291,deck===grate);
}

// Exercise the live decision cycle: turn from horizontal, open the ceiling,
// reacquire an unshielded target upstairs and fire, without calling shoot directly.
for(const site of C.points){
 const match={id:'up',phase:'ACTIVE',points:[site],stats:{},botStats:{seat:{team:'red'}}};
 bind(match);
 const goal={...grid.VERTICAL[site.id],vertical:true,id:'V'+site.id};
 const sign=Math.sign(site.y-goal.y),deck=Math.max(site.y,goal.y)-1;
 const ceiling={typeId:panel,location:{x:Math.floor(site.x),y:deck,z:Math.floor(site.z)},setType(id){this.typeId=id;}};
 let turn={x:0,y:0},breached=false,landed=false;
 const dim={id:C.dimension,spawnParticle(){},playSound(){},
  getBlock:()=>ceiling,
  getBlockFromRay(o,v,opts){
   if(v.y*sign<=0||ceiling.typeId===grate||(o.y+v.y*opts.maxDistance-(deck+(sign<0?1:0)))*sign<0)return null;
   return {block:ceiling,faceLocation:{x:.5,y:sign>0?0:1,z:.5}};
  },
  getEntitiesFromRay(o,v,opts){return v.y*sign>.99&&opts.maxDistance>5?[{distance:5.5,entity:enemy}]:[];}};
 ceiling.dimension=dim;
 const e={id:'lower',dimension:dim,location:goal,isValid:()=>true,hasTag:t=>['pvp:active','pvp:match:up'].includes(t),
  getHeadLocation:()=>({...goal,y:goal.y+1.6}),getTags:()=>['pvp:seat:seat'],
  getRotation:()=>turn,setRotation:v=>turn=v,setProperty(){},triggerEvent(){},
  runCommand(cmd){
   if(cmd.startsWith('scriptevent tg:bot_hit')){assert(breached);landed=true;return;}
   assert(cmd.startsWith('scriptevent sapi:arena_hit'));assert(turn.x*sign < -70);
   assert(env.damageCover(match,e,cmd.split(' ').slice(2).map(Number)));
   breached=ceiling.typeId===grate;
  }};
 const enemy={id:'upper',location:site,dimension:dim,isValid:()=>true,hasTag:t=>t==='pvp:active',getComponent:()=>({})};
 const bot={e,id:'seat',index:0,team:'red',kit:{gun:'test_gun:scarh',range:35,interval:4,magazine:25},ammo:25,
  objective:goal,next:0,scanAt:0,opened:0,probeAt:200,utility:"sapi:pvp_frag",lastSeenAt:-Infinity,level:undefined};
 const actors=[bot,{e:enemy,team:'blue'}];
 for(let tick=0;tick<=120&&!landed;tick+=2){
  if(!advanceSquad(bot,actors,goal,tick,false,null))glance(bot,tick);
 }
 assert(breached&&landed,site.id+' vertical engagement');
}
console.log('A2/B2 ceiling breach, turn, reacquisition and upstairs hit passed.');

const verify=load('bots',env,'{rememberedCover,splitBreach,bind:s=>arena=s}');
{
 const x=6351,y=288,z=6376,plank={typeId:'minecraft:spruce_planks',location:{x,y:y+1,z}};
 let scans=0;
 const d={id:C.dimension,getBlockFromRay(){scans++;return {block:plank,faceLocation:{x:.5,y:.5,z:.5}};}};
 const bot={e:{dimension:d,location:{x,y,z:z-4}},kit:{range:35},visualSample:{id:'lost',x,y:y+1.1,z:z+1,tick:100}};
 const actors=[{team:'blue',e:{id:'lost',isValid:()=>true,dimension:d,hasTag:t=>t==='pvp:active',
  get location(){throw Error('hidden position was read');}}}];
 assert.equal(verify.rememberedCover(bot,actors,104),plank);
 assert(!verify.rememberedCover(bot,actors,106));assert.equal(scans,1);
 plank.typeId='sapi:front_barricade';assert.equal(verify.rememberedCover(bot,actors,112),plank);
 plank.typeId='minecraft:stone';assert(!verify.rememberedCover(bot,actors,120));
 const beforeExpiry=scans;assert(beforeExpiry<=4);
 plank.typeId='minecraft:spruce_planks';assert(!verify.rememberedCover(bot,actors,161));assert.equal(scans,beforeExpiry);
 const kit=Array.from({length:64},(_,i)=>botLoadout('red',0,'cycle'+i,1)).find(k=>k.gun==='test_gun:ak74u');
 assert(kit);assert.equal(kit.interval,2);assert.equal(kit.damage,5);
 for(const gun of [getGunById,playerGun]){
  assert.equal(gun(kit.gun).fireRate+1,kit.interval);
  assert.equal(gun(kit.gun).stats.damage,kit.damage);
  assert.equal(gun('test_gun:ak47').fireRate+1,4);
  assert.equal(gun('test_gun:ak47').stats.damage,9);
 }
 const here={x:6345,y:288,z:6360},wall={...here,z:6361,until:300};
 const ally={team:'red',wall,e:{isValid:()=>true,dimension:d,hasTag:t=>t==='pvp:active',location:here}};
 const flank={team:'red',e:{location:here},wall,lane:0};
 const api=load('bots',{...env,route:(p,g,l)=>[p,l===1?{...here,x:6351}:wall,g]},'{splitBreach,bind:s=>arena=s}');
 api.bind({bots:[ally,flank]});
 assert(api.splitBreach(flank,C.points[2],200));assert.equal(flank.lane,1);assert(!flank.wall);
}
