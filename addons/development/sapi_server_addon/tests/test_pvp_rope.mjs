import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG as C} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import {deploy,setDuty,botPoint} from '../sapi_server_bp/scripts/modules/pvp/deployment.js';
import {route} from '../sapi_server_bp/scripts/modules/pvp/botRoutes.js';
import {getGunById} from '../../test_guns_2d_addon/test_guns_bp/scripts/data/guns.js';
const read=s=>readFileSync(new URL(s,import.meta.url),'utf8');
const script=s=>read(s).replace(/^import .*$/gm,'').replaceAll('export ','');
const events={},system={currentTick:0,runInterval(f){events.run=f;return 1;},clearRun(){delete events.run;}};
const world={afterEvents:{playerLeave:{subscribe(f){events.leave=f;}},playerSpawn:{subscribe(f){events.spawn=f;}}}};
const {useRappel,runs,faces}=Function('world','system',script('../../apocalypse_life_addon/apocalypse_life_bp/scripts/pvpRappel.js')+';return {useRappel,runs,faces}')(world,system);
const tags=new Set(['pvp:active','pvp:match:test','pvp:participant']);
const hook={typeId:'sapi:pvp_hook',getLore:()=>['PVP_MATCH:test']};
let item=hook,view={face:'West',block:{location:{x:6309,y:292,z:6352},typeId:'minecraft:spruce_planks'}},jump=false,mv={x:0,y:0},opened=false;
const clips=[];
const p={id:'x',isValid:true,typeId:'minecraft:player',hasTag:x=>tags.has(x),addTag:x=>tags.add(x),removeTag:x=>tags.delete(x),
 dimension:{id:C.dimension,spawnParticle(){},getBlock:q=>{
  const solid=Math.floor(q.y)===294||(!opened&&Math.floor(q.x)===6309);
  return {isAir:!solid,isSolid:solid};
 }},
 location:{x:6306.5,y:288,z:6352.5},getBlockFromViewDirection:()=>view,
 inputInfo:{getMovementVector:()=>mv,getButtonState:k=>k==='Jump'&&jump?'Pressed':'Released'},
 getComponent:()=>({container:{getItem:()=>item}}),clearVelocity(){},playAnimation:k=>clips.push(k),playSound(){},onScreenDisplay:{setActionBar(){}},
 applyImpulse(v){for(const k of ['x','y','z'])this.location[k]+=v[k];},
 tryTeleport(q,opt){assert(opt.checkForBlocks);this.location={...q};return true;}};
