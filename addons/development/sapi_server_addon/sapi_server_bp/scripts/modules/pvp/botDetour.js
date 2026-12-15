import {PVP_CONFIG as C,inBounds} from './rules.js';

const FREE=1,FLOOR=2,LADDER=3,DOOR=4,LOW_SLAB=5;
const key=(x,y,z)=>((x-C.combat.minX)*128+y-C.combat.minY)*512+z-C.combat.minZ;
const gap=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z)+2*Math.abs(a.y-b.y);

// A short-lived, per-search snapshot. No native block handles survive a tick.
function terrain(dim){
 const cells=new Map();
 return (x,y,z)=>{
  const id=key(x,y,z);
  if(cells.has(id))return cells.get(id);
  let kind=0;
  try{
   const b=dim.getBlock({x,y,z}),name=b?.typeId;
   if(b&&!b.isLiquid){
    if(b.isAir||/(_carpet|_button|_pressure_plate|_wall_sign|_standing_sign|_banner|:torch)$/.test(name))kind=FREE;
    else if(name==='minecraft:ladder')kind=LADDER;
    else if(/^minecraft:(wooden|oak|birch|spruce|acacia|jungle|dark_oak|cherry|mangrove|bamboo)_door$/.test(name))kind=DOOR;
    else if(/_trapdoor$/.test(name)&&b.permutation.getState('open_bit'))kind=FREE;
    else if(/_slab$/.test(name)&&b.permutation?.getState('minecraft:vertical_half')==='bottom')kind=LOW_SLAB;
    else if(!/(_wall|_fence|_fence_gate|_pane|:iron_bars|:chain|_door|_trapdoor|:lava|:cactus|:fire)$/.test(name)&&
            (b.isSolid!==false||/(_slab|_stairs)$/.test(name)))kind=FLOOR;
   }
  }catch{ /* Outside the loaded area. */ }
  cells.set(id,kind);
  return kind;
 };
}

// Search only after a stall. Yield to the existing bot update after a fixed
// number of expansions, even when an enclosed room has no reachable exit.
export function* detour(dim,p,path,retries,blocked){
 const read=terrain(dim);
 const start={x:Math.floor(p.x),y:Math.round(p.y),z:Math.floor(p.z)};
 const targets=new Map(),queue=[start],seen=new Set([key(start.x,start.y,start.z)]);
 const limit=[120,420,960][Math.min(2,retries)];
 const radius=[8,14,22][Math.min(2,retries)];
 const goal=path[0];
 let best=null,bestGap=gap(p,goal)-1;
 for(let i=0;i<Math.min(path.length,32);i++){
  const q=path[i];
  targets.set(key(Math.floor(q.x),Math.round(q.y),Math.floor(q.z)),i);
 }
 function result(node,index){
  const steps=[];
  for(let v=node;v.parent;v=v.parent)steps.push({x:v.x+.5,y:v.y,z:v.z+.5,door:v.door,climb:v.climb,local:true});
  return steps.reverse().concat(path.slice(index));
 }
 const open=t=>t===FREE||t===LADDER||t===DOOR;
 for(let i=0;i<queue.length&&i<limit;i++){
  if(i&&i%12===0)yield;
  const v=queue[i],ladder=read(v.x,v.y,v.z)===LADDER||read(v.x,v.y-1,v.z)===LADDER;
  const add=(x,y,z,vertical)=>{
   if(Math.abs(x-start.x)>radius||Math.abs(z-start.z)>radius||Math.abs(y-start.y)>8||
      !inBounds({x:x+.5,y,z:z+.5},C.combat))return;
   const id=key(x,y,z);
   if(seen.has(id))return;
   const feet=read(x,y,z);
   if(!open(feet)||!open(read(x,y+1,z)))return;
   const floor=read(x,y-1,z),climb=feet===LADDER||floor===LADDER;
   if(!climb&&(vertical||floor!==FLOOR&&floor!==LOW_SLAB))return;
   if(y>v.y&&floor===FLOOR&&read(v.x,v.y-1,v.z)===LOW_SLAB)return;
   if(y>v.y&&!open(read(v.x,v.y+2,v.z))||y<v.y&&!open(read(x,v.y+1,z)))return;
   // A native collision may be narrower than our voxel model. On retry
   // approach the failed waypoint from a different side.
   if(!i&&retries&&x===Math.floor(blocked.x)&&z===Math.floor(blocked.z)&&!vertical)return;
   seen.add(id);
   const node={x,y,z,parent:v,climb,door:feet===DOOR};
   queue.push(node);
   if(targets.has(id))return result(node,targets.get(id)+1);
   const d=gap({x:x+.5,y,z:z+.5},goal);
   if(d<bestGap){bestGap=d;best=node;}
  };
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]){
   const vertical=!dx&&!dz;
   if(vertical&&!ladder)continue;
   for(const dy of vertical?[1,-1]:[0,1,-1]){
    const found=add(v.x+dx,v.y+dy,v.z+dz,vertical);
    if(found)return found;
   }
  }
 }
 return best?result(best,0):null;
}
