// Event and clock tests for the SAPI service managers. Load production modules
// without starting unrelated menus, using a small deterministic Bedrock host.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL("../sapi_server_bp/scripts/"+path+".js",import.meta.url),"utf8")
 .replace(/^import .*$/gm,"").replaceAll("export ","");
function signal(){const list=[];return {subscribe:fn=>list.push(fn),send:e=>list.forEach(fn=>fn(e))};}
function host(){
 const events=Object.fromEntries(["playerSpawn","playerLeave","entityDie","entityHealthChanged","entityHurt"].map(k=>[k,signal()]));
 let serial=0,reads=0,dirReads=0,scans=0;
 const jobs=new Map(),messages=[],audit=[],props=new Map(),players=[];
 function schedule(fn,delay,period=0){const id=serial++;jobs.set(id,{due:system.currentTick+delay,fn,period});return id;}
 const system={currentTick:0,run:fn=>schedule(fn,1),runInterval:(fn,d)=>schedule(fn,d,d),runTimeout:schedule,clearRun:id=>jobs.delete(id)};
 function advance(n){
  for(let i=0;i<n;i++){
   system.currentTick++;
   for(const [id,j] of [...jobs])if(j.due===system.currentTick&&jobs.has(id)){
    if(j.period)j.due+=j.period;else jobs.delete(id);
    j.fn();
   }
  }
 }
 const world={afterEvents:events,getAllPlayers(){reads++;return players.slice();},getEntity:id=>players.find(p=>p.id===id),
  getDimension:id=>({id,getEntities(){scans++;return [];}}),getDynamicProperty(k){if(k==="sapi:social:directory:v1")dirReads++;return props.get(k);},setDynamicProperty:(k,v)=>props.set(k,v)};
 function player(id) {
  const data=new Map(),tags=new Set();
  const health={currentValue:20,effectiveMax:20,setCurrentValue(v){this.currentValue=v;events.entityHealthChanged.send({entity:p});}};
  const p={id:String(id),name:"User"+id,typeId:"minecraft:player",isValid:()=>true,location:{x:0,y:64,z:0},dimension:{id:"minecraft:overworld"},health,tags,
   getDynamicProperty:k=>data.get(k),setDynamicProperty:(k,v)=>data.set(k,v),getTags:()=>[...tags],addTag:t=>tags.add(t),hasTag:t=>tags.has(t),removeTag:t=>tags.delete(t),
   sendMessage:m=>messages.push(m),getComponent:key=>key==="minecraft:health"?health:undefined};
  players.push(p);return p;
 }
 const env={world,system,Date:{now:()=>2e12+system.currentTick*50},console:{warn(){}},Config:{wanted:{decayMinutes:1}},
  AuditManager:{log:(...args)=>audit.push(args)},Utils:{isValid:p=>!!p?.isValid(),tell:(_,s)=>messages.push(s),broadcast:m=>messages.push(m)},
  PvPManager:{isArenaLocation:()=>false},allowOrdinaryAction:()=>true,OperationsManager:{getSettings:()=>({tpaEnabled:true,tpaToEnabled:true})}};
 const load=(path,expr)=>Function(...Object.keys(env),read(path)+"\nreturn "+expr)(...Object.values(env));
 Object.assign(env,load("runtime/online","{onlinePlayers,playerNamed,playerById}"));
 Object.assign(env,load("data/socialStore","{SocialStore,normalizePlayerName}"));
 return {env,events,world,load,player,players,jobs,advance,messages,props,audit,stats:()=>({reads,dirReads,scans}),system};
}

