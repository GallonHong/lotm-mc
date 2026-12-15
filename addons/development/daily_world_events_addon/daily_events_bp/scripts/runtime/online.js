import { world,system } from "@minecraft/server";

// Cache only the immutable membership of a single tick. Health, location,
// tags, and permissions are always read from the current player object.
let frame=-1,players=[],byName;
function invalidate(){frame=-1;byName=undefined;}
world.afterEvents?.playerSpawn?.subscribe(invalidate);
world.afterEvents?.playerLeave?.subscribe(invalidate);
export function onlinePlayers(){
 if(frame!==system.currentTick){
  players=world.getAllPlayers();
  frame=system.currentTick;
  byName=undefined;
 }
 return players;
}
export function playerNamed(name){
 if(!name)return undefined;
 const list=onlinePlayers();
 byName??=new Map(list.map(p=>[p.name.trim().toLowerCase(),p]));
 const player=byName.get(String(name).trim().toLowerCase());
 if(!player)return undefined;
 try{return (typeof player.isValid==="function"?player.isValid():player.isValid!==false)?player:undefined;}
 catch{return undefined;}
}
export function playerById(id){
 if(!id)return null;
 try{
  const entity=world.getEntity(id);
  return entity?.typeId==="minecraft:player"&&entity.isValid()?entity:null;
 }catch{return null;}
}
