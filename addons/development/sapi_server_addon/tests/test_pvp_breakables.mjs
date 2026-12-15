import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG as C,marker,inBounds,freshFronts} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import {ARENA_TILES} from '../sapi_server_bp/scripts/modules/pvp/arena.generated.js';
import * as map from '../sapi_server_bp/scripts/modules/pvp/district.generated.js';
import {SURVIVAL_MELEE} from '../sapi_server_bp/scripts/data/survivalMelee.js';
const src=name=>readFileSync(new URL('../sapi_server_bp/scripts/modules/'+name+'.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
const queue=[],labels=new Set(),props=new Map();
const system={currentTick:0,runTimeout(fn,n){if(n===1)fn();else queue.push(fn);}};
const ui=Function('system',src('coverLabels')+';return {blockLabel,clearLabels}')(system);
let full=false;
const world={getDynamicProperty:k=>props.get(k),setDynamicProperty(k,v){
 if(full)throw Error('full');
 if(v===undefined)props.delete(k);
 else{assert(v.length<32767);props.set(k,v);}
}};
class ItemStack{
 constructor(typeId,amount){this.typeId=typeId;this.amount=amount;}
 setLore(l){this.lore=l;}
 getLore(){return this.lore;}
}
const env={...map,...ui,world,system,C,marker,inBounds,ARENA_TILES,BlockPermutation:{resolve:id=>({id})},ItemStack,SURVIVAL_MELEE};
const {damageCover,restoreCover,useTimber,timberItem,meleeCover,botFortify}=Function(...Object.keys(env),src('pvp/cover')+
 ';return {damageCover,restoreCover,useTimber,timberItem,meleeCover,botFortify}')(...Object.values(env));
const blocks=new Map(),original=new Map();
const key=({x,y,z})=>[x,y,z].join(',');
let crowd=[];
const d={id:C.dimension,getBlock:p=>blocks.get(key(p)),getEntities:()=>crowd,spawnEntity(){
 const entity={remove(){labels.delete(entity)},isValid(){return labels.has(entity)}};
 labels.add(entity);return entity;
}};
function block(x,y,z,id='minecraft:air'){
 const b={typeId:id,location:{x,y,z},dimension:d,get isAir(){return this.typeId==='minecraft:air';},
  setType(v){this.typeId=v;},setPermutation(v){this.typeId=v.id;}};
 blocks.set(key(b.location),b);original.set(key(b.location),id);return b;
}
const inventory={size:36,a:[],getItem(i){return this.a[i];},setItem(i,v){this.a[i]=v;}};
const tags=new Set(['pvp:active','pvp:match:demo']);
const actor={id:'p',dimension:d,hasTag:t=>tags.has(t),selectedSlotIndex:0,onScreenDisplay:{setActionBar(){}},
 getComponent:()=>({container:inventory}),getHeadLocation(){return {...this.location,y:this.location.y+1.6};}};
const match={phase:'ACTIVE',id:'demo',players:['p'],stats:{p:{team:'red'}},botStats:{}};
for(const tile of ARENA_TILES){
 const {x,z}=tile.location;
 for(let i=1;i<40;i++)for(let j=1;j<32;j++)block(x+i,293,z+j,'sapi:front_panel');
}
function damage(b,n){
 actor.location={...b.location,y:294};return damageCover(match,actor,[...Object.values(b.location),n]);
}
const first=blocks.values().next().value;
for(const b of [...blocks.values()].slice(0,20)){damage(b,1);assert(labels.size<=4);}
assert.equal(labels.size,4);
system.currentTick=80;queue.splice(0).forEach(fn=>fn());assert.equal(labels.size,0);
match.phase='FINISHING';assert(!damage(first,500));match.phase='ACTIVE';
full=true;assert.throws(()=>damage(first,500));assert.equal(first.typeId,'sapi:front_panel');full=false;
tags.add('pvp:protected');assert(!damage(first,500));tags.delete('pvp:protected');
for(const b of blocks.values()){assert(damage(b,500));assert.equal(b.typeId,'sapi:front_grate');assert(!damage(b,500));}
assert.equal(props.size,4);
const click=b=>{actor.location={...b.location,y:b.location.y+1};system.currentTick+=6;useTimber(match,actor,{block:b,face:'Up'});};
inventory.a[0]=timberItem(match.id,4);click(first);
assert.equal(first.typeId,'sapi:front_panel');assert.equal(inventory.a[0].amount,3);
damage(first,29);assert.equal(first.typeId,'sapi:front_panel');damage(first,1);assert.equal(first.typeId,'sapi:front_grate');
const pads=map.DEFENSE_CELLS.A1.slice(0,6).map(([x,y,z])=>{
 const base=block(x,y-1,z,'minecraft:smooth_stone');
 return [base,block(x,y,z),block(x,y+1,z),block(x,y+2,z)];
});
const [floor,wall,upper,high]=pads[0];
crowd=[{typeId:'minecraft:player',location:wall.location}];click(floor);assert(wall.isAir);
crowd=[];click(floor);click(wall);click(upper);
assert(high.isAir&&!upper.isAir);assert.equal(match.stats.p.timber,1);
actor.isSneaking=true;click(wall);assert(!wall.isAir);click(upper);assert(upper.isAir);
damage(wall,1);click(wall);assert.equal(match.stats.p.timber,2);
actor.isSneaking=false;click(pads[1][0]);click(pads[2][0]);assert(!inventory.a[0]);assert.equal(match.stats.p.timber,0);
actor.isSneaking=true;click(pads[1][1]);assert.equal(inventory.a[0].amount,1);
const pt=C.points[0],bot={id:'b',index:0,e:{...actor,id:'b',location:pt}};
match.botStats.b={duty:'defend'};
botFortify(match,bot,pt,200);
assert.equal(match.botStats.b.timber,3);
botFortify(match,bot,pt,700);
assert.equal(match.botStats.b.timber,3,'no repeated wall spam at a single site');
for(const [id,spec] of Object.entries(SURVIVAL_MELEE)){
 const hit=block(6350,289,6355+Object.keys(SURVIVAL_MELEE).indexOf(id),'minecraft:light_blue_stained_glass');
 actor.location=hit.location;
 const args=[...Object.values(hit.location),id,0].map(String);
 inventory.a[0]=new ItemStack(id,1);inventory.a[0].setLore([marker('wrong')]);
 meleeCover(match,actor,args);assert(!hit.isAir);
 inventory.a[0].setLore([marker(match.id)]);system.currentTick+=20;
 meleeCover(match,actor,args);assert(hit.isAir,id);
}
// Both base lobbies can be opened. Spawn screens remain solid even after all walls fall.
for(const [x,z,screenZ] of [[6354,6343,6342],[6349,6408,6409]]){
 const wall=block(x,289,z,'minecraft:spruce_planks');
 assert(damage(wall,59));assert(!wall.isAir);
 assert(damage(wall,1));assert(wall.isAir);
 assert(!damage(block(x,289,screenZ,'minecraft:polished_deepslate'),500));
}
// The saved path network includes stair treads; neither those nor main doors are no-build zones.
const stair=map.RESERVED.map(n=>[map.ORIGIN[0]+n%96,map.ORIGIN[1]-8+Math.floor(n/7680),map.ORIGIN[2]+Math.floor(n/96)%80])
 .find(([x,y,z])=>y===290&&z>6344&&z<6400);
assert(stair);
actor.isSneaking=false;
for(const [x,y,z] of [stair,[6352,288,6370]]){
 const base=block(x,y-1,z,'minecraft:smooth_stone'),lower=block(x,y,z),top=block(x,y+1,z);
 match.stats.p.timber=2;inventory.a[0]=timberItem(match.id,2);
 click(base);click(lower);
 assert.equal(lower.typeId,'sapi:front_barricade');assert.equal(top.typeId,lower.typeId);
 assert.equal(match.stats.p.timber,0);
 damage(top,100);damage(lower,100);assert(top.isAir&&lower.isAir);
}
const resumed=JSON.parse(JSON.stringify(match));
for(const tile of ARENA_TILES)await restoreCover(resumed,d,tile);
assert.equal(props.size,0);
for(const [k,b]of blocks)assert.equal(b.typeId,original.get(k),k);
console.log('Journal recovery, labels, grates, four wood quota, AI builds, refunds and all nine melee ids passed.');

