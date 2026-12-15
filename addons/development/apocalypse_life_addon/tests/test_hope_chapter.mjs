import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=f=>readFileSync(new URL("../apocalypse_life_bp/scripts/"+f,import.meta.url),"utf8");
const dialogueData=JSON.parse(readFileSync(new URL("../../daily_world_events_addon/daily_events_bp/dialogue/hope_dialogues.json",import.meta.url),"utf8"))["minecraft:npc_dialogue"].scenes;
dialogueData.push(...JSON.parse(readFileSync(new URL("../../daily_world_events_addon/daily_events_bp/dialogue/hope_district_dialogues.json",import.meta.url),"utf8"))["minecraft:npc_dialogue"].scenes);
const scenes=new Map(dialogueData.map(a=>[a.scene_tag,a]));
assert.equal(scenes.size,55);
for(const row of dialogueData)for(const b of row.buttons)for(const cmd of b.commands){
 if(cmd.startsWith("/dialogue open"))assert(scenes.has(cmd.split(" ").at(-1)));
 else assert(cmd.startsWith("/execute as @initiator run scriptevent hope:talk "));
}
let receive;
const medicalCards=[];
const system={currentTick:200,runTimeout:fn=>queueMicrotask(fn),run:fn=>queueMicrotask(fn),sendScriptEvent(id,message){if(id==="sapi:reward_toast")medicalCards.push(JSON.parse(message));},afterEvents:{scriptEventReceive:{subscribe(fn,filter){if(filter.namespaces.includes('hope')){assert(filter.namespaces.includes('daily'));receive=fn;}}}}};
const handlers={};
const events=(...names)=>Object.fromEntries(names.map(k=>[k,{subscribe(fn){const was=handlers[k];handlers[k]=e=>{was?.(e);fn(e);};}}]));
const world={beforeEvents:events("playerInteractWithEntity","playerInteractWithBlock"),afterEvents:events("playerSpawn","playerLeave","entityHurt","entityDie","entityLoad")};
let selection=0;
const forms=[];
class ActionFormData {
 title(t){this.t=t;return this;}
 body(b){this.b=b;return this;}
 button(text){(this.labels??=[]).push(text);return this;}
 async show(){forms.push(this);return {selection,canceled:selection===-1};}
}
class ItemStack {
 constructor(typeId,amount=1){Object.assign(this,{typeId,amount,maxAmount:64});}
 getLore(){return [];}
 clone(){return Object.assign(new ItemStack(this.typeId,this.amount),this);}
 isStackableWith(i){return i.typeId===this.typeId&&i.nameTag===this.nameTag;}
}
const source=["Workshop","WestRoad","Development101","Records","FieldJournal","Journey","ChapterOne"].map(name=>read("story/"+name+".js").replace(/^import .*$/gm,"").replace(/^export /gm,"").replaceAll("nextWave",name+"Wave")).join("\n");
assert(!source.includes("runInterval") && !source.includes("getAllPlayers"));
const api=new Function("system","world","ActionFormData","ItemStack","EquipmentSlot",source+
 "\nconst BlockPermutation={resolve:(id,opts)=>({id,opts})};return {journal,trialMenu,isTrial,state,initChapter,tickChapter,recordHopeCraft,endHopePlay,freeHopePlay,plans,trade,residents};")(system,world,ActionFormData,ItemStack,{});
const {state,initChapter,tickChapter,recordHopeCraft,endHopePlay,freeHopePlay,plans,trade,residents}=api;
const roadMap=new Map(),history=new Map();
const lessonsFor=(p,message)=>receive({id:"hope:lesson",sourceEntity:p,message});
for(const key of ["2501,17,2022","2498,17,2017","2461,17,2015","2231,24,2021","2225,22,2028"]){
 roadMap.set(key,{isAir:true,typeId:"minecraft:air",setPermutation(perm){this.isAir=false;this.typeId=perm.id;}});
}
for(const [xyz,id] of [["2236,24,2022","air"],["2236,25,2022","air"],["2220,22,2028","air"],["2225,24,2026","iron_block"],["2227,22,2026","dark_oak_planks"],["2227,23,2026","hay_block"],["2227,23,2027","oak_wall_sign"],["2226,24,2026","wall_sign"]]){
 roadMap.set(xyz,{isAir:id==="air",typeId:"minecraft:"+id,setType(id){this.typeId=id;},setPermutation(perm){this.typeId=perm.id;this.face=perm.opts["daily:facing"];}});
}
let queries=0;
const live=[];
const dim={id:"minecraft:overworld",getBlock(loc){return roadMap.get([loc.x,loc.y,loc.z].join())??{isAir:true};},
 getEntities({type}){queries++;return live.filter(e=>e.isValid && e.typeId===type);},
 spawnEntity(typeId,location){
  const e={typeId,location,id:"e"+live.length,dimension:dim,isValid:true,tags:new Set(),
   addTag(k){this.tags.add(k);},hasTag(k){return this.tags.has(k);},remove(){this.isValid=false;}};
  live.push(e);return e;
 }};
