import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=file=>readFileSync(new URL("../apocalypse_life_bp/scripts/"+file+".js",import.meta.url),"utf8")
 .replace(/^import .*$/gm,"").replaceAll("export ","");
const load=(file,name)=>Function(...Object.keys(env),read(file)+"\nreturn "+name)(...Object.values(env));
const counters={rosters:0,zone:0,spawn:0,time:0,blocks:0,entities:0,writes:0};
let raw,players=[];
const world={getDynamicProperty(){counters.zone++;return raw;},getDefaultSpawnLocation(){counters.spawn++;return {x:0,z:0};},
 getTimeOfDay(){counters.time++;return 6000;},getAllPlayers(){counters.rosters++;return players.slice();}};
const dimension={id:"minecraft:overworld",getBlock(){counters.blocks++;return {typeId:"minecraft:air"};},getTopmostBlock:()=>undefined,
 getEntities(){counters.entities++;return [];}};
const env={world,SEASONS:{WINTER:4,FALL:3},system:{currentTick:20},participant:p=>!!p.match,SeasonManager:{getSeasonInfo:()=>({id:1,baseTemp:70,tempSwing:4})},
 EquipmentSlot:Object.fromEntries(["Mainhand","Offhand","Chest","Head","Legs","Feet"].map(k=>[k,k])),console:{warn:msg=>{throw Error(msg);}}};
env.onlinePlayers=load("runtime/online","onlinePlayers");
env.isPlotSafe=load("temperature/PlotSafeZoneBridge","isPlotSafe");
env.ArmorInsulation=load("temperature/ArmorInsulation","ArmorInsulation");
env.Hydration=load("temperature/Hydration","Hydration");
env.DietThermoregulation=load("temperature/DietThermoregulation","DietThermoregulation");
env.valleyStorm=load("temperature/ValleyStorm","valleyStorm");
const T=load("temperature/TemperatureManager","TemperatureManager");
const player=i=>({id:String(i),location:{x:-701,y:68,z:-700},dimension,isValid:true,temperature:50,
 equipment:{},tags:[],hasTag(k){return this.tags.includes(k);},getTags(){return this.tags;},addTag(k){this.tags.push(k);return true;},removeTag(k){this.tags=this.tags.filter(x=>x!==k);},getDynamicProperty(k){return k==="apoc:player_temp_v1"?this.temperature:this.water;},
 setDynamicProperty(k,value){if(k==="apoc:water_v1")this.water=value;else{counters.writes++;this.temperature=value;}},getComponent(key){if(key==="riding")return this.mount && {entityRidingOn:this.mount};
 if(key==="minecraft:equippable")return {getEquipment:slot=>this.equipment[slot]};}});
players=Array.from({length:32},(_,i)=>player(i));
const [a,b,c,d]=players;
a.location={x:2400,y:65,z:1900};b.match=true;c.mount={typeId:"ab_ve:truck",location:{...c.location},isValid:true};
T.updateAllPlayers();
assert.deepEqual(counters,{rosters:1,zone:1,spawn:1,time:1,blocks:10,entities:0,writes:7});
assert.equal(a.temperature,50);assert.equal(b.temperature,50);assert.equal(c.temperature,50);
assert.equal(d.temperature,50); // Third batch has not sampled yet.
assert.equal(env.DietThermoregulation.playerBuffs.size,0);
assert.equal(env.onlinePlayers().length,32);assert.equal(counters.rosters,1);
for(let i=0;i<2;i++){env.system.currentTick+=20;T.updateAllPlayers();}
assert(Math.abs(d.temperature-(72-22*(1-1.15*.05)**3))<1e-8);
assert.equal(c.temperature,50);
c.mount.typeId="ab_ve:bike";assert(!T.isInsideEnclosedVehicle(c));
c.mount.typeId="ab_ve:helicopter";assert(T.isInsideEnclosedVehicle(c));c.mount.location.x+=4;assert(!T.isInsideEnclosedVehicle(c));
d.equipment.Chest={typeId:"other:unknown_vest"};d.equipment.Head={typeId:"other:unknown_helmet"};
assert.equal(env.ArmorInsulation.getPlayerInsulation(d).coldResistance,.15+.08);
d.equipment.Chest={typeId:"test_gun:cloth_hunting_vest"};
assert.deepEqual(env.ArmorInsulation.getPlayerInsulation(d),{coldResistance:.22+.08,heatResistance:.05});
const tag=expires=>"sapi_plot_safe:"+JSON.stringify({minX:-710,maxX:-690,minZ:-710,maxZ:-690,dimension:"overworld",expires});
d.tags=[tag(6000)];assert(env.isPlotSafe(d,1000));assert(!env.isPlotSafe(d,999));assert(!env.isPlotSafe(d,6000));
d.tags=[];
raw=JSON.stringify([{type:"law",min:{x:-800,z:-800},max:{x:-600,z:-600}}]);env.system.currentTick+=20;
assert.equal(T.resolvePlayerZoneType(d),"law");raw="invalid";env.system.currentTick+=20;
assert.equal(T.resolvePlayerZoneType(d),"severe");
const diet=env.DietThermoregulation;
diet.setBuffData(d,{warmingTicks:40,coolingTicks:0,tempOffset:-2});
assert.deepEqual(diet.updatePlayerBuffs(d),{hasWarming:true,hasCooling:false,tempOffset:-1});
assert.deepEqual(diet.updatePlayerBuffs(d),{hasWarming:false,hasCooling:false,tempOffset:0});
assert.equal(diet.playerBuffs.size,0);
console.log("32-player temperature, direct mounts, shared terrain, food and 5s claim lease passed.");

