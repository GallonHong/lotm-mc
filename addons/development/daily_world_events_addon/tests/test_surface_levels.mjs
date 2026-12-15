
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {classify, regions} from "../daily_events_bp/scripts/regionLevels.js";
import {regionalItem,scaleLoot} from "../daily_events_bp/scripts/regionalSupply.js";
import {chooseTemplate,EVENT_TEMPLATES} from "../daily_events_bp/scripts/events/templates/eventTemplates.js";
import {surfaceZone} from "../../natural_disasters_standalone_addon/standalone_disasters_bp/scripts/surfaceMap.js";
const mob="../../apocalypse_mobs_addon/apocalypse_mobs_bp/scripts/";
const daily="../daily_events_bp/scripts/";
const nd="../../natural_disasters_standalone_addon/standalone_disasters_bp/scripts/";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const dim="minecraft:overworld";
const system={currentTick:0}, world={getDynamicProperty(){},getDefaultSpawnLocation:()=>({x:2423,y:16,z:2019})};
const ctx={classify,regions,world,system,CONFIG:{overworld:dim,fallbackSafeRadius:64,zonesKey:"zones",apocalypseZonesKey:"zones",sapiRegionsKey:"regions",sapiWarpsKey:"warps"},tickPlayers:()=>[]};
const load=(f,expr,env=ctx)=>Function(...Object.keys(env),read(f+".js").replace(/^import .*$/gm,"").replaceAll("export ","")+"\nreturn "+expr)(...Object.values(env));
const zones=load(mob+"zones","ZoneRegistry");
const bridge=load(daily+"integration/IntegrationBridge","IntegrationBridge");
for(const path of [nd,mob])assert.equal(read(path+"regionLevels.js"),read(daily+"regionLevels.js"));
assert.equal(read(mob+"regionalSupply.js"),read(daily+"regionalSupply.js"));
const sites=[
 [2423,2019,0,"快乐101"],[1989,1359,0,"营地"],[1910,1359,1,"营地外围"],[2369,1259,1,"101开发区"],[1640,680,1,"离岛"],
 [3641,2278,2,"秋日森林"],[2041,2888,2,"茅斯沼泽"],[1275,1066,3,"科技会"],[1123,1462,3,"沙石堡"],[3310,429,3,"白树高地"],
 [3373,1433,4,"多贝雪山"],[2705,3688,4,"密斯卡大学"],[3149,4069,4,"远星城"],[1120,2740,4,"茅斯沼泽深腹"],
 [2470,4346,5,"夏尔镇"],[1196,3705,5,"夏尔镇码头"],[2024,4160,6,"夏尔镇核电站"],[306,3775,5,"圣托帕尼"],[625,4000,5,"重度感染区"]
];
for(const [x,z,lv,name] of sites){
 const p={x,y:65,z};
 for(const zone of [zones.resolve(dim,p),bridge.resolveZone(dim,p),surfaceZone(p)])assert.deepEqual([zone.level,zone.name],[lv,name],JSON.stringify({zone,name}));
}
const basic=JSON.parse(read(mob+"../entities/infected_basic.json"))["minecraft:entity"];
for(let lv=1;lv<=6;lv++){
 const {hp,attack,weather,armor}=regions[lv],k="apoc:surface_"+lv;
 assert.equal(basic.component_groups[k]["minecraft:health"].max,hp);
 assert.equal(basic.component_groups[k]["minecraft:attack"].damage,attack);
 assert.equal(basic.events[k].add.component_groups[0],k);
 assert.deepEqual(armor,[[0,1],[2,5],[6,10],[11,16],[17,23],[24,30]][lv-1]);
 assert.equal(weather?.[2]||0,[0,40,60,80,90,100][lv-1]);
 const recent=[],type=lv<3?"law":"outlaw";
 for(let i=0;i<50;i++){
  const key=chooseTemplate(Object.keys(EVENT_TEMPLATES),type,lv,recent);
  assert(key && !recent.includes(key));recent.push(key);if(recent.length>2)recent.shift();
 }
 for(let i=0;i<100;i++){
  const id=regionalItem(lv,"",true,i/100);
  assert(id.startsWith("test_gun:"));
  if(lv===1)assert(!id.includes("blueprint"));
 }
 const bundle=scaleLoot({coins:100,items:[{id:"minecraft:bread",amount:2}]},lv);
 assert.equal(bundle.items[0].amount,2);assert.equal(bundle.coins,[0,65,85,100,115,135,160][lv]);
}
assert.equal(chooseTemplate(["infected_attack"],"law",1,["infected_attack"]),"infected_attack");
assert.equal(chooseTemplate(null,"safe"),"rebel_invasion");
console.log("Surface levels: all landmarks, stats, armor, weather, rotation and rewards passed");

const config=load(mob+"config","({MOB_PROFILES,ZONE_DIFFICULTY,CONFIG,ARMOR_POOLS,ZONE_POOLS})",{});
const ignore=()=>false;
const env={...ctx,...config, ZoneRegistry:zones, isPvpArea:ignore,isWeeklyArea:ignore,isPvpExcluded:ignore,isWeeklyExcluded:ignore,applyRegionalKnockback(){}};
Object.assign(env,load(mob+"mobArmor","({readMobArmor,assignMobArmor})",env));
Object.assign(env,load(mob+"spawnArmor","({assignSpawnArmor,isArmorHostile})",env));
const director=load(mob+"spawnDirector","SpawnDirector",env);
for(const [x,z,lv] of sites.filter(a=>a[2])){
 const tags=new Set(),events=[];
 const actor={typeId:'apoc:infected_basic',isValid:()=>true,dimension:{id:dim},location:{x,y:65,z},
 getComponent:k=>k==='minecraft:health'?{}:null,getTags:()=>[...tags],addTag:t=>tags.add(t),hasTag:t=>tags.has(t),triggerEvent:e=>events.push(e),setProperty(){}};
 director.configureEntity(actor);
 const value=env.readMobArmor(actor),[lo,hi]=regions[lv].armor;
 assert(value!==null&&value>=lo&&value<=hi,String(x)+' armor '+value);
 actor.location={x:2024,y:21,z:4160};
 director.configureEntity(actor);
 assert.deepEqual(events,["apoc:surface_"+lv]);assert.equal(env.readMobArmor(actor),value);
}
let titles=0,checks=0,weather=false;
const players=Array.from({length:32},(_,i)=>({id:"p"+i,dimension:{id:dim},location:{x:3400,y:60,z:2200},
 isValid:()=>true,hasTag:ignore,onScreenDisplay:{setTitle(text){if(text.replace(/§./g,'').includes('★★☆☆☆☆'))titles++}}}));
const manager=load(daily+"events/WorldEventManager","WorldEventManager",{
 ...env,IntegrationBridge:bridge,EVENT_TEMPLATES,chooseTemplate,occupied:()=>weather,onlinePlayers:()=>players,
 EventNodeRegistry:{getNodes:()=>[],resolveGround:(_,pos)=>{checks++;return pos;}}});
let launches=0;
manager.start=node=>{assert(node.wild);launches++;return true;};
manager.scanNodes();
assert.equal(titles,32);system.currentTick=18200;manager.scanNodes();assert.equal(checks,0);
for(const player of players)player.location.x+=100;
weather=true;manager.scanNodes();assert.equal(launches,0);
weather=false;manager.scanNodes();assert.equal(launches,1);assert.equal(checks,1);
system.currentTick+=100;manager.scanNodes();assert.equal(checks,1);assert.equal(titles,32);
console.log("Spawn origin, persisted armor and 32-player movement, cooldown and weather exclusion passed");