function player(id){
 const slots=[],tags=new Set(),props=new Map();
 const bag={size:36,getItem(i){return slots[i]?.clone();},setItem(i,item){slots[i]=item;}};
 return {id,slots,bag,tags,props,isValid:true,dimension:dim,typeId:"minecraft:player",
  onScreenDisplay:{setTitle(t){this.last=t;}},
  runCommand(cmd){
   if(cmd.startsWith("scriptevent ")) {if(!history.has(id))history.set(id,[]);history.get(id).push(cmd);this.lastEvent=cmd;return {successCount:1};}
   assert(cmd.startsWith("dialogue open "));
   const row=scenes.get(cmd.split(" ").at(-1));assert(row,cmd);
   forms.push({b:row.text});
   const action=row.buttons[selection]?.commands?.[0];
   if(action?.startsWith("/dialogue open"))forms.push({b:scenes.get(action.split(" ").at(-1)).text});
   if(action?.startsWith("/execute"))queueMicrotask(()=>receive({id:"hope:talk",message:action.split(" ").at(-1),sourceEntity:this}));
   return {successCount:1};
  },
  location:{x:2423,y:17,z:2019},sendMessage(){},playSound(){},getDynamicProperty:k=>props.get(k),
  setDynamicProperty:(k,v)=>props.set(k,v),removeTag:k=>tags.delete(k),addTag:k=>tags.add(k),hasTag:k=>tags.has(k),getTags:()=>[...tags],
  getComponent:k=>k.endsWith("inventory")?{container:bag}:k.endsWith("equippable")?{getEquipment:()=>({typeId:bag.worn})}:undefined};
}
const flush=()=>new Promise(r=>setImmediate(r));
const a=player("a"),b=player("b"),visitor=player("guest");
function move(p,x,y,z){p.location={x,y,z};tickChapter([p]);}
async function talk(p,key,choice=0){
 const [,x,y,z]=residents[key];
 move(p,x,y,z);
 const target=live.find(e=>e.typeId===(key==="archive"?"daily:lore_npc_101":"daily:hope_"+key));
 assert(target,key);selection=choice;
 const e={target,player:p};handlers.playerInteractWithEntity(e);assert(e.cancel);
 await flush();
}
async function click(p,x,y,z,choice=0){
 move(p,x,y,z);selection=choice;
 const e={player:p,block:{location:{x,y,z},typeId:dim.getBlock({x,y,z}).typeId}};handlers.playerInteractWithBlock(e);
 assert(e.cancel);await flush();
}
initChapter();
tickChapter([a,b]);const first=queries;
for(let i=0;i<100;i++)tickChapter([a,b]);
assert.equal(queries,first);
assert.equal(state(a).step,0);
await talk(a,"lin",-1);await talk(a,"lin",1);
assert.equal(state(a).step,0);
await talk(visitor,"jie");
assert(forms.at(-1).b.includes("一枚币"));assert.equal(state(visitor).step,0);
await talk(a,"lin");assert.equal(state(a).step,1);assert.equal(a.slots.length,3);
await talk(a,"lin");assert.equal(a.slots.length,3);
const arrival=p=>receive({id:"hope:arrival",message:"valley",sourceEntity:p});
arrival(b);assert(!state(b).accepted);
b.addTag("hope_valley_clear");b.addTag("daily_in_dungeon");arrival(b);assert(!state(b).accepted);
b.removeTag("daily_in_dungeon");arrival(b);
assert.equal(state(b).accepted,true);assert.equal(state(b).step,0);
assert.match(b.onScreenDisplay.last,/第一章[\s\S]*林岚[\s\S]*2430/);
b.onScreenDisplay.last="";handlers.playerSpawn({player:b});assert.match(b.onScreenDisplay.last,/林岚/);
arrival(b);assert.equal(state(b).step,0);
await talk(b,"lin");assert.equal(b.slots.length,0);assert.equal(state(b).step,1);
arrival(b);assert.equal(state(b).step,1);
const reconnect=player("reconnect");reconnect.addTag("hope_valley_clear");
handlers.playerSpawn({player:reconnect});assert.equal(state(reconnect).accepted,true);
await click(a,2529,18,2005);assert(a.hasTag("hope_scoreboard"));assert(!b.hasTag("hope_scoreboard"));
for(const p of [a,b]){
 const before=medicalCards.length,capacity=p.bag.size;
 p.bag.size=0;await talk(p,"su");assert.equal(medicalCards.length,before);assert.equal(state(p).step,1);
 p.bag.size=capacity;await talk(p,"su");assert(p.hasTag("hope_shop_intro"));
 assert.deepEqual(medicalCards.at(-1),[p.id,[["item",2,"ab_ve:bottle_water"],["item",2,"ab_ve:bandage"],["item",1,"ab_ve:canned_beef_stew"]]]);
 receive({sourceEntity:p,id:"hope:talk",message:"step1"});
 assert.equal(medicalCards.length,before+1);
 await talk(p,"man");assert.equal(state(p).step,2);
 receive({sourceEntity:p,id:"hope:purchase",message:"cancel"});assert(!p.hasTag("hope_shopped"));
 const sale={sourceEntity:p,id:p===a?"daily:vending_buy":"hope:purchase",message:p===a?"":"paid"};
 if(p===a){
  let coins=50,delivered=false,events=0;
  const score={getScore:()=>coins,setScore:(_,n)=>{coins=n;}};
  const machine=new Function("world","participant","ActionFormData",read("vending/VendingMachine.js").replace(/^import .*$/gm,"").replace(/^export /gm,"")+"\nreturn VendingMachine;")({scoreboard:{getObjective:()=>score}},()=>false,ActionFormData);
  machine.showFormSafe=(_,form,choose)=>choose({selection:0});
  const buy=()=>machine.openPurchaseConfirm(p,{name:"水",price:18,count:1,typeId:"ab_ve:bottle_water"});
  const run=p.runCommand;
  p.scoreboardIdentity=p.id;
  p.runCommand=cmd=>{
   if(cmd.startsWith("give "))return {successCount:Number(delivered)};
   if(cmd.startsWith("playsound "))throw Error("sound unavailable");
   if(cmd==="scriptevent daily:vending_buy"){events++;receive({...sale,id:cmd.split(" ")[1]});}
   return run.call(p,cmd);
  };
  buy();assert.equal(coins,50);assert.equal(events,0);assert(!p.hasTag("hope_shopped"));
  delivered=true;const balance=coins;buy();assert.equal(coins,balance-18);assert.equal(events,1);
  assert(p.hasTag("hope_shopped"));p.runCommand=run;
 }else receive(sale);
 receive(sale);assert(p.hasTag("hope_shopped"));assert(!p.hasTag("hope_shop_intro"));
 if(p===a)assert(!b.hasTag("hope_shopped"));
 await talk(p,"man");await talk(p,"jie");assert.equal(state(p).step,4);
 const cabinet={isValid:true,getDynamicProperty:()=>true};
 endHopePlay(p,{...cabinet,getDynamicProperty:()=>false});assert.equal(state(p).step,4);
 assert(freeHopePlay(p,cabinet));endHopePlay(p,cabinet);assert(!freeHopePlay(p,cabinet));
 assert.equal(state(p).step,46);
 const ticket=p.slots.findIndex(x=>x?.typeId==="vol_arcade:core_ticket");
 assert.equal(p.slots[ticket].amount,20);
 lessonsFor(p,"redeem");assert.equal(state(p).step,46);
 p.slots[ticket]=undefined;lessonsFor(p,"deposit");assert.equal(state(p).step,47);
 lessonsFor(p,"deposit");assert.equal(state(p).step,47);
 lessonsFor(p,"redeem");assert.equal(state(p).step,48);
 assert(!freeHopePlay(p,cabinet));
 const claw={...cabinet,typeId:"vol_arcade:claw_main"};assert(freeHopePlay(p,claw));
 assert.equal(endHopePlay(p,claw),true);assert(!freeHopePlay(p,claw));assert(!endHopePlay(p,claw));
 assert.equal(state(p).step,15);await click(p,2530,18,2005);await click(p,2527,18,2016);await talk(p,"jie");assert.equal(state(p).step,5);
}
for(const p of [a,b]){
 await talk(p,"chen");assert.equal(state(p).step,49);
 await click(p,2502,17,2020);assert.equal(state(p).step,49);
 for(const xyz of [[2498,17,2017],[2498,17,2017],[2461,17,2015],[2501,17,2022]])await click(p,...xyz);
 assert.equal(p.slots.find(x=>x?.typeId==="minecraft:copper_block").amount,6);
 for(const i of [2,1])await click(p,2502,17,2020,i);
 assert.deepEqual(state(p).parts,["test_gun:part_stock","test_gun:part_mechanical"]);
 lessonsFor(p,"recycle 499");await click(p,2502,17,2020);assert.equal(state(p).step,49);
 lessonsFor(p,"recycle 29");await click(p,2502,17,2020);assert.equal(state(p).step,6);
}
const pack=async p=>{
 assert.equal(state(p).step,50);
 await click(p,2502,17,2020);
 assert(state(p).packed);assert(!state(p).stored);
 await click(p,2502,17,2020);
 assert(state(p).stored);
 await click(p,2502,17,2020);
 assert.equal(state(p).step,16);
 assert(p.slots.some(x=>x?.typeId==="test_gun:armor_vest_light"));
};
for(const [id,qty] of plans[0].cost)assert.equal(a.slots.find(it=>it?.typeId===id).amount,qty);
receive({id:"hope:talk",message:"kit",sourceEntity:a});
assert.equal(a.slots.find(it=>it?.typeId==="minecraft:iron_ingot").amount,3);
assert(a.onScreenDisplay.last.includes("制作一件白色武器"));
await click(a,2502,17,2020,4);assert.equal(state(a).step,6);
await click(a,2502,17,2020,1);await pack(a);
// Existing first-chapter save at the west gate, before the purchase was recorded.
const returning=player("returning");
returning.props.set("hope:chapter_one",JSON.stringify(state(a)));
handlers.playerSpawn({player:returning});
assert.match(returning.onScreenDisplay.last,/必做.*贩卖机/);
await talk(returning,"archive");assert.equal(state(returning).step,16);
receive({sourceEntity:returning,id:"daily:vending_buy",message:""});
await talk(returning,"archive");assert.equal(state(returning).step,7);
await talk(a,"archive");assert.equal(state(a).step,7);assert(a.slots.some(i=>i?.typeId==="test_gun:echo_single"));
recordHopeCraft(b,plans[3].id);await pack(b);await talk(b,"archive");assert.equal(state(b).step,7);
for(const p of [a,b]){await talk(p,"chief");await talk(p,"guard");assert.equal(state(p).step,9);}
tickChapter([a,b]);const targets=live.filter(e=>e.typeId==="apoc:infected_basic");
assert.equal(targets.length,3);
const kill=(e,p)=>{handlers.entityDie({deadEntity:e,damageSource:{damagingEntity:p}});e.remove();};
kill(targets[0]);assert.equal(state(a).kills,0);
handlers.entityHurt({hurtEntity:targets[1],damageSource:{damagingEntity:b}});
kill(targets[1],a);kill(targets[2],a);
assert.equal(state(a).kills,2);assert(a.onScreenDisplay.last.includes("2/5"));assert.equal(state(b).kills,1);
system.currentTick+=150;tickChapter([a,b]);
const replacements=live.filter(e=>e.isValid && e.typeId==="apoc:infected_basic");
assert.equal(replacements.length,3);for(const e of replacements)kill(e,a);
assert.equal(state(a).step,51);await click(a,2231,24,2021);await click(a,2225,22,2028);assert.equal(state(a).step,10);
assert.equal(state(b).step,9);
assert.equal(roadMap.get("2227,23,2026").face,2);assert.equal(roadMap.get("2226,24,2026").face,3);
await click(a,2227,23,2026);await talk(a,"guard");await click(a,2226,24,2026);await click(a,2236,25,2022,0);assert.equal(state(a).step,19);
await click(a,2236,25,2022,1);await click(a,2220,22,2028);await talk(a,"su");await talk(a,"lin");await talk(a,"man");assert.equal(state(a).ending,"truth");
assert.equal(state(a).step,14);assert(!a.hasTag("hope_pvp_intro"));assert.match(a.onScreenDisplay.last,/接驳报告/);
assert.equal(history.get(a.id).filter(t=>t.endsWith("sound|task")).length,3);
assert.equal(history.get(a.id).filter(t=>t.endsWith("first|chapter1")).length,1);
const snapshot=JSON.stringify(a.slots);await talk(a,"lin");assert.equal(snapshot,JSON.stringify(a.slots));
for(const key of ["forest","swamp","archive"]){const [,x,y,z]=residents[key];move(visitor,x,y,z);}
assert.equal(live.filter(e=>e.typeId.startsWith("daily:lore_npc_")).length,3);
for(const q of plans){
 const p=player("x");assert(trade(p,[],q.cost,()=>{}));
 assert(trade(p,q.cost,[[q.id,1],...q.supply],()=>{}));assert(p.slots.some(i=>i?.typeId===q.id));
}
const full=player("full");full.bag.size=1;full.slots.push(new ItemStack("minecraft:stone",64));
assert.equal(trade(full,[],plans[1].cost,()=>assert.fail()),false);
assert.equal(full.slots[0].amount,64);
assert.throws(()=>trade(full,[["minecraft:stone",64]],[["minecraft:stick",1]],()=>{throw Error("rollback");}));
assert.equal(full.slots[0].typeId,"minecraft:stone");
console.log("Chapter 1 OK: ticket deposit, redemption, crafting, road caches, lore sites, idle visitor, two participants, four recipes, rollback and duplicate prevention.");

