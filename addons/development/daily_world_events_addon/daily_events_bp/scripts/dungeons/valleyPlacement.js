// The patrol lanes run east-west. Every candidate is a block centre on the road deck.
const slots=[[0,0],[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]];
function open(dim,x,y,z){
 try{
  const floor=dim.getBlock({x,y:y-1,z});
  if(!floor||floor.isAir||floor.isLiquid||/grass|leaves|vine|azalea|bush|water|lava|sapling/.test(floor.typeId))return false;
  for(let dy=0;dy<=2;dy++)if(!dim.getBlock({x,y:y+dy,z})?.isAir)return false;
  return true;
 }catch{return false;}
}
export function patrolSpace(dim,center,index,taken){
 for(let n=0;n<slots.length;n++){
  const [dx,dz]=slots[(index+n)%slots.length];
  const x=Math.floor(center.x)+dx,y=Math.floor(center.y),z=Math.floor(center.z)+dz;
  const key=x+","+z;
  if(taken.has(key)||!open(dim,x,y,z))continue;
  taken.add(key);return {x:x+.5,y,z:z+.5};
 }
}
export function recoverPatrol(i,stage,enemies,p,dim,now){
 const d=i.stageData;
 if(!p||now<(d.roadCheck||0))return;
 d.roadCheck=now+30;
 const track=d.roadTrack??=new Map(),taken=new Set();
 const base=i.slot.origin,warehouse=stage.chapter===13;
 const x=base.x+(warehouse?61:84),z=base.z+(warehouse?78:43),y=base.y+1;
 for(const e of enemies)taken.add(Math.floor(e.location.x)+","+Math.floor(e.location.z));
 for(const e of enemies){
  try{
   const at=e.location,prior=track.get(e.id);
   const still=prior&&Math.hypot(at.x-prior.x,at.z-prior.z)<.6;
   const stalled=still?prior.stalled+1:0;
   track.set(e.id,{...at,stalled});
   const off=Math.abs(at.z-z-.5)>3.6 || Math.abs(at.x-x-.5)>14 || Math.abs(at.y-y)>1.5;
   if(!off && stalled<2 && open(dim,Math.floor(at.x),Math.floor(at.y),Math.floor(at.z)))continue;
   if(!off && stalled>=2){
    const a=e.getHeadLocation(),b=p.getHeadLocation();
    const len=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
    if(len<.5||!dim.getBlockFromRay(a,{x:(b.x-a.x)/len,y:(b.y-a.y)/len,z:(b.z-a.z)/len},{maxDistance:len}))continue;
   }
   const sign=p.location.x<x?1:-1;
   const dest=patrolSpace(dim,{x:x+sign*6,y,z},0,taken);
   if(!dest)continue;
   e.teleport(dest,{facingLocation:p.location});
   track.delete(e.id);
  }catch{}
 }
}