// Keep workload independent of block cache locality: spread players more than
// four blocks apart. Counters measure server API calls, not client frame rate.
const approach=load("temperature/TemperatureManager","approach");
for(const start of [0,10,49,50,78,100])for(const target of [-5,5,50,74,110])
for(const resistance of [-0.5,0,0.5,0.85])for(const factor of [.5,1.15])for(const n of [1,2,3,4]){
 let exact=start;
 for(let step=0;step<n;step++){
  exact+=Math.max(-1.8,Math.min(1.8,(target-exact)*(1-resistance)*factor*.05));
  exact=Math.min(100,Math.max(0,exact));
 }
 assert(Math.abs(approach(start,target,resistance,factor,n)-exact)<1e-9);
}
for(const count of [32,128]){
 const manager=load("temperature/TemperatureManager","TemperatureManager");
 players=Array.from({length:count},(_,i)=>player("stress"+count+"-"+i));
 let columns=0,armor=0,peak=0;
 for(const [i,p] of players.entries()){
  p.location.x=-5000-i*8;
  const method=p.getComponent.bind(p);
  p.getComponent=key=>{
   if(key==="minecraft:equippable")return {getEquipment(){armor++;}};
   return method(key);
  };
 }
 dimension.getTopmostBlock=()=>{columns++;};
 const start={...counters};
 for(let elapsed=0;elapsed<60;elapsed++){
  const before=counters.blocks;
  env.system.currentTick+=20;
  manager.updateAllPlayers();
  peak=Math.max(peak,counters.blocks-before);
 }
 const sampled=count*15;
 assert.equal(columns,sampled);
 assert.equal(armor,6*sampled);
 assert.equal(counters.blocks-start.blocks,10*sampled);
 assert.equal(peak,count*10/4);
 assert.equal(counters.entities-start.entities,0);
 assert.equal(counters.rosters-start.rosters,60);
 assert.equal(counters.writes-start.writes,sampled);
 for(const p of players){
  assert.equal(+p.tags.find(t=>t.startsWith("apoc_vital:")).split(":")[1],97);
 }
 console.log(count+" players × 60 s: block reads "+(counters.blocks-start.blocks)+", peak/sec "+peak+", columns "+columns+", equipment slots "+armor+", temperature writes "+sampled);
}
{
 const manager=load("temperature/TemperatureManager","TemperatureManager");
 const p=player("extreme");players=[p];
 p.temperature=0;const damage=[];
 env.EntityComponentTypes={Health:"minecraft:health"};
 const cold=load("temperature/TemperatureManager","TemperatureManager");
 const oldSeason=env.SeasonManager.getSeasonInfo;
 env.SeasonManager.getSeasonInfo=()=>({id:4,baseTemp:-20,tempSwing:0});
 const component=p.getComponent.bind(p);
 p.getComponent=k=>k==="minecraft:health"?{currentValue:20}:component(k);
 p.applyDamage=()=>damage.push(env.system.currentTick);p.runCommand=()=>{};
 for(let i=0;i<13;i++){env.system.currentTick+=20;cold.updateAllPlayers();}
 assert.equal(damage.length,3);
 assert.equal(damage[2]-damage[1],120);
 p.match=true;
 const blocks=counters.blocks;
 for(let i=0;i<20;i++){env.system.currentTick+=20;cold.updateAllPlayers();}
 assert.equal(counters.blocks,blocks);
 assert.equal(damage.length,3);
 p.match=false;p.location={x:2400,y:65,z:1900};
 for(let i=0;i<4;i++){env.system.currentTick+=20;cold.updateAllPlayers();}
 assert.equal(damage.length,3);
 assert(p.temperature>=2.5 && p.temperature<=10);
 env.SeasonManager.getSeasonInfo=oldSeason;
}
