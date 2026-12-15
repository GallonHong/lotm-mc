import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import * as pass from "../sapi_server_bp/scripts/data/battlePassConfig.js";
import * as tickets from "../sapi_server_bp/scripts/data/ticketShopConfig.js";
import {MERCHANT_CATEGORIES,VANILLA_DAILY_SELL_CAP} from "../sapi_server_bp/scripts/data/merchantConfig.js";
import {rewardIcons} from "../sapi_server_bp/scripts/modules/rewardNames.js";
const read=f=>readFileSync(new URL(f,import.meta.url),"utf8");
const ui=JSON.parse(read("../../apocalypse_ui_addon/apocalypse_ui_rp/ui/server_form.json"));
let click,shown,lotm=false,admin=false,plot,selected,balance=9300;
class Form {
 buttons=[];
 title(t){this.name=t;return this}
 body(t){this.caption=t;return this}
 button(t,icon){this.buttons.push({t,icon});return this}
 async show(){shown=this;return {canceled:true}}
}
const views={}, jobs=[],items=[];
const p={id:"1",name:"Alex",location:{x:8,y:63,z:8},dimension:{id:"minecraft:overworld"},playSound(){}};
const env={...pass,...tickets,ActionFormData:Form,Utils:{isValid:()=>true,isAdmin:()=>admin,getChunkCoords:()=>({chunkX:5,chunkZ:36}),formatCurrency:n=>n+" 金币",showForm:(_,form,cb)=>{shown=form;click=n=>cb({selection:n,canceled:n===undefined})},giveItem:()=>true},
 Config:{land:{pricePerChunk:1500,maxPlotsPerPlayer:5,maxPlotsForAdmin:20},lottery:{rarities:{}},shop:{categories:MERCHANT_CATEGORIES,vanillaDailySellCap:VANILLA_DAILY_SELL_CAP}},
 Integration:{isLotmAvailable:()=>lotm},WantedManager:{points:()=>15,requireOfficialTrade:()=>true},allowOrdinaryAction:()=>true,rewardIcons,
 EconomyManager:{getBalance:()=>balance,getTicketBalance:()=>150,hasBalance:(_,n)=>balance>=n,removeBalance:(_,n)=>balance-=n},
 rewardNotice:(_,kind,n,id)=>items.push([id,n]),system:{runTimeout:(fn,t)=>jobs.push({fn,t})}};
