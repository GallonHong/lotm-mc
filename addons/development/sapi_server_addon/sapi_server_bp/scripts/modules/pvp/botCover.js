import { PVP_CONFIG as C, inBounds, onPoint } from './rules.js';

const reach=3;
const halfWidth=0.32;

// A straight axis-aligned sidestep. Check every column swept by the body,
// including both sides of a seam. Unloaded cells and narrow ledges fail closed.
function clearLane(d,a,b){
 const y=Math.round(a.y);
 for(let x=Math.floor(Math.min(a.x,b.x)-halfWidth);x<=Math.floor(Math.max(a.x,b.x)+halfWidth);x++){
  for(let z=Math.floor(Math.min(a.z,b.z)-halfWidth);z<=Math.floor(Math.max(a.z,b.z)+halfWidth);z++){
   const floor=d.getBlock({x,y:y-1,z});
   if(!floor||floor.isAir||floor.isLiquid||floor.isSolid===false||
    /(_wall|_fence|_fence_gate|_trapdoor|_carpet|_pane|:ladder|:scaffolding)$/.test(floor.typeId))return false;
   if(!d.getBlock({x,y,z})?.isAir||!d.getBlock({x,y:y+1,z})?.isAir)return false;
  }
 }
 return true;
}

function ray(d,from,to){
 const x=to.x-from.x,y=to.y-from.y,z=to.z-from.z,len=Math.hypot(x,y,z);
 return d.getBlockFromRay(from,{x:x/len,y:y/len,z:z/len},
  {maxDistance:len,excludeTypes:['sapi:front_grate'],includePassableBlocks:false,includeLiquidBlocks:false});
}

function nearWall(hit,feet){
 const p=hit?.block?.location;
 return p&&Math.hypot(p.x+0.5-feet.x,p.z+0.5-feet.z)<=reach+0.75;
}

// Probe only a short cross around the actor. A candidate must transition from
// an unobstructed view to a nearby obstacle shielding both head and torso.
export function findCover(e,enemy,point){
 try{
  const d=e.dimension,p=e.location,target=enemy.location;
  if(enemy.dimension.id!==d.id||d.id!==C.dimension||!inBounds(p,C.combat))return null;
  const dx=target.x-p.x,dz=target.z-p.z;
  if(Math.hypot(dx,dz)<4||Math.abs(p.y-Math.round(p.y))>0.1)return null;
  const eye=e.getHeadLocation().y-p.y,head=enemy.getHeadLocation(),chest={...target,y:target.y+1.1};
  const pinned=point&&onPoint(p,point);
  const sight=q=>ray(d,{...q,y:q.y+eye},chest);
  const initial=sight(p);
  const lateral=Math.abs(dx)>Math.abs(dz)?'z':'x';
  for(const axis of [lateral,lateral==='x'?'z':'x']){
   const preferred=point&&point[axis]<p[axis]?-1:1;
   for(const sign of [preferred,-preferred]){
    let prev=p,last=initial;
    for(let i=1;i<=reach;i++){
     const q={...p,[axis]:p[axis]+sign*i};
     if(!inBounds(q,C.combat)||(pinned&&!onPoint(q,point)))break;
     const hit=sight(q);
     if(!!last!==!!hit){
      const hide=hit?q:prev,peek=hit?prev:q;
      if(nearWall(hit||last,hide)){
       if(!clearLane(d,p,q))break;
       if(nearWall(ray(d,{...hide,y:hide.y+eye},head),hide)&&
          nearWall(ray(d,{...hide,y:hide.y+1.1},head),hide))return {hide,peek};
      }
     }
     prev=q;last=hit;
    }
   }
  }
 }catch{ /* The target or its chunk may have unloaded during the probe. */ }
 return null;
}
