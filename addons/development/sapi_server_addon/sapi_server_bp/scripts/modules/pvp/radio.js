import { PVP_CONFIG as C, inBounds, teamPoint } from './rules.js';

export const RADIO='sapi:pvp_radio';
export const CHANNELS=[
 ['attack','争夺据点'],['defend','坚守据点'],['free','自由行动'],['move','前往标记'],
 ['rescue','请求救援'],['support','请求支援'],['follow','跟随我'],['gather','集合'],['build','协助布防'],['break','破坏标记']
];
const sessions=new WeakMap();
function session(m){
 if(!sessions.has(m))sessions.set(m,{opening:new Map(),personal:new Map(),team:new Map()});
 return sessions.get(m);
}
export function canUseRadio(m,p){
 return m?.phase==='ACTIVE'&&m.players.includes(p.id)&&p.hasTag('pvp:active')&&
  p.hasTag('pvp:match:'+m.id)&&!p.hasTag('pvp:dead')&&!p.hasTag('pvp:downed_waiting')&&p.dimension.id===C.dimension;
}
export function requestRadio(m,p,tick){
 if(!canUseRadio(m,p))return false;
 const {opening}=session(m);
 if(tick<(opening.get(p.id)||0))return false;
 opening.set(p.id,tick+8);
 return true;
}
// Snapshot the crosshair once, before the form takes focus. Never scan the area.
function distantClear(p,pos){
 return inBounds(pos,C.combat)&&p.dimension.getBlock(pos)?.isAir&&p.dimension.getBlock({...pos,y:pos.y+2})?.isAir;
}
export function radioTarget(p){
 try{
  const hit=p.getBlockFromViewDirection({maxDistance:36,includeLiquidBlocks:false,includePassableBlocks:false});
  if(!hit)return null;
  const {x,y,z}=hit.block.location;
  const pos={x:x+.5,y:y+1,z:z+.5};
  if(['minecraft:spruce_planks','minecraft:light_blue_stained_glass','sapi:front_panel','sapi:front_barricade'].includes(hit.block.typeId)){
   pos.block={x,y,z};
   if(!distantClear(p,pos))pos.breakOnly=true;
   return pos;
  }
  if(!inBounds(pos,C.combat)||!p.dimension.getBlock(pos)?.isAir||!p.dimension.getBlock({...pos,y:y+2})?.isAir)return null;
  return pos;
 }catch{return null;}
}
export function sendOrder(m,p,index,target,tick,command,online,tell,botId=null){
 if(!canUseRadio(m,p)||!CHANNELS[index])return;
 const [kind,title]=CHANNELS[index],team=m.stats[p.id].team;
 const label=botId&&m.botStats[botId]?m.botStats[botId].name+' · '+title:title;
 if(p.hasTag('pvp:downed')&&kind!=='rescue')return tell(p,'倒地期间只能请求救援。');
 if(kind==='break'&&!target?.block)return tell(p,'请对准木墙、玻璃或木楼板打开对讲机。');
 if(kind==='move'&&(!target||target.breakOnly))return tell(p,'请对准 36 格内可站立的地面再打开无线电。');
 const group=['attack','defend','gather'].includes(kind);
 const {team:shared,personal}=session(m);
 const wait=Math.max(personal.get(p.id)||0,group?shared.get(team)||0:0)-tick;
 if(wait>0)return tell(p,'无线电冷却中，'+Math.ceil(wait/20)+' 秒后重试。');
 personal.set(p.id,tick+60);
 if(group)shared.set(team,tick+160);
 const mate=q=>m.players.includes(q.id)&&m.stats[q.id]?.team===team&&q.hasTag('pvp:active');
 const hasBots=m.players.filter(id=>m.stats[id].team===team).length<C.teamSize;
 const feedback=hasBots?command(m,p,kind,kind==='move'?target:kind==='break'?target.block:null,botId):'已向队友发送提示。';
 const pos=kind==='move'?target:['support','rescue','gather','follow'].includes(kind)?p.location:null;
 const where=pos?' §7('+[pos.x,pos.y,pos.z].map(Math.floor).join(', ')+')':
  kind==='attack'||kind==='defend'?' §e'+teamPoint(m,team,kind).id+' 点':'';
 for(const q of online)if(mate(q)){
  if(q.id===p.id)tell(q,'§6'+label+where+' §r'+(feedback||''));
  else tell(q,'§6[无线电] §f'+p.name+' §e'+label+where);
 }
}
