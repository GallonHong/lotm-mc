import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {VALLEY_STAGES,VALLEY_ID} from "../daily_events_bp/scripts/dungeons/valleyStory.js";
import {CHANNELS} from "../../sapi_server_addon/sapi_server_bp/scripts/modules/pvp/radio.js";
import {PVP_CONFIG,advanceFronts,onPoint} from "../../sapi_server_addon/sapi_server_bp/scripts/modules/pvp/rules.js";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const script=read("../daily_events_bp/scripts/dungeons/valleySchool.js").replace(/^import .*$/gm,"").replaceAll("export ","");
let calls=[],selection=0,targets=[],spawns=0,view=0,shots=0;
const system={currentTick:0,runTimeout(fn,n){calls.push([this.currentTick+n,fn]);}};
const run=n=>{while(n--){system.currentTick++;const due=calls.filter(x=>x[0]===system.currentTick);calls=calls.filter(x=>x[0]>system.currentTick);for(const [,fn] of due)fn();}};
class ItemStack{constructor(id){this.typeId=id;}setLore(v){this.lines=v;}getLore(){return this.lines;}}
class Form{
 title(v){assert.equal(v,"战术无线电");return this;}
 body(){return this;}button(){return this;}
 async show(){return {selection};}
}
const {schoolTick,schoolRadio,clearSchool,removeSchoolRadio,orders,schoolArmorDeath,inside,pointRadius}=Function("system","ItemStack","ActionFormData","VALLEY_ID","VALLEY_STAGES",script+";return {schoolTick,schoolRadio,clearSchool,removeSchoolRadio,orders,schoolArmorDeath,inside,pointRadius}")(system,ItemStack,Form,VALLEY_ID,VALLEY_STAGES);
assert.deepEqual(orders,CHANNELS.map(v=>v[1]));
const a={x:60.5,y:1,z:43.5},slots=[{typeId:"personal"}],tags=new Set(["daily_in_dungeon","daily_valley_reserve"]),vehicles=[];
const bag={size:36,getItem:n=>slots[n],setItem:(n,x)=>slots[n]=x};
const actor=(location={...a})=>({location,isValid:true,teleport(at){this.location=at;},setProperty(k,v){this[k]=v;},addTag(){},remove(){this.isValid=false;}});
const dim={id:"minecraft:overworld",spawnParticle(){},spawnEntity(id,loc){const x=actor(loc);x.typeId=id;x.id="vehicle"+vehicles.length;vehicles.push(x);return x;}};
const p={id:"solo",location:{...a},isValid:true,dimension:dim,addTag:k=>tags.add(k),removeTag:k=>tags.delete(k),hasTag:k=>tags.has(k),getComponent:()=>({container:bag}),runCommand(){},camera:{setCamera(){view++;},clear(){view=0;}},playSound(k){if(k==="ab_ve.btr4e.cannon")shots++;}};
const father=actor(),i={state:"active",templateId:VALLEY_ID,ownerId:p.id,slot:{origin:{x:0,y:0,z:0},dimension:dim.id},guide:{actor:actor(),extras:[father]}};
const start=op=>{i.stageIndex=VALLEY_STAGES.findIndex(s=>s.operation===op);i.stageData={};};
const manager={spawnStageGroups(){spawns++;return 3;},enemies(){return targets;}};
const tick=()=>schoolTick(i,VALLEY_STAGES[i.stageIndex],p,manager);
const order=async n=>{run(10);selection=n;await schoolRadio(i,p);};
start("capture");tick();assert.equal(slots[1].typeId,"sapi:pvp_radio");
await order(0);assert(!i.stageData.started);
await order(7);await order(0);tick();
assert.equal(spawns,1);
assert.equal(pointRadius,PVP_CONFIG.captureRadius);
for(const dx of [0,4,4.01,5])for(const dy of [-2.01,-2,0,2,2.01]){
 const pos={...a,x:a.x+dx,y:a.y+dy};
 assert.equal(inside(pos,a),onPoint(pos,a));
}
const guide=i.guide.actor;
for(const count of [1,2]){
 i.guide.actor=count===1?null:guide;
 let match={points:[{seconds:90,units:0,owner:null}],score:{red:0,blue:0},remaining:600};
 for(let sec=1;sec<=12;sec++){
  const result=advanceFronts(match,[{red:count,blue:0}]);
  match.points=result.points;
  run(10);assert(!tick());
  run(10);const done=tick();
  assert.equal(done,match.points[0].owner==="red");
  assert.equal(Math.floor(i.stageData.progress*100/240),match.points[0].progress);
  if(sec===1){
   const before=i.stageData.progress;
   targets=[actor()];run(10);tick();assert.equal(i.stageData.progress,before);targets=[];
  }
  if(done){assert.equal(sec,count===1?6:4);break;}
 }
 if(count===1){
  p.location.x+=PVP_CONFIG.captureRadius+1;run(10);tick();assert.equal(i.stageData.progress,0);
  p.location={...a};
 }
}
clearSchool(i,p);
start("hold");tick();assert.equal(father["daily:injured"],false);
await order(1);tick();assert.equal(vehicles.length,2);assert(view>0);
for(let n=0;n<56;n++){run(10);tick();}
assert.equal(view,0);assert.equal(shots,3);assert.equal(spawns,2);assert(i.stageData.secured);assert(i.stageData.cover);
await order(6);tick();run(50);assert(tick());clearSchool(i,p);
assert(vehicles.every(e=>!e.isValid));assert(!tags.has("daily_valley_camera"));
start("hold");tick();await order(1);tick();clearSchool(i,p);run(300);assert.equal(view,0);assert.equal(shots,3);
const hold=VALLEY_STAGES.find(s=>s.operation==="hold");
assert.equal(hold.groups.reduce((sum,g)=>sum+g.count,0),6);
const boss=JSON.parse(read("../daily_events_bp/entities/school_btr4e.json"))["minecraft:entity"].components;
assert.equal(boss["minecraft:health"].value,320);assert(boss["minecraft:boss"]);
assert(!boss["minecraft:timer"]&&!boss["minecraft:damage_sensor"]);
const gear=[];father.runCommand=line=>gear.push(line);
father.getHeadLocation=()=>({...father.location,y:2.5});
father.setRotation=()=>{};dim.getBlockFromRay=()=>undefined;
let assists=0;
targets=[{...actor({x:70,y:1,z:43}),getHeadLocation(){return this.location;},
 applyDamage(n,source){assert.equal(n,2);assert.equal(source.damagingEntity,father);assists++;}}];
