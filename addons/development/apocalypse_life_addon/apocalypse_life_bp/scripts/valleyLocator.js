import * as server from "@minecraft/server";

// Keep this separate from the PvP objective. Never clear another system's marker.
const markers=new Map();
let warned=false;
export function syncValleyLocator(event){
 const p=event.sourceEntity;
 if(event.sourceType!==server.ScriptEventSource.Entity || p?.typeId!=="minecraft:player" || !p.isValid)return;
 const old=markers.get(p.id);
 try{
  const bar=p.locatorBar;
  if(old){
   markers.delete(p.id);
   try{if(bar.hasWaypoint(old))bar.removeWaypoint(old);}catch{}
  }
  if(event.message==="off" || !p.hasTag("daily_in_dungeon") || p.hasTag("pvp:participant"))return;
  const [tag,id]=String(event.message).split(" ");
  if(!/^daily_dng_[a-z0-9]+$/.test(tag)|| !id || !p.hasTag("daily_valley_reserve"))return;
  const actor=server.world.getEntity(id);
  if(actor?.typeId!=="daily:valley_luyuan" || !actor.hasTag(tag) || actor.dimension.id!==p.dimension.id)return;
  const marker=new server.EntityWaypoint(actor,
   {textureBoundsList:[{lowerBound:0,texture:server.WaypointTexture.Circle}]},
   {showDead:false},{red:1,green:.68,blue:.08});
  bar.addWaypoint(marker);
  markers.set(p.id,marker);
 }catch(err){
  if(!warned){warned=true;console.warn("[Valley] locator unavailable: "+err);}
 }
}
const schoolPoints=new Map();
export function syncSchoolPoint(event){
 const p=event.sourceEntity;
 if(event.sourceType!==server.ScriptEventSource.Entity || !p?.isValid || p.typeId!=="minecraft:player")return;
 const old=schoolPoints.get(p.id);
 if(old){try{p.locatorBar.removeWaypoint(old);}catch{}schoolPoints.delete(p.id);}
 const archive=p.hasTag("daily_archive");
 if(event.message==="off" || (!archive && !p.hasTag("daily_valley_reserve")) || !p.hasTag("daily_in_dungeon"))return;
 const coords=event.message.split(" ").map(Number);
 if(coords.length!==3 || !coords.every(Number.isFinite))return;
 const [x,y,z]=coords;
 if(Math.hypot(x-p.location.x,y-p.location.y,z-p.location.z)>(archive?190:80))return;
 try{
  const marker=new server.LocationWaypoint({dimension:p.dimension,x,y,z},
   {textureBoundsList:[{lowerBound:0,texture:server.WaypointTexture.Circle}]},{red:.08,green:.94,blue:1});
  p.locatorBar.addWaypoint(marker);schoolPoints.set(p.id,marker);
 }catch{}
}
export function forgetValleyMarker(playerId){markers.delete(playerId);schoolPoints.delete(playerId);}