// Run the actual public installer with the six shipping recipe definitions.
const arcade=read("arcade/ArcadeSystem.js").replaceAll("\r","");
const fragments=[arcade.slice(arcade.indexOf("function cardinalToYaw"),arcade.indexOf("// 排行榜已移除")),
 arcade.slice(arcade.indexOf("function registerRecipe"),arcade.indexOf("function machineCabinetTypes")),
 arcade.slice(arcade.indexOf("const townMachines=new Map()")).replace("export ","")];
for(const game of ["dino","bonk","balldrop","memory","dance","claw"]){
 const start=arcade.indexOf('registerRecipe({\n    cartridge: "vol_arcade:cartridge_'+game+'"');
 assert(start>0);
 fragments.push(arcade.slice(start,arcade.indexOf("\n  });",start)+6));
}
const anchors=[],machines=[],blocks=new Map();
let memoryReady=0;
const arcadeDim={
 getBlock({x,y,z}){
  const k=[x,y,z].join(",");
  if(!blocks.has(k))blocks.set(k,{isAir:true,setType(id){this.isAir=id==="minecraft:air";this.typeId=id;}});
  return blocks.get(k);
 },
 getPlayers(){return [];},
 getEntities({type}){return machines.filter(m=>m.typeId===type);},
 spawnEntity(typeId,location,options){
  const props=new Map();
  const m={typeId,location,options,isValid:true,setRotation(r){this.rot=r;},getRotation(){return this.rot;},setDynamicProperty:(k,v)=>props.set(k,v),getDynamicProperty:k=>props.get(k)};
  machines.push(m);return m;
 }
};
const install=new Function("registerBuiltMachine","onMemoryBuilt","system6","placeCellInDim","offsetFacing",
 'const recipes=new Map(),SCREEN2="screen",PAD2="pad",CLAW_COPPER="copper",CLAW_GLASS="glass",stockClawField=()=>{},destroyClawField=()=>{},onMemoryDestroy=()=>{};\n'+fragments.join("\n")+"\nreturn ensureHopeArcade;")(
 (cab,id,cells)=>{assert(id.endsWith("_admin"));anchors.push(...cells);},()=>memoryReady++,system,(d,c,id)=>{d.getBlock(c).setType(id);return true;},()=>0);
