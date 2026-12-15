import {system,world} from "@minecraft/server";

// Display only. Batch adjacent grants without polling.
const batches=new Map();
function send(id){
 const rows=batches.get(id);
 batches.delete(id);
 if(!rows)return;
 const packet=JSON.stringify([id,rows]);
 try{
  if(typeof system.sendScriptEvent==="function")system.sendScriptEvent("sapi:reward_toast",packet);
  else world.getDimension("overworld").runCommand("scriptevent sapi:reward_toast "+packet);
 }catch{}
}
export function notice(player,amount,entry,drop=false,tier=""){
 try{
  if(!(amount>0)||!player?.id)return;
  const id=player.id;
  let rows=batches.get(id);
  if(!rows){
   rows=[];
   batches.set(id,rows);
   system.run(()=>send(id));
  }
  rows.push(entry?["item",amount,entry.id,String(entry.name||"").slice(0,48),tier,drop]:["coin",amount]);
  if(rows.length>=24)send(id);
 }catch{}
}

// Block only presentation while the settlement form owns the screen.
const reports=new Map();
export function holdRewardCards(player){
 const id=player.id;
 const signal=value=>{try{system.sendScriptEvent("sapi:reward_toast",JSON.stringify([id,value]));}catch{}};
 const finish=()=>{
  if(reports.get(id)!==finish)return;
  reports.delete(id);system.clearRun(timeout);signal("resume");
 };
 const timeout=system.runTimeout(finish,2400);
 reports.set(id,finish);signal("hold");
 return finish;
}
