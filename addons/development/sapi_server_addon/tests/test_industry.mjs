
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {materialInfo,withMaterials} from "../sapi_server_bp/scripts/data/industry.js";
import {MERCHANT_CATEGORIES as categories} from "../sapi_server_bp/scripts/data/merchantConfig.js";
import {TICKET_SHOP_ITEMS as tickets} from "../sapi_server_bp/scripts/data/ticketShopConfig.js";
import {BATTLE_PASS_LEVELS as levels,BATTLE_PASS_CONFIG as pass} from "../sapi_server_bp/scripts/data/battlePassConfig.js";
import * as legacy from "../sapi_server_bp/scripts/data/lotteryPools.js";
import {citySupply} from "../../daily_world_events_addon/daily_events_bp/scripts/rewards/citySupply.js";
import {scaleLoot} from "../../daily_world_events_addon/daily_events_bp/scripts/regionalSupply.js";
import {LOOT_CRATE_POOLS} from "../../daily_world_events_addon/daily_events_bp/scripts/rewards/lootCratePools.js";
const read=path=>readFileSync(new URL("../sapi_server_bp/scripts/modules/"+path,import.meta.url),"utf8");
const entries=Object.values(materialInfo);
const grades=["common","uncommon","rare","epic","legendary","mythic"];
assert.deepEqual(grades.map(g=>entries.filter(i=>i.rarity===g).length),[6,6,8,7,4,3]);
const sum=items=>items.reduce((a,b)=>a+b.weight,0);
const presets=[...legacy.EPIC_PRESET_POOLS,...legacy.LEGENDARY_PRESET_POOLS,legacy.DBSS_MYTHIC_PRESET,legacy.BAIZHAN_MYTHIC_PRESET,legacy.MYTHIC_PRESET_POOL,legacy.KA52_POOL];
const rates={epic:[2,.3],legendary:[4,.6],mythic:[6,1.2]};
const highParts=entries.filter(i=>["legendary","mythic"].includes(i.rarity));
for(const pool of presets){
 const before=JSON.stringify(pool),updated=withMaterials(pool);
 assert.equal(JSON.stringify(pool),before);
 assert(Math.abs(sum(pool.items)-sum(updated.items))<1e-6);
 assert.equal(updated.items.length,pool.items.length+10,pool.id);
 assert(updated.items.every(i=>i.weight>0));
 assert.equal(withMaterials(updated),updated);
 assert.equal(updated.pityThreshold,pool.pityThreshold);
 assert.equal(updated.pityPrizeKey,pool.pityPrizeKey);
 assert.equal(updated.pityMode,pool.pityMode);
 assert.equal(updated.singleCost,pool.singleCost);
 assert.equal(updated.tenCost,pool.tenCost);
 for(const part of highParts){
  const rows=updated.items.filter(i=>i.id===part.id);
  assert.equal(rows.length,1,pool.id);
  const [row]=rows;
  assert.equal(row.rarity,part.rarity);
  assert.equal(row.amount,1);
  assert(!row.isPityTarget&&row.key!==pool.pityPrizeKey);
  const [gold,red]=rates[pool.presetCategory];
  assert(Math.abs(row.weight*100/sum(updated.items)-(row.rarity==="legendary"?gold/4:red/3))<1e-10,pool.id);
 }
 const plans=a=>a.items.filter(i=>i.isPityTarget||i.id.includes("blueprint_"));
 assert.deepEqual(plans(updated),plans(pool));
}
const ids=["arc","mgl","guts"].map(k=>"test_gun:blueprint_"+k).sort();
assert.deepEqual(pass.finalChoiceBlueprints.map(i=>i.id).sort(),ids);
assert.deepEqual(tickets.weekly.filter(i=>i.id?.startsWith("test_gun:blueprint_") && i.name.includes("传说")).map(i=>i.id).sort(),ids);
assert.equal(levels.length,40);
for(const r of [...levels,pass.overflowReward])assert.equal(r.items.filter(i=>materialInfo[i.id]).length,1);
assert(levels[19].randomLowDroneBlueprint&&levels[39].finalBlueprintChoice);
const print={id:"test_gun:blueprint_pkm",amount:1};
for(const [tier,low,high] of [["scavenger",[1],[2]],["common",[1],[2]],["rare",[2],[3]],["epic",[3],[3]],["legendary",[3,4],[3,4]],["mythic",[4],[5]]]){
 for(const [rng,expected] of [[()=>.999,low],[()=>0,high]]){
  const b=citySupply({coins:501,items:[print,{id:"test_gun:part_stock",amount:6}]},tier,rng);
  assert.equal(b.coins,250);assert.deepEqual(b.items[0],print);
  assert.deepEqual(b.items.slice(1).flatMap(i=>Array(i.amount).fill(grades.indexOf(materialInfo[i.id].rarity))).sort(),expected);
 }
}
assert.equal(sum(LOOT_CRATE_POOLS.scavenger.entries),10000);
for(let l=1;l<=6;l++){
 const b=scaleLoot({id:"loot_crate_scavenger",items:[print]},l,"",1);
 assert(b.items.some(i=>i.id===print.id)&&b.items.some(i=>materialInfo[i.id]));
}
const state=new Map(),player={hasTag:t=>t==='hope_shopped',getDynamicProperty:k=>state.get(k),setDynamicProperty:(k,v)=>state.set(k,v)};
let callback,ok=true,paid=0,spent=0;
const grants=[];
class Form{title(){return this}body(){return this}button(){return this}dropdown(){return this}slider(){return this}toggle(){return this}}
const env={Config:{operations:{timezoneOffsetMinutes:480},shop:{categories}},TICKET_SHOP_ITEMS:tickets,
 Utils:{countItem:()=>0,showForm:(_,f,cb)=>callback=cb,formatCurrency:String,sound:{buy(){},fail(){}},tell(){},giveItem(_,id,n){if(ok)grants.push([id,n]);return ok}},
 EconomyManager:{getBalance:()=>1e6,getTicketBalance:()=>1e6,hasBalance:()=>true,hasTicketBalance:()=>true,removeBalance:(_,n)=>paid+=n,removeTicketBalance:(_,n)=>spent+=n},
 WantedManager:{requireOfficialTrade:()=>true},allowOrdinaryAction:()=>true,rewardNotice(){},ModalFormData:Form,ActionFormData:Form};
