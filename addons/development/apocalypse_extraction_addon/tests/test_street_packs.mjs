import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CONFIG } from "../extraction_bp/scripts/config.js";
const src = readFileSync(new URL("../extraction_bp/scripts/main.js",import.meta.url),"utf8");
const part = (a,b) => src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const tasks = [];
let seed=47;
const randomMath=Object.create(Math);
randomMath.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const inPackRange=n=>n>=CONFIG.streetPackMin && n<=CONFIG.streetPackMax;
let reads=0;
const spawn = new Function("Math","CONFIG","system","assignMobArmor","pvpParticipant",
 part("const APOCALYPSE_MOBS","const CITY_PHANTOM") +
 part("function weighted(","function standingGround") +
 part("const SPECIAL_TYPES","function handleShrieker") + "return spawnExtractionMob;")(
 randomMath,CONFIG,{runTimeout: fn=>tasks.push(fn)},()=>{},()=>false);
const mobs = [], players = [];
let open = true;
const dim = {
 getPlayers:()=>{reads++;return players;},getEntities:()=>mobs,
 getTopmostBlock:()=>({location:{y:64}}),
 getBlock:({x,y,z})=>({typeId:y<=64 || (!open && (x%2 || z%2))?"minecraft:stone":"minecraft:air"}),
 spawnEntity:(typeId,location)=>({typeId,location,tags:[],addTag(t){this.tags.push(t)},triggerEvent(){}})
};
const player = {id:"p",location:{x:0,y:65,z:0},dimension:dim,getViewDirection:()=>({x:1,z:0})};
players.push(player);
for (let i=0;i<100;i++) {
 mobs.length=0;
 const before=reads;
 assert(spawn(player,mobs));
 assert.equal(reads-before,1,"one roster per initial dispatch");
 assert.equal(mobs.length,CONFIG.streetBatchSize);
 while(tasks.length) {
  const n=mobs.length;
  const previousReads=reads;
  tasks.shift()();
  assert.equal(reads-previousReads,1,"refresh only once in each delayed batch");
  assert(mobs.length-n<=CONFIG.streetBatchSize);
 }
 assert(inPackRange(mobs.length));
 assert.equal(new Set(mobs.map(m=>JSON.stringify(m.location))).size,mobs.length);
 for(const m of mobs) {
  const distance=Math.hypot(m.location.x,m.location.z);
  assert(distance>=20 && distance<40 && m.location.x/distance<0.57,"avoid front cone");
  assert(!m.tags.includes("apoc_extraction_horde"));
  assert(Math.hypot(m.location.x-mobs[0].location.x,m.location.z-mobs[0].location.z)<5);
 }
 if (i===0) {
  const crowded=Array.from({length:CONFIG.hostileCapPerPlayer-CONFIG.streetPackMin+1},()=>({location:{...player.location}}));
  assert.equal(spawn(player,crowded),false);
 }
}
mobs.length=0;
open=false;
assert.equal(spawn(player,mobs),false);
open=true;
players.push({...player,id:"other",location:{x:24,y:65,z:0}});
spawn(player,mobs);
while(tasks.length) tasks.shift()();
for(const m of mobs) assert(Math.hypot(m.location.x-24,m.location.z)>=14);
players.pop();
mobs.length=0;
for(let i=0;i<CONFIG.hostileCapCityBase-CONFIG.streetPackMin+1;i++) mobs.push({location:{x:80,y:65,z:0}});
assert.equal(spawn(player,mobs),false);
mobs.pop();
assert(spawn(player,mobs));
while(tasks.length) tasks.shift()();
assert.equal(mobs.length,CONFIG.hostileCapCityBase);
console.log("Street pack checks passed.");
const queue = [];
let now=0, pulse;
const api = new Function("Math","CONFIG","system","assignMobArmor","pvpParticipant","world",
 part("const APOCALYPSE_MOBS","const CRATE_LAYOUT") +
 part("function weighted(","function standingGround") +
 part("const SPECIAL_TYPES","function handleShrieker") +
 "let activeHorde=null;const phantomSpawns=true,phantomLoads=true;" + part("let spawnLeaderOffset","function tickCityBosses") +
 "return {streetGroups,cityBudget,cityRoom,tickStreets};")(
 randomMath,CONFIG,{runTimeout:(fn,delay)=>queue.push({fn,t:now+delay})},
 ()=>{},p=>p.pvp,{getDimension:()=>dim});
pulse=()=>api.tickStreets(dim,players.filter(p=>!p.pvp),players);
dim.getEntities=q=>q.type?[]:mobs.slice();
dim.spawnEntity=(typeId,location)=>{const e={typeId,location,addTag(){},hasTag:()=>false,triggerEvent(){}}; mobs.push(e); return e;};
function arrange(n,spacing) {
 mobs.length=players.length=0;
 for(let i=0;i<n;i++) players.push({...player,id:String(i),location:{x:(i%4)*spacing,y:65,z:Math.floor(i/4)*spacing}});
}
function drain() {
 while(queue.length) {
  queue.sort((a,b)=>a.t-b.t);
  const job=queue.shift();
  now=job.t;
  job.fn();
 }
}
arrange(4,5);
assert.equal(api.cityBudget(api.streetGroups(players)),33);
pulse(); drain();
assert(inPackRange(mobs.length));
for(const [n,cap] of [[2,51],[3,69],[4,84],[5,84],[8,84]]) {
 arrange(n,120);
 assert.equal(api.cityBudget(api.streetGroups(players)),cap);
 // At most six groups are scheduled in one 60-tick street rotation.
 pulse(); drain();
 if(n>6){pulse();drain();}
 for(const p of players) {
  const count=mobs.filter(m=>Math.hypot(m.location.x-p.location.x,m.location.z-p.location.z)<=48).length;
  assert(count>=CONFIG.streetPackMin && count<=CONFIG.streetPackMax*(n>6?2:1));
 }
 assert(mobs.length<=cap);
}
arrange(3,120);
players[1].pvp=true;
players[2].location.y=180;
assert.equal(api.cityBudget(api.streetGroups(players)),33);
arrange(3,120);
pulse();
players.splice(1);
drain();
assert(mobs.length<=CONFIG.streetPackMax+CONFIG.streetBatchSize);
console.log("Multiplayer street scheduling passed.");