const conflict=arcadeDim.getBlock({x:2533,y:19,z:2011});
conflict.setType("minecraft:stone");install(arcadeDim);assert.equal(machines.length,5);
assert.equal(conflict.typeId,"minecraft:stone");conflict.setType("minecraft:air");
install(arcadeDim);install(arcadeDim);assert.equal(machines.length,6);assert.equal(memoryReady,1);
assert.equal(anchors.length,31);
for(const m of machines){
 assert(m.getDynamicProperty("vol_arcade:hope101"));
 const expected=m.location.x===2533.5?90:-180;assert.equal(m.options.initialRotation,expected);m.rot={x:0,y:0};install(arcadeDim);assert.equal(m.rot.y,expected);
}
console.log("Arcade install OK: six protected machines, 31 anchors, no blocked-cell overwrite or repeat spawn.");

const op=player("op");op.getRotation=()=>({x:0,y:0});op.teleport=loc=>{op.location=loc;};
world.getDimension=()=>dim;system.runTimeout=fn=>queueMicrotask(fn);
const home=op.location;
await api.trialMenu(op,"9");assert.equal(op.location,home);
op.addTag("admin");await talk(op,"lin");const normal=JSON.stringify([...op.props]);
const inventory=JSON.stringify(op.slots);
for(let i=0;i<=60;i++){
 await api.trialMenu(op,String(i));assert.equal(state(op).step,i===54?55:i);assert(api.isTrial(op));
}
await api.trialMenu(op,"6");await click(op,2502,17,2020,0);assert.equal(state(op).step,50);
await api.trialMenu(op,"13");await talk(op,"lin");await talk(op,"man",1);assert.equal(state(op).ending,"wait");assert.equal(state(op).step,14);
assert.equal(JSON.stringify([...op.props]),normal);assert.equal(JSON.stringify(op.slots),inventory);
await api.trialMenu(op,"exit");assert.equal(state(op).step,1);
assert(!api.isTrial(op));await api.trialMenu(op,"7");
handlers.playerLeave({playerId:"op"});assert.equal(state(op).step,1);
await api.trialMenu(op,"4");op.tags.delete("admin");assert.equal(state(op).step,1);
op.addTag("admin");await api.trialMenu(op,"5");await talk(op,"chen");
assert.equal(op.slots.find(it=>it?.typeId==="minecraft:iron_ingot").amount,3);
await api.trialMenu(op,"5");await talk(op,"chen");
assert.equal(op.slots.find(it=>it?.typeId==="minecraft:iron_ingot").amount,3);
console.log("Admin OK: all trial destinations, normal-save isolation, inventory, leave, revocation and denial.");

