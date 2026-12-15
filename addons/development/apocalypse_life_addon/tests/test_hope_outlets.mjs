import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../apocalypse_life_bp/scripts/vending/HopeOutlets.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replaceAll('export ','');
let bits=0,reads=0,occupied=false,unloaded=false,fail=false;
const world={getDynamicProperty:()=>bits,setDynamicProperty:(_,n)=>bits=n};
const Perm={resolve:(id,states)=>({id,states})};
const make=()=>Function('world','BlockPermutation',code+';return {installNearbyOutlets,outlets}')(world,Perm);
const {installNearbyOutlets:put,outlets}=make(),cells=new Map();
const dim={id:'minecraft:overworld',getPlayers(){return occupied?[1]:[]},getBlock({x,y,z}){
 reads++;if(unloaded)throw Error('unloaded');
 const key=[x,y,z].join(',');
 if(!cells.has(key))cells.set(key,{
  permutation:{id:'minecraft:air'}, get typeId(){return this.permutation.id;},get isAir(){return this.typeId==='minecraft:air';},
  setPermutation(p){if(y===18&&fail)throw Error('fail');this.permutation=p;}
 });
 return cells.get(key);
}};
const block=(x,y,z)=>dim.getBlock({x,y,z});

reads=0;put(dim,{x:501,z:5900});assert.equal(reads,0);
for(const [x,z,dir,dx,dz,base] of outlets){
 block(x,16,z).permutation={id:'minecraft:'+base};
 const p={x,z},lo=block(x,17,z),hi=block(x,18,z);
 unloaded=true;put(dim,p);unloaded=false;
 occupied=true;put(dim,p);occupied=false;assert(lo.isAir);
 hi.permutation={id:'minecraft:chest'};put(dim,p);assert(lo.isAir);assert.equal(hi.typeId,'minecraft:chest');
 hi.permutation={id:'minecraft:air'};fail=true;put(dim,p);assert(lo.isAir);fail=false;
 put(dim,p);assert.equal(lo.typeId,'ab_ve:vending_machine');assert.equal(hi.typeId,lo.typeId);
 assert.equal(hi.permutation.states['block:part'],'upper');assert.equal(lo.permutation.states['block:part'],'lower');
 assert.equal(lo.permutation.states['minecraft:cardinal_direction'],dir);
 assert(block(x+dx,17,z+dz).isAir);
}
assert.equal(bits,15);reads=0;
assert(make().installNearbyOutlets(dim,{x:2442,z:2024}));assert.equal(reads,0);
console.log('4 outlet pairs OK: air checks, blocked placement, rollback, roster distance and one-time install.');
