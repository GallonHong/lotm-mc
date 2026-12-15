import { DUNGEON_SLOTS } from "./dungeonTemplates.js";
import { isWeeklyArea } from "../weekly/isolation.js";

// Build one index from the actual room origins. Common overworld events
// miss the first lookup, and gaps between the platforms remain buildable.
const rows=new Map();
for(const {origin:o} of DUNGEON_SLOTS){
 for(let cz=Math.floor((o.z-2)/16);cz<=Math.floor((o.z+131)/16);cz++){
  if(!rows.has(cz))rows.set(cz,[]);
  rows.get(cz).push(o);
 }
}
export function inDungeonSlot(dimensionId,pos){
 if(!pos||pos.y<246||pos.y>310)return false;
 const row=rows.get(Math.floor(pos.z/16));
 if(!row||String(dimensionId).replace("minecraft:","")!=="overworld")return false;
 return row.some(o=>pos.x>=o.x-2&&pos.x<o.x+132&&pos.z>=o.z-2&&pos.z<o.z+132);
}
export function dungeonCrateOnly(dimensionId,pos) {
 return !!pos&&(inDungeonSlot(dimensionId,pos)||isWeeklyArea(dimensionId,pos));
}
