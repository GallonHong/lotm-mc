import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as templates from "../daily_events_bp/scripts/dungeons/dungeonTemplates.js";
import {VALLEY_ID,VALLEY_STAGES} from "../daily_events_bp/scripts/dungeons/valleyStory.js";
const raw=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const code=p=>raw(p).replace(/^import .*$/gm,"").replaceAll("export ","");
const mobs="../../apocalypse_mobs_addon/apocalypse_mobs_bp/";
const keys=["basic","runner","heavy","mutant","tyrant"];
const profiles=keys.map(k=>({typeId:"apoc:infected_"+k,tier:4}));
const Loot=Function("MOB_PROFILES","isPvpArea","ItemStack",code(mobs+"scripts/loot.js")+";return LootManager")(profiles,()=>false,class{});
const patrol=Function("isPvpExcluded","ItemStack",code(mobs+"scripts/imperialPatrol.js")+";return dropPatrolLoot")(()=>false,class{});
let drops=0;
const dim={spawnItem(){drops++;}};
const seen=new Set();
function spawn(_,at,key,count,tags,max,required){
 const tutorial=tags.includes("tutorial_instance");
 assert(tags.includes("apoc_no_rewards"));
 if(tutorial){
  if(key!=="tyrant")assert(required);
  seen.add(key);
 }
 const dead={dimension:dim,location:at,hasTag:k=>tags.includes(k),typeId:"apoc:infected_"+key};
 if(key.startsWith("imperial_"))patrol(dead,{typeId:"minecraft:player"});
 else Loot.handleMobDeath(dead);
 return count;
}
const bridge=Object.fromEntries(["spawnDungeonBosses","forceDungeonBosses","spawnDungeonMobs","forceDungeonMobs"].map(m=>[m,spawn]));
import { archiveHealth as templatesHealth } from "../daily_events_bp/scripts/dungeons/archiveBalance.js";
const D=Function("archiveHealth","VALLEY_ID","dungeonTemplate","IntegrationBridge","world",code("../daily_events_bp/scripts/dungeons/DungeonManager.js")+";return DungeonManager")(templatesHealth,VALLEY_ID,templates.dungeonTemplate,bridge,{getDimension:()=>dim});
D.spawnPoint=()=>({x:0,y:0,z:0});
const instance={templateId:VALLEY_ID,tag:"tutorial_instance",slot:{}};
for(const [index,s] of VALLEY_STAGES.entries()){
 instance.stageIndex=index;
 for(const group of [s,...s.waves||[]])for(const force of [false,true])D.spawnStageGroups(instance,group,force);
}
assert.deepEqual(seen,new Set([...keys,"imperial_soldier","imperial_captain"]));
assert.equal(drops,0);
for(const name of [...keys.map(k=>"infected_"+k),"imperial/patrol"]){
 const def=raw(mobs+"entities/"+name+".json");
 const entity=JSON.parse(def)["minecraft:entity"];
 assert(!entity.components["minecraft:loot"]);
 for(const [id,g] of Object.entries(entity.component_groups||{}))if(g["minecraft:loot"]){
  assert(id.startsWith("apoc:archive_"));
  assert.equal(g["minecraft:loot"].table,"loot_tables/archives/empty.json");
 }
 for(const match of def.matchAll(/"drop_chance":\s*([\d.]+)/g))assert.equal(Number(match[1]),0);
}
D.spawnStageGroups({...instance,templateId:"outpost_defense",tag:"other",participantIds:["a"]},{groups:[{mobKey:"basic",count:1}]},false);
assert.equal(drops,0);
Loot.handleMobDeath({dimension:dim,location:{x:1,y:1,z:1},hasTag:()=>false,typeId:"apoc:infected_basic"});
assert(drops>0);
console.log("Valley: all seven enemy roles including waves and forced spawns suppress loot, other dungeons suppress loot, overworld unaffected.");
