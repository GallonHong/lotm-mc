// Personal ladder. Only a completed match with objective or combat credit is rated.
const key="sapi:street_rank_v1";
export const divisions=[
 {name:"青铜",icon:"textures/ui/sapi/pvp/bronze",gear:"白",floor:0},
 {name:"白银",icon:"textures/ui/sapi/pvp/silver",gear:"绿",floor:100},
 {name:"黄金",icon:"textures/ui/sapi/pvp/gold",gear:"蓝",floor:250},
 {name:"铂金",icon:"textures/ui/sapi/pvp/platinum",gear:"紫",floor:450},
 {name:"钻石",icon:"textures/ui/sapi/pvp/diamond",gear:"金",floor:700}
];
function read(p){
 const value=JSON.parse(p.getDynamicProperty(key)||"{}");
 return {points:Math.max(0,Math.floor(Number(value?.points)||0)),last:value?.last};
}
function tier(points){
 let i=0;
 while(i+1<divisions.length && points>=divisions[i+1].floor)i++;
 return i;
}
// Lower median keeps a single high-ranked visitor from raising a beginner lobby.
export function lobbyTier(players){
 const sorted=players.map(p=>tier(read(p).points)).sort((a,b)=>a-b);
 return sorted[Math.floor((sorted.length-1)/2)]??0;
}
export function rankCard(p){
 const {points}=read(p),index=tier(points);
 return {points,index,division:divisions[index],next:divisions[index+1]};
}
export function rankLine(p,card=rankCard(p)){
 const {points,division,next}=card;
 const progress=next?"距"+next.name+" "+(next.floor-points)+" 分":"最高段位";
 return "§6"+division.name+"  §f"+points+" 分\n§7"+progress+"  ·  查看段位";
}
export function settleRank(m,p){
 const row=m.stats[p.id];
 if(!m.id||p.typeId!=="minecraft:player"||!m.players.includes(p.id)||!row||
    ![row.kills,row.assists,row.rescues,row.contribution].some(n=>n>0))return;
 const old=read(p);
 if(old.last===m.id)return;
 const diff=m.score[row.team]-m.score[row.team==="red"?"blue":"red"];
 const points=Math.max(0,old.points+(diff>0?25:diff===0?5:-10));
 p.setDynamicProperty(key,JSON.stringify({points,last:m.id}));
 const delta=points-old.points;
 return (tier(points)>tier(old.points)?"§a晋级！":tier(points)<tier(old.points)?"§e段位调整　":"")+"§6"+divisions[tier(points)].name+" "+points+" 分 §f("+(delta>=0?"+":"")+delta+")";
}