function load(file,expr){
 const code=read("../sapi_server_bp/scripts/modules/"+file+".js").replace(/^import [\s\S]*?;\s*/gm,"").replaceAll("export ","");
 return Function(...Object.keys(env),code+";return "+expr)(...Object.values(env));
}
function check(key){
 const id=(key==="terminal_battle"?"battle":key)+"@server_form."+key;
 const route=ui.long_form.controls.find(o=>o[id]);
 assert.equal(route[id].bindings[1].source_property_name,"(#title_text = '"+shown.name+"')");
 assert.equal(shown.buttons.length,ui[key].controls.find(x=>x.entries).entries.controls.length);
 views[key]=shown;
}
let battleBack,route;
const visitor={...p,hasTag:()=>false,getDynamicProperty:()=>undefined,sendMessage:()=>route="locked",runCommand:cmd=>route=cmd};
Object.assign(env,{
 isWeeklyLocked:()=>false,isExtractionLocked:()=>false,isBackroomsLocked:()=>false,
 PvPManager:{isParticipant:()=>false,openMenu:()=>route="pvp"},
 SocialManager:{openWeeklyRaid:()=>route="weekly"},
 Manors:{open:(player,back)=>{assert.equal(player,visitor);route="manor";battleBack=back}}
});
env.Integration.openExtractionMenu=()=>route="extract";
env.system.run=fn=>fn();
const menu=load("server_menu","ServerMenuManager");
const home=menu.openMainMenu;
menu.openMainMenu=()=>route="home";
for(const unlocked of [false,true]){
 visitor.hasTag=tag=>unlocked&&tag==="apoc_backrooms:unlocked";
 menu.openBattleMenu(visitor);check("terminal_battle");
 assert.equal(shown.buttons[4].t,"§6动荡之城");
 const entries=ui.terminal_battle.controls.find(q=>q.entries).entries.controls;
 for(const [i,key] of ['extract','duel','mutant','corridor','outpost'].entries()){
  const path="textures/ui/apocalypse/battle_"+key;
  const t=entries[i]['activity_'+i].controls;
  assert.equal(shown.buttons[i].icon,i===3&&!unlocked?'textures/ui/lock_color':path);
  if(i===3)assert(t.find(x=>x.emblem).emblem.bindings.some(b=>b.binding_name==='#form_button_texture'));
  else assert.equal((i===4?t.find(x=>x.image).image:t.find(x=>x.emblem).emblem).texture,path);
  const png=readFileSync(new URL("../../apocalypse_ui_addon/apocalypse_ui_rp/"+path+".png",import.meta.url));
  assert.equal(png.readUInt32BE(16),128);assert.equal(png.readUInt32BE(20),128);
 }
 const tile=entries[4].activity_4;
 assert.equal(tile.collection_index,4);
 assert.equal(tile.controls.find(q=>q.name).name.text,"§l动荡之城");
 assert.equal(entries[5]["back@server_form.terminal_nav"].collection_index,5);
 for(const [i,expected] of ["extract","pvp","weekly",unlocked?"scriptevent apoc_backrooms:enter":"locked","manor"].entries()){
  menu.openBattleMenu(visitor);route=null;click(i);assert.equal(route,expected);
 }
 battleBack();check("terminal_battle");
 click(5);assert.equal(route,"home");
}
menu.openMainMenu=home;
menu.seasonDisplay="春季 · 第 1 天";
for(admin of [false,true])for(lotm of [false,true]){
 menu.openMoreMenu(p);check("field_hub"+Number(admin));
 assert.equal(shown.buttons.some(x=>x.t.includes("管理员")),admin);
 assert.equal(shown.buttons.some(x=>x.t.includes("秘典")),false);
}
admin=false;
const land=load("land","LandManager");
land.getPlot=()=>plot;land.getPlayerPlots=()=>["a","b"];
land.quote=()=>({plots:[],price:8000});land.confirmChunk=()=>selected="claim";land.openSellConfirmUI=()=>selected="sale";
land.openChunkUI(p);check("plot_claim");click(0);assert.equal(selected,"claim");
plot={name:"松林哨站",ownerName:"Alex",ownerId:p.id};
land.openChunkUI(p,()=>{});check("plot_desk");click(3);assert.equal(selected,"sale");
plot.ownerId="other";plot.ownerName="Steve";land.openChunkUI(p);check("plot_visit");
assert(!shown.buttons.some(x=>x.t.includes("出售")));
const C=load("combat_attributes","CombatAttributesManager");
C.syncPlayerTags=()=>{};C.getStats=()=>({...C.getDefaultStats(),crit_rate:3,max_hp:5,heavy_dmg:2,natural_regen:2});
C.handleUpgrade=(_,k)=>selected=k;C.openMenu(p,()=>selected="back");check("potential");
assert(shown.buttons[4].t.includes("已满级"));click(5);assert.equal(selected,"natural_regen");click(7);assert.equal(selected,"back");
const B=load("battle_pass","BattlePassManager");
B.getSeasonState=()=>({endAt:Date.now()+21*86400000});B.getPlayerState=()=>({exp:3200,claimedLevels:[],dailyProgress:{},dailyDone:{},weeklyProgress:{},weeklyDone:{},seasonProgress:{},seasonDone:{}});
B.getOverflowAvailable=()=>0;
for(const tab of ["tasks","season"]){
 const list=pass.BATTLE_PASS_CONFIG.tasks.filter(t=>(tab==="season")===(t.category==="season"));
 for(let i=Math.ceil(list.length/4)-1;i>=0;i--){
  await B.openMenu(p,tab,i);check("pass_tasks");
  for(const [n,t] of list.slice(i*4,i*4+4).entries())assert(shown.buttons[n+4].t.includes(t.title));
 }
}
const S=load("shop","ShopManager");
S.getDailyState=()=>({vanillaSoldCoins:0});S.getTicketShopState=()=>({});S.getTicketItemRemaining=()=>1;
S.openShopCategoryUI(p);assert.equal(shown.name,"§l§6全球综合商店");click(7);check("ticket_exchange");
const L=load("lottery","LotteryManager");
const pool={name:"联盟补给",id:"test",singleCost:300,tenCost:2800};
L.getPools=()=>[pool];L.getPityMap=()=>({});L.getEligibleItems=()=>[{id:"test_gun:part_kevlar_sheet",name:"军规凯夫拉防弹纤维",amount:2,weight:1,rarity:"rare"}];
L.executeDraw(p,pool,10,()=>{});check("prize_wheel");click(undefined);
assert.equal(balance,6500);assert.equal(jobs.length,5);jobs.splice(0).forEach(x=>x.fn());assert.equal(items.length,10);
assert(shown.caption.includes("10  §b军规凯夫拉防弹纤维 §f×2"));
L.executeDraw(p,pool,1);check("prize_wheel");assert.equal(balance,6200);click(1);assert.equal(balance,6200);
for(const key of ["long_form","terminal_list","custom_form@common_dialogs.main_panel_no_buttons"])assert.deepEqual(ui[key].size,[320,180]);
assert(ui.main_screen_content.size.every(x=>x!==0));
// Use the actual pickup queue, including the pickup delay and per-item sound choice.
const play=[],cards=[];
const timer={runTimeout:(fn,t)=>jobs.push({fn,t})};
const source=n=>read("../sapi_server_bp/scripts/modules/"+n+".js").replace(/^import .*$/gm,"").replace(/^export /gm,"");
env.rewardNotice=Function("world","system",source("rewardNames")+source("rewardToast")+";return rewardNotice")(
 {afterEvents:{playerLeave:{subscribe(){}}}},timer);
jobs.length=0;
const player={...p,isValid:true,hasTag:()=>false,playSound:id=>play.push(id),onScreenDisplay:{setTitle:t=>cards.push(t)}};
const mat={id:"test_gun:part_barrel",name:"标准精密枪管",amount:2,rarity:"common"};
load("lottery","LotteryManager").playDrawAnimation(player,[{item:mat},{item:mat},{item:{id:"custom:relic",name:"旧日勋章",amount:1,rarity:"epic"}}]);
for(let i=0;i<100;i++)for(const job of jobs.slice())if(!--job.t)job.fn();
assert.deepEqual(play.filter(k=>k.startsWith("apoc.reward.")),["apoc.reward.mail","apoc.reward.supplies"]);
assert.equal(cards.length,2);assert(cards[1].includes("+4"));
const strip=readFileSync(new URL("../../apocalypse_ui_addon/apocalypse_ui_rp/textures/ui/apocalypse/prize_rotor.png",import.meta.url));
assert.equal(strip.readUInt32BE(20),ui.spin_frames.frame_count*ui.spin_frames.frame_step);
assert.equal(strip.readUInt32BE(16),ui.spin_frames.frame_step);
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(views));
console.log("Terminal routes, plot permissions, combat upgrade slots, pass tasks, ticket tiers and draw settlement passed.");
