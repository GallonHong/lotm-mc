import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const at=f=>readFileSync(new URL("../../"+f,import.meta.url),"utf8");
const read=path=>at(path+".js").replace(/^import .*$/gm,"").replaceAll("export ","");
const sapi="sapi_server_addon/sapi_server_bp/scripts/",daily="daily_world_events_addon/daily_events_bp/scripts/";
const mock=(deps,src,expression)=>new Function(...Object.keys(deps),src+"\nreturn "+expression)(...Object.values(deps));
const data=new Map(),store={getDynamicProperty:k=>data.get(k),setDynamicProperty:(k,v)=>data.set(k,v)};
let now=Date.UTC(2026,11,14,15,59),tickets=0,coins=0,profile={name:"Q"};
const Clock=class extends Date{static now(){return now;}};
const timers=[],sounds=[],system={runTimeout:f=>timers.push(f)};
const flush=()=>{while(timers.length)timers.shift()();};
const bp=mock({world:store,system,Date:Clock,rewardNotice(){},
 SocialStore:{getProfile:()=>profile,saveProfile:()=>true},
 EconomyManager:{addTicketBalance:(p,n)=>tickets+=n,addBalance:(p,n)=>coins+=n}},
 read(sapi+"data/battlePassConfig")+"\n"+read(sapi+"modules/battle_pass"),"BattlePassManager");
const history=[],p={...store,name:"Q",id:"test",dimension:{id:"minecraft:overworld"},location:{x:3645,y:21,z:2281},
 playSound:s=>sounds.push(s),sendMessage(){},hasTag:()=>false,runCommand(cmd){
 history.push(cmd);
 if(cmd.startsWith("scriptevent sapi:quest "))bp.questSignal(this,cmd.split(" ")[2]);
}};
const ledger=new Set();
const rewards=mock({},read(daily+"rewards/rewards"),"REWARD_REGISTRY");
const RewardManager={
 hasClaimed:(_,id)=>ledger.has(id),
 grantBundle(_,r,id){if(ledger.has(id))return false;ledger.add(id);coins+=r.coins;return true;},
 grant(_,key,id){return this.grantBundle(_,rewards[key],id);}
};
const q=mock({Date:Clock,RewardManager,isPvpPlayer:()=>false,IntegrationBridge:{getSalesTotal:()=>0,resolveZone:()=>({name:"秋日森林"})}},
 [read(daily+"config"),read(daily+"daily/dailyQuests"),read(daily+"daily/DailyQuestManager")].join("\n"),"DailyQuestManager");
q.craftAvailable=true;
const state=()=>bp.getPlayerState(p);
const assignments=q.ensureState(p).quests;
assert.equal(assignments.length,6);assert.equal(new Set(assignments.map(a=>a.registryId)).size,6);
for(const [i,t] of assignments.entries()){
 q.advance(p,x=>x.id===t.id,1000);
 q.sync(p,q.ensureState(p),true);
 assert.equal(q.ensureState(p).activity,Math.min(100,(i+1)*25));
 assert.equal(state().exp,[300,600,900,1300,1300,1300][i]);flush();
}
assert.deepEqual(sounds,["sapi.quest.level"]);
assert.equal(q.claimCompleted(p),4);assert.equal(q.claimCompleted(p),0);
for(const tier of [25,50,75,100]){
 assert(q.claimActivity(p,tier,1));assert(!q.claimActivity(p,tier,1));
}
assert.equal(coins,6000);assert.equal(tickets,10);assert.equal(state().exp,1300);
assert.equal(state().seasonProgress.bp_season_daily_15,4);
now+=61000;assert.equal(q.ensureState(p).activity,0);
q.onCraft(p,"test_gun:part_mechanical",3);
assert.equal(q.ensureState(p).activity,25);assert.equal(state().exp,1600);
bp.questSignal(p,"daily|4|"+Math.floor((now-61000+28800000)/86400000));assert.equal(state().exp,1600);
flush();
for(let i=0;i<2;i++){
 bp.questSignal(p,"first|chapter1");bp.questSignal(p,"first|purchase");
 bp.questSignal(p,"bonus|side");bp.questSignal(p,"bonus|pages");bp.questSignal(p,"bonus|title");
}
assert.equal(state().exp,2500);assert.equal(tickets,40);assert.equal(coins,6500);assert.equal(profile.title,"废土记录者");
q.onKillCredit(p,"apoc:infected_spitter",p.location,true);
q.onKillCredit(p,"apoc:infected_spitter",p.location,false);
assert.equal(history.filter(x=>x.endsWith("hope:field forest elite")).length,1);
assert.equal(state().weeklyProgress.bp_field_100,1);
const land=read(sapi+"modules/land");
let fn;
const guard=land.slice(land.indexOf("world.beforeEvents.explosion.subscribe"),land.indexOf("// 5. 实体保护"));
new Function("world","Utils",guard)({beforeEvents:{explosion:{subscribe:f=>fn=f}}},{getChunkCoords:()=>({})});
for(const typeId of ["minecraft:creeper","minecraft:tnt",undefined]){
 let result;const event={source:typeId?{typeId}:undefined,getImpactedBlocks:()=>[],setImpactedBlocks:v=>result=v};fn(event);
 assert.equal(event.cancel,undefined);assert.deepEqual(result,typeId==="minecraft:creeper"?[]:undefined);
}
const mobs=read("apocalypse_mobs_addon/apocalypse_mobs_bp/scripts/spawnDirector");
const cap=mock({},mobs.slice(mobs.indexOf("function questSpawnCap"),mobs.indexOf("let firstExplorer")),"questSpawnCap");
for(const [tag,city,expected] of [["forest","秋日森林",4],["forest_hunt","秋日森林",6],["swamp_hunt","秋日森林",8],["swamp","茅斯沼泽",4]]){
 assert.equal(cap({...p,hasTag:t=>t==="hope_job_"+tag},{name:city,level:2},8),expected);
}
assert.equal(cap({location:{x:2369,z:1260},hasTag:t=>t==="hope_job_district"},{name:"101开发区",level:1},6),3);
const shop=read(sapi+"modules/shop");
assert(shop.includes("if (paid && totalCost > 0") && shop.lastIndexOf("if (!this.deliver(player, item.id, amount))")<shop.indexOf("hope:purchase paid"));
const active={...p,hasTag:t=>["hope_pvp_intro","pvp:active"].includes(t)};
const xp=state().exp;
bp.questSignal(p,"first|street");
bp.questSignal({...active,hasTag:()=>true},"first|street");
assert.equal(state().exp,xp);
bp.questSignal(active,"first|street");bp.questSignal(active,"first|street");
assert.equal(state().exp,xp+200);
console.log("Passed: daily 6/4, UTC+8, XP, level cue, 6000 coins, tickets, firsts, regional credit, quest spawn caps and creeper-only protection.");
