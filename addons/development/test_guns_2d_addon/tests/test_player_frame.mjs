import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {guardEquipment} from "../test_guns_bp/scripts/data/guardEquipment.js";
const read=file=>readFileSync(new URL("../test_guns_bp/scripts/"+file+".js",import.meta.url),"utf8").replace(/^import [\s\S]*?from ['"][^'"]+['"];[ \t]*$/gm,"").replaceAll("export ","");
const load=(file,expr)=>Function(...Object.keys(env),read(file)+"\nreturn "+expr)(...Object.values(env));
const signal=()=>{const list=[];return {subscribe:fn=>list.push(fn),send:e=>list.forEach(fn=>fn(e))};};
const names=["entitySpawn","entityLoad","entityDie","playerSpawn","playerLeave","itemUse","playerSwingStart","entityHitEntity"];
const afterEvents=Object.fromEntries(names.map(n=>[n,signal()]));
const actions=[],jobs=new Map(),queue=[],players=[],errors=[];
let reads=0,searches=0,serial=0,headReads=0,chestReads=0,mainReads=0,offReads=0,writes=0,boots=0;
const system={currentTick:0,run:f=>queue.push(f),runInterval(fn,period){jobs.set(++serial,{fn,period});return serial;},clearRun:k=>jobs.delete(k)};
const world={beforeEvents:{},afterEvents,getAllPlayers(){reads++;return players.slice();},getEntity:id=>players.find(p=>p.id===id),
 getDimension:()=>({getEntities(){searches++;return [];}})};
const blank=()=>{};
const none=new Proxy({},{get:()=>blank});
const env={world,system,raidHolds:new Map(),console:{warn:e=>errors.push(String(e))},guardEquipment,combatAuthority:()=>"local",SURVIVAL_MELEE:{},
 EquipmentSlot:{Mainhand:"Mainhand",Offhand:"Offhand",Chest:"Chest"},pvpCanOperate:()=>true,pvpCanAttack:()=>true,pvpWeaponAllowed:()=>true,
 getHeldItem:p=>p.items.Mainhand,getHeldGun:()=>null,updateCameraMuzzlePose:blank,updateJetpackThrustVisuals:blank,tickPvpGunGuard:blank,FlamethrowerLocal:none,
 GunVisuals:none,RailCannon:none,BaizhanEngine:none,GrenadeEngine:none,RocketEngine:none,ArtilleryEngine:none,Heavy:none,
 Demon:none,Guts:none,BloodPact:none,DamageHandler:none,tickVitals:blank,ShieldEngine:none,LegendaryGunSkills:none,EpicGunPassives:none,PkmBurn:none,ArmorHealth:none,ArmorEngine:none,ShootManager:none,ReloadManager:none};
Object.assign(env,load("feature/utils/playerFrame","{framePlayers,playerById}"));
Object.assign(env,load("feature/octoTentacles","{tickOctoPlayer,STATE}"));
for(const [name,symbol] of [["localMeleeTechniques","LocalMeleeTechniques"],["meleeTechniquesClient","MeleeTechniquesClient"],
 ["jetpackEngine","JetpackEngine"],["flamethrowerEngine","FlamethrowerEngine"],["skillManager","SkillManager"]]){
 env[symbol]=load("feature/"+name,symbol);
}
const main=read("main");
const start=main.indexOf(" startGameLoop() {");
const end=main.indexOf("FlamethrowerEngine.initialize()",start);
const code="class Main {"+main.slice(start,end)+main.slice(main.indexOf("function applyDivingEffects"))+"\nreturn new Main();";
const ctrl=Function(...Object.keys(env),code)(...Object.values(env));
Object.assign(ctrl,{auraTick:0,lastMelee:new Map(),lastHeldItem:new Map(),preparedSkills:new Map()});
for(let n=0;n<32;n++){
 const tags=new Set(),data=new Map(),items={};
 const p={id:String(n),typeId:"minecraft:player",location:{x:0,y:70,z:0},dimension:{id:"minecraft:overworld"},tags,data,items,isValid:true,
  getTags:()=>[...tags],hasTag:t=>tags.has(t),removeTag:t=>tags.delete(t),getDynamicProperty:k=>data.get(k),setDynamicProperty:(k,v)=>{writes++;data.set(k,v);},
  triggerEvent(){boots++;},addEffect:e=>actions.push(e),getComponent:k=>k==="minecraft:health"?{currentValue:20}:
    {getEquipment:slot=>{if(slot==="Head")headReads++;if(slot==="Chest")chestReads++;if(slot==="Mainhand")mainReads++;if(slot==="Offhand")offReads++;return items[slot];}}};
 players.push(p);
}
ctrl.startGameLoop();env.LocalMeleeTechniques.registerEvents();
function advance(n){
 while(n--){
  system.currentTick++;
  for(const fn of queue.splice(0))fn();
  for(const j of jobs.values())if(system.currentTick%j.period===0)j.fn();
  env.MeleeTechniquesClient.prune();
 }
}
advance(1200);
assert.equal(errors.length,0,errors[0]);assert.equal(reads,60,"one shared roster reconciliation per second without membership changes");
assert.equal(searches,3,"no 40-tick world sweeps after startup");
assert.equal(headReads,32*30);assert.equal(chestReads,32*1200);
assert.equal(boots,32,"restore gravity once per player");
assert.equal(mainReads,32*1200);assert.equal(offReads,32*1200);
assert.equal(writes,0);
const [a,b,c]=players;
a.items.Chest={typeId:"test_gun:jetpack"};
b.items.Offhand={typeId:"minecraft:shield"};
c.isInWater=true;
for(const [slot,id] of Object.entries({Head:"helmet",Chest:"chestplate",Legs:"leggings",Feet:"boots"}))c.items[slot]={typeId:"test_gun:diving_"+id};
advance(40);
assert(env.JetpackEngine.playerJumpStates.has(a.id));
assert(env.LocalMeleeTechniques.states.has(b.id));
assert.deepEqual(actions,["water_breathing","night_vision","speed"]);
assert.equal(writes,1,"do not rewrite an unchanged technique state every second");
delete a.items.Chest;delete b.items.Offhand;advance(1);
assert(!env.JetpackEngine.playerJumpStates.has(a.id));assert(!env.LocalMeleeTechniques.states.has(b.id));
assert.equal(env.playerById(c.id),c);assert.equal(reads,63);
let removed=0;
const orphan={id:"lost",isValid:true,typeId:"octo:tentaculos_mundo",remove(){removed++;}};
const active={...orphan,id:"present"};
afterEvents.entityLoad.send({entity:orphan});afterEvents.entitySpawn.send({entity:active});
env.STATE.set("qa",{mundo:active});advance(1);assert.equal(removed,1);
players.pop();afterEvents.playerLeave.send({playerId:"31"});assert.equal(env.framePlayers().length,31);
assert.deepEqual(errors,[]);
console.log("32 players x 1200 ticks: shared roster, inactive guards, visual recovery and equipment changes passed.");
