// Black Rain's yellow line runs due south. One controller owns the route,
// including the pause at the canopy. Never seek a player behind the convoy.
export function advanceDoctor(i,doc,goal,party,after){
 const data=i.stageData;
 const x=goal.x+.5,y=goal.y,end=goal.z+.5;
 const z=Math.max(i.doctorPos?.z??doc.location.z,doc.location.z);
 const escort=party.some(p=>Math.abs(p.location.y-y)<5 &&
  (Math.hypot(p.location.x-x,p.location.z-z)<=18 ||
   (p.location.z>=z && p.location.z<=end+12 && Math.abs(p.location.x-x)<=12)));
 const step=escort?Math.min(1.3,Math.max(0,end-z)):0;
 data.doctorWaiting=!escort;
 const token=data.moveToken=(data.moveToken||0)+1;
 const move=n=>{
  if(i.state!=="active" || i.stageData!==data || token!==data.moveToken || doc.id!==i.escortEntityId)return;
  try{
   const pos={x,y,z:z+step*n/5};
   doc.teleport(pos,{rotation:{x:0,y:0},keepVelocity:false});
   i.doctorPos=pos;
   const walking=step>0 && pos.z<end-.01;
   if(doc.getProperty("daily:walking")!==walking)doc.setProperty("daily:walking",walking);
  }catch{}
 };
 move(1);
 if(step)for(let n=2;n<=5;n++)after(()=>move(n),2*(n-1));
 return !!i.doctorPos && i.doctorPos.z>=end-.01;
}
