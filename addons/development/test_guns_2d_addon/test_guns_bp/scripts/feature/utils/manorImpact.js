// Send one compact event per shot, including separate cells hit by a volley.
// No entity-only bonuses (headshot, life steal, armour, etc.) apply to a wall.
let warned=false;
function send(player,kind,values){
 if(!values.length)return;
 if(player.hasTag?.('pvp:active')){
  if(kind==='round')try{player.runCommand("scriptevent sapi:arena_hit "+values.join(" "));}catch{}
  return;
 }
 try{
  const sent=player.runCommand("scriptevent sapi:manor_hit "+kind+" "+values.join(" "));
  if(sent?.successCount===0)throw Error("event rejected");
 }catch(e){
  if(!warned){warned=true;console.warn("[Manor] 方块命中未送达 "+e);}
 }
}
export function recordImpact(player,pos,stats,range,volley){
 if(!pos||!stats||player.dimension.id!=="minecraft:overworld")return;
 const damage=stats.damage*Math.max(.3,1-range*(stats.damageDropOff??.02));
 if(!(damage>0&&Number.isFinite(damage)))return;
 const {x,y,z}=pos;
 if(!volley)return send(player,"round",[x,y,z,damage]);
 const key=x+","+y+","+z;
 const hit=volley.get(key);
 if(hit)hit[3]+=damage;
 else volley.set(key,[x,y,z,damage]);
}
export function flushImpacts(player,volley){
 if(volley?.size)send(player,"round",Array.from(volley.values()).flat());
}
export function manorImpact(player,pos,kind,stats,direct){
 if(!pos||!player?.hasTag?.("sapi_manor_raider")||player.dimension.id!=="minecraft:overworld")return;
 const splash=stats.heSplashDamage??0;
 const hit=direct?(stats.damage??0):0;
 const adjacent=splash*Math.max(.4,1-.5/((stats.heRadius??0)+1));
 if(hit+splash>0)send(player,kind,[Math.floor(pos.x),Math.floor(pos.y),Math.floor(pos.z),hit+splash,adjacent]);
}