function tick(n){while(n--){system.currentTick++;events.run?.();}}
useRappel(p,'wrong');assert(!events.run);
view.block.typeId='sapi:front_barricade';useRappel(p,'test');assert(!events.run);
view.block.typeId='minecraft:spruce_planks';view.face='East';useRappel(p,'test');assert(!events.run);
view.face='West';useRappel(p,'test');tick(11);assert(!tags.has('pvp:rappel'));
tick(12);assert(tags.has('pvp:rappel'));assert.equal(runs.size,1);
item={typeId:'test_gun:ak47'};mv.y=1;tick(56);assert.equal(p.location.y,295);
mv.y=0;tick(10);assert.equal(p.location.y,295);assert(tags.has('pvp:rappel'));
mv.x=-1;tick(10);assert(Math.abs(p.location.z-6353.5)<.001);
mv.x=0;jump=true;tick(1);assert(tags.has('pvp:rappel'));
jump=false;tick(2);opened=true;jump=true;tick(1);assert(runs.get(p.id).arc);tick(12);
assert(!tags.has('pvp:rappel'));assert.equal(runs.size,0);assert(!events.run);assert(p.location.x>6310);
assert(clips.includes('animation.sapi.rope.vault'));
p.location={x:6307,y:288,z:6352.5};item=hook;jump=false;
useRappel(p,'test');assert(!events.run);tick(61);useRappel(p,'test');tick(25);
tags.add('pvp:downed');tick(1);assert(!runs.size&&!events.run&&!tags.has('pvp:rappel'));
assert.equal(faces.length,22);
const seen=new Set();
for(const pt of C.points){
 const m={players:['p'],stats:{p:{team:'red'}},botTier:2,points:[pt],botStats:{a:{team:'red'},b:{team:'red'},c:{team:'red'}},remaining:200};
 deploy(m,'red');assert(Object.values(m.botStats).filter(r=>r.duty==='sniper').length<=1);
 assert(setDuty(m,'p','a','sniper'));assert(!setDuty(m,'p','b','sniper'));
 for(const team of ['red','blue'])for(const alt of [false,true]){
  const dest=botPoint(m,{team,duty:'sniper'},alt);
  seen.add(dest.id);const path=route(C[team],dest);
  assert(path.length>5);
  for(let n=1;n<path.length;n++)assert(Math.hypot(...['x','y','z'].map(k=>path[n][k]-path[n-1][k]))<=1.5);
 }
}
assert.equal(seen.size,8);assert.equal(getGunById('test_gun:rpk').fireRate+1,2);
const {changePost}=Function('C',script('../sapi_server_bp/scripts/modules/pvp/bots.js')+';return {changePost}')(C);
for(const tier of [0,1,2,3,4]){
 const b={e:{isValid:()=>true,dimension:{id:C.dimension},runCommand(){},addTag(){},removeTag(){}},kit:{gun:'test_gun:ak47'},ammo:10};
 changePost(b,true,tier,2);assert.equal(getGunById(b.kit.gun).type,'sniper');assert.equal(b.kit.damage,getGunById(b.kit.gun).stats.damage);
 changePost(b,false,tier,40);assert.equal(b.kit.gun,'test_gun:ak47');assert.equal(b.ammo,10);
}
console.log('Rappel lifecycle, switch, window, cooldown, knockdown, eight routes, squad limits and kit restoration OK.');


const impacts=[];
const bomber={typeId:'minecraft:player',isValid:true,dimension:{id:C.dimension},hasTag:k=>k==='pvp:active',runCommand:x=>impacts.push(x)};
const Engine=Function('pvpCanAttack','playerById',script('../../test_guns_2d_addon/test_guns_bp/scripts/feature/grenadeEngine.js')+';return GrenadeEngine;')(()=>true,()=>bomber);
const arena={id:C.dimension,getEntities:()=>[],playSound(){},spawnParticle(){}};
for(const id of ['m79','mgl']){
 const gun=getGunById('test_gun:'+id);
 Engine.explode(arena,{x:6350,y:293,z:6376},'x',gun,null,null,undefined,{x:6351,y:293,z:6376});
 const msg=impacts.pop().split(' ');assert.equal(msg[1],'sapi:arena_hit');
 const args=msg.slice(2).map(Number);
 assert.equal(args.length,28);assert.deepEqual(args.slice(0,3),[6351,293,6376]);
 assert(args[3]>=100&&args[7]>=30);
}
bomber.hasTag=()=>false;
Engine.explode(arena,{x:6351,y:293,z:6376},'x',getGunById('test_gun:mgl'),null,null);
assert(!impacts.length);
const scope={C,ORIGIN:[6304,288,6336],RESERVED:[],DEFENSE_CELLS:{},world:{setDynamicProperty(){}},inBounds:()=>true,blockLabel(){}};
const cover=Function(...Object.keys(scope),script('../sapi_server_bp/scripts/modules/pvp/cover.js')+';return {botFortify}')( ...Object.values(scope));
const cells=new Map(),key=p=>[p.x,p.y,p.z].join(',');
function cell(x,y,z,typeId){
 const b={location:{x,y,z},typeId,get isAir(){return this.typeId==='minecraft:air';},setType(v){this.typeId=v;}};
 cells.set(key(b.location),b);
}
for(const z of [6370,6381])for(let x=6351;x<=6353;x++){
 cell(x,287,z,'minecraft:smooth_stone');
 cell(x,288,z,'minecraft:air');cell(x,289,z,'minecraft:air');
}
let friends=[{id:'teammate',typeId:'minecraft:player',hasTag:k=>k==='pvp:team:red',location:{x:6352,y:288,z:6381}}];
const defender={id:'bot',index:0,team:'red',visualSample:{x:6352,y:288,z:6383,tick:80},e:{id:'botEntity',hasTag:t=>['pvp:active','pvp:match:m'].includes(t),location:{x:6352,y:288,z:6379},dimension:{id:C.dimension,getEntities:()=>friends,getBlock:p=>cells.get(key(p))}}};
const m={id:'m',phase:'ACTIVE',botStats:{bot:{duty:'defend',team:'red',timber:4}},stats:{}};
const point=C.points.find(p=>p.id==='C1');
cover.botFortify(m,defender,point,90);assert.equal(m.botStats.bot.timber,4);
friends=[];
for(let i=0;i<4;i++)cover.botFortify(m,defender,point,151+16*i);
assert.equal(m.botStats.bot.timber,0);
for(let x=6351;x<=6353;x++){
 assert(cells.get([x,288,6370].join(',')).isAir);
 assert.equal(cells.get([x,288,6381].join(',')).typeId,'sapi:front_barricade');
}
console.log('Match-only blast damage and door defence with an open return path OK.');

