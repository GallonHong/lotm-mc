import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VALLEY_MAP} from '../daily_events_bp/scripts/dungeons/valleyMap.js';
import {VALLEY_STAGES} from '../daily_events_bp/scripts/dungeons/valleyStory.js';
const read=n=>readFileSync(new URL('../daily_events_bp/scripts/dungeons/'+n+'.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
let tasks=[],entities=new Set(),hud='';
const system={currentTick:0,runTimeout(fn,t){tasks.push({fn,t:system.currentTick+t});}};
const dim={id:'minecraft:overworld',getBlock:v=>({isAir:v.y>1-0.01}),spawnEntity(typeId,location){
 const e={typeId,location,addTag(){},isValid:()=>entities.has(e),remove(){entities.delete(e)},setProperty(k,v){this[k]=v},teleport(at){this.location=at},playAnimation(k){this.action=k}};
 entities.add(e);return e;
}};
const p={location:{x:11,y:1,z:14},isValid:()=>true,dimension:dim,hasTag:()=>false,addTag(){},runCommand(){},sendMessage(){},onScreenDisplay:{setActionBar:t=>hud=t}};
const i={slot:{origin:{x:0,y:0,z:0},dimension:dim.id},tag:'test',stageData:{}};
const guide=Function('system','VALLEY_MAP',read('valleyGuide')+';return ValleyGuide')(system,VALLEY_MAP);
const hold=Function('system','VALLEY_STAGES',read('valleyRuntime')+';return holdReady')(system,VALLEY_STAGES);
function step(stage){guide.tick(i,stage,p);for(let j=0;j<10;j++){system.currentTick++;for(const job of tasks.filter(a=>a.t===system.currentTick))job.fn();tasks=tasks.filter(a=>a.t>system.currentTick);}}
const walk=VALLEY_STAGES[1];guide.begin(i,walk,p);
for(let j=0;j<6;j++)step(walk);
const lead=i.guide.actor;assert(lead.location.x>p.location.x+6 && lead.location.x<=p.location.x+8.1);
const wait=lead.location.x;step(walk);assert.equal(lead.location.x,wait);
p.location.x+=3;step(walk);assert(lead.location.x>wait);
for(const s of VALLEY_STAGES.filter(s=>s.rescue)){
 const cp=VALLEY_MAP.checkpoints.find(x=>x.id===s.checkpoint);
 i.stageData={};p.location={...cp.offset};
 guide.begin(i,s,p);
 const patient=i.guide.extras[0];assert(patient&&patient.nameTag.includes('潜行'));
 const ready=()=>hold(i,s,p,cp,(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2);
 p.isSneaking=false;assert(!ready());system.currentTick+=200;assert(!ready());assert(hud.includes('潜行'));
 p.isSneaking=true;assert(!ready());system.currentTick+=50;p.isSneaking=false;assert(!ready());assert(hud.includes('中断'));
 p.isSneaking=true;assert(!ready());p.location.x-=5;system.currentTick+=90;assert(!ready());
 p.location.x+=5;patient.remove();step(s);assert(i.guide.extras[0]!==patient);assert(!ready());
 system.currentTick+=79;assert(!ready());system.currentTick++;assert(ready());
 guide.begin(i,VALLEY_STAGES.find(x=>x.scene===s.checkpoint),p);
 assert.equal(i.guide.extras[0]['daily:injured'],false);assert(i.guide.extras[0].action.endsWith('helped_up'));
}
guide.stop(i,p);assert.equal(entities.size,0);
console.log('Forward escort, waiting, both casualties, interruption, respawn and stand-up passed.');
