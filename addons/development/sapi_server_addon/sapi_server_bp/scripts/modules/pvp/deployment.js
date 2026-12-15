import {VERTICAL} from './district.generated.js';


export const dutyName=role=>({sniper:'狙击手',vertical:'垂直支援',rotate:'提前转点',defend:'坚守',attack:'争夺据点'})[role]||'争夺据点';
export const humanSeats=(m,team)=>m.players.filter(id=>m.stats[id]?.team===team);
export const botSeats=(m,team)=>Object.keys(m.botStats).filter(id=>m.botStats[id].team===team);

export function mayDirect(m,who,bot){
 const team=m.stats[who]?.team;
 if(!team||!m.players.includes(who)||m.botStats[bot]?.team!==team)return false;
 const people=humanSeats(m,team);
 return people.length===2?people.indexOf(who)===botSeats(m,team).indexOf(bot):people[0]===who;
}
// Tactics change once per second at most. Human seats always see the shared point.
export function deploy(m,team,force=false){
 const pt=m.points[0],ids=botSeats(m,team);
 for(const id of humanSeats(m,team))m.stats[id].duty='attack';
 const free=[];
 let vertical=false,rotating=false,sniper=false;
 for(const id of ids){
  const r=m.botStats[id];
  if(r.site!==pt.id||m.remaining<=r.expire)delete r.fixedDuty;
  if(r.fixedDuty){
   r.duty=r.fixedDuty;
   if(r.duty==='sniper')sniper=true;
   if(r.duty==='vertical')vertical=true;
   if(r.duty==='rotate')rotating=true;
  }else free.push(id);
 }
 for(const id of free)m.botStats[id].duty=pt.owner===team?'defend':'attack';
 // Only move one seat ahead and keep at least one bot on the current objective.
 if(pt.upcoming&&!rotating&&free.length>=2)m.botStats[free.pop()].duty='rotate';
 // Recall automatic support when a takeover is close or overtime needs bodies.
 const recall=m.overtime||m.remaining<=12||(pt.capturing&&pt.capturing!==team&&pt.progress>=60);
 if(!recall&&!vertical&&VERTICAL[pt.id]&&free.length&&!pt.upcoming&&(free.length>=2||humanSeats(m,team).length>=2)){
  const seat=free.find(id=>m.botStats[id].grenadier===2)??free.find(id=>m.botStats[id].grenadier)??free[free.length-1];
  m.botStats[seat].duty='vertical';
  free.splice(free.indexOf(seat),1);
 }
 // Do not abandon the objective for a second support role in a small squad.
 if(!sniper&&!recall&&!pt.upcoming&&pt.id!=='C2'&&free.length>=2&&((m.botTier??0)>=1||pt.id==='C1')){
  const pick=free.find(id=>m.botStats[id].role==='架枪')??free[free.length-1];
  m.botStats[pick].duty='sniper';
 }
}
export function setDuty(m,who,id,duty){
 if(!mayDirect(m,who,id)||![null,'attack','defend','vertical','rotate','sniper'].includes(duty))return false;
 const pt=m.points[0],row=m.botStats[id];
 if(duty==='vertical'&&!VERTICAL[pt.id]||duty==='rotate'&&!pt.upcoming)return false;
 if(['vertical','rotate','sniper'].includes(duty)&&botSeats(m,row.team).some(k=>k!==id&&m.botStats[k].fixedDuty===duty))return false;
 row.fixedDuty=duty;row.site=pt.id;row.expire=m.remaining-20;row.revision=(row.revision||0)+1;
 deploy(m,row.team,true);return true;
}
const verticalPosts=Object.fromEntries(Object.entries(VERTICAL).map(([id,p])=>[id,{...p,id:'V'+id,vertical:true}]));
// Same eight fixed positions as the baked route graph. Select the friendly
// half first and rotate to the second angle only when the first stays quiet.
const perches=[[26,31],[68,31],[42,17],[53,17]].flatMap(([x,z],n)=>
 [[x,z],[95-x,79-z]].map(([a,c],side)=>({id:'S'+n+side,x:6304.5+a,y:294,z:6336.5+c,sniper:true})));
export function botPoint(m,row,alternate=false){
 const pt=m.points[0];
 if(row.duty==='sniper'){
  const side=row.team==='blue'?1:0;
  const west=pt.id==='C1'||pt.id==='C2'?side===0:pt.x<6352;
  const slot=(west?0:1)^side;
  return perches[(slot+(alternate?2:0))*2+side];
 }
 if(row.duty==='rotate'&&pt.upcoming)return pt.upcoming;
 if(row.duty==='vertical'&&VERTICAL[pt.id])return verticalPosts[pt.id];
 return pt;
}
