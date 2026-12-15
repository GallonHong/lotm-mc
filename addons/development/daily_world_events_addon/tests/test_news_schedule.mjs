import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const script = name => readFileSync(new URL("../daily_events_bp/scripts/events/"+name+".js",import.meta.url),"utf8")
 .replace(/^import .*;$/gm,"").replace(/^export /gm,"");
let now = Date.UTC(2026,10,29,12,29);
const storage = new Map(), timers = new Map(), starts = [], results = [];
let serial = 0, boss, playerCount = 0;
const system = {
 currentTick:0,
 runTimeout(fn,ticks) { timers.set(++serial,{fn,ticks}); return serial; },
 clearRun(id) { timers.delete(id); }
};
const dim = {
 getPlayers:() => Array.from({length:playerCount},()=>({sendMessage(){},onScreenDisplay:{setTitle(){}}})),
 getEntities:() => [],
 spawnEntity(typeId) {
  const tags = new Set();
  boss = {id:"boss"+serial,typeId,addTag:t=>tags.add(t),getTags:()=>[...tags],hasTag:t=>tags.has(t),triggerEvent:e=>{boss.profile=e;}};
  return boss;
 }, spawnParticle(){}
};
const world = {getDimension:()=>dim,getAllPlayers:()=>[],getDynamicProperty:k=>storage.get(k),setDynamicProperty:(k,v)=>storage.set(k,v)};
const context = vm.createContext({
 world,system,console,Date:class extends Date {static now(){return now;}},
 CONFIG:{timezoneOffsetHours:8,eventJoinRadius:80,eventTimeoutTicks:3600,newsArrivalGraceTicks:2400},
 newsPreset:id=>({id,eventTemplateId:"hunt"}),EVENT_TEMPLATES:{hunt:{mode:"boss",newsArmor:10,bossEntityId:"test:boss"}},
 notifyRegion(){},occupied:()=>false,notifyRegion(){},occupied:()=>false,IntegrationBridge:{resolveZone:()=>({type:"law"})},isPvpArea:()=>false,isWeeklyArea:()=>false,isWeeklyExcluded:()=>false,isPvpExcluded:()=>false,
 DailyNewsManager:{publishEventStart:i=>starts.push(i),publishEventResult:(i,t,ok)=>results.push(ok)}
});
vm.runInContext(script("WorldEventManager"),context);
vm.runInContext(script("NewsSchedule")+";globalThis.schedule=NewsSchedule;globalThis.events=WorldEventManager;",context);
const {schedule,events}=context;
function fire(id) { const job=timers.get(id); assert.ok(job); timers.delete(id); job.fn(); }
const plan={id:"p",name:"林区",time:"20:30",enabled:true,presetId:"preset",dimension:"minecraft:overworld",location:{x:0,y:80,z:0}};
schedule.initialize();assert.equal(timers.size,0);
schedule.put(plan);assert.equal(timers.size,1);assert.equal(timers.get(schedule.timer).ticks,1200);
schedule.put({...plan,enabled:false});assert.equal(timers.size,0);
schedule.put(plan);
now+=3*60000;fire(schedule.timer);assert.equal(starts.length,1);
let instance=starts[0];assert.equal(instance.deadline-now,8*60000);assert.equal(timers.size,2);
system.currentTick=5000;events.tick();assert.equal(events.active.size,1);
playerCount=1;events.tick();assert.equal(boss.profile,"daily:news_boss");assert.ok(boss.hasTag("apoc:armor:10"));
playerCount=0;events.tick();events.onBossDeath({id:"another"});assert.equal(results.length,0);
events.onBossDeath(boss);events.onBossDeath(boss);assert.deepEqual(results,[true]);assert.equal(timers.size,1);
schedule.put({...plan,time:"21:00"});assert.ok(schedule.list()[0].nextAt-now>86400000);
now=schedule.list()[0].nextAt;fire(schedule.timer);instance=starts[1];assert.ok(instance);
now=instance.deadline;fire(instance.timeout);assert.deepEqual(results,[true,false]);
now=schedule.list()[0].nextAt+11*60000;fire(schedule.timer);assert.equal(starts.length,2);
now=schedule.list()[0].nextAt+60000;schedule.initialize();assert.ok(schedule.list()[0].nextAt>now);assert.equal(starts.length,2);
schedule.remove(plan.id);assert.equal(timers.size,0);
console.log("Daily schedule, restart, deadlines, single callback, unloading and confirmed boss death passed.");