for (const [x,y,z] of [[2378,30,1268],[2343,30,1277],[2347,30,1277],[2350,30,1277],[2342,30,1259],[2342,30,1261],[2347,30,1262],[2363,31,1267],[2358,30,1275],[2365,30,1239],[2367,30,1239]]){
 roadMap.set([x,y-1,z].join(),{isAir:false,typeId:"minecraft:planks"});
 roadMap.set([x,y,z].join(),{isAir:true,setPermutation(perm){this.typeId=perm.id;this.isAir=false;}});
}
roadMap.set("2347,29,1258",{isAir:false,typeId:"minecraft:anvil"});
roadMap.set("2347,29,1259",{isAir:false,typeId:"minecraft:crafting_table"});
assert.equal(state(a).step,23);assert(!a.hasTag("hope_pvp_done"));await talk(a,"zhou");assert.equal(state(a).step,24);
await click(a,2378,30,1268);assert.equal(state(a).step,25);
for(const x of [2350,2343,2350,2347])await click(a,x,30,1277);
assert.equal(state(a).step,39);
const supplies=(items)=>{for(const [id,n] of Object.entries(items)){
 const slot=Array.from({length:36},(_,i)=>i).find(i=>!a.slots[i]);assert.notEqual(slot,undefined);
 a.slots[slot]=new ItemStack(id,n);
}};
const field=(area,event,n)=>{for(let i=0;i<n;i++)receive({sourceEntity:a,id:"hope:field",message:area+" "+event});};
const readRecord=async (area,section)=>{
 const file=JSON.parse(a.props.get("hope:journal_v1"));assert(file.pages.includes(section));
 file.read=[...(file.read??[]),section];a.props.set("hope:journal_v1",JSON.stringify(file));
};
const board=async (area,choice=0)=>{
 const [,x,y,z]=residents[area];move(a,x,y,z);selection=choice;
 await api.journal.board(a,area);await flush();
};
await talk(a,"zhou");assert.equal(state(a).step,39);
// Native dialogue alone must settle the four stacks, even when another form cannot open.
const settler=player("rebuild");
settler.props.set("hope:chapter_one",JSON.stringify({step:39,kills:3}));
const notes=[];settler.sendMessage=text=>notes.push(text);
for(const [i,id] of ["minecraft:oak_log","minecraft:cobblestone","minecraft:iron_ingot","test_gun:part_mechanical"].entries()){
 settler.slots[20+i]=new ItemStack(id,64);
}
const left=()=>settler.slots.slice(20,24).map(it=>it.amount);
const beforeForms=forms.length;
await talk(settler,"zhou",1);
assert.deepEqual(left(),[64,64,64,64]);assert.equal(state(settler).step,39);
settler.slots[23].amount=2;
await talk(settler,"zhou");
assert.equal(state(settler).step,39);assert.deepEqual(left(),[64,64,64,2]);
assert.match(notes.at(-1),/机械零件.*还差 1/);
settler.slots[23].amount=64;
await talk(settler,"zhou");
assert.equal(forms.length,beforeForms+3);
assert.equal(state(settler).step,40);assert.deepEqual(left(),[32,40,56,61]);
receive({id:"hope:talk",message:"handover",sourceEntity:settler});
assert.deepEqual(left(),[32,40,56,61]);
assert.match(settler.onScreenDisplay.last,/秋日森林/);

