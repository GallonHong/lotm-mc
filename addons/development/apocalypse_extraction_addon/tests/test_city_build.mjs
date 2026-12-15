// Exercise the production generation and reload code with an asynchronous
// dimension. The separate NBT audit verifies the shipped structure offsets.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CONFIG } from "../extraction_bp/scripts/config.js";
import * as templates from "../extraction_bp/scripts/data/randsCityData.js";

const text = readFileSync(new URL("../extraction_bp/scripts/main.js", import.meta.url), "utf8")
 .replace(/^import .*$/gm, "");
const source = text.slice(0, text.indexOf("const HORDE_WAVES"));
const key = ({x,y,z}) => [x,y,z].join(",");
const marker = key(CONFIG.cityLayoutSentinel), base = key(CONFIG.citySentinel);
const support = "minecraft:deepslate_tiles", air = "minecraft:air";
const address = name => "apoc_extract:" + name + "_count:v1";
function fixture({ready=true,unavailable=0,native=false}={}) {
 const blocks = new Map(), data = new Map(), log = [], writes = [], active = new Set();
 let bounds=null, released=-Infinity;
 const counts = {roster:0, probes:0, adds:0, missing:unavailable, ticks:0, commands:0, fills:0, native:0,
  structures:0, roads:0, replaced:0, cleaned:0, loaded:0, cars:0};
 if (ready) {
  data.set(CONFIG.cityLayoutVersionKey, CONFIG.cityLayoutVersion);
  data.set(CONFIG.roadRepairVersionKey, CONFIG.roadRepairVersion);
  data.set(CONFIG.extractionOutpostVersionKey, CONFIG.extractionOutpostVersion);
  data.set(CONFIG.crateDistributionVersionKey, CONFIG.crateDistributionVersion);
  data.set(address("exit"), CONFIG.extractionPoints.length);
  data.set(address("crate"), 100);
  blocks.set(base,"minecraft:bedrock");
  blocks.set(marker,CONFIG.cityLayoutSentinelBlock);
 }
 const world = {
  getDynamicProperty:k=>data.get(k),
  setDynamicProperty(k,v){data.set(k,v);},
  getAllPlayers(){counts.roster++;throw Error("no roster expected");},
  getEntity:id=>({id,hasTag:t=>t.endsWith(":admission"),sendMessage:m=>log.push(m)})
 };
 const dim = {
  getBlock(loc) {
   const k=key(loc);
   if(k===marker || k===base) {
    assert.ok(active.has("extract_city_probe"), "marker read after releasing the chunk");
    if (counts.missing>0) {
     counts.missing--;
     if (counts.missing%2) throw Error("unloaded");
     return undefined;
    }
   }
   if (loc.y===CONFIG.cityBaseY+1) counts.roads++;
   return {
    get typeId(){return blocks.get(k) || (loc.y<=63 ? support : air);},
    setType(type) {
     if(this.typeId==="minecraft:mob_spawner")counts.replaced++;
     if(this.typeId==="minecraft:jigsaw")counts.cleaned++;
     writes.push(k);blocks.set(k,type);
    }
   };
  },
  runCommand(cmd) {
   counts.commands++;
   const args=cmd.split(" ");
   if (args[0]==="tickingarea") {
    if(args[1]==="remove"){
     if(!active.delete(args[2]))throw Error("area does not exist");
     released=counts.ticks;bounds=null;
    } else {
     const id=args.at(-2);
     assert(counts.ticks>=released+2,"ticket reuse on consecutive ticks led to a permanently missing column");
     const [x,,z,x1,,z1]=args.slice(2,8).map(Number);
     bounds={x,z,x1,z1};
     const area=(Math.floor(x1/16)-Math.floor(x/16)+1)*(Math.floor(z1/16)-Math.floor(z/16)+1);
     assert(area<=81,"districts only need 9x9 columns");
     if(id==="extract_city_probe")counts.probes++;
     assert.equal(active.size,0,"shared operation must not collide with its own areas");
     active.add(id);counts.adds++;
    }
   } else if(args[0]==="structure"){
    const name=args[2].split("/").at(-1).replace('"',"");
    const [sx,,sz]=templates.RANDS_ALL_SIZES[name];
    const [x,y,z]=args.slice(3,6).map(Number);
    const turns=parseInt(args[6],10)/90;
    if(name.startsWith("cars"))counts.cars++;else counts.structures++;
    for (const [kind,table] of [["minecraft:jigsaw",templates.RANDS_ALL_JIGSAWS],["minecraft:mob_spawner",templates.RANDS_ALL_SPAWNERS]]) {
     for (const [dx,dy,dz] of table[name]||[]) {
      const [a,b]=[[dx,dz],[sz-1-dz,dx],[sx-1-dx,sz-1-dz],[dz,sx-1-dx]][turns];
      if(y+dy>63 || kind==="minecraft:mob_spawner")blocks.set(key({x:x+a,y:y+dy,z:z+b}),kind);
     }
    }
   } else if(args[0]==="fill"){
    if (bounds) {
     const [x,,z,x1,,z1]=args.slice(1,7).map(Number);
     assert(x>=bounds.x && z>=bounds.z && x1<=bounds.x1 && z1<=bounds.z1,"fill outside loaded tile: "+cmd);
    }
    counts.fills++;
    if (cmd.includes("replace minecraft:jigsaw")) counts.loaded++;
   } else if(args[0]==="setblock") {
    const [x,y,z] = args.slice(1,4).map(Number);
    blocks.set(key({x,y,z}),args[4]);
   } else throw Error("unexpected command "+args[0]);
   return {successCount:1};
  }
 };
 if (native) {
  dim.containsBlock=(volume,filter,partial)=>{
   assert.equal(partial,false);assert.deepEqual(filter.includeTypes,["minecraft:air"]);
   assert(volume.from.x<=volume.to.x && volume.from.z<=volume.to.z);
   assert.equal(volume.from.y,CONFIG.cityBaseY+1);assert.equal(volume.from.y,volume.to.y);
   return !volume.filled;
  };
  dim.fillBlocks=(volume,type,options)=>{
   assert.equal(type,"minecraft:stone_bricks");assert.equal(options.ignoreChunkBoundErrors,false);
   assert.deepEqual(options.blockFilter.includeTypes,["minecraft:air"]);
   volume.filled=true;counts.native++;
  };
 }
 const env = {...templates,world,CONFIG,EquipmentSlot:{},system:{get currentTick(){return counts.ticks;},async waitTicks(n){counts.ticks+=n;}},
  BlockVolume:class {constructor(from,to){this.from=from;this.to=to;}},
  BlockTypes:{get(id){if(id==="minecraft:air")return {id};throw Error("unregistered");}},
  console:{warn:m=>log.push(m)}};
 const api = Function(...Object.keys(env),source+"\nreturn {ensureCityReady,districtStructureCrateMarkers,repairDistrictRoadCross,cleanIndexedJigsaws,placeLootCrates,admissionRequests,encodeCratePoints,legendaryCratePoints,nearestLegendaryCrate,withTickingArea};")(...Object.values(env));
 return {api,dim,world,data,blocks,log,counts,writes,active};
}

