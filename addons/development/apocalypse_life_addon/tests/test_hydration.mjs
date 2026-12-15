import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const load=(file,name,env)=>Function(...Object.keys(env),readFileSync(new URL("../apocalypse_life_bp/scripts/temperature/"+file+".js",import.meta.url),"utf8").replace(/^import .*$/gm,"").replaceAll("export ","")+"\nreturn "+name)(...Object.values(env));
const callbacks={};
const world={afterEvents:Object.fromEntries(["itemCompleteUse","itemStartUse","playerLeave"].map(key=>[key,{subscribe(fn){callbacks[key]=fn;}}]))};
const system={currentTick:0},participant=p=>p.hasTag("pvp:participant");
const env={world,system,participant,console:{warn(){}},Math:Object.create(Math)};
env.Math.random=()=>0;
const {Hydration:H,drinkValue,waterProfile}=load("Hydration","{Hydration,drinkValue,waterProfile}",env);
const diet=load("DietThermoregulation","DietThermoregulation",{...env,Hydration:H});
H.init();diet.init();
const OW="minecraft:overworld",wild={type:"outlaw",name:"沙石堡"};
let serial=0;
function player(value){
 const props=new Map([["apoc:water_v1",value]]),tags=new Set(),effects=[];
 const attr=n=>({currentValue:n,setCurrentValue(v){this.currentValue=v;}});
 const hp=attr(20),sat=attr(3);
 return {id:String(++serial),typeId:"minecraft:player",isValid:true,dimension:{id:OW},location:{x:0,z:0},
  getDynamicProperty:k=>props.get(k),setDynamicProperty(k,v){props.set(k,v);this.writes++;},
  updates:0,writes:0,hasTag:k=>tags.has(k),getTags:()=>[...tags],removeTag:k=>tags.delete(k),addTag(k){this.updates++;tags.add(k);return true;},
  getGameMode(){return this.mode||"Survival";},sendMessage(){},getComponent:k=>k.endsWith("saturation")?sat:hp,
  addEffect:(k,t)=>effects.push([k,t]),effects,sat,hp,
  get tag(){return [...tags].find(k=>k.startsWith("apoc_vital:"));},
  get water(){return Number(this.tag?.split(":")[1]);}
 };
}
function tick(p,n=1,z=wild,move=0,temp=50,heavy=false){
 for(let i=0;i<n;i++){
  system.currentTick+=20;p.location.x+=move;
  if(participant(p))H.pause(p);else temp=H.update(p,z,temp,heavy);
 }
 return temp;
}
function potion(effect,delivery="consume"){return {typeId:"minecraft:potion",getComponent:()=>({potionEffectType:{id:effect},potionDeliveryType:{id:delivery}})};}
assert.equal(drinkValue(potion("minecraft:water")),30);
assert.equal(drinkValue(potion("minecraft:long_night_vision")),25);
assert.equal(drinkValue(potion("healing")),20);
assert.equal(drinkValue(potion("water","splash")),0);
assert.equal(drinkValue({typeId:"minecraft:lingering_potion"}),0);
for(const [typeId,n] of [["minecraft:milk_bucket",35],["minecraft:honey_bottle",25],["minecraft:mushroom_stew",15],["minecraft:melon_slice",8],["xp_backrooms:almond_water",60],["ab_ve:bottle_water",50],["ab_ve:popsi_cola",35],["ab_ve:energy_drink",40]])assert.equal(drinkValue({typeId}),n);
{
 const p=player();
 p.addTag("apoc_vital:1:99");tick(p,20);assert.equal(p.tag,"apoc_vital:100:50");assert.equal(p.writes,0);assert.equal(p.updates,2);
 tick(p,1,wild,0,41.9);assert(p.tag.endsWith(":41"));
 tick(p,1,wild,0,58.1);assert(p.tag.endsWith(":59"));
 tick(p,2680);assert.equal(p.water,0);assert(p.writes<=101);
 tick(p,10);assert.equal(p.hp.currentValue,19);tick(p,220);assert.equal(p.hp.currentValue,1);
 callbacks.itemCompleteUse({source:p,itemStack:potion("water")});
 callbacks.itemCompleteUse({source:p,itemStack:potion("water")});assert.equal(p.water,30);
 callbacks.playerLeave({playerId:p.id});tick(p);assert.equal(p.water,30);
}
{
 const p=player(10);tick(p);const bread={typeId:"minecraft:bread",hasComponent:()=>true};
 callbacks.itemStartUse({source:p,itemStack:bread});p.sat.currentValue+=4;
 callbacks.itemCompleteUse({source:p,itemStack:bread});assert.equal(p.sat.currentValue,5.6);
 p.addTag("pvp:participant");tick(p,360);const stored=p.getDynamicProperty("apoc:water_v1");
 callbacks.itemCompleteUse({source:p,itemStack:{typeId:"ab_ve:popsi_cola"}});
 assert.equal(p.getDynamicProperty("apoc:water_v1"),stored);assert.equal(diet.playerBuffs.size,0);
 p.removeTag("pvp:participant");tick(p);assert.equal(p.water,10);
 p.mode="Creative";tick(p,120);assert.equal(p.water,10);
}
{
 const p=player(20);p.isInWater=true;p.isSwimming=true;
 tick(p,90,wild);assert(p.water<=20);assert.equal(p.effects.length,0);
 tick(p,2,wild,1);const before=p.water;tick(p,1,wild,1);assert.equal(p.water,before+5);
 tick(p,4,wild,1);assert(p.water<=before+5);tick(p,1,wild,1);assert(p.water>=before+9);
 assert.equal(p.effects.length,1);tick(p,100,wild,1);assert.equal(p.water,80);
 const snow={name:"多贝雪山",type:"outlaw"};
 assert.equal(tick(p,4,snow,1),50);
 const q=player(20);q.isInWater=q.isSwimming=true;assert.equal(tick(q,4,snow,1),46);
 const clean={type:"safe"};tick(q,100,clean,1);assert.equal(q.water,100);
 const r=player(40);r.isInWater=r.isSwimming=true;r.dimension.id="apoc_backrooms:liminal";
 tick(r,4,wild,1);assert(r.hasTag("apoc_water:uncanny"));r.dimension.id=OW;tick(r);assert(!r.hasTag("apoc_water:uncanny"));
 const a=player(50);a.isInWater=a.isSwimming=true;a.dimension.id="apoc_extract:city";tick(a,100,wild,1);assert.equal(a.water,60);
 assert(a.effects.some(([k])=>k==="weakness"));
 assert(waterProfile(OW,{type:"severe"},{x:306,z:3775}).salt);
}
const hot=player(100);hot.isSprinting=true;tick(hot,100,wild,0,72,true);assert.equal(hot.water,87);
console.log("Hydration: 45 min, HUD deltas, potion + food, PvP, swim checks, regional debuffs and damage floor passed.");
// Use the actual consumer to catch packet, PvP and region transitions across packs.
{
 const src=readFileSync(new URL("../../test_guns_2d_addon/test_guns_bp/scripts/feature/ui.js",import.meta.url),"utf8")
  .replace(/^import .*$/gm,"").replaceAll("export function ","function ");
 let reads=0,armor=0,packets=0;
 const hud=Function("hudApi","DamageHandler",src+";return tickVitals")({system},{estimateArmorPoints(){armor++;return 31}});
 const group=Array.from({length:32},()=>player(72));
 for(const p of group){
  const old=p.getTags;
  p.getTags=()=>{reads++;return old();};
  p.getComponent=k=>k==="minecraft:health"?{currentValue:49,effectiveMax:96}:{currentValue:20};
  p.onScreenDisplay={setActionBar(text){packets++;p.lines=text.split("\n");}};
 }
 for(let n=0;n<1200;n++){
  system.currentTick=n;
  for(const p of group){
   if(n%20===0)H.update(p,wild,50);
   hud(p,false,n);
  }
 }
 assert.equal(armor,0);assert(reads<=32*61);assert(packets<=32*60);
 const p=group[0];assert.equal(p.lines[1],"70/100");
 p.addTag("pvp:participant");H.pause(p);hud(p,false,1200);
 assert.equal(p.lines[1],"31");assert.equal(armor,1);
 p.removeTag("pvp:participant");H.update(p,wild,70);hud(p,false,1202);
 assert.equal(p.lines[1],"70/100");assert(p.lines[6].includes("高温"));
 console.log("32 players x 1200 ticks: "+packets+" status packets including PvP entry/exit; no PvE armor scans.");
}

