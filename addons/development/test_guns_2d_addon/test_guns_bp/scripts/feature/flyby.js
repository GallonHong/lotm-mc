// A single visual actor. The gameplay area stays fixed even if the caller turns.
const at=(a,z,x=0,y=0)=>({x:a.o.x+a.v.x*z+a.v.z*x,y:a.o.y+y,z:a.o.z+a.v.z*z-a.v.x*x});
function top(dim,pos){
 try { return dim.getTopmostBlock({x:Math.floor(pos.x),z:Math.floor(pos.z)})?.location.y; }
 catch { return undefined; } // Never load chunks for a distant effect.
}
function ground(dim,pos){
 const y=top(dim,pos);
 return y==null?null:{...pos,y:y+1.08};
}
export function createFlyby({now,valid,hit,fx,sound,streak}){
 function clear(s){
  try{s.air?.plane?.remove();}catch{}
  s.air=null;
 }
 function start(p,s,g){
  const o={...p.location},dim=p.dimension,roof=top(dim,o);
  if(roof==null||roof>=p.getHeadLocation().y||dim.id==='minecraft:nether'){
   p.sendMessage('§c天火支援需要开阔天空，请到室外呼叫。');return false;
  }
  const yaw=p.getRotation().y,angle=yaw*Math.PI/180;
  const a={o,g,yaw,v:{x:-Math.sin(angle),z:Math.cos(angle)},start:now(),end:now()+140,seen:new Set(),check:0};
  // Sample the skyline once. Keep a constant altitude until the exit climb.
  a.alt=25;
  for(let z=-24;z<=72;z+=12){
   const y=top(dim,at(a,z));if(y!=null)a.alt=Math.max(a.alt,y-o.y+10);
  }
  if(o.y+a.alt+8>=(dim.heightRange?.max??320)){
   p.sendMessage('§c高度不足，无法呼叫天火支援。');return false;
  }
  s.air=a;
  sound(p,'test_gun.flyby_radio',o);
  return true;
 }
 function band(p,a,i){
  // Overlap adjacent strips for moving targets. A trailing pass retries rejected hits.
  const dim=p.dimension,lo=Math.max(0,i*5-2),hi=Math.min(60,i*5+7),half=(hi-lo)/2;
  // A narrow query per band, followed by an exact oriented rectangle test.
  const center=at(a,lo+half);
  const rx=Math.abs(a.v.x)*half+Math.abs(a.v.z)*10.5+1;
  const rz=Math.abs(a.v.z)*half+Math.abs(a.v.x)*10.5+1;
  let enemies;
  try{enemies=dim.getEntities({location:{x:center.x-rx,y:center.y-24,z:center.z-rz},volume:{x:2*rx,y:24+a.alt,z:2*rz},excludeTypes:['minecraft:item','minecraft:xp_orb']});}catch{return;}
  for(const e of enemies){
   try{
    if(a.seen.has(e.id))continue;
    const q=e.location,dx=q.x-a.o.x,dz=q.z-a.o.z;
    const z=dx*a.v.x+dz*a.v.z,x=dx*a.v.z-dz*a.v.x;
    if(Math.abs(x)>10.500001||z<lo-1e-6||z>hi+1e-6||!valid(p,e))continue;
    const pos=e.getHeadLocation(),roof=top(dim,pos);
    if(roof==null||roof>=pos.y||pos.y>=a.o.y+a.alt)continue;
    const boss=e.typeId.startsWith('apoc_boss:')||e.matches({families:['boss']});
    const weekly=e.hasTag('weekly:boss')||e.typeId.startsWith('apoc_boss:')&&e.getProperty?.('apoc_boss:weekly_instance');
    const hp=e.getComponent('minecraft:health')?.effectiveMax??1000;
    const damage=weekly?Math.min(80,hp*.03):boss?Math.min(160,hp*.15):175;
    if(hit(p,a.g,e,damage,pos))a.seen.add(e.id);
   }catch{}
  }
 }
 function tick(p,s){
  const a=s.air,t=now()-a.start,dim=p.dimension;
  if(t>=140||Math.hypot(p.location.x-a.o.x,p.location.z-a.o.z)>96){clear(s);return;}
  if(t<40&&t%4===0){
   for(const x of [-10,10]){
    const o=ground(dim,at(a,3+t*1.5,x));if(o)fx(p,'air_mark',o);
   }
  }
  if(t>=6&&!a.engine){a.engine=true;sound(p,'test_gun.flyby_engine',p.location);}
  if(t>=40&&t<100&&!a.strafe){a.strafe=true;sound(p,'test_gun.flyby_strafe',p.location);}
  const plane=at(a,t-42,0,a.alt+Math.max(0,t-102)*.18);
  if(t>=12&&t<=124){
   try{
    if(!a.plane&&t<=42&&t%5===2)a.plane=dim.spawnEntity('test_gun:flyby',plane);
    a.plane?.teleport(plane,{rotation:{x:t>102?-10:0,y:a.yaw}});
   }catch{}
   if(t===124){try{a.plane?.remove();}catch{} a.plane=null;}
  }
  if(t<40||t>=104)return;
  // Each strip has two scheduled checks, four ticks apart. Catch up after a skipped tick.
  while(a.check<24){
   const n=a.check,i=n>>1;
   if(t<40+5*i+4*(n%2))break;
   a.check=n+1;
   band(p,a,i);
  }
  if(t>=100)return;
  const i=Math.floor((t-40)/5),j=(t-40)%5;
  const x=(i%2?-1:1)*(j-2)*4.45+Math.sin(i*19+j)*.62;
  const o=ground(dim,at(a,t-39.5,x));
  if(!o)return;
  streak(p,plane,o);fx(p,'air_splash',o);
  if(j===2){fx(p,'air_plume',o);sound(p,'test_gun.flyby_impact',o,.9+(i%4)*.06);}
 }
 return {start,tick,clear};
}

