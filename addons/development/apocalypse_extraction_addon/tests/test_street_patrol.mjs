import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../extraction_bp/scripts/'+n+'.js',import.meta.url),'utf8');
const src=read('main');
const code=(from,to)=>src.slice(src.indexOf(from),src.indexOf(to,src.indexOf(from)));
const timers=[];
const system={currentTick:100,runTimeout:f=>timers.push(f)};
let seed=47;
const rand=Object.create(Math);rand.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const api=new Function('system','Math',read('config').replace('export const','const')+
code('const APOCALYPSE_MOBS','const CITY_PHANTOM')+
code('function weighted','function standingGround')+
'const pvpParticipant=()=>false,assignMobArmor=()=>{};let activeHorde={pending:Array(10).fill("swarm")};'+
code('const HORDE_WAVES','function handleShrieker')+
'return {CONFIG,streetPackSpots,spawnExtractionMob,repairPacks,streetGroups,cityBudget,spawnHordeWave};')(system,rand);
const base=api.CONFIG.cityBaseY+1, mobs=[],players=[];
const dim={getPlayers:()=>players,getEntities:()=>mobs,getTopmostBlock:()=>({location:{y:base}}),
 getBlock:({y})=>({typeId:y===base?'minecraft:stone':'minecraft:air'}),
 spawnEntity:(typeId,location)=>{const tags=new Set();return {typeId,location,isValid:true,addTag:t=>tags.add(t),hasTag:t=>tags.has(t),triggerEvent(e){this.mode=e;}}}};
const player=(id,x)=>({id,dimension:dim,location:{x,y:base+1,z:0},getViewDirection:()=>({x:1,y:0,z:0})});
const p=player('a',0);players.push(p);
for(let pass=0;pass<3;pass++){
 assert(api.spawnExtractionMob(p,mobs));
 while(timers.length)timers.shift()();
}
assert(mobs.length>=18&&mobs.length<=27);
const leaders=mobs.filter(e=>e.mode==='apoc:street_lead');
assert.equal(leaders.length,3);
for(const {location:q} of leaders){
 assert(q.x/Math.hypot(q.x,q.z)<.5);
 assert(Math.hypot(q.x,q.z)>=20);
}
assert(leaders.some(e=>e.location.z<0)&&leaders.some(e=>e.location.z>0));
assert(mobs.filter(e=>e.mode==='apoc:street_follow').length>=12);
mobs.splice(mobs.indexOf(leaders[0]),1);
api.repairPacks(mobs);
assert(mobs.filter(e=>e.mode==='apoc:street_lead').length>=3);
const q=player('b',110);players.push(q);
assert.equal(api.cityBudget(api.streetGroups(players)),51);
assert(api.spawnExtractionMob(q,mobs));while(timers.length)timers.shift()();
assert(mobs.filter(e=>e.location.x>60).length>=6);
assert.equal(api.cityBudget(Array(15)),84);
mobs.length=0;api.spawnHordeWave(p,mobs);api.spawnHordeWave(p,mobs);
assert.equal(mobs.length,7);assert.equal(mobs.filter(e=>e.mode==='apoc:city_horde_lead').length,2);
api.spawnHordeWave(p,mobs);assert.equal(mobs.length,10);
assert(mobs.every(e=>e.hasTag('apoc_extraction_horde')));
assert.equal(api.CONFIG.bossChancePerCheck,.08);
assert.equal(api.CONFIG.bossPool.filter(e=>e.urbanLegend).reduce((n,e)=>n+e.weight,0),66);
console.log('Street density, angles, guide succession, separate parties, wave flanks and legend weights passed.');