{
 const h=host(),{load,env,events,player,advance,jobs,stats}=h;
 const players=Array.from({length:32},(_,i)=>player(i));
 const a=players[7];
 const mgr=load("modules/combat_attributes","CombatAttributesManager");
 mgr.init();advance(1200);
 assert.deepEqual(stats(),{reads:1,dirReads:0,scans:0});assert.equal(jobs.size,0);
 const statsA=mgr.getDefaultStats();statsA.natural_regen=5;mgr.saveStats(a,statsA);
 assert(a.hasTag("gene:regen:5"));assert.equal(jobs.size,0);
 a.health.setCurrentValue(16);assert.equal(jobs.size,1);mgr.markCombat(a);
 advance(99);assert.equal(a.health.currentValue,16);
 advance(1);assert.equal(a.health.currentValue,18);
 advance(19);assert.equal(a.health.currentValue,18);
 advance(1);assert.equal(a.health.currentValue,20);assert.equal(jobs.size,0);
 a.health.setCurrentValue(12);events.entityDie.send({deadEntity:a});assert.equal(jobs.size,0);
 events.playerSpawn.send({player:a});assert.equal(jobs.size,1);events.playerLeave.send({playerId:a.id});assert.equal(jobs.size,0);
 assert.equal(stats().reads,1,"no global roster for direct health changes");
 assert.equal(env.playerNamed(" user3 "),players[3]);assert.equal(env.playerById("3"),players[3]);
 assert.equal(env.onlinePlayers().length,32);assert.equal(stats().reads,2);
 h.players.pop();events.playerLeave.send({playerId:"31"});assert.equal(env.onlinePlayers().length,31);
}
{
 const h=host(),{load,env,events,player,advance,jobs,stats}=h;
 delete env.world.afterEvents.entityHealthChanged;
 const a=player(1);const mgr=load("modules/combat_attributes","CombatAttributesManager");mgr.init();
 a.tags.add("gene:regen:2");a.health.currentValue=10;advance(10);assert.equal(a.health.currentValue,11);
}
{
 const h=host(),{load,env,player,advance,jobs,stats}=h;
 const people=Array.from({length:32},(_,i)=>player(i));
 const a=people[2],w=load("modules/wanted","WantedManager");
 for(const p of people)w.track(p);advance(1200);assert.equal(jobs.size,0);assert.equal(stats().dirReads,0);
 w.setPoints(a,2);assert.equal(jobs.size,1);advance(1199);assert.equal(w.points(a),2);
 advance(1);assert.equal(w.points(a),1);advance(1200);assert.equal(w.points(a),0);assert.equal(jobs.size,0);
 assert.equal(stats().reads,0);w.setPoints(a.name,3);assert.equal(jobs.size,1);w.onPlayerLeave(a.id);assert.equal(jobs.size,0);
 for(const p of people)env.SocialStore.saveProfile(env.SocialStore.defaultProfile(p.name));
 const prior=stats().dirReads;assert.equal(env.SocialStore.allProfiles().length,32);assert.equal(stats().dirReads-prior,1);
}
{
 const h=host(),{load,player,advance,jobs,audit}=h;
 const a=player(1),b=player(2),c=player(3);
 const tp=load("modules/teleport","TeleportManager");
 tp.sendTpaRequest(a,b);advance(100);tp.sendTpaRequest(a,c);tp.sendTpaRequest(a,c);
 assert.equal(jobs.size,1);assert.equal(tp.requests.size,2);
 advance(1100);assert.equal(tp.requests.size,1);advance(100);assert.equal(tp.requests.size,0);assert.equal(jobs.size,0);
 assert.equal(audit.filter(e=>e[0]==="tpa_expire").length,2);
}
{
 const h=host(),{load,advance,jobs,stats,messages}=h;
 const clean=load("modules/item_cleanup","ItemCleanupManager");clean.start();clean.start();
 assert.equal(jobs.size,1);advance(10799);assert.equal(messages.length,0);
 advance(1);assert.match(messages[0],/60/);advance(600);assert.match(messages[1],/30/);advance(400);assert.match(messages[2],/10/);
 advance(200);assert.equal(stats().scans,3);assert.equal(jobs.size,1);
 clean.saveSettings({enabled:false,intervalMinutes:1});assert.equal(jobs.size,0);advance(12000);assert.equal(stats().scans,3);
 clean.saveSettings({enabled:true,intervalMinutes:1});advance(1200);assert.equal(stats().scans,6);
}
{
 const h=host(),{load,advance,jobs,props,player,env,system}=h;
 const p=player(1);const plot=load("modules/plot_safe_zone","PlotSafeZone");
 p.location.x=-31;plot.publish(p);assert.equal(p.tags.size,0);
 const claim={ownerId:"a",chunkX:0,chunkZ:0,dimension:"overworld"};
 props.set("plt_overworld_0_0",JSON.stringify(claim));plot.invalidate();
 plot.publish(p);assert.equal(p.tags.size,0);
 p.location.x=-30;plot.publish(p);assert.equal(p.tags.size,1,"cross margin inside same chunk");
 p.location.x=45;plot.publish(p);assert.equal(p.tags.size,1);p.location.x=46;plot.publish(p);assert.equal(p.tags.size,0);
 p.location.x=0;plot.publish(p);assert.equal(p.tags.size,1);props.clear();plot.invalidate();plot.publish(p);assert.equal(p.tags.size,0);
 const regions=load("modules/region","RegionManager");
 const make=(id,priority,dimension=p.dimension.id)=>({id,priority,dimension,min:{x:-10,y:0,z:-10},max:{x:10,y:90,z:10}});
 regions.saveRegions([make("other",20,"the_end"),make("a",1),make("b",2),make("c",2)]);
 assert.equal(regions.getRegionAt(p.dimension.id,p.location).id,"b");assert.equal(jobs.size,1);
 regions.saveRegions([make("a",3),make("b",2)]);assert.equal(regions.getRegionAt(p.dimension.id,p.location).id,"a");assert.equal(jobs.size,1);
 regions.saveRegions([]);assert.equal(jobs.size,0);assert.equal(regions.getRegionAt(p.dimension.id,p.location),null);
 const war=load("modules/guild_war","{GuildWarManager,saveWarState}");
 war.GuildWarManager.init();assert.equal(jobs.size,0);
 war.saveWarState({wars:[],requests:[{createdAt:env.Date.now()-1800000+1}],cooldowns:{}});
 assert.equal(jobs.size,1);advance(100);assert.equal(jobs.size,0);
}
{
 const h=host(),{load,advance,jobs,stats,player,players,env}=h;
 const a=player(1),b=player(2);
 const api=load("modules/integration","Integration");
 const calls=[];
 api.send=(p,id,payload)=>{calls.push([p.id,id,payload]);if(id==="sapi:daily_probe")api.receiveDailyPong(payload);return true;};
 api.startServerHeartbeat();for(let i=0;i<32;i++)api.queueDailyProbe(a);advance(1200);
 assert.equal(stats().reads,1);assert.equal(calls.length,13);assert.equal(jobs.size,1);
 players.shift();api.playerLeft(a.id);advance(101);assert.equal(calls.at(-1)[0],b.id);
 api.openExtractionMenu(b);const request=api.pendingExtractionRequests.get(b.id);
 api.receiveExtractionAck(a,JSON.stringify([b.id,request]));assert(api.pendingExtractionRequests.has(b.id));
 api.receiveExtractionAck(b,JSON.stringify([b.id,request+1]));assert(api.pendingExtractionRequests.has(b.id));
 api.receiveExtractionAck(b,"v1:%zz");assert(api.pendingExtractionRequests.has(b.id));
 api.receiveExtractionAck(b,"v1:"+encodeURIComponent(JSON.stringify([b.id,request])));assert(!api.pendingExtractionRequests.has(b.id));
 advance(410);assert.equal(calls.filter(e=>e[1]==="extract:menu").length,1);
 api.openExtractionMenu(b);advance(410);assert.equal(calls.filter(e=>e[1]==="extract:menu").length,4);
 assert.equal(api.pendingExtractionRequests.size,0);
}
console.log("SAPI activity, roster, timers, protection margins, offline recovery and inter-pack tests passed.");
