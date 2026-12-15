import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../apocalypse_life_bp/scripts/rescue/DownedRescueManager.js',import.meta.url),'utf8');
const method=source.slice(source.indexOf(' static selfRescue('),source.indexOf(' static enforceGamerules('));
const handler=source.slice(source.indexOf('  if (world.beforeEvents?.itemUse)'),source.indexOf(' static selfRescue('));
const queue=[];
let use;
const manager=Function('world','system','participant','return class Rescue {static activeInstances=new Map(); static init(){'+handler+method+'}')(
 {beforeEvents:{itemUse:{subscribe:fn=>{use=fn;}}}}, {run:fn=>queue.push(fn)}, p=>p.match);
manager.init();
for(const mode of ['stack','single','totem','other','switched','replaced','rescued','newDown','offline','match','marked']){
 let id=mode==='totem'?'minecraft:totem_of_undying':mode==='other'?'ab_ve:bandage':'ab_ve:adrenaline';
 let held={typeId:id,amount:mode==='stack'?3:1,getLore:()=>mode==='marked'?['PVP_MATCH:1']:[]};
 let writes=0,revives=0;
 const bag={getItem:()=>held,setItem:(slot,value)=>{assert.equal(slot,2);held=value;writes++;}};
 const player={id:'p',typeId:'minecraft:player',isValid:true,selectedSlotIndex:2,hasTag:()=>false,getComponent:()=>({container:bag})};
 const inst={player,revive(){revives++;manager.activeInstances.delete('p');}};
 manager.activeInstances.set('p',inst);
 const event={source:player,itemStack:held,cancel:false};
 use(event);use(event);
 assert.equal(event.cancel,mode!=='other');
 if(mode==='switched')player.selectedSlotIndex++;
 if(mode==='replaced')held={typeId:'minecraft:stone',amount:1};
 if(mode==='rescued')manager.activeInstances.delete('p');
 if(mode==='newDown')manager.activeInstances.set('p',{player});
 if(mode==='offline')player.isValid=false;
 if(mode==='match')player.match=true;
 while(queue.length)queue.shift()();
 const ok=['stack','single','totem'].includes(mode);
 assert.equal(writes,Number(ok),mode);
 assert.equal(revives,Number(ok),mode);
 if(ok)assert.equal(held?.amount??0,mode==='stack'?2:0);
}
console.log('Self-rescue consumption and cancellation passed');
