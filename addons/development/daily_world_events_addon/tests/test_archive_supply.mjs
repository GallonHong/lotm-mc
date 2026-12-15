import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {bundles,replaceExcess} from "../daily_events_bp/scripts/dungeons/archiveSupply.js";
import {DUNGEON_TEMPLATES as templates} from "../daily_events_bp/scripts/dungeons/dungeonTemplates.js";
import {archiveHealth} from "../daily_events_bp/scripts/dungeons/archiveBalance.js";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const source=read("../../test_guns_2d_addon/test_guns_bp/scripts/feature/utils/inventoryUtils.js").replace(/^import .*$/gm,"").replaceAll("export ","");
const take=Function("hasTag","hasInfinitePvpReserve","isPvpParticipant",source+";return consumeAmmoFromInventory")((p,t)=>p.hasTag(t),()=>false,()=>false);
const tags=new Set(["daily_archive","daily_in_dungeon"]);
let item;
const p={isValid:true,hasTag:t=>tags.has(t),getTags:()=>[...tags],addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),getComponent:()=>({container:{size:1,getItem:()=>item,setItem:(_,v)=>item=v}})};
const cfg=read("../../sapi_server_addon/sapi_server_bp/scripts/data/merchantConfig.js");
for(const [key,[price,count,stack]] of Object.entries(bundles)){
 const id="test_gun:ammo_"+key;
 assert(cfg.split("\n").some(l=>l.includes(id+'"')&&l.includes("buyPrice: "+price+", bundleAmount: "+count+" ")));
 for(const reward of [1200,1500,3750,5000,15000]){
  for(let n=0;n<20;n++){
   item={typeId:id,amount:stack};
   assert.equal(take(p,id,stack+3),stack);
  }
  let returned=0;
  replaceExcess(p,reward,(_,entry)=>{assert.equal(entry.id,id);assert(entry.amount<=stack);returned+=entry.amount;});
  assert(returned<=stack*20);
  assert(Math.ceil((stack*20-returned)/count)*price<=reward*.6);
  assert.equal(tags.size,2);
 }
}
let bills=[];
tags.add("daily_valley_reserve");take(p,"test_gun:ammo_rifle",900);replaceExcess(p,1200,(_,e)=>bills.push(e));assert.equal(bills.length,0);
const boss=templates.mutation_gauntlet.stages.find(s=>s.cue==="omega").groups[0];
assert.equal(archiveHealth("mutation_gauntlet",boss,4),35200);
console.log("8 merchant bundles, 40 supply budgets, free reserve and co-op scaling passed");
