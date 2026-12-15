import {system} from "@minecraft/server";
// Activity transitions only. Bounded leases also clear orphaned locks after a reload.
const locks=new Map();
export function occupied(name){
 const until=locks.get(name);
 if(until>system.currentTick)return true;
 if(until)locks.delete(name);
 return false;
}
export function notifyRegion(name,ticks){
 if(!name)return;
 try{system.sendScriptEvent("surface:weather",JSON.stringify([name,ticks]));}catch{}
}
system.afterEvents?.scriptEventReceive?.subscribe(event=>{
 if(event.id!=="surface:event" || event.sourceEntity || event.message.length>180)return;
 try{
  const [name,ticks]=JSON.parse(event.message);
  if(typeof name!=="string"||!Number.isFinite(ticks))return;
  if(ticks<=0)locks.delete(name);
  else if(locks.size<128||locks.has(name))locks.set(name,system.currentTick+Math.min(13000,ticks));
 }catch{}
});