for (const [typeId,gain] of Object.entries({"ab_ve:first_aid": 10, "ab_ve:antidote": 8, "ab_ve:painkiller": 3, "ab_ve:canned_beans": 8, "ab_ve:canned_spaghetti": 8, "ab_ve:canned_tuna": 5, "ab_ve:canned_chicken": 5, "ab_ve:canned_sardine": 4, "ab_ve:mre": 6, "ab_ve:tactical_sandwich": 3, "minecraft:apple": 6, "minecraft:golden_apple": 6, "minecraft:enchanted_golden_apple": 6, "minecraft:sweet_berries": 4, "minecraft:glow_berries": 4, "minecraft:carrot": 3, "minecraft:beetroot": 3, "minecraft:suspicious_stew": 15})) {
 const p=player(31);tick(p);
 const event={source:p,itemStack:{typeId}};
 callbacks.itemStartUse(event);assert.equal(p.water,31);
 callbacks.itemCompleteUse(event);callbacks.itemCompleteUse(event);assert.equal(p.water,31+gain,typeId);
 const full=player(99);tick(full);callbacks.itemCompleteUse({...event,source:full});assert.equal(full.water,100);
 const match=player(10);match.addTag("pvp:participant");callbacks.itemCompleteUse({...event,source:match});
 assert.equal(match.getDynamicProperty("apoc:water_v1"),10);
}
for(const typeId of ["ab_ve:adrenaline","ab_ve:splint","ab_ve:bandage","ab_ve:meat_jerky","ab_ve:chip_potato"])assert.equal(drinkValue({typeId}),0);
console.log("18 new food and medical hydration cases passed");
