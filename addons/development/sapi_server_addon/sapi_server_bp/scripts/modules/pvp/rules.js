import { SECTORS, SPAWNS } from './district.generated.js';

// Both squads contest one shared sector at a time.
export const PVP_CONFIG = Object.freeze({
 dimension: 'minecraft:overworld',
 bounds: { minX:6304,maxX:6399,minY:280,maxY:309,minZ:6336,maxZ:6415 },
 combat: { minX:6305,maxX:6399,minY:282,maxY:307,minZ:6337,maxZ:6415 },
 ...SPAWNS, points:SECTORS, captureRadius:4, verticalTolerance:2,
 durationSeconds:600, countdownSeconds:15, respawnSeconds:6, protectionSeconds:4,
 targetScore:300, timber:4,
 minimumPlayers: 1, maximumPlayers: 8, teamSize: 4, queueSeconds: 5,
 rewardWin: 1000, rewardDraw: 600, rewardLoss: 200,
 vault: { x: 6480, y: -60, z: 6256, slots: 32 }
});
export function inBounds(p, b = PVP_CONFIG.bounds) {
 return !!p && p.x >= b.minX && p.x <= b.maxX && p.y >= b.minY && p.y <= b.maxY && p.z >= b.minZ && p.z <= b.maxZ;
}
export function onPoint(p, point) {
 return Math.abs(p.y - point.y) <= PVP_CONFIG.verticalTolerance && Math.hypot(p.x - point.x, p.z - point.z) <= PVP_CONFIG.captureRadius;
}
export function marker(matchId) { return `PVP_MATCH:${matchId}`; }
export function teamFor(redCount, blueCount) { return redCount <= blueCount ? 'red' : 'blue'; }
export function shouldRecover(phase) { return !['QUEUED', 'RESTORED', 'CANCELLED'].includes(phase); }

/** Absolute compass heading; Bedrock +X is east and +Z is south. */
export function navigationLine(position, point) {
 const dx=point.x-position.x,dz=point.z-position.z,dy=point.y-position.y;
 const distance=Math.round(Math.hypot(dx,dz));
 const directions=['北','东北','东','东南','南','西南','西','西北'];
 const bearing=(Math.atan2(dx,-dz)*180/Math.PI+360)%360;
 const heading=distance<=1?'脚下':directions[Math.round(bearing/45)%8];
 const elevation=Math.abs(dy)<2?'同层':`${dy>0?'↑上':'↓下'} ${Math.round(Math.abs(dy))}格`;
 return `${point.id}据点 ${point.label??""}· ${heading} ${distance}格 · ${elevation}`;
}

export function canEditArena(admin,creative,participant,busy,match){
 return admin && creative && !participant && !busy && !match;
}

// Open and finish in the centre. Mirror each outer pair to balance the two spawn walks.
export function freshFronts(random=Math.random){
 const pair=(i,j)=>random()<.5?[i,j]:[j,i];
 const [a,b]=pair(2,5),[c,d]=pair(0,3),[e,f]=pair(1,4);
 const order=[a,...(random()<.5?[c,d,e,f]:[e,f,c,d]),b,a];
 return [sector(order,0)];
}
function sector(order,stage){
 return {...SECTORS[order[stage]],stage,order,seconds:stage===6?60:90,owner:null,progress:0,
  units:0,capturing:null,contested:false};
}
export function teamPoint(m){return m.points[0];}
export function actorPoint(m){return m.points[0];}
export function advanceFronts(m,counts){
 const cur=m.points[0],p={...cur},score={...m.score},changes=[];
 const {red,blue}=counts[0],team=red?'red':blue?'blue':null;
 p.contested=red>0&&blue>0;
 if(!p.contested){
  if(team&&p.owner!==team){
   if(p.capturing!==team)p.units=0;
   p.capturing=team;
   p.units+=[0,2,3,4][Math.min(3,red+blue)];
   p.progress=Math.floor(p.units*100/12);
   if(p.units>=12){
    p.owner=team;p.capturing=null;p.units=0;p.progress=100;
    changes.push({team,old:cur,next:p});
   }
  }else{
   p.capturing=null;p.units=0;p.progress=p.owner?100:0;
  }
  if(p.owner&&!p.capturing)score[p.owner]++;
 }
 const remaining=Math.max(0,m.remaining-1);
 const finished=!remaining||Math.max(score.red,score.blue)>=PVP_CONFIG.targetScore;
 p.seconds--;
 if(!finished&&p.seconds===15&&remaining>15){
  p.upcoming=SECTORS[p.order[p.stage+1]];
  changes.push({preview:true,next:p.upcoming});
 }
 if(!finished&&p.seconds===0){
  const next=sector(p.order,p.stage+1);
  changes.push({rotate:true,old:p,next});
  return {points:[next],score,changes,remaining,finished};
 }
 return {points:[p],changes,score,remaining,finished};
}