{
 const rocket=Function('pvpCanAttack','playerById','isPvpParticipant',script('../../test_guns_2d_addon/test_guns_bp/scripts/feature/rocketEngine.js')+';return RocketEngine;')(()=>true,()=>bomber,()=>true);
 const journal=new Map(),queue=[],tile={},pos={x:6330,y:288,z:6350};
 const ctx={...scope,world:{setDynamicProperty:(k,v)=>journal.set(k,v),getDynamicProperty:k=>journal.get(k)},system:{run:f=>queue.push(f),runTimeout:f=>queue.push(f)},marker:id=>id,ARENA_TILES:[tile],BlockPermutation:{resolve:id=>id},clearLabels(){}};
 const api=Function(...Object.keys(ctx),script('../sapi_server_bp/scripts/modules/pvp/cover.js')+';return {throwFrag,restoreCover,damageCover}')( ...Object.values(ctx));
 const d={...arena,getBlock:p=>cells.get(key(p)),getBlockFromRay:()=>({block:d.getBlock(pos)})};
 const actor={...defender.e,dimension:d,location:pos};
 const wood='minecraft:spruce_planks',panel='sapi:front_panel',steel='sapi:front_grate';
 for(const [dx,id] of [[0,wood],[1,panel],[-1,steel]]){
  cell(pos.x+dx,pos.y,pos.z,id);
  d.getBlock({...pos,x:pos.x+dx}).setPermutation=function(id){this.typeId=id;};
 }
 const at=dx=>d.getBlock({...pos,x:pos.x+dx}).typeId;
 for(const id of ['rpg','javelin','frag']){
  const match={id:'m',phase:'ACTIVE',players:[actor.id]};
  if(id==='frag'){
   const inv={item:{typeId:'sapi:pvp_frag',getLore:()=>['m']},getItem(){return this.item;},setItem(i,v){this.item=v;}};
   Object.assign(actor,{getComponent:()=>({container:inv}),selectedSlotIndex:0,getViewDirection:()=>({x:1,y:0,z:0}),getHeadLocation:()=>pos});
   api.throwFrag(match,actor,()=>true);assert(inv.item);for(let i=0;i<5;i++){assert(inv.item);queue.shift()();}assert.equal(inv.item,undefined);
   api.throwFrag(match,actor,()=>true);
  }else{
   const gun=getGunById('test_gun:'+id);
   rocket.explode(d,pos,'x',gun,null,pos);assert.equal(impacts.length,0);
   bomber.hasTag=k=>k==='pvp:active';
   rocket.explode(d,pos,'x',gun,null,pos);
   bomber.hasTag=()=>false;
   const args=impacts.pop().split(' ').slice(2).map(Number);
   assert.equal(args.length,28);
   for(let i=0;i<args.length;i+=4)api.damageCover(match,actor,args.slice(i,i+4));
  }
  assert.deepEqual([at(0),at(1),at(-1)],['minecraft:air',steel,steel]);
  await api.restoreCover(match,d,tile);
  assert.deepEqual([at(0),at(1),at(-1)],[wood,panel,steel]);
 }
 console.log('RPG, Javelin and throwable cover damage and restoration OK.');
}

