import {system,world} from "@minecraft/server";

// Only authored façades can carry a rope. All coordinates below are arena-local.
const runs=new Map(),cooldown=new Map(),TAG="pvp:rappel",HOOK="sapi:pvp_hook";
const X=6304,Z=6336;
const faces=[];
function face(axis,wall,sign,lo,hi,roof=299,reach=1.48){
 faces.push({axis,wall,sign,lo,hi,roof,reach,along:axis==="x"?"z":"x"});
}
function house(x,z,w,h,shop=false){
 face("x",x,-1,z+1,z+h-2,299,shop?1.48:.62);
 face("x",x+w-1,1,z+1,z+h-2,299,shop?1.48:.62);
 face("z",z,-1,x+1,x+w-2);
 face("z",z+h-1,1,x+1,x+w-2);
}
for(const x of [5,63])for(const z of [6,50])house(x,z,28,24);
house(41,34,14,12,true);
// Use only the street-facing sides of the elevated crossings.
face("z",18,1,33,62,297,.62);
face("z",61,-1,33,62,297,.62);
const offset=k=>k==="x"?X:Z;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const hint=(p,text)=>p.onScreenDisplay.setActionBar(text);
const safe=fn=>{try{return fn();}catch{}};
function eligible(p,id){
 return p?.isValid&&p.dimension.id==="minecraft:overworld"&&p.hasTag("pvp:active")&&
  p.hasTag("pvp:match:"+id)&&!["pvp:dead","pvp:downed","pvp:downed_waiting","apoc:downed","pvp:protected"].some(t=>p.hasTag(t))&&
  p.location.y>=287.8&&p.location.y<301&&p.location.x>=6305&&p.location.x<6399&&p.location.z>=6337&&p.location.z<6415;
}
function plane(f){return offset(f.axis)+f.wall+(f.sign>0?1:0);}
function at(f,t,y,out=f.reach){return {[f.axis]:plane(f)+out*f.sign,[f.along]:t,y};}
function locate(p){
 const hit=p.getBlockFromViewDirection({maxDistance:12,includeLiquidBlocks:false,includePassableBlocks:false});
 if(!hit?.block||hit.block.typeId==="sapi:front_barricade")return;
 const q=hit.block.location,side=String(hit.face).toLowerCase();
 for(const f of faces){
  const t=q[f.along]-offset(f.along);
  // The shop fascia extends one block beyond its walls.
  const wall=offset(f.axis)+f.wall;
  const shop=f.axis==="x"?(f.wall===41||f.wall===54):(f.wall===34||f.wall===45);
  const lip=shop&&q.y===293&&q[f.axis]===wall+f.sign&&hit.block.typeId==="minecraft:orange_concrete";
  const pad=lip?2:shop?1:0;
  if((!lip&&q[f.axis]!==wall)||t<f.lo-pad||t>f.hi+pad||q.y<288||q.y>f.roof)continue;
  if(!(lip&&(side==="down"||side==="up"))&&side!==(f.axis==="x"?(f.sign>0?"east":"west"):(f.sign>0?"south":"north")))continue;
  if((p.location[f.axis]-plane(f))*f.sign<.28)continue;
  const line=offset(f.along)+clamp(t,f.lo,f.hi)+.5;
  const dest=at(f,line,clamp(p.location.y,288,f.roof-2));
  if(Math.hypot(dest.x-p.location.x,dest.z-p.location.z)>12)continue;
  return {f,t:line,dest};
 }
}
function anim(p,name,arms=false){
 safe(()=>p.playAnimation("animation.sapi.rope."+name,{controller:"controller.animation.sapi.rope_"+(arms?"hands":"body"),blendOutTime:.09,stopExpression:"!query.is_alive || query.all_animations_finished"}));
}
function release(s,mantle=false){
 if(!runs.delete(s.id))return;
 const p=s.p;
 cooldown.set(s.id,system.currentTick+60);
 if(!p?.isValid)return;
 safe(()=>p.removeTag(TAG));
 anim(p,"off");anim(p,"off",true);
 safe(()=>p.playSound("random.click",{pitch:.72,volume:.55}));
 if(!mantle)safe(()=>hint(p,"§7已松绳"));
}
function jump(p){return p.inputInfo.getButtonState("Jump")==="Pressed"||p.isJumping;}
function vault(s){
 const {p,f,t,pos}=s,d=p.dimension;
 const line=Math.floor(t)+.5;
 // A sill may be one block above the room. Test the aperture separately.
 for(const y of [295,294,289,288]){
  if(Math.abs(pos.y-y)>1.6)continue;
  let clear=true;const glass=[];
  for(let col=0;col<=Math.floor(f.reach)&&clear;col++){
   for(const dy of [0,1]){
    const block=d.getBlock(at(f,line,y+dy,col-.5));
    if(!col&&block?.typeId==='minecraft:light_blue_stained_glass')glass.push(block.location);
    else if(!block?.isAir){clear=false;break;}
   }
  }
  if(!clear)continue;
  for(const floorY of [y-1,y-2]){
   const landing=at(f,line,floorY+1,-1.5);
   const floor=d.getBlock({...landing,y:floorY});
   if(!floor||floor.isAir||floor.isLiquid||!d.getBlock(landing)?.isAir||
      !d.getBlock({...landing,y:landing.y+1})?.isAir)continue;
   if(glass.length){
    if(p.getHeadLocation().y<y-1)return;
    p.runCommand('scriptevent sapi:arena_hit '+glass.flatMap(q=>[q.x,q.y,q.z,10]).join(' '));
   }
   s.arc={from:{...pos},line,y,landing,i:0};
   anim(p,'vault');p.clearVelocity();return;
  }
 }
 hint(p,"§e对齐两格高的窗口再跳跃，木墙需先拆开");
}
function lineFx(s){
 const {p,f,t,pos}=s,top=f.roof+.15,low=pos.y+1;
 const d=p.dimension;
 for(let y=low;y<top;y+=.85)safe(()=>d.spawnParticle("sapi:rappel_line",at(f,t,y+.45,f.reach-.26)));
 safe(()=>d.spawnParticle("minecraft:basic_crit_particle",at(f,t,top,f.reach-.26)));
}
function tick(s,now){
 const {p,f}=s;
 if(!eligible(p,s.match)||p.isSneaking||p.inputInfo.getButtonState("Sneak")==="Pressed")return release(s);
 const a=p.location;
 if(s.arc){
  // Lift outside, travel level through the two-block gap, then settle inside.
  const {from,line,y,landing}=s.arc,i=++s.arc.i;
  if(Math.hypot(a.x-s.pos.x,a.y-s.pos.y,a.z-s.pos.z)>1.85)return release(s);
  const u=Math.min(1,i/3),v=clamp((i-3)/6,0,1),drop=clamp((i-9)/3,0,1);
  const q=at(f,from[f.along]+(line-from[f.along])*u,from.y+(y-from.y)*u+.08*Math.sin(v*Math.PI)+(landing.y-y)*drop*drop,f.reach-(f.reach+1.5)*v);
  if(!p.tryTeleport(q,{checkForBlocks:true})){
   s.arc=null;hint(p,'§e窗口被挡住了');return;
  }
  p.clearVelocity();s.pos=q;
  if(i===12)release(s,true);
  return;
 }
 if(Math.hypot(a.x-s.pos.x,a.y-s.pos.y,a.z-s.pos.z)>1.85)return release(s);
 if(s.hook===undefined||s.slot!==p.selectedSlotIndex||now%5===0){
  s.slot=p.selectedSlotIndex;
  s.hook=p.getComponent("minecraft:inventory")?.container?.getItem(s.slot)?.typeId===HOOK;
 }
 const using=s.hook;
 if(now<s.ready){
  if(!using)return release(s);
  return;
 }
 const pressed=jump(p),tap=pressed&&!s.jump;s.jump=pressed;
 let next,mode="hang";
 const pulling=!s.attached;
 if(pulling){
  const v=s.dest,gap=Math.hypot(v.x-a.x,v.y-a.y,v.z-a.z);
  const k=Math.min(1,.42/(gap||1));
  next={x:a.x+(v.x-a.x)*k,y:a.y+(v.y-a.y)*k,z:a.z+(v.z-a.z)*k};
  if(k===1){
   s.attached=true;p.addTag(TAG);
   hint(p,"§6前后升降  左右横移  §f跳跃翻窗  潜行松绳");
   safe(()=>p.playSound("random.orb",{volume:.35,pitch:.75}));
  }
 }else{
  if(tap){vault(s);if(s.arc||!runs.has(s.id))return;}
  const mv=p.inputInfo.getMovementVector();
  const climb=Math.abs(mv.y)>.16?clamp(mv.y,-1,1):0;
  const across=Math.abs(mv.x)>.16?clamp(mv.x,-1,1):0;
  // Movement X is positive for left. Reverse lateral travel when looking away.
  const view=p.getViewDirection?.();
  const dir=(f.axis==="x"?f.sign:-f.sign)*(view&&view[f.axis]*f.sign>.1?-1:1);
  const t=clamp(s.t+dir*across*.10,offset(f.along)+f.lo+.4,offset(f.along)+f.hi+.6);
  const y=clamp(s.pos.y+climb*(climb>0 ? .125 : .175),288,f.roof-1.9);
  next=at(f,t,y);
  mode=climb>0?"up":climb<0?"down":across?"side":"hang";
 }
 // Only teleport to latch or vault. Repeated teleports reset client mouse look.
 if(pulling){
  if(!p.tryTeleport(next,{checkForBlocks:true})){release(s);return hint(p,"§e前方有遮挡，换个位置挂接");}
  p.clearVelocity();
 }else{
  const delta={x:next.x-a.x,y:next.y-a.y,z:next.z-a.z};
  if(Math.hypot(delta.x,delta.y,delta.z)>.65){
   next={...s.pos,y:clamp(a.y,288,f.roof-1.9),[f.along]:a[f.along]};
   delta.y=next.y-a.y;delta[f.along]=0;mode="hang";
  }
  p.clearVelocity();
  p.applyImpulse({x:clamp(delta.x,-.24,.24),y:clamp(delta.y,-.24,.24),z:clamp(delta.z,-.24,.24)});
 }
 s.pos=next;
 if(!s.attached)return;
 s.t=next[f.along];
 if(s.mode!==mode||s.using!==using||now>=s.poseAt){
  anim(p,mode);anim(p,using?"grip":"off",true);
  s.mode=mode;s.using=using;s.poseAt=now+16;
 }
 if(now%5===0)lineFx(s);
 if(mode!=="hang"&&now%12===0)safe(()=>p.playSound("step.cloth",{volume:.45,pitch:1.25}));
}
let job;
function run(){
 for(const s of runs.values())try{tick(s,system.currentTick);}catch{release(s);}
 if(!runs.size){system.clearRun(job);job=undefined;}
}
export function useRappel(p,match){
 if(!p?.isValid||p.typeId!=="minecraft:player"||runs.has(p.id))return;
 const now=system.currentTick;
 if(!eligible(p,match))return hint(p,"§7比赛中结束出生保护后可挂接外墙");
 const held=p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex);
 if(held?.typeId!==HOOK||!held.getLore().includes("PVP_MATCH:"+match))return;
 const left=(cooldown.get(p.id)||0)-now;
 if(left>0)return hint(p,"§7钩锁冷却 "+Math.ceil(left/20)+" 秒");
 const contact=locate(p);
 if(!contact)return hint(p,"§e瞄准 12 格内的外墙、便利店橙色挑檐或连桥外侧");
 const s={...contact,id:p.id,p,match,pos:p.location,ready:now+12,jump:jump(p)};
 runs.set(p.id,s);
 if(job===undefined)job=system.runInterval(run,1);
 anim(p,"cast",true);hint(p,"§6挂接中 · 潜行取消");
 safe(()=>p.playSound("random.bow",{volume:.65,pitch:.8}));
}
world.afterEvents.playerLeave.subscribe(({playerId})=>{runs.delete(playerId);cooldown.delete(playerId);});
world.afterEvents.playerSpawn.subscribe(({player:p})=>{
 const s=runs.get(p.id);if(s)release(s);
 if(p.hasTag(TAG))p.removeTag(TAG);
});

