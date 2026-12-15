import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ENTITY_LOOT_CRATE_POOLS} from "../daily_events_bp/scripts/rewards/lootCratePools.js";
import {convoyReward} from "../daily_events_bp/scripts/rewards/convoyReward.js";
import {DUNGEON_EPIC_BLUEPRINTS} from "../daily_events_bp/scripts/rewards/rewards.js";
const read=f=>readFileSync(new URL("../daily_events_bp/scripts/rewards/"+f+".js",import.meta.url),"utf8");
const blueprints=new Set(DUNGEON_EPIC_BLUEPRINTS.map(x=>x.id));
let state=3690;const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
for(const level of [3,4,5,6]){
 const tier=Math.min(2,level-3);let plans=0,gold=0;
 for(let i=0;i<20000;i++){
  const {items,coins}=convoyReward(level,rand);
  assert(coins>=[300,500,800][tier] && coins<=[500,800,1200][tier]);
  assert.equal(items.filter(x=>x.id.endsWith("first_aid")||x.id.endsWith("ammo_rifle")).length,1);
  assert(items.length>=2&&items.length<=[3,5,5][tier]);
  for(const row of items){
   if(row.id.includes("blueprint")){assert(blueprints.has(row.id));plans++;}
   if(/part_(nano|superalloy|quantum|biofiber)$/.test(row.id))gold++;
  }
 }
 assert(Math.abs(plans/20000-[.02,.04,.06][tier])<.007);
 assert(Math.abs(gold/20000-[0,.03,.08][tier])<.007);
 console.log("Lv."+level,plans,gold);
}
let grants=0,claims=0;
const env={ENTITY_LOOT_CRATE_POOLS,convoyReward,isPvpExcluded:()=>false,RewardManager:{grantBundle(){grants++;return true;}},
 DailyQuestManager:{onLootCrateOpened:()=>claims++},HopePostManager:{record(){}}};
const C=Function(...Object.keys(env),read("EntityLootCrateManager").replace(/^import .*$/gm,"").replaceAll("export ","")+";return EntityLootCrateManager")(...Object.values(env));
C.closeEnough=()=>true;
const tags=new Set(["apoc_convoy_lv4"]),box={typeId:"daily:imperial_supply",id:"c",dimension:{id:"minecraft:overworld"},getProperty:()=>true,hasTag:t=>tags.has(t),addTag:t=>tags.add(t),remove(){}};
const player={hasTag:()=>false,sendMessage(){}};
C.interact(player,box);assert.equal(grants,0);
tags.add("apoc_convoy_open");C.interact(player,box);C.interact({...player},box);
assert.equal(grants,1);assert.equal(claims,1);
console.log("80,000 reward rolls and competing claims passed");
