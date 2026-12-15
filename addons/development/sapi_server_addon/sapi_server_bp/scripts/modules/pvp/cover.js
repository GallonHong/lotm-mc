import {BlockPermutation,ItemStack,system,world} from '@minecraft/server';
import {blockLabel,clearLabels} from '../coverLabels.js';
import {PVP_CONFIG as C,inBounds,marker} from './rules.js';
import {ORIGIN,RESERVED,DEFENSE_CELLS} from './district.generated.js';
import {ARENA_TILES} from './arena.generated.js';
import {SURVIVAL_MELEE} from '../../data/survivalMelee.js';

export const TIMBER='sapi:pvp_timber';
const PANEL='sapi:front_panel',GRATE='sapi:front_grate',WALL='sapi:front_barricade',AIR='minecraft:air';
const maxima=new Map([[PANEL,30],[WALL,100],['minecraft:spruce_planks',60],['minecraft:light_blue_stained_glass',10]]);
const originals=[AIR,...maxima.keys(),GRATE],reserved=new Set(RESERVED);
const state=new WeakMap(),[ox,oy,oz]=ORIGIN;
const key=({x,y,z})=>x-ox+96*(z-oz+80*(y-oy+8));
const unpack=k=>({x:ox+k%96,z:oz+Math.floor(k/96)%80,y:oy-8+Math.floor(k/(96*80))});
const district=p=>p&&inBounds(p)&&[p.x,p.y,p.z].every(Number.isSafeInteger);
const tileIndex=p=>(p.x>=ox+48?2:0)+(p.z>=oz+40?1:0);
const recordKey=i=>'pvp:district_cells_'+i;
function runtime(m){
 let r=state.get(m);
 if(!r){r={hp:new Map(),owner:new Map(),used:new Set(),tiles:new Map(),last:new Map(),repairs:new Map()};state.set(m,r);}
 return r;
}
export const isCover=b=>!!b&&district(b.location)&&maxima.has(b.typeId);
function eligible(m,e){
 return m?.phase==='ACTIVE'&&e?.dimension?.id===C.dimension&&e.hasTag('pvp:active')&&e.hasTag('pvp:match:'+m.id)&&
  !e.hasTag('pvp:protected')&&!e.hasTag('pvp:downed')&&!e.hasTag('pvp:dead')&&inBounds(e.location,C.combat);
}
// Store each original just once, even when a grate is patched and broken again.
// Each tile has a separate compact write-ahead journal. No per-hit match serialization.
function change(m,b,newId){
 const r=runtime(m),p=b.location,k=key(p);
 if(!district(p)||!originals.includes(b.typeId))return false;
 if(!r.used.has(k)){
  const idx=tileIndex(p);
  const log=r.tiles.get(idx)||[];
  const code=k*8+originals.indexOf(b.typeId);
  log.push(code);
  try{
   world.setDynamicProperty(recordKey(idx),JSON.stringify([m.id,log]));
  }catch(err){log.pop();throw err;}
  r.tiles.set(idx,log);r.used.add(k);
 }
 b.setType(newId);
 r.hp.delete(k);r.owner.delete(k);
 blockLabel('arena',b,0,1);
 return true;
}
export function damageCover(m,actor,row){
 if(!eligible(m,actor))return false;
 const [x,y,z,power]=row,p={x,y,z},a=actor.location;
 if(!district(p)||!Number.isFinite(power)||power<=0||power>10000||Math.hypot(a.x-x,a.y-y,a.z-z)>130)return false;
 const b=actor.dimension.getBlock(p),id=b?.typeId,max=maxima.get(id);
 if(!max)return false;
 const r=runtime(m),k=key(p),left=(r.hp.get(k)??max)-power;
 if(left>0){r.hp.set(k,left);blockLabel('arena',b,left,max);return true;}
 const fresh=!r.used.has(k);
 if(!change(m,b,id===PANEL?GRATE:AIR))return false;
 const site=m.points?.[0];
 if(fresh&&site&&id!==WALL&&Math.hypot(x+.5-site.x,z+.5-site.z)<=8&&Math.abs(y-site.y)<=6){
  const seat=m.stats?.[actor.id]||m.botStats?.[actor.getTags?.().find(t=>t.startsWith('pvp:seat:'))?.slice(9)];
  if(seat)seat.breaches=(seat.breaches||0)+1;
 }
 if(id===PANEL)r.repairs.set(k,p);
 try{b.dimension.playSound(id.endsWith('glass')?'random.glass':'dig.wood',p,{volume:.6});}catch{}
 return true;
}
// Only a live throw schedules work. Each step traces one segment and stops at solid cover.
const clouds=[];
export function obscured(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,n=dx*dx+dy*dy+dz*dz;
 for(const c of clouds){
  const t=Math.max(0,Math.min(1,((c.x-a.x)*dx+(c.y-a.y)*dy+(c.z-a.z)*dz)/(n||1)));
  if(Math.hypot(a.x+dx*t-c.x,a.y+dy*t-c.y,a.z+dz*t-c.z)<3)return true;
 }
 return false;
}
function smoke(d,at,m){
 const c={...at,y:at.y+1},until=system.currentTick+160;
 clouds.push(c);
 function pulse(){
  if(m.phase!=='ACTIVE'||system.currentTick>=until){clouds.splice(clouds.indexOf(c),1);return;}
  try{d.spawnParticle('sapi:arena_smoke',c);}catch{}
  system.runTimeout(pulse,10);
 }
 pulse();
}
const fieldCooldown=new Map();
const casting=new Set();
function tossPose(p,clip){
 try{p.playAnimation('animation.sapi.'+clip,{controller:'controller.animation.sapi.toss',blendOutTime:.05,stopExpression:'!q.is_alive || q.any_animation_finished'});}catch{}
}
export function throwFrag(m,p,current,allowed){
 if(!current()||(m?(!eligible(m,p)||!m.players.includes(p.id)):!allowed))return;
 const inv=p.getComponent('minecraft:inventory')?.container,slot=p.selectedSlotIndex;
 const item=inv?.getItem(slot),id=p.id;
 const validItem=it=>it?.typeId===item?.typeId&&(m?it.getLore().includes(marker(m.id)):!it.getLore().some(t=>t.startsWith('PVP_MATCH:')));
 if(casting.has(id)||!['sapi:pvp_frag','sapi:pvp_flash','sapi:pvp_smoke'].includes(item?.typeId)||!validItem(item))return;
 if(!m&&fieldCooldown.get(id)>system.currentTick){
  p.onScreenDisplay.setActionBar('§e投掷物冷却 '+Math.ceil((fieldCooldown.get(id)-system.currentTick)/20)+' 秒');return;
 }
 casting.add(id);
 tossPose(p,'toss');
 // Only check the five-tick wind-up. A switch away and back must cancel too.
 let ticks=0;
 function windup(){
  let pending=false;
  try{
   if(!current())return;
   if((m&&!eligible(m,p))||slot!==p.selectedSlotIndex){tossPose(p,'toss_cancel');return;}
   if(++ticks<5){system.runTimeout(windup,1);pending=true;return;}
   const check=inv.getItem(slot);
   if(!validItem(check)){tossPose(p,'toss_cancel');return;}
   const v=p.getViewDirection();
   if(!m){
    const creative=String(p.getGameMode()).toLowerCase()==='creative';
    if(!creative){if(check.amount>1){check.amount--;inv.setItem(slot,check);}else inv.setItem(slot,undefined);}
    const until=system.currentTick+100;
    fieldCooldown.set(id,until);
    system.runTimeout(()=>{if(fieldCooldown.get(id)===until)fieldCooldown.delete(id);},100);
   }else inv.setItem(slot,undefined);
   fly(m,p,current,item,v,32,allowed);
  }finally{if(!pending)casting.delete(id);}
 }
 system.runTimeout(windup,1);
}
export function tossBot(m,p,current,typeId,target){
 if(!current()||!eligible(m,p)||!p.hasTag('pvp:bot'))return;
 const a=p.getHeadLocation(),x=target.x-a.x,y=target.y-a.y,z=target.z-a.z;
 const n=Math.max(1,Math.ceil(Math.hypot(x,y,z)));
 fly(m,p,current,{typeId},{x:x/n,y:y/n,z:z/n},n);
}
function fieldEffect(p,item,d,at,cell,allowed,current){
 const id=item.typeId;
 const smoke=id==='sapi:pvp_smoke',flash=id==='sapi:pvp_flash';
 try{d.playSound(smoke?'random.fizz':'random.explode',at,{volume:.75,pitch:flash?1.5:1});}catch{}
 if(!smoke)try{d.spawnParticle(flash?'test_gun:arc_spark':'minecraft:large_explosion',at);}catch{}
 if(!flash&&!smoke&&cell&&p.hasTag('sapi_manor_raider')&&allowed(cell)){
  p.runCommand('scriptevent sapi:manor_hit burst '+[cell.x,cell.y,cell.z,60,30].join(' '));
 }
 const center=smoke?{...at,y:at.y+1}:at;
 let remaining=smoke?16:1;
 function pulse(){
  if(!current()||!allowed(center))return;
  if(smoke)try{d.spawnParticle('sapi:arena_smoke',center);}catch{}
  for(const t of d.getEntities({location:center,maxDistance:smoke?3:flash?7:4})){
   try{
    if(!(/^(apoc:infected_|apoc:raider_|apoc:imperial_patrol$|daily:archive_deserter$)/.test(t.typeId))||!allowed(t.location))continue;
    const h=t.getHeadLocation(),x=h.x-center.x,y=h.y-center.y,z=h.z-center.z,n=Math.hypot(x,y,z);
    if(n>.1&&d.getBlockFromRay(center,{x:x/n,y:y/n,z:z/n},{maxDistance:n-.05,includePassableBlocks:false}))continue;
    if(smoke)t.addEffect('blindness',12,{amplifier:0,showParticles:false});
    else if(flash)d.runCommand('scriptevent pvp:field_flash '+JSON.stringify({id:t.id}));
    else t.applyDamage(40,{cause:'entityExplosion',damagingEntity:p});
   }catch{}
  }
  if(--remaining>0)system.runTimeout(pulse,10);
 }
 pulse();
}
function fly(m,p,current,item,v,duration=32,allowed){
 const d=p.dimension;
 let a=p.getHeadLocation(),vy=v.y+(duration===32 ? .18 : Math.min(.25,(duration-1)*.0275)),ticks=0;
 function step(){
  if(!current()||(m&&(!eligible(m,p)||(!m.players.includes(p.id)&&!p.hasTag('pvp:bot')))))return;
  const n=Math.hypot(v.x,vy,v.z);
  const dir=n>0?{x:v.x/n,y:vy/n,z:v.z/n}:{x:0,y:-1,z:0};
  const hit=d.getBlockFromRay(a,dir,{maxDistance:Math.max(.001,n),includePassableBlocks:false,includeLiquidBlocks:false});
  const before=a;
  a=hit?.block.location??{x:a.x+v.x,y:a.y+vy,z:a.z+v.z};
  if(m?!inBounds(a):!allowed(a))return;
  vy-=.055;
  if(!hit&&++ticks<duration){
   try{d.spawnParticle('minecraft:basic_crit_particle',a);}catch{}
   system.run(step);return;
  }
  const x=Math.floor(a.x),y=Math.floor(a.y),z=Math.floor(a.z);
  const at=hit?before:a;
  if(!m)return fieldEffect(p,item,d,at,hit?.block?.location,allowed,current);
  if(item.typeId!=='sapi:pvp_frag'){
   try{d.playSound('random.fizz',at,{volume:.8,pitch:1.4});}catch{}
   if(item.typeId==='sapi:pvp_smoke')smoke(d,at,m);
   else d.runCommand('scriptevent pvp:flash '+JSON.stringify({playerId:p.id,matchId:m.id,at,bot:p.typeId==='apoc:pvp_bot'}));
   return;
  }
  damageCover(m,p,[x,y,z,60]);
  for(const s of [-1,1]){
   damageCover(m,p,[x+s,y,z,30]);damageCover(m,p,[x,y+s,z,30]);damageCover(m,p,[x,y,z+s,30]);
  }
  const center={x:x+.5,y:y+.5,z:z+.5};
  try{d.playSound('random.explode',center,{volume:.7,pitch:1.3});d.spawnParticle('minecraft:large_explosion',center);}catch{}
 }
 step();
}
export function meleeCover(m,p,args){
 if(!m?.players.includes(p?.id)||!eligible(m,p)||args.length!==5)return;
 const [x,y,z,id,hot]=args,spec=SURVIVAL_MELEE[id];
 if(!spec||!Number.isFinite(spec.block))return;
 const held=p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex);
 if(held?.typeId!==id||!held.getLore().includes(marker(m.id)))return;
 const at={x:Number(x),y:Number(y),z:Number(z)},origin=p.getHeadLocation();
 if(!district(at)||Math.hypot(origin.x-at.x-.5,origin.y-at.y-.5,origin.z-at.z-.5)>spec.range+1)return;
 const now=system.currentTick,r=runtime(m);
 if(now<(r.last.get(p.id)??0))return;
 r.last.set(p.id,now+Math.max(2,Math.min(spec.recovery,spec.heavy.recovery)-1));
 damageCover(m,p,[at.x,at.y,at.z,spec.block*(id==='test_gun:chainsaw'&&hot==='1'?1.4:1)]);
}
export function timberItem(mId,n){
 if(n<1)return undefined;
 const item=new ItemStack(TIMBER,n);
 item.setLore(['§7地面、门口或台阶可布防 · 点击钢架修复','§7潜行点击收回自己的完好木障',marker(mId)]);
 item.lockMode='slot';item.keepOnDeath=true;
 return item;
}
const steps={up:[0,1,0],down:[0,-1,0],east:[1,0,0],west:[-1,0,0],north:[0,0,-1],south:[0,0,1]};
function clearOfActors(d,p){
 const center={x:p.x+.5,y:p.y+.5,z:p.z+.5};
 for(const actor of d.getEntities({location:center,maxDistance:2.6})){
  if(actor.typeId!=='minecraft:player'&&actor.typeId!=='apoc:pvp_bot')continue;
  const loc=actor.location;
  if(Math.abs(loc.x-center.x)<.84&&Math.abs(loc.z-center.z)<.84&&loc.y<p.y+1&&loc.y+1.9>p.y)return false;
 }
 return true;
}
function mayPlace(d,p){
 if(!district(p)||!inBounds(p,C.combat)||p.y>=oy+12||p.z<oz+7||p.z>=oz+73)return false;
 const below=d.getBlock({...p,y:p.y-1});
 if(!below||below.isAir||below.isLiquid)return false;
 const base={...p,y:p.y-(below.typeId===WALL?1:0)};
 // Routes are traversable by breaching a barricade. The surveyed stair cells
 // also permit intermediate elevations, without letting players stack on props.
 if(![oy-6,oy,oy+6].includes(base.y)&&!reserved.has(key(base)))return false;
 const support=d.getBlock({...base,y:base.y-1});
 return !!support&&!support.isAir&&!support.isLiquid&&support.typeId!==WALL&&clearOfActors(d,p);
}
// All inventories are session copies. A block has a single owner until removed or hit.
function build(m,actor,id,p,refund=false){
 const r=runtime(m),row=m.stats[id]||m.botStats[id],d=actor.dimension,k=key(p);
 if(!row||!eligible(m,actor)||!district(p))return false;
 const b=d.getBlock(p),left=row.timber??C.timber;
 if(!b)return false;
 if(refund){
  if(b.typeId!==WALL||r.owner.get(k)!==id||r.hp.has(k)||left>=C.timber||d.getBlock({...p,y:p.y+1})?.typeId===WALL)return false;
  if(!change(m,b,AIR))return false;
  row.timber=left+1;
 }else{
  if(left<1)return false;
  if(b.typeId===GRATE){
   if(!change(m,b,PANEL))return false;
   r.repairs.delete(k);
  }else{
   if(!b.isAir||!mayPlace(d,p)||!change(m,b,WALL))return false;
   r.owner.set(k,id);
  }
  row.timber=left-1;
 }
 try{d.playSound('dig.wood',p,{volume:.6,pitch:refund?.75:1.15});}catch{}
 return true;
}
export function useTimber(m,p,hit){
 if(!eligible(m,p)||!m.players.includes(p.id))return;
 const row=m.stats[p.id],d=p.dimension,inv=p.getComponent('minecraft:inventory')?.container;
 if(!inv||!row||!hit?.block)return;
 const item=inv.getItem(p.selectedSlotIndex),owned=item?.typeId===TIMBER&&item.getLore().includes(marker(m.id));
 const origin=hit.block.location,eye=p.getHeadLocation();
 if(!district(origin)||Math.hypot(eye.x-origin.x-.5,eye.y-origin.y-.5,eye.z-origin.z-.5)>6)return;
 const r=runtime(m),now=system.currentTick;
 if(now<(r.last.get('build:'+p.id)??0))return;
 r.last.set('build:'+p.id,now+4);
 const clicked=d.getBlock(origin);
 if(!clicked)return;
 const refund=p.isSneaking&&clicked.typeId===WALL;
 if(!owned&&!(refund&&!item))return;
 let slot=p.selectedSlotIndex;
 if(!owned){
  for(let i=0;i<inv.size;i++)if(inv.getItem(i)?.typeId===TIMBER){slot=i;break;}
 }
 let at=origin;
 if(!refund&&clicked.typeId!==GRATE){
  const delta=steps[String(hit.face).toLowerCase()];
  if(!delta)return;
  at={x:origin.x+delta[0],y:origin.y+delta[1],z:origin.z+delta[2]};
 }
 if(!refund&&clicked.typeId!==GRATE){
  const below=d.getBlock({...at,y:at.y-1});
  let reason;
  if(!district(at)||!inBounds(at,C.combat)||at.z<oz+7||at.z>=oz+73)reason='出生区和场外不能布防';
  else if(!d.getBlock(at)?.isAir)reason='这里已有方块';
  else if(!below||below.isAir||below.isLiquid)reason='木障需要放在地面或另一块木障上';
  else if(below.typeId===WALL&&d.getBlock({...at,y:at.y-2})?.typeId===WALL)reason='木障最多叠两层';
  if(reason)return p.onScreenDisplay.setActionBar('§7'+reason);
 }
 if(build(m,p,p.id,at,refund)){
  inv.setItem(slot,timberItem(m.id,row.timber));
  p.onScreenDisplay.setActionBar('§6布防木料 · '+row.timber+' / '+C.timber);
 }else p.onScreenDisplay.setActionBar(refund?'§7只能收回自己的完好木障，请从顶层开始':'§7请选空着的地面或台阶，避开人物');
}
// Door thresholds from the arena builder; never scan a room for exits in play.
const entries={
 A1:[[25,19,0,1,2],[15,21,0,1,2],[17,29,1,0,3]],
 A2:[[73,16,0,1,3],[81,22,1,0,2],[82,17,0,1,2]],
 C1:[[47,34,1,0,3],[47,45,1,0,3],[41,38,0,1,3],[54,38,0,1,3]],
 C2:[[43,37,0,1,2],[52,41,0,1,2],[46,35,1,0,2],[48,44,1,0,2]]
};
for(const [a,b] of [['A1','B1'],['A2','B2']])entries[b]=entries[a].map(([x,z,dx,dz,n])=>[95-x,79-z,-dx,-dz,n]);
function guardEntry(m,b,point,r,now){
 const gates=entries[point.id];
 if(!gates||point.contested||point.upcoming||b.order?.direct)return false;
 const d=b.e.dimension,loc=b.e.location,row=m.botStats[b.id],team=row.team||b.team;
 const seen=now-b.visualSample?.tick<120?b.visualSample:null;
 const danger=seen||(team==='red'?C.blue:C.red);
 const home=team==='red'?C.red:C.blue;
 const options=gates.map(([x,z,dx,dz,n],index)=>{
  const cells=Array.from({length:n},(_,k)=>({x:ox+x+dx*k,y:point.y,z:oz+z+dz*k}));
  const mid=cells[1],gap=q=>Math.hypot(mid.x+.5-q.x,mid.z+.5-q.z);
  return {cells,index,mid,gap:gap(loc),exit:gap(home),score:gap(danger)+gap(loc)*.3};
 });
 const exit=options.reduce((a,c)=>a.exit<c.exit?a:c);
 r.doors??=new Map();
 const key=team+':'+point.id+':'+point.stage;
 const lock=r.doors.get(key);
 if(lock&&lock.until>now&&lock.id!==b.id)return false;
 for(const gate of options.sort((a,c)=>a.score-c.score)){
  if(gate===exit||gate.gap>4.6||Math.abs(loc.y-point.y)>1||
     (lock&&lock.until>now&&lock.index!==gate.index))continue;
  const nearby=d.getEntities({location:gate.mid,maxDistance:3});
  if(nearby.some(e=>e.id!==b.e.id&&(e.typeId==='minecraft:player'||e.typeId==='apoc:pvp_bot')&&e.hasTag?.('pvp:team:'+team)))continue;
  // No placements through a partition. A teammate can still cancel a plan by stepping into the door.
  for(const h of [0,1])for(const cell of gate.cells){
   const p={...cell,y:cell.y+h};
   const gap=Math.hypot(p.x+.5-loc.x,p.z+.5-loc.z,p.y-loc.y);
   if(gap>4.6||!d.getBlock(p)?.isAir)continue;
   if(h&&d.getBlock(cell)?.typeId!==WALL)continue;
   const eye=b.e.getHeadLocation?.();
   if(eye&&d.getBlockFromRay){
    const v={x:p.x+.5-eye.x,y:p.y+.5-eye.y,z:p.z+.5-eye.z},n=Math.hypot(v.x,v.y,v.z);
    if(n<.2||d.getBlockFromRay(eye,{x:v.x/n,y:v.y/n,z:v.z/n},{maxDistance:n-.1,includePassableBlocks:false}))continue;
   }
   if(!build(m,b.e,b.id,p))continue;
   r.doors.set(key,{index:gate.index,id:b.id,until:now+100});
   b.buildAt=now+16;b.requestBuild=false;b.builtAtSite=point.id;return true;
  }
 }
 return false;
}
// One scheduled decision per seat near the assigned site. No searches through arena blocks.
export function botFortify(m,b,point,now){
 const row=m.botStats[b.id];
 if(!row||row.duty!=='defend'||!eligible(m,b.e)||(row.timber??C.timber)<1||b.downUntil||b.rescuing||b.focus||b.order?.direct)return;
 if(now<(b.buildAt??0))return;
 b.buildAt=now+60;
 const loc=b.e.location,near=p=>Math.hypot(loc.x-p.x-.5,loc.z-p.z-.5,loc.y-p.y)<4.6;
 if(Math.hypot(loc.x-point.x,loc.z-point.z,loc.y-point.y)>5)return;
 const r=runtime(m);
 // Inspect only the nearby damage journal, never the whole arena.
 const x=Math.floor(loc.x),y=Math.floor(loc.y)-1,z=Math.floor(loc.z);
 if(r.repairs.size){
  let nearest,dist=Infinity;
  for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
   const q=r.repairs.get(key({x:x+dx,y,z:z+dz}));
   if(!q)continue;
   const gap=(q.x+.5-loc.x)**2+(q.z+.5-loc.z)**2;
   if(gap<dist){nearest=q;dist=gap;}
  }
  if(nearest&&build(m,b.e,b.id,nearest)){b.buildAt=now+80;return;}
 }
 if(guardEntry(m,b,point,r,now))return;
 if(b.builtAtSite===point.id&&!b.requestBuild)return;
 const cells=DEFENSE_CELLS[point.id]||[];
 for(let i=0;i<cells.length;i++){
  const [x,y,z]=cells[(b.index+i)%cells.length],p={x,y,z};
  if(near(p)&&build(m,b.e,b.id,p)){
   b.builtAtSite=point.id;b.requestBuild=false;b.buildAt=now+220;return;
  }
 }
}
export async function restoreCover(m,d,tile){
 clearLabels('arena');
 const index=ARENA_TILES.indexOf(tile);
 if(index<0)throw Error('Unknown district tile');
 const prop=recordKey(index),data=world.getDynamicProperty(prop);
 if(!data)return;
 const [matchId,log]=JSON.parse(data);
 if(matchId!==m.id||!Array.isArray(log))throw Error('Stale district journal');
 let count=0;
 for(const code of log){
  const p=unpack(Math.floor(code/8)),id=originals[code%8];
  if(!Number.isSafeInteger(code)||!id||!district(p)||tileIndex(p)!==index)throw Error('Invalid district entry');
  const b=d.getBlock(p);
  if(!b||!originals.includes(b.typeId))throw Error('Unexpected district block '+JSON.stringify(p));
  if(b.typeId!==id)b.setPermutation(BlockPermutation.resolve(id));
  if(++count%32===0)await new Promise(resolve=>system.runTimeout(resolve,1));
 }
 world.setDynamicProperty(prop,undefined);
}

