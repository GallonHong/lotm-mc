// A four-second tether. Capture once, then visit only the original visible targets.
// No ticking entities, AI state changes, teleportation or lasting entity tags.
export function createTeslaSkill({now,targets,valid,hit,fx,sound,bolt,clipSegment,animate}) {
 const stunned = new Map(); // Different Script API wrappers may represent the same target.
 function prune(){
  for(const [id,end] of stunned)if(end<=now())stunned.delete(id);
 }
 function tier(e) {
  if(e.hasTag('weekly:boss') || (e.typeId.startsWith('apoc_boss:') &&
     e.getProperty?.('apoc_boss:weekly_instance')===true))return 2;
  if(e.typeId.startsWith('apoc_boss:') || e.hasTag('apoc_extraction_boss') ||
    e.hasTag('apoc_patrol_captain') || e.hasTag('daily_imperial_captain') ||
    e.matches?.({families:['boss']}))return 1;
  return 0;
 }
 function immobilize(e,rank,ticks) {
  if(e.hasTag?.('tg:dbss_possessed'))return;
  if(!rank)stunned.set(e.id,Math.max(stunned.get(e.id)??0,now()+ticks));
  try{
   e.addEffect('slowness',ticks,{amplifier:[7,3,0][rank],showParticles:false});
   if(!rank)e.addEffect('weakness',ticks,{amplifier:6,showParticles:false});
  }catch{}
 }
 function pulse(p,a,first) {
  let last=a.o;
  for(const [id,{e,rank}] of a.locked) {
   if(!valid(p,e)){a.locked.delete(id);continue;}
   const pos=e.getHeadLocation();
   if(Math.hypot(pos.x-a.o.x,pos.y-a.o.y,pos.z-a.o.z)>11 ||
     (!first&&clipSegment(p.dimension,a.o,pos).blocked)){a.locked.delete(id);continue;}
   immobilize(e,rank,Math.min(11,a.end-now()));
   fx(p,'tesla_cage',{...e.location,y:e.location.y+.2});
   if(first||a.frame%2===0){
    bolt(p,clipSegment(p.dimension,last,pos).blocked?a.o:last,pos);
    last=pos;
   }
  }
  if(a.frame%2===0)fx(p,'storm_circle',{...a.o,y:a.o.y-.88});
  a.frame++;a.next=now()+10;
 }
 function collapse(p,s,a){
  const final=now()>=a.end;
  if(final){
   s.storm=null;fx(p,'storm_wave',a.o);sound(p,'test_gun.fx_thunder',a.o);
  }
  for(const [id,{e,rank}] of a.locked){
   if(!valid(p,e)){a.locked.delete(id);continue;}
   const pos=e.getHeadLocation(),dx=a.o.x-pos.x,dz=a.o.z-pos.z;
   const r=Math.hypot(dx,dz);
   if(r>11||Math.abs(pos.y-a.o.y)>6||clipSegment(p.dimension,a.o,pos).blocked){
    a.locked.delete(id);continue;
   }
   if(final){
    fx(p,'storm_pop',pos);
    hit(p,a.g,e,100,pos);
   }else if(!rank&&r>.85&&!e.hasTag?.("daily:boss_steady")){
    // Native physics preserves collision with fences, walls, stairs and other mobs.
    const f=Math.min(.52,(r-.85)*.14)/r;
    try{e.applyImpulse({x:dx*f,y:.055,z:dz*f});}catch{}
   }
  }
  a.next=now()+2;
 }
 return {
  blocks:e=>!!e&&!e.hasTag?.('tg:dbss_possessed')&&(stunned.get(e.id)??0)>now(),
  start(p,s,g,o) {
   prune(); const locked=new Map();
   for(const {e} of targets(p,o,9,12)){
    if(locked.size===12)break;
    if(valid(p,e))locked.set(e.id,{e,rank:tier(e)});
   }
   if(!locked.size){
    try{p.sendMessage('§7雷霆禁锢范围内没有可锁定的敌人。');}catch{}
    return false;
   }
   const a=s.storm={g,o,locked,start:now(),end:now()+80,frame:0};
   animate?.(p,g);
   fx(p,'storm_wave',o);sound(p,'test_gun.fx_storm',o);pulse(p,a,true);
   return true;
  },
  reverse(p,s){
   const a=s.storm;
   if(!a||a.pull||now()<a.start+5||now()>=a.end||!a.locked.size)return false;
   a.pull=true;a.end=now()+10;
   animate?.(p,a.g);sound(p,'test_gun.fx_spark',a.o,.76);fx(p,'tesla_reverse',a.o);
   collapse(p,s,a);return true;
  },
  tick(p,s){
   const a=s.storm;
   if(!a)return;
   if(!a.locked.size||(!a.pull&&now()>=a.end)){s.storm=null;prune();return;}
   if(now()<a.next)return;
   if(a.pull)collapse(p,s,a);
   else pulse(p,a,false);
  }
 };
}
