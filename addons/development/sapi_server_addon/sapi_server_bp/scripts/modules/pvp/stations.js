import {system} from '@minecraft/server';
// The scripted block grid uses the same surveyed cells on every match.
export const STATIONS=[
 {x:6350,y:288,z:6337,label:'红方出生区'}, {x:6352,y:288,z:6414,label:'蓝方出生区'},
 {x:6322,y:288,z:6355,label:'旧医院 A1'}, {x:6380,y:288,z:6396,label:'商业中心 B1'}
];
export function clearStationLabels(d){
 if(!d?.getEntities)return;
 for(const a of STATIONS){
  const location={x:a.x+1,y:a.y+2.35,z:a.z+.5};
  for(const e of d.getEntities({type:'sapi:cover_label',tags:['pvp:depot_label'],location,maxDistance:1}))try{e.remove();}catch{}
 }
}
export function installStations(d){
 if(!d?.getBlock)return;
 clearStationLabels(d);
 for(const a of STATIONS)for(let x=0;x<2;x++)for(let y=0;y<2;y++){
  const b=d.getBlock({x:a.x+x,y:a.y+y,z:a.z});
  const id='sapi:depot_'+x+y;
  if(b?.typeId===id)continue;
  if(b?.isAir)b.setType(id);
 }
 for(const a of STATIONS){
  if(d.getBlock(a)?.typeId!=='sapi:depot_00')continue;
  try{
   const e=d.spawnEntity('sapi:cover_label',{x:a.x+1,y:a.y+2.35,z:a.z+.5});
   e.addTag('pvp:depot_label');e.triggerEvent('sapi:mark_depot');
   e.nameTag='§6弹药补给箱§r\n§f右键或点按，站稳 2 秒';
  }catch(err){console.warn('[PvP depot] '+err);}
 }
}
const sessions=new WeakMap();
function row(m,id){
 let rows=sessions.get(m);if(!rows){rows=new Map();sessions.set(m,rows);}
 if(!rows.has(id))rows.set(id,{ready:0});
 return rows.get(id);
}
export function cancelSupply(m,id){const r=sessions.get(m)?.get(id);if(r)r.action=null;}
export function requestSupply(m,p,b,current,issue){
 if(m?.phase!=='ACTIVE'||!m.players.includes(p?.id))return;
 const pos=b.location,site=STATIONS.find(a=>a.z===pos.z&&[0,1].includes(pos.x-a.x)&&[0,1].includes(pos.y-a.y));
 if(!site||p.dimension.id!=='minecraft:overworld')return;
 const r=row(m,p.id),now=system.currentTick;
 if(r.action||now<(r.next||0))return;
 r.next=now+6;
 const token=r.action={},origin=p.location;
 const valid=()=>current()===m&&m.phase==='ACTIVE'&&p.isValid()&&p.hasTag('pvp:active')&&p.hasTag('pvp:match:'+m.id)&&
  !p.hasTag('pvp:dead')&&!p.hasTag('pvp:downed')&&p.dimension.id==='minecraft:overworld'&&
  Math.hypot(p.location.x-site.x-1,p.location.z-site.z-.5,p.location.y-site.y)<=4&&
  Math.hypot(p.location.x-origin.x,p.location.y-origin.y,p.location.z-origin.z)<1.25;
 function step(){
  if(r.action!==token)return;
  if(!valid()){r.action=null;return;}
  const t=system.currentTick;
  if(t<r.ready){
   r.action=null;p.onScreenDisplay.setActionBar('§e补给冷却 '+Math.ceil((r.ready-t)/20)+' 秒');return;
  }
  if(t-now<40){
   p.onScreenDisplay.setActionBar('§6'+site.label+' §f补给中 '+Math.floor((t-now)*2.5)+'% · 移动或受伤取消');
   system.runTimeout(step,4);return;
  }
  r.action=null;
  const result=p.dimension.runCommand('scriptevent pvp:refill '+JSON.stringify({playerId:p.id,matchId:m.id,normal:true,special:true}));
  if(result?.successCount===0)return;
  r.ready=t+800;
  const got=issue(p,m.id);
  p.onScreenDisplay.setActionBar('§a已补给弹药'+(got?' · 获得投掷物':'')+' §7冷却 40 秒');
  p.playSound('random.orb',{volume:.55});
 }
 system.run(step);
}