{
 const {api,counts,dim,active,writes}=fixture({unavailable:4});
 const waiting=Array.from({length:32},()=>api.ensureCityReady(dim));
 await assert.rejects(api.ensureCityReady(dim,true),/正在准备/);
 await Promise.all(waiting);
 assert.equal(counts.probes,1);assert.equal(counts.adds,1);assert.equal(active.size,0);
 assert.equal(counts.structures,0);assert.equal(counts.roster,0);assert.equal(writes.length,0);
 const before={...counts};
 for(let i=0;i<100;i++)await api.ensureCityReady(dim);
 assert.deepEqual(counts,before,"warm admission must not reload chunks or rewrite flags");
}
{
 const {api,dim,counts,active,blocks}=fixture({unavailable:30});
 await assert.rejects(api.ensureCityReady(dim),/区块尚未就绪/);
 assert.equal(counts.structures,0);assert.equal(active.size,0);
 counts.missing=0;blocks.set(marker,air);
 await assert.rejects(api.ensureCityReady(dim),/保留旧城区/);
 assert.equal(counts.structures,0);assert.equal(active.size,0);
 blocks.set(marker,support);blocks.set(base,support);
 await api.ensureCityReady(dim);
 assert.equal(blocks.get(marker),CONFIG.cityLayoutSentinelBlock);
 assert.equal(blocks.get(base),"minecraft:bedrock");assert.equal(counts.fills,0);
}
{
 const {api,dim,data,counts,active,writes,blocks}=fixture();
 data.set(address("crate"),32);
 await api.ensureCityReady(dim);
 assert.equal(data.get(address("crate")),100);
 assert.equal(counts.structures,0);assert.equal(counts.fills,0);assert.equal(active.size,0);
 assert.equal(counts.adds,26,"one marker check and only 25 pad areas");
 writes.length=0;
 await api.placeLootCrates(dim);
 assert.equal(writes.length,0,"preserve existing correct crates and clearances");
 const road=[...blocks].find(([,type])=>type.startsWith("daily:loot_crate_"));
 blocks.set(road[0],air);
 await api.placeLootCrates(dim);
 assert.deepEqual(writes,[road[0]]);
}
{
 const {api,dim,counts,log,data,active,writes}=fixture();
 data.set(address("crate"),80);
 const getBlock=dim.getBlock;
 let muted=true, slot=null;
 dim.getBlock=loc=>{
  if(loc.y===CONFIG.cityBaseY+2 && active.has("extract_crates_0_5") && slot===null) slot=key(loc);
  if(muted && slot===key(loc))return undefined;
  return getBlock(loc);
 };
 await api.ensureCityReady(dim);
 assert.equal(data.get(address("crate")),99);
 assert.equal(counts.adds,27,"only the district with one missing crate should be retried");
 assert(log.some(line=>line.includes("city service repair pending")));
 assert(!log.some(line=>line.includes("city service repair complete")));
 assert.equal(active.size,0);
 const reload=fixture();
 for(const [k,v] of data)reload.data.set(k,v);
 await reload.api.ensureCityReady(reload.dim);
 assert.equal(reload.counts.adds,2,"reload probes the marker and then only the one missing chunk");
 assert.equal(reload.data.get(address("crate")),100);
 assert.equal(reload.data.get("apoc_extract:partial_crates:v1"),undefined);
 assert.equal(reload.writes.length,10);assert.equal(reload.writes.at(-1),slot);
 const stale=fixture();
 for(const [k,v] of data)stale.data.set(k,v);
 const invalid=JSON.parse(stale.data.get("apoc_extract:partial_crates:v1"));
 invalid.layout--;
 stale.data.set("apoc_extract:partial_crates:v1",JSON.stringify(invalid));
 await stale.api.ensureCityReady(stale.dim);
 assert.equal(stale.counts.adds,26,"stale slot IDs cannot claim current-layout completion");
 muted=false;writes.length=0;
 await Promise.all(Array.from({length:16},()=>api.ensureCityReady(dim)));
 assert.equal(counts.adds,27,"no burst of retries after partial service recovery");
 counts.ticks+=1200;
 await Promise.all(Array.from({length:16},()=>api.ensureCityReady(dim)));
 assert.equal(data.get(address("crate")),100);assert.equal(counts.adds,28);
 assert.equal(writes.at(-1),slot);assert.equal(writes.length,10,"only one unplaced crate and its floor");
 assert.equal(reload.data.get("apoc_extract:crate_tiers:v1"),data.get("apoc_extract:crate_tiers:v1"));
 assert(log.some(line=>line.includes("city service repair complete")));
}
{
 const {api,dim,counts,world,active,data}=fixture();
 const read=world.getDynamicProperty;
 world.getDynamicProperty=k=>{if(k===CONFIG.roadRepairVersionKey)throw Error("storage busy");return read(k);};
 await assert.rejects(api.ensureCityReady(dim),/storage busy/);
 assert.equal(counts.fills,0);assert.equal(active.size,0);
 world.getDynamicProperty=read;
 data.set(CONFIG.cityReadyKey,false);
 await assert.rejects(api.ensureCityReady(dim),/重建未完成/);
 assert.equal(counts.structures,0);
}
{
 const {api,dim,counts,data,active}=fixture();
 data.set(address("crate"),32);
 const getBlock=dim.getBlock;
 dim.getBlock=loc=>loc.y===CONFIG.cityBaseY+2 && active.has("extract_crates_0_10") ? undefined : getBlock(loc);
 await api.ensureCityReady(dim);
 assert.equal(counts.adds,27);assert.equal(data.get(address("crate")),100);assert.equal(active.size,0);
}
{
 const {api,data}=fixture();
 const store=CONFIG.premiumCratePointsKey;
 const first={x:3,y:68,z:-4,id:"test0",name:"传说物资箱",tier:"legendary",dimension:CONFIG.dimensionId};
 const second={...first,tier:"mythic",x:-3,id:"test1",name:"神话物资箱"};
 const actor={location:{x:0,z:0},dimension:{getBlock:loc=>({typeId:loc.x===3?"daily:loot_crate_legendary":"daily:loot_crate_mythic"})}};
 assert.equal(api.nearestLegendaryCrate(actor),null);
 data.set(store,JSON.stringify([null,{...first,x:null},{...first,dimension:"nether"},first,second]));
 assert.deepEqual(api.legendaryCratePoints(),[first,second]);
 assert.equal(api.nearestLegendaryCrate(actor).id,first.id,"stable ties");
 const points=[first,second,...Array.from({length:350},(_,i)=>({...first,x:120+i,id:"structure_123_456_"+i}))];
 const raw=api.encodeCratePoints(points);
 assert(Buffer.byteLength(raw)<32767);data.set(store,raw);
 const cached=api.legendaryCratePoints();
 assert.deepEqual(cached,points);assert.equal(api.legendaryCratePoints(),cached);
 actor.dimension.getBlock=p=>p.x>0?undefined:{typeId:"daily:loot_crate_mythic"};
 assert.deepEqual(api.nearestLegendaryCrate(actor),{...second,distance:5});
 actor.dimension.getBlock=()=>undefined;
 assert.equal(api.nearestLegendaryCrate(actor).id,points[2].id);
 actor.dimension.getBlock=()=>{throw Error("unloaded");};
 assert.equal(api.nearestLegendaryCrate(actor).id,first.id);
 data.set(store,'{"v":2,"slots":[null,[0,0,0,2,"invalid"]]}');
 assert.equal(api.nearestLegendaryCrate(actor),null);
}
{
 const {api,dim,counts,active}=fixture();
 const get=dim.getBlock;
 let bad=0,good=0,actions=0;
 dim.getBlock=p=>{
  if (p.x===120 && p.z===8) {bad++;if(counts.adds===1)return undefined;}
  else good++;
  return get(p);
 };
 const probe=action=>api.withTickingArea(dim,"extract_test",{x:0,y:56,z:0},{x:127,y:80,z:15},action);
 await probe(()=>actions++);
 assert.equal(actions,1);assert.equal(counts.adds,2);assert.equal(active.size,0);
 assert.equal(good,14,"only failed columns get polled while a ticket is pending");
 assert.equal(bad,5);
 await assert.rejects(probe(()=>{actions++;throw Error("assembly failed");}),/assembly failed/);
 assert.equal(actions,2,"never repeat a partially executed callback");
 assert.equal(active.size,0);
 dim.getBlock=()=>undefined;
 await assert.rejects(probe(()=>actions++),/区块尚未就绪/);
 assert.equal(counts.adds,6);assert.equal(actions,2);assert.equal(active.size,0);
}
{
 const {api,dim,counts}=fixture();
 await api.repairDistrictRoadCross(dim,0,0);
 assert.equal(counts.roads,2*128*32-32*32,"each block on both roads is verified exactly once");
 assert.equal(counts.ticks,14,"one yield per 512 road blocks");
 const direct=fixture({native:true});
 await direct.api.repairDistrictRoadCross(direct.dim,0,0);
 assert.equal(direct.counts.native,3);assert.equal(direct.counts.roads,0);
 direct.dim.containsBlock=()=>true;
 await direct.api.repairDistrictRoadCross(direct.dim,0,0);
 assert.equal(direct.counts.roads,7168,"a failed native verification falls back to checking each individual block");
}
{
 const {api,dim,blocks,counts,log,data,active}=fixture({ready:false,native:true});
 api.admissionRequests.set("waiting","token");
 await Promise.all(Array.from({length:8},()=>api.ensureCityReady(dim)));
 assert.equal(counts.structures,870+700);assert.equal(counts.cars,113);
 assert.equal(counts.loaded,0,"all templates covered without full marker sweeps");
 assert.equal(counts.cleaned,8035);
 assert.equal(counts.replaced,2335);
 assert.equal(counts.probes,2);
 assert.equal(counts.native,111,"36 tiles plus three road corridors per district");
 assert.equal(counts.roads,1570+900+7894+3,"surface reads are limited to carpet locations, pad floors and template markers");
 assert.equal(data.get(CONFIG.cityLayoutVersionKey),CONFIG.cityLayoutVersion);
 assert.equal(data.get(address("crate")),100);assert.equal(data.get(address("exit")),20);
 const tiers=JSON.parse(data.get("apoc_extract:crate_tiers:v1"));
 assert.equal(Object.values(tiers).reduce((a,b)=>a+b,0),2435);
 assert(Buffer.byteLength(data.get(CONFIG.premiumCratePointsKey))<32767);
 const stored=api.legendaryCratePoints();
 assert.equal(stored.length,tiers.legendary+tiers.mythic);
 assert.equal(new Set(stored.map(p=>p.id)).size,stored.length);
 const buildTicks=counts.ticks;
 await api.placeLootCrates(dim);
 assert.deepEqual(api.legendaryCratePoints(),stored,"individual pad repairs must preserve building points");
 assert.deepEqual(JSON.parse(data.get("apoc_extract:crate_tiers:v1")),tiers);
 assert.equal(blocks.get(marker),CONFIG.cityLayoutSentinelBlock);
 assert.equal(active.size,0);assert.equal(counts.roster,0);
 assert.equal(log.filter(m=>m.includes("城区已部署")).length,5);
 const markers=CONFIG.districtCenters.flatMap((_,i)=>api.districtStructureCrateMarkers(i));
 assert.equal(markers.length,2335);
 assert.equal(new Set(markers.map(m=>key(m.location))).size,2335);
 for (const m of markers)assert.equal(blocks.get(key(m.location)),"daily:loot_crate_"+m.tier,"migration mismatches generated marker "+m.id);
 console.log("City generation and reload: 8 concurrent builders, 32 arrivals, 870 buildings, 700 streets, 113 cars,",counts.cleaned,"jigsaws,",counts.replaced,"structure crates, 100 street crates,",stored.length,"premium markers,",buildTicks,"simulated build ticks.");
}