{
 tags.delete('pvp:downed');jump=false;item=hook;mv={x:0,y:0};
 const pos={x:6343.5,y:288,z:6365.5};
 const a={...p,id:'fascia',location:pos};
 view={face:'Down',block:{typeId:'minecraft:orange_concrete',location:{x:6345,y:293,z:6369}}};
 useRappel(a,'test');tick(33);assert(runs.has(a.id));assert.equal(a.location.z,6368.52);
 events.leave({playerId:a.id});tick(1);
 const b={...p,id:'bridge',location:{x:6347.5,y:288,z:6356.5},getViewDirection:()=>({x:0,y:.8,z:-.6})};
 let pane=true;
 b.getHeadLocation=()=>({...b.location,y:b.location.y+1.6});
 b.runCommand=cmd=>{assert.match(cmd,/^scriptevent sapi:arena_hit 6347 295 6354 10 6347 296 6354 10$/);pane=false;};
 b.dimension={...p.dimension,getBlock(q){
  const y=Math.floor(q.y),z=Math.floor(q.z);
  if(pane&&z===6354&&(y===295||y===296))return {typeId:'minecraft:light_blue_stained_glass',location:{x:Math.floor(q.x),y,z}};
  const solid=y===293||y===297||(z===6354&&y===294);
  return {isAir:!solid,isSolid:solid};
 }};
 view={face:'South',block:{typeId:'minecraft:yellow_concrete',location:{x:6347,y:297,z:6354}}};
 useRappel(b,'test');tick(20);assert(runs.has(b.id));
 let tp=0;const orig=b.tryTeleport;
 b.tryTeleport=function(...args){tp++;return orig.apply(this,args);};
 mv.x=-1;tick(3);assert(b.location.x>6347.5);mv.x=1;tick(3);
 mv.x=0;mv.y=1;tick(52);assert.equal(tp,0);assert.equal(b.location.y,294.5);
 jump=true;tick(1);assert(runs.get(b.id).arc);assert(!pane);tick(6);assert(b.location.z>6353.5&&b.location.z<6355.62);tick(6);assert(!runs.has(b.id));assert.equal(b.location.z,6353.5);assert.equal(b.location.y,294);
 console.log('Shop underside, bridge window, lateral movement and no climbing teleports OK.');
}
{
 const src=read('../../test_guns_2d_addon/test_guns_bp/scripts/main.js');
 let now=10,ready,shots=0,allowed=true;
 const h=getGunById('test_gun:m4a1_holo');
 const actor={isSneaking:true,getDynamicProperty:()=>ready,setDynamicProperty:(k,v)=>ready=v};
 const env={world:{getAbsoluteTime:()=>now},getHeldGun:()=>({gun:h,item:{getComponent:()=>null}}),pvpWeaponAllowed:()=>true,pvpCanAttack:()=>allowed,
  ReloadManager:{isReloading:()=>false},SkillManager:{isOverdriveActive:()=>false},ShootManager:{setTriggerState(){}},GunVisuals:{fire(){},cancelInspect(){}},
  getGunById,GrenadeEngine:{launchGrenade:(p,g)=>{assert.equal(g.id,'test_gun:m79');shots++;return true;}},showAmmoHUD(){},getCurrentAmmo:()=>0};
 const left=Function(...Object.keys(env),src.slice(src.indexOf('const holoKey='),src.indexOf('bindSkillCooldown((p,g)'))+'return function(player,gun){'+src.split(' leftClickGun(player, gun) {')[1].split("  if (gun.id==='test_gun:deagle'")[0]+'}')( ...Object.values(env));
 left(actor,h);left({...actor},h);now+=499;left(actor,h);assert.equal(shots,1);
 now++;allowed=false;left(actor,h);assert.equal(shots,1);allowed=true;left(actor,h);assert.equal(shots,2);
 console.log('Holo skill cooldown, duplicate inputs and protection OK.');
}