supplies({"minecraft:oak_log":22,"minecraft:birch_log":10,"minecraft:cobblestone":24,"minecraft:iron_ingot":10,"test_gun:part_mechanical":3});
await talk(a,"zhou");assert.equal(state(a).step,40);
// Exercise the native dialogue route, including a temporarily busy client.
const loreScenes=JSON.parse(readFileSync(new URL("../../daily_world_events_addon/daily_events_bp/dialogue/lore_dialogues.json",import.meta.url),"utf8"))["minecraft:npc_dialogue"].scenes;
const requestField=async area=>{
 const scene=loreScenes.find(s=>s.scene_tag==="lore_"+area+"_main");
 const command=scene.buttons.find(b=>b.name==="主线与区域委托").commands[0];
 const [,id,message]=command.match(/^\/execute as @initiator run scriptevent (hope:board) (\w+)$/);
 receive({sourceEntity:a,id,message});await flush();
};
const toResident=area=>{const [,x,y,z]=residents[area];move(a,x,y,z);};
await requestField("forest");assert.equal(state(a).step,40);
const savedShow=ActionFormData.prototype.show;
let attempts=0;
ActionFormData.prototype.show=async()=>{attempts++;return {canceled:true,cancelationReason:"UserBusy"};};
toResident("swamp");await requestField("swamp");assert.equal(state(a).step,40);assert.equal(attempts,5);
ActionFormData.prototype.show=async function(){attempts++;if(attempts<8)return {canceled:true,cancelationReason:"UserBusy"};forms.push(this);return {canceled:true,cancelationReason:"UserClosed"};};
toResident("forest");await requestField("forest");assert.equal(state(a).step,41);assert.equal(attempts,8);
assert.match(forms.at(-1).t,/清理林道/);
assert.match(forms.at(-1).b,/击败感染者  0\/8.*打开物资箱  0\/3/);
assert.match(forms.at(-1).b,/第一个物资箱.*运输队日记/);
assert.doesNotMatch(forms.at(-1).b,/原木|尼龙|碎布|交付/);
assert.match(a.onScreenDisplay.last,/林道/);
await requestField("forest");assert.equal(attempts,9);assert.equal(state(a).step,41);
ActionFormData.prototype.show=savedShow;
field("forest","kill",8);field("forest","box",2);
assert.equal(state(a).step,41);
field("forest","box",1);
assert.equal(state(a).step,41);
assert.match(a.onScreenDisplay.last,/运输队日记/);
selection=0;api.journal.hub(a);await flush();
assert.equal(state(a).step,26);
assert(JSON.parse(a.props.get("hope:journal_v1")).read.includes(11));
for(const z of [1259,1259,1261])await click(a,2342,30,z);
assert.equal(state(a).step,27);
supplies({"minecraft:copper_ingot":1,"minecraft:redstone":1});
await click(a,2347,29,1259);assert.equal(state(a).step,42);
await click(a,2347,29,1258);assert.equal(state(a).step,28);
await click(a,2347,30,1262);assert.equal(state(a).step,29);
tickChapter([a,a]);
const band=live.filter(e=>e.isValid&&e.hasTag("hope_site_enemy"));
assert.equal(band.length,3);
for(const e of band)kill(e,a);
assert.equal(state(a).step,30);
await talk(a,"xu");assert.equal(state(a).step,45);
assert(!a.hasTag("hope_pvp_intro")&&!a.hasTag("hope_harbor_intro"));
for(let n=0;n<a.slots.length;n++)if(["ab_ve:bandage","minecraft:white_wool"].includes(a.slots[n]?.typeId))a.slots[n]=undefined;
await talk(a,"xu");assert.equal(state(a).step,45);
// Existing inventory is enough without a crafting event.
supplies({"ab_ve:bandage":4});
await talk(a,"xu");assert.equal(state(a).step,31);
assert.equal(a.slots.filter(x=>x?.typeId==="ab_ve:bandage").reduce((n,x)=>n+x.amount,0),1);
await click(a,2363,31,1267,1);assert(!state(a).firstAid);
await click(a,2363,31,1267);await click(a,2363,31,1267);assert.equal(state(a).step,32);
await click(a,2358,30,1275,2);assert.equal(state(a).step,33);
await click(a,2365,30,1239);assert.equal(state(a).step,34);
assert(a.hasTag("hope_harbor_intro"));await click(a,2365,30,1239,1);assert.equal(a.lastEvent,"scriptevent sapi:harbor_team");
function signal(message){receive({id:"hope:district",sourceEntity:a,message});}
signal("cleared");assert.equal(state(a).step,34);a.addTag("hope_harbor_clear");signal("cleared");
assert.equal(state(a).step,35);
await talk(a,"xu");await talk(a,"zhou");assert.equal(state(a).step,37);
const cash=new Map(),tickets=new Map();
let reject=false;
world.scoreboard={getObjective:k=>{
 const m=k==="money"?cash:tickets;
 return {getScore:p=>m.get(p.id),setScore(p,n){if(reject&&k==="arcade_tickets")throw Error("simulated offline tickets");m.set(p.id,n);}};
}};
const choose=(p,i)=>click(p,2367,30,1239,i);
const backup=a.slots.slice();
a.slots.splice(0,36,...Array.from({length:36},()=>new ItemStack("minecraft:stone",64)));
await choose(a,1);assert.equal(state(a).step,37);assert(!a.hasTag("hope_ch2_paid"));assert(!cash.has(a.id));
a.slots.splice(0,36,...backup);
reject=true;await choose(a,1);reject=false;assert.equal(state(a).step,37);
assert(!a.hasTag("hope_ch2_paid"));assert.equal(cash.get(a.id),0);
assert(!a.slots.some(it=>it?.typeId==="test_gun:armor_bdu_woodland_bottom"));
await choose(a,1);assert.equal(state(a).step,38);assert(a.hasTag("hope_ch2_paid"));
assert.equal(cash.get(a.id),1500);assert.equal(tickets.get(a.id),20);
assert(a.slots.some(it=>it?.typeId==="test_gun:armor_bdu_woodland_bottom"));
assert(a.slots.some(it=>it?.nameTag?.includes("灰港接驳回执")));
await choose(a,0);assert.equal(cash.get(a.id),1500);
await api.trialMenu(op,"37");await choose(op,2);assert.equal(state(op).step,38);
assert(op.hasTag("hope_ch2_trial_paid"));assert(!op.hasTag("hope_ch2_paid"));
assert(op.slots.some(it=>it?.typeId==="test_gun:armor_gasmask"));
await api.trialMenu(op,"37");await choose(op,0);assert.equal(state(op).step,38);
assert.equal(cash.get(op.id),1500);assert.equal(tickets.get(op.id),20);
await api.trialMenu(op,"exit");assert.equal(state(op).step,1);
assert(!a.hasTag("hope_harbor_intro")&&!a.hasTag("hope_pvp_intro"));
await talk(a,"chen");assert.equal(state(a).step,52);
await click(a,2502,17,2020,0);assert.equal(state(a).step,52);
await click(a,2502,17,2020,1);assert.equal(state(a).step,43);
assert(a.slots.some(x=>x?.typeId==="test_gun:ak47"));
toResident("swamp");const formsBeforeSwamp=forms.length;
await requestField("swamp");assert.equal(state(a).step,44);assert.equal(forms.length,formsBeforeSwamp);
assert.match(a.onScreenDisplay.last,/黑沼/);
field("swamp","kill",10);field("swamp","box",2);
await readRecord("swamp",17);await board("swamp");assert.equal(state(a).step,53);

