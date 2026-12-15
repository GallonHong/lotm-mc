import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=f=>readFileSync(new URL(f+'.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
const daily='../daily_events_bp/scripts/',server='../../sapi_server_addon/sapi_server_bp/scripts/modules/';
const data=new Map(),slots=[],audio=[],cards=[],queue=[];
let cancel=false;
const system={currentTick:0,run(fn){this.runTimeout(fn,1)},runTimeout(fn,n){queue.push([this.currentTick+n,fn])}};
const bag={size:9,getItem:n=>slots[n],setItem:(n,it)=>slots[n]=it,get emptySlotsCount(){return this.size-slots.filter(Boolean).length},addItem(it){slots.push(it)}};
const p={id:'me',isValid:true,typeId:'minecraft:player',dimension:{id:'minecraft:overworld'},
 getDynamicProperty:k=>data.get(k),setDynamicProperty:(k,v)=>data.set(k,v),getComponent:()=>({container:bag}),
 hasTag:()=>false,addTag(){},sendMessage(){},playSound:s=>audio.push(s),onScreenDisplay:{setTitle:t=>cards.push(t)}};
const world={getEntity:()=>p,afterEvents:{playerLeave:{subscribe(){}}},getDimension:()=>({runCommand:s=>receive(s.slice('scriptevent sapi:reward_toast '.length))})};
const receive=Function('world','system',source(server+'rewardNames')+'\n'+source(server+'rewardToast')+';return receiveRewards')(world,system);
const notice=Function('world','system',source(daily+'rewards/toast')+';return notice')(world,system);
class ItemStack{constructor(typeId,amount){Object.assign(this,{typeId,amount})}setLore(v){this.v=v}getLore(){return this.v||[]}}
class Form{title(){return this}body(){return this}button(){return this}show(){return {selection:0,canceled:cancel}}}
const {openStoryBox,exploreBlock,caches}=Function('system','ItemStack','notice','ActionFormData','VALLEY_STAGES',source(daily+'dungeons/valleyRuntime')+';return {openStoryBox,exploreBlock,caches}')(system,ItemStack,notice,Form,[]);
const instance={state:'active',ownerId:p.id,slot:{dimension:p.dimension.id,origin:{x:0,y:0,z:0}},participantScores:{me:0}};
async function drain(){
 while(queue.length){
  queue.sort((a,b)=>a[0]-b[0]);const [t,fn]=queue.shift();system.currentTick=t;await fn();
 }
}
async function open(checkpoint){
 const stage={checkpoint,trial:checkpoint==='wreck'};
 const data=instance.stageData={};
 for(let n=0;n<2;n++)openStoryBox(instance,p,stage,{setType(){}},()=>instance.stageData===data,()=>instance.stageData={});
 await drain();
}
bag.size=3;await open('clinic');assert.equal(cards.length,0);
bag.size=9;await open('clinic');assert.equal(cards.length,4);
await open('clinic');assert.equal(cards.length,4);
system.sendScriptEvent=(id,msg)=>{assert.equal(id,'sapi:reward_toast');receive(msg)};
await open('market');await open('warehouse');
assert.match(cards.at(-2),/演练物资/);assert.match(cards.at(-1),/转运记录/);
cancel=true;await open('wreck');assert.equal(cards.length,6);
cancel=false;await open('wreck');assert.equal(cards.length,7);
for(const [x,y,z] of caches){
 const location=p.location={x,y,z};
 for(let n=0;n<2;n++)assert(exploreBlock(instance,p,{explore:'street'},{dimension:p.dimension,location,typeId:'daily:loot_crate_common'}));
 await drain();
}
assert.equal(cards.length,10);assert(cards.every(c=>c.startsWith('~rw~')));
assert.equal(audio.filter(s=>s.startsWith('apoc.reward.')).length,10);
console.log('7 boxes, 10 cards and sounds. Full bag, repeat clicks, canceled choice, both event transports passed.');