const shop=Function(...Object.keys(env),read("shop.js").replace(/^import .*$/gm,"").replace("export class","class")+";return ShopManager;")(...Object.values(env));
const industry=categories.find(c=>c.id==="industry").items;
for(const i of tickets.weekly.filter(i=>i.key.startsWith("industry_"))){
 const sku=industry.find(row=>row.id===i.id);
 const remain=()=>shop.getTicketItemRemaining(shop.getTicketShopState(player),i);
 ok=false;assert(!shop.deliver(player,i.id,1));assert.equal(remain(),i.limit);ok=true;
 shop.openItemTradeUI(player,sku);callback({formValues:[0,1]});
 assert.equal(remain(),i.limit-1);
 if(i.limit>1){
  shop.openTicketRedeemUI(player,i);callback({formValues:[i.limit-1]});
 }
 assert.equal(remain(),0);assert(!shop.deliver(player,i.id,1));
}
assert.equal(paid,12800+16800+58888);assert.equal(spent,800);
for(const k of ["quantum","biofiber","mutation","titan_core"]){
 const id="test_gun:part_"+k;
 assert(!industry.some(i=>i.id===id));assert(!shop.canPurchase(id,true));
 assert(highParts.some(i=>i.id===id));
}
for(const i of [...tickets.daily,...tickets.weekly].filter(i=>i.choices)){
 const option=i.choices.at(-1);
 shop.openTicketRedeemUI(player,i);callback({selection:i.choices.length-1});callback({formValues:[i.limit]});
 assert.deepEqual(grants.at(-1),[option.id,i.bundleAmount*i.limit]);
 assert.equal(shop.getTicketItemRemaining(shop.getTicketShopState(player),i),0);
}
const pvp=read('pvp.js');
const body=pvp.slice(pvp.indexOf('let staged=[];'),pvp.indexOf('const live=matchPlayers(m);',pvp.indexOf('let staged=[];')));
const countdown=Function('C','m','matchPlayers','PvPHud','Bots','delay',
 'const draw=matchPlayers(m),divisions=[{name:"test",gear:"白"}],tell=()=>{};return async function(){'+body+'}');
const rp=new URL('../sapi_server_rp/',import.meta.url);
const defs=JSON.parse(readFileSync(new URL('sounds/sound_definitions.json',rp),'utf8')).sound_definitions;
const intro='sapi.pvp.nancy_intro';
assert.equal(defs[intro].category,'ui');
assert.deepEqual(defs[intro].sounds,['sounds/sapi/pvp/nancy_intro']);
assert(!defs['sapi.pvp.ready']);
const bytes=readFileSync(new URL(defs[intro].sounds[0]+'.ogg',rp));
assert.equal(bytes.toString('ascii',0,4),'OggS');
for(const cancelAt of [0,20,193]){
 const m={phase:"COUNTDOWN",players:[1,2],botTier:0},sounds=[];
 let time=0;
 const players=m.players.map(id=>({playSound:(name,opt)=>sounds.push([id,time,name,opt.volume])}));
 const run=countdown({countdownSeconds:15},m,()=>players,{update(){}},{stage:(_,delay)=>delay(20)},n=>{time+=n;if(time===cancelAt)m.cancelRequested=true});
 if(cancelAt)await assert.rejects(run.call({match:m}),/比赛已取消/);
 else await run.call({match:m});
 assert.equal(time,cancelAt||300);
 const expected=[];
 if(!cancelAt)for(const id of m.players)expected.push([id,193,intro,1]);
 assert.deepEqual(sounds,expected);
}
{
 const m={phase:'COUNTDOWN',players:[1],botTier:0},commands=[];
 const p={playSound(){throw new Error('simulated audio error');},runCommand:c=>commands.push(c)};
 const run=countdown({countdownSeconds:15},m,()=>[p],{update(){}},{stage:(_,delay)=>delay(20)},()=>{});
 await run.call({match:m});
 assert.deepEqual(commands,['playsound sapi.pvp.nancy_intro @s ~ ~ ~ 1 1']);
}
console.log("Industry, shop, pity, city, ruins, pass and PvP countdown passed");
