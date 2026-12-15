import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Deadlines} from "../daily_events_bp/scripts/runtime/deadlines.js";
const js=file=>readFileSync(new URL("../daily_events_bp/scripts/"+file+".js",import.meta.url),"utf8").replace(/^import .*$/gm,"").replaceAll("export ","");
const queue = new Deadlines();
let seed = 93;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const deadlines=Array.from({length:4096},()=>Math.floor(random()*1000));
for(const d of deadlines)queue.add(d,{d});
for(const expected of deadlines.sort((a,b)=>a-b)){assert.equal(queue.first(),expected);assert.equal(queue.pop().d,expected);}
assert.equal(queue.first(),Infinity);
const timers=new Map();
let serial=0,reads=0,released=0,blockLoaded=false;
const schedule=(fn,delay,period=0)=>{const id=serial++;timers.set(id,{fn,due:system.currentTick+delay,period});return id;};
const system={currentTick:0,runTimeout:schedule,runInterval:(fn,delay)=>schedule(fn,delay,delay),clearRun:id=>timers.delete(id)};
function advance(n) {
 while(n--){
  system.currentTick++;
  for(const [id,item] of [...timers])if(item.due===system.currentTick&&timers.has(id)){
   if(item.period)item.due+=item.period;else timers.delete(id);
   item.fn();
  }
 }
}
const activityTimer=Function("system",js("runtime/activity")+";return activityTimer")(system);
let work=0,pulses=0;
const wake=activityTimer(10,()=>work,()=>{pulses++;work--;});
advance(1000);assert.equal(timers.size,0);assert.equal(pulses,0);
work=2;wake();wake();assert.equal(timers.size,1);advance(20);assert.equal(pulses,2);assert.equal(timers.size,0);
work=1;wake();work=0;advance(10);assert.equal(pulses,2);assert.equal(timers.size,0);
const DateMock={now:()=>system.currentTick*50};
const props=new Map();
const world={getDynamicPropertyIds:()=>[...props.keys()],getDynamicProperty:k=>props.get(k),
 setDynamicProperty(k,v){if(v===undefined)props.delete(k);else props.set(k,v);},getDefaultSpawnLocation:()=>({x:0,z:0}),
 getDimension:()=>({getBlock(location){
  reads++;
  if(location.x===1&&!blockLoaded)return undefined;
  return {typeId:"daily:box",permutation:{withState:()=>false},setPermutation(){released++;}};
 }})};
const CONFIG={lootCrateStatePrefix:"c/",lootCrateResetScanTicks:100,sapiRegionsKey:"safe",apocalypseZonesKey:"zones",sapiWarpsKey:"warps",fallbackSafeRadius:64};
const env={world,system,Deadlines,Date:DateMock,CONFIG,LOOT_CRATE_BLOCKS:{"daily:box":"normal"}};
const load=(file,name)=>Function(...Object.keys(env),js(file)+";return "+name)(...Object.values(env));
const crates=load("rewards/LootCrateManager","LootCrateManager");
const state=(i,time)=>({coordinateKey:"key"+i,propertyKey:"c/"+i,location:{x:i,y:65,z:0},dimension:"overworld",readyAt:DateMock.now()+time,tier:"normal"});
for(let i=0;i<2000;i++)props.set("c/"+i,JSON.stringify(state(i,i<64?500:20000)));
crates.initialize();
assert.equal(timers.size,1);
advance(9);assert.equal(reads,0);advance(1);assert.equal(reads,16);
advance(3);assert.equal(reads,64);assert.equal(released,63);assert.equal(crates.states.size,1937);
assert(props.has("c/1"),"preserve unloaded block state");
blockLoaded=true;advance(100);assert.equal(reads,65);assert(!props.has("c/1"));
const replacement=state(78,80000);
crates.states.set("key78",replacement);crates.deadlines.add(replacement.readyAt,replacement);
crates.schedule();
advance(600);
assert.equal(crates.states.size,1);assert.equal(crates.states.get("key78"),replacement,"old expiry must not reopen a newer cooldown");
advance(1000);assert.equal(crates.states.size,0);assert.equal(timers.size,0);
env.classify=Function(js("regionLevels")+";return classify")();
env.classify=Function(js("regionLevels")+";return classify")();
const bridge=load("integration/IntegrationBridge","IntegrationBridge");
const dim="minecraft:overworld",pt={x:2253.2,y:63,z:1753.9};
assert.equal(bridge.resolveZone(dim,pt).type,"safe");
const region=(type,priority)=>({type,name:type,priority,dimension:dim,min:{x:2199,y:-64,z:1752},max:{x:2253.4,y:100,z:1754}});
props.set("zones",JSON.stringify([region("law",500),region("outlaw",700)]));
assert.equal(bridge.resolveZone(dim,pt).type,"outlaw");
assert.equal(bridge.resolveZone(dim,{...pt,x:2253.5}).type,"safe");
props.set("zones",JSON.stringify([region("law",500)]));
assert.equal(bridge.resolveZone(dim,pt).type,"safe","equal priority preserves preset order");
props.set("safe",JSON.stringify([region("law",1)]));
assert.equal(bridge.resolveZone(dim,pt).source,"sapi");
console.log("Idle, map wake, dynamic zones and 2000 persistent crate deadlines passed.");
