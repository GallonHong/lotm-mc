import { system, world } from "@minecraft/server";
import { rewardNames, rewardIcons } from "./rewardNames.js";

// A single scheduled callback per recipient. No balance polling, entity scans or inventory reads.
const pending = new Map();
const reportHolds = new Map();
const colors = ["§f","§a","§b","§d","§6","§c"];
const styles = ["plain","green","blue","epic","gold","myth"];
const tierOf = { common:0,uncommon:1,rare:2,epic:3,legendary:4,mythic:5 };
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g,",");
function itemInfo(id, label) {
 const [name,level]=rewardNames[id] || ["",0];
 if(id.startsWith("test_gun:part_") && name)return {name,tier:level};
 const text=String(label||"").split("\n")[0];
 const tier=/神话/.test(text)?5:/传说/.test(text)?4:/史诗/.test(text)?3:/稀有/.test(text)?2:
  /^§[56d9ab]/.test(text)?({5:3,6:4,d:3,9:2,a:1,b:2}[text[1]]):0;
 const clean=(text.replace(/§.|【[^】]+】|\[[^\]]+\]|[~\r]/g,"").trim().replace(/\s*[x×]\s*\d+$/i,"")||name||id.split(":").pop()).replace(/[\u2600-\u27bf\ufe0f\ud800-\udfff]/g,"").trim();
 return {name:clean,tier:Math.max(level,tier)};
}
// Keep the amount visible even for long localized blueprint names.
function fitName(name,quantity){
 const limit=Math.max(12,32-quantity.length*2);
 let value="",width=0;
 for(const ch of name){
  width+=ch.charCodeAt(0)<128?1:2;
  if(width>limit)return value+"…";
  value+=ch;
 }
 return value;
}
function schedule(q,ticks){
 q.timer=system.runTimeout(()=>flush(q),ticks);
}
function flush(q) {
 if (pending.get(q.id)!==q) return;
 try {
  const p=q.player;
  if (!p.isValid) { pending.delete(q.id); return; }
  if (reportHolds.has(q.id)) { q.timer=undefined;return; }
  if (p.hasTag("pvp:participant")||p.hasTag("weekly:finale_camera")||p.hasTag("weekly:participant")||
      p.hasTag("apoc:downed")||p.hasTag("test_gun:air_view")||p.hasTag("pvp:admission")) {
   if (++q.wait>90) pending.delete(q.id); else schedule(q,40);
   return;
  }
  q.wait=0;
  // Preserve priority and insertion order without sorting the entire queue per card.
  let top;
  for(const row of q.rows.values())if(!top||row.priority>top.priority)top=row;
  if(!top){pending.delete(q.id);return;}
  const {kind,amount,tier}=top;
  q.rows.delete(top.key);
  const style=kind==="item"?styles[tier]:kind;
  const qty=fmt(amount);
  const debit=top.cost?"  §7-"+fmt(top.cost)+" "+top.currency:"";
  const text=kind==="level"?"§fLv."+top.from+"   §6→   §lLv."+amount:
   kind==="xp"?"§f战令经验 §b+"+qty:
   kind==="coin"?"§f金币 §6+"+qty:
   (top.dropped===amount?"§7↓ ":"")+"§f"+fitName(top.name,qty+debit.replace(/§./g,"")+(top.dropped && top.dropped<amount?"↓"+fmt(top.dropped):""))+" "+colors[tier]+"+"+qty+
   (top.dropped && top.dropped<amount?" §7↓"+fmt(top.dropped):"");
  const precious=kind==="item"&&tier>=3;
  const rarePart=kind==="item"&&tier>=2&&top.id.startsWith("test_gun:part_");
  // Both pickup cues contain a single strike and last less than 15 ticks.
  const ticks=rarePart||precious||kind==="level"?30:kind==="coin"?20:q.rows.size>=4?15:20;
  const marker="~rw~"+style+"~";
  // Match the 64-ASCII-character field read by reward_stack. Paths come only from our catalog.
  const icon=kind==="coin"?"textures/ui/generic_single_coin":
   kind==="level"?"textures/items/nether_star":kind==="xp"?"textures/items/experience_bottle":
   rewardIcons[top.id]||"textures/blocks/daily_crate_common";
  try{p.onScreenDisplay.setTitle(marker+icon.padEnd(64,"\t")+text+debit,{subtitle:"",fadeInDuration:2,stayDuration:ticks-6,fadeOutDuration:4});}
  catch {p.sendMessage(text+debit);}
  const sound=kind==="coin"||top.id==="vol_arcade:core_ticket"?"gold":kind==="item"?(rarePart||precious?"mail":"supplies"):null;
  if(sound){
   try{p.playSound("apoc.reward."+sound,{volume:sound==="supplies" ? .55:.78,pitch:1});}catch{}
  }
  schedule(q,ticks+1);
 }catch{pending.delete(q.id);}
}
export function rewardNotice(player,kind,amount,id="",label="",tier="",drop=false,cost=0,currency="金币"){
 try{
  amount=Math.floor(Number(amount));
  if(!player?.id||!Number.isSafeInteger(amount)||amount<=0||!["level","xp","coin","item"].includes(kind))return;
  cost=Number.isSafeInteger(cost)&&cost>0?cost:0;
  currency=currency==="游戏券"?"游戏券":"金币";
  const key=(kind==="item"?kind+":"+id:kind)+(cost?":"+currency:"");
  let q=pending.get(player.id);
  if(!q){
   q={id:player.id,player,rows:new Map(),wait:0};
   pending.set(q.id,q);schedule(q,10);
  }
  const prior=q.rows.get(key);
  if(prior){
   if(drop)prior.dropped+=amount;
   prior.cost+=cost;
   prior.amount=kind==="level"?Math.max(prior.amount,amount):prior.amount+amount;
   return;
  }
  const info=kind==="item"?itemInfo(id,label):{name:"",tier:0};
  // A rare chest can contain ordinary parts. Use the part's own grade when known.
  const rank=info.tier||(kind==="item"&&id.startsWith("test_gun:part_")&&rewardNames[id]?0:Math.min(2,tierOf[tier]||0));
  const priority=kind==="level"?10:kind==="coin"?4:kind==="xp"?-1:rank>=4?rank+2:rank;
  if(q.rows.size>=48){
   const lowest=[...q.rows.values()].reduce((a,b)=>a.priority<b.priority?a:b);
   if(lowest.priority>=priority)return;
   q.rows.delete(lowest.key);
  }
  q.rows.set(key,{key,kind,id,amount,cost,currency,priority,name:info.name,tier:rank,dropped:drop?amount:0,from:Number(id)||0});
 }catch{} // A UI failure must never restart a grant.
}
export function receiveRewards(message){
 try{
  if(message.length>16000)return;
  const [id,rows]=JSON.parse(message);
  if(rows==="hold"||rows==="resume"){
   const prior=reportHolds.get(id);
   if(prior!==undefined)system.clearRun(prior);
   const resume=()=>{
    reportHolds.delete(id);
    const q=pending.get(id);
    if(q && q.timer===undefined)schedule(q,4);
   };
   if(rows==="hold")reportHolds.set(id,system.runTimeout(resume,2440));
   else resume();
   return;
  }
  const p=world.getEntity(id);
  if(p?.typeId!=="minecraft:player"||!Array.isArray(rows))return;
  for(const row of rows.slice(0,64))if(Array.isArray(row))rewardNotice(p,...row);
 }catch{}
}
world.afterEvents.playerLeave.subscribe(({playerId})=>{
 const hold=reportHolds.get(playerId);if(hold!==undefined)system.clearRun(hold);
 reportHolds.delete(playerId);
 const q=pending.get(playerId);if(!q)return;
 pending.delete(playerId);if(q.timer!==undefined)system.clearRun(q.timer);
});