assert.match(a.onScreenDisplay.last,/101开发区/);
await talk(a,"xu");assert.equal(state(a).step,55);
assert.match(a.onScreenDisplay.last,/快乐101/);
await talk(a,"lin");assert.equal(state(a).step,56);assert(a.hasTag("hope_l04_intro"));
lessonsFor(a,"return");assert.equal(state(a).step,56);
a.addTag("sapi_manor_raider");
assert.match(a.onScreenDisplay.last,/指南针 → 战斗玩法 → 动荡之城/);
lessonsFor(a,"entry");assert.match(a.onScreenDisplay.last,/用枪射击门板/);
lessonsFor(a,"wall");assert.match(a.onScreenDisplay.last,/用枪射击哨所补给箱/);
lessonsFor(a,"file");assert.match(a.onScreenDisplay.last,/携转运单撤离/);
assert(state(a).foundFile);lessonsFor(a,"aborted");assert(!state(a).foundFile);
a.removeTag("sapi_manor_raider");a.addTag("hope_l04_done");
handlers.playerSpawn({player:a});assert.equal(state(a).step,57);
assert(!a.hasTag("hope_l04_intro"));await talk(a,"lin",0);assert.equal(state(a).step,57);
await talk(a,"lin",1);assert.equal(state(a).step,58);
assert(a.hasTag("hope_ch3_arena")&&a.hasTag("hope_pvp_intro"));
assert.match(a.onScreenDisplay.last,/战斗玩法 → 废土争夺战/);
assert(forms.some(form=>form?.t?.includes("林岚 · 封锁街区")&&form.b.includes("300 分")));
selection=-1;
for(const tab of [0,1,2,3]){
 await api.journal.book(a,tab);
 const form=forms.at(-1);
 assert.equal(form.t,"§6幸存者手记");assert.equal(form.labels.length,9);
 assert(!form.b.includes("undefined"));
 if(!tab)assert(form.labels.includes("占点规则与教学"));
}
selection=0;
lessonsFor(a,"pvp");assert.equal(state(a).step,58);
a.addTag("hope_pvp_done");lessonsFor(a,"pvp");assert.equal(state(a).step,59);
assert(!a.hasTag("hope_ch3_arena"));await talk(a,"xu");assert.equal(state(a).step,60);
assert.equal(history.get(a.id).filter(t=>t.endsWith("first|chapter3")).length,1);
const file=()=>JSON.parse(a.props.get("hope:journal_v1"));
field("forest","kill",4);field("swamp","box",1);
await board("forest",1);await board("forest",1);assert.equal(file().claimed.length,1);
await board("forest",2);await board("swamp",1);await board("swamp",2);
assert.equal(file().claimed.length,3);assert.equal(a.slots.find(it=>it?.typeId==="vol_arcade:core_ticket").amount,9);
const yesterday=file();yesterday.day--;a.props.set("hope:journal_v1",JSON.stringify(yesterday));
field("forest","kill",1);assert.equal(file().today.forestkill,1);assert.equal(file().claimed.length,0);
for(const id of ["outpost_defense","abandoned_clinic","convoy_escort","storm_rescue","fogbound_hospital","redhorn_industrial","drowned_pumpstation","siren_blackout"])field("archive",id,2);
assert.equal(new Set(file().pages).size,30);
assert.equal(state(b).step,9);
assert.deepEqual(a.getTags().filter(t=>t.startsWith("hope_book_")),["hope_book_3_9_9"]);
selection=-1;
await api.journal.book(a,3);
assert.match(forms.at(-1).b,/30\/30/);
await api.journal.book(b,2);
assert(!forms.at(-1).b.includes("灰港"));
assert.equal(forms.at(-1).labels.filter(t=>t.includes("未解锁")).length,2);
receive({sourceEntity:a,id:"hope:book",message:"open"});await flush();
assert.equal(forms.at(-1).t,"§6幸存者手记");
assert(forms.at(-1).b.includes("已完成全部主线"));
console.log("Chapters 2 and 3 OK: 2 new residents, rooms and stores in arbitrary order, repairs, encounter, rescue, signal, gate, handoff and reward.");
