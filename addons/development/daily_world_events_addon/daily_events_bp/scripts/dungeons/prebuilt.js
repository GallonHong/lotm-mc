import { BlockPermutation, world, system } from "@minecraft/server";

// Keep the first permutation only. A later stage may overwrite the same door,
// prop or lamp. Store local coordinates so an interrupted run can be cleaned up
// when the slot is next loaded, even after a world restart.
const receipt=slot=>"daily:room_"+slot.id;
const relative=(a,o)=>[a.x-o.x,a.y-o.y,a.z-o.z];
const key=([x,y,z])=>((y+4)*144+z+4)*144+x+4;
function record(i,b){
 if(!b)return;
 const {origin:o}=i.slot,[x,y,z]=relative(b.location,o);
 if(x<-4||x>132||z<-4||z>132||y<-4||y>60)throw new Error("副本改动越界");
 const r=i.dirtyRoom,code=key([x,y,z]);
 if(r.seen.has(code))return;
 const definition=JSON.stringify([b.typeId,b.permutation.getAllStates()]);
 let index=r.palette.indexOf(definition);
 if(index===-1)index=r.palette.push(definition)-1;
 r.cells.push([code,index]);
 r.seen.add(code);
}
function commit(i){
 const {cells,palette,water}=i.dirtyRoom;
 world.setDynamicProperty(receipt(i.slot),JSON.stringify({cells,palette,water}));
}
export function enableRoomEdits(i){
 i.dirtyRoom={cells:[],palette:[],seen:new Set(),water:false};
 i.remember=b=>{
  const n=i.dirtyRoom.cells.length;
  record(i,b);
  if(n!==i.dirtyRoom.cells.length)commit(i);
 };
 i.rememberRegion=(dim,min,max)=>{
  for(let x=min.x;x<=max.x;x++)for(let y=min.y;y<=max.y;y++)for(let z=min.z;z<=max.z;z++){
   const b=dim.getBlock({x,y,z});
   if(!b)throw new Error("机关所在区块未加载");
   record(i,b);
  }
  commit(i);
 };
 i.rememberWater=()=>{
  if(i.dirtyRoom.water)return;
  i.dirtyRoom.water=true;
  commit(i);
 };
}
export function restoreRoom(slot,dim,current,done,fail){
 try{
  const raw=world.getDynamicProperty(receipt(slot));
  if(!raw)return done();
  const {palette,cells,water}=JSON.parse(raw),o=slot.origin;
  const values=palette.map(def=>BlockPermutation.resolve(...JSON.parse(def)));
  if(water&&slot.templateId==="drowned_pumpstation"){
   // The original pump room is dry. Include overflow around the flooded pool.
   for(const type of ["water","flowing_water"]){
    const min={x:o.x+7,y:o.y+1,z:o.z+10},max={x:o.x+56,y:o.y+3,z:o.z+50};
    if(!dim.getBlock(min)||!dim.getBlock(max))throw new Error("泵站区块尚未加载");
    try{
     dim.runCommand("fill "+[min.x,min.y,min.z,max.x,max.y,max.z].join(" ")+" air replace "+type);
    }catch(e){
     // A completed drain can leave zero matches, which some hosts report as an error.
     const probe=dim.getBlock({x:o.x+38,y:o.y+2,z:o.z+32});
     if(!probe||probe.typeId==="minecraft:"+type)throw e;
    }
   }
  }
  let n=0;
  function step(){
   if(!current())return;
   try{
    const end=Math.min(n+64,cells.length);
    for(;n<end;n++){
     const [k,t]=cells[n];
     const b=dim.getBlock({x:o.x+k%144-4,z:o.z+Math.floor(k/144)%144-4,y:o.y+Math.floor(k/20736)-4});
     if(!b)throw new Error("场地尚未加载");
     b.setPermutation(values[t]);
    }
    if(n<cells.length)return system.runTimeout(step,1);
    world.setDynamicProperty(receipt(slot),undefined);
    done();
   }catch(e){fail(e);}
  }
  step();
 }catch(e){fail(e);}
}

// The offline builder verifies every voxel. At run time only read fixed
// foundation corners and the landing tile, after all room chunks are loaded.
export function checkRoom(template,o,dim){
 const {min,max,block}=template.platform;
 for(const x of [min.x,max.x])for(const z of [min.z,max.z]){
  if(dim.getBlock({x:o.x+x,y:o.y-1,z:o.z+z})?.typeId!==block)return false;
 }
 const q=template.entryOffset;
 const at={x:o.x+Math.floor(q.x),y:o.y+Math.floor(q.y)-1,z:o.z+Math.floor(q.z)};
 const ground=dim.getBlock(at);
 return !!ground&&!ground.isAir;
}