start("hold");tick();assert(gear.at(-1).includes("test_gun:glock"));
await order(1);tick();
for(let n=0;n<7;n++){run(10);tick();}
assert(assists>0);assert.equal(shots,4);
const armor=i.stageData.armor;
schoolArmorDeath({id:"unrelated"});assert(!i.stageData.destroyed);
schoolArmorDeath(armor);armor.remove();assert(i.stageData.destroyed);
for(let n=0;n<51;n++){run(10);tick();}
assert.equal(shots,4);assert(i.stageData.secured);clearSchool(i,p);
assert(gear.at(-1).endsWith(" air"));
removeSchoolRadio(p);assert(!slots[1]);assert.equal(slots[0].typeId,"personal");
const impact=Function("system",script+";return impact")(system);
const particles=[];
dim.spawnParticle=(id,at)=>particles.push({id,at});
const hp={currentValue:10,setCurrentValue(v){this.currentValue=v;}};
p.getComponent=()=>hp;
i.stageData={school:true,armor:actor()};
p.location={x:a.x+4,y:1,z:a.z-1.6};
impact(i,p,0);run(9);
const traces=particles.filter(f=>f.id==="daily_events:objective_trail");
assert.equal(traces.length,9);
assert(traces.slice(1).every((f,j)=>f.at.x<traces[j].at.x));
assert.equal(hp.currentValue,10);
run(1);assert.equal(hp.currentValue,9.5);
i.stageData.cover=true;
impact(i,p,0);run(10);assert.equal(hp.currentValue,9.25);
p.location.x-=1;
impact(i,p,0);run(10);assert.equal(hp.currentValue,9.25);
p.location.x+=1;hp.currentValue=2;
impact(i,p,0);run(10);assert.equal(hp.currentValue,2);
impact(i,p,0);run(2);i.stageData.destroyed=true;
const before=particles.length;run(10);assert.equal(particles.length,before);
console.log("School capture, contested timer, radio, rescue squad, counterattack, camera and exit OK.");
