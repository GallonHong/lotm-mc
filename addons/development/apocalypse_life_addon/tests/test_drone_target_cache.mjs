import assert from "node:assert/strict";
import { droneTargets } from "../apocalypse_life_bp/scripts/drones/DroneTargetCache.js";

function fixture() {
 const dim = {
  id: "minecraft:overworld", queries: 0, rays: 0, mobs: [], wall: false,
  getEntities(q) {
   this.queries++;
   this.query = q;
   return this.mobs;
  },
  getBlockFromRay() {
   this.rays++;
   if (this.wall) return { block: { location: {x:1,y:0,z:0} }, faceLocation: {x:0,y:0,z:0} };
  }
 };
 function actor(id,x,tags=[],typeId="apoc:infected_basic") {
  return {id, typeId, tags, hp:100, dimension:dim, isValid:true, location:{x,y:0,z:0},
   hasTag(t){return this.tags.includes(t)},getTags(){return this.tags},
   getComponent(){return {currentValue:this.hp}}};
 }
 const p = actor("player",0,[],"minecraft:player"), e = actor("drone",0);
 const d = {};
 return {p,e,d,dim,actor, query:(tick,radius=20,need=1)=>droneTargets(d,p,e,tick,radius,need)};
}

// Even three callers per tick never force extra full scans or empty raycasts.
const delays = new Set();
for (let i=0;i<6;i++) {
 const {query,d,dim}=fixture();
 for (let tick=0;tick<600;tick++) {
  query(tick,16,2);query(tick,18);query(tick);
  if(!tick)delays.add(d.targetCache.next);
 }
 assert(dim.queries>=40 && dim.queries<=60);
 assert.equal(dim.rays,0);
}
assert.deepEqual([...delays].sort((a,b)=>a-b),[10,11,12,13,14,15]);

{
 const {actor,query,d,dim}=fixture();
 const one=actor("one",12), two=actor("two",15);
 dim.mobs=[two,one];
 assert.deepEqual(query(1,16,2),[one,two]);
 assert.equal(query(1,18)[0],one);
 assert.equal(query(1)[0],one);
 assert.equal(dim.queries,1);
 assert.equal(dim.rays,2);
 assert.deepEqual(dim.query.families,["monster"]);
 assert.equal(dim.query.maxDistance,20);
 one.hp=0;
 assert.equal(query(1)[0],two);
 two.location.x=19;
 assert.equal(query(2,18).length,0);
 assert.equal(query(2)[0],two);
 dim.wall=true;
 assert.equal(query(3).length,0);
 assert.equal(d.flightTarget,undefined);
}
{
 const {actor,query,dim,d}=fixture();
 dim.mobs=[actor("solo",10)];
 for(let t=0;t<50;t++)query(t,16,2);
 assert.equal(dim.rays,0);
 dim.mobs=Array.from({length:90},(_,i)=>actor(String(i),20-i/6));
 dim.wall=true;
 query(100,16,2);query(100,18);query(100);
 assert.equal(d.targetCache.list.length,6);
 assert.equal(dim.rays,3);
 dim.wall=false;
 assert.equal(query(101)[0].id,"86");
}
{
 const {p,actor,query,dim}=fixture();
 const tags=["pvp:participant","pvp:match:1","pvp:active"];
 p.tags=[...tags,"pvp:team:red"];
 const foe=actor("blue",6,[...tags,"pvp:team:blue"],"minecraft:player");
 dim.mobs=[actor("friend",3,p.tags),foe];
 assert.equal(query(1)[0],foe);
 assert.equal(dim.query.families,undefined);
 foe.tags.push("pvp:protected");
 assert.equal(query(1).length,0);
 p.tags=[];
 dim.mobs=[];
 assert.equal(query(2).length,0);
 assert.equal(dim.queries,2);
}
{
 const {p,actor,query,dim}=fixture();
 p.tags=["weekly:participant","weekly:room:sirok"];
 const boss=actor("boss",8,["weekly:boss","weekly:room:sirok"]);
 dim.mobs=[actor("wrong",2,["weekly:boss","weekly:room:mogathul"]),boss];
 assert.equal(query(1,16,1)[0],boss);
 boss.dimension={id:"other"};
 assert.equal(query(2).length,0);
}
console.log("Drone target cache passed: 40–60 queries per 600 idle ticks, bounded rays, range, buffs, team and room isolation.");
