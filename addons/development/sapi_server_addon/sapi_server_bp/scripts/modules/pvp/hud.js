import { world, MolangVariableMap } from '@minecraft/server';
import { PVP_CONFIG as C, actorPoint, onPoint } from './rules.js';
import { RESCUE_RULES } from './rescue.js';

// The title supplies both the score and capture meter to participants only.
// Existing worlds may still have the retired boss bar and its loading area.
const dim = () => world.getDimension(C.dimension);
function removeLegacyHud(matchId){
 const d=dim(),tags=['pvp:hud'];
 if(matchId)tags.push('pvp:hud_match:'+matchId);
 for(const entity of d.getEntities({type:'sapi:pvp_hud',tags}))entity.remove();
 // An absent area is normal. Never create or preload one for cleanup.
 try{d.runCommand('tickingarea remove pvp_hud_area');}catch{}
}

// The atlas rows are neutral, red, blue and contested. The floor stroke is
// 120 px from the centre of a 256 px texture, scaled to the capture radius.
const zoneColors=[[.19,.96,.91],[1,.31,.27],[.32,.62,1],[1,.77,.16]];
export function drawObjective(d,point){
 const column=['A','B','C'].indexOf(point?.id?.[0]);
 if(column<0)return;
 const team=point.capturing||point.owner;
 const row=point.contested?3:team==='red'?1:team==='blue'?2:0;
 const [red,green,blue]=zoneColors[row];
 const vars=new MolangVariableMap();
 vars.setFloat('variable.marker_u',column*64);
 vars.setFloat('variable.marker_v',row*64);
 vars.setFloat('variable.zone_size',C.captureRadius*128/120);
 vars.setColorRGB('variable.zone_color',{red,green,blue});
 const {x,y,z}=point;
 d.spawnParticle('sapi:objective_pin',{x,y:y+3.15,z},vars);
 d.spawnParticle('sapi:objective_zone',{x,y:y+.065,z},vars);
}

export function hudRows(match,countdown=null,alive=null,viewer='red'){
 const time=Math.max(0,match.remaining||0);
 const clock=(time<=60?'§e':'§f')+String(Math.floor(time/60)).padStart(2,'0')+':'+String(time%60).padStart(2,'0');
 if(countdown!==null){
  const label='§6101 封锁街区 · '+countdown+' 秒';
  return [{label,banner:'【争夺战】'+label+'\n§f动态占点  4v4'}];
 }
 const count=t=>alive?' §7('+alive[t]+')':'';
 const pt=match.points[0];
 const state=pt.contested?'§e争夺中':pt.capturing?(pt.capturing==='red'?'§c红':'§9蓝')+' '+pt.progress+'%':
  pt.owner?(pt.owner==='red'?'§c红方控制':'§9蓝方控制'):'§7中立';
 const label='§6'+pt.id+' '+state+' §f'+(pt.seconds??0)+'s'+(pt.upcoming?' §e→ '+pt.upcoming.label:'');
 return [{label,banner:'【争夺战】§c'+match.score.red+count('red')+'  '+clock+'  §9'+match.score.blue+count('blue')+'\n'+label}];
}

const headings=['北','东北','东','东南','南','西南','西','西北'];
function objectiveHint(loc,point){
 if(!point)return '';
 if(onPoint(loc,point))return '§6'+point.id+'点 §f· 圈内';
 const dx=point.x-loc.x,dz=point.z-loc.z,dy=Math.round(point.y-loc.y);
 const distance=Math.round(Math.hypot(dx,dz));
 const heading=distance<1?'':headings[(Math.round(Math.atan2(dx,-dz)*4/Math.PI)+8)%8];
 return '§6'+point.id+'点 '+heading+' 直线'+distance+'格'+(Math.abs(dy)>C.verticalTolerance?' §e'+(dy>0?'↑':'↓')+Math.abs(dy):'');
}
const cleanName=name=>Array.from(String(name||'队友').replace(/§.|[\r\n]/g,'').replace(/^精英·([红蓝]\d)·/,'$1·')).slice(0,6).join('');
function rescueLine(a){
 if(a.rescueTicks>0)return '§e救援'+Math.min(100,Math.round(a.rescueTicks*100/RESCUE_RULES.rescueTicks))+'%';
 return '§c倒地'+(a.bleedTicks>0?Math.ceil(a.bleedTicks/20)+'秒':'');
}
function squadPanel(viewer,roster,point){
 const rows=[];
 for(const a of roster){
  if(a.id===viewer.id||a.team!==viewer.team)continue;
  const name=(a.duty==='vertical'?'§b层 ':a.duty==='rotate'?'§e转 ':'')+'§f'+cleanName(a.name)+' ';
  if(a.dead){rows.push(name+'§7复活中');continue;}
  if(a.downed){
   const p=viewer.location,q=a.location;
   const gap=q?Math.round(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z))+'格':'';
   rows.push(name+rescueLine(a)+' '+gap);
  }else{
   const percent=a.maxHealth>0?Math.min(100,Math.max(0,Math.ceil(a.health*100/a.maxHealth))):null;
   rows.push(name+(percent===null?'§7待命':(percent<=25?'§c':percent<=50?'§e':'§a')+percent+'%'));
  }
 }
 rows.push(viewer.downed?'§f你 '+rescueLine(viewer):objectiveHint(viewer.location,point));
 return '【小队】'+rows.join('\n');
}
function humanStatus(player,match){
 const id=player.id,stats=match.stats[id],r=match.downed?.[id];
 if(!stats||!match.players.includes(id))return null;
 const hp=player.getComponent('minecraft:health');
 return {id,name:stats.name,team:stats.team,duty:stats.duty,location:player.location,health:hp?.currentValue,maxHealth:hp?.effectiveMax,
  downed:!!r,dead:player.hasTag('pvp:dead'),bleedTicks:r?.bleedTicks,rescueTicks:Math.max(r?.rescueTicks||0,r?.botTicks||0)};
}

export class PvPHud {
 static matchId=null;
 static legacyCleaned=false;
 static begin(match) {
  // The already-loaded blue spawn strip contains the former HUD anchor.
  if(!this.legacyCleaned){removeLegacyHud();this.legacyCleaned=true;}
  this.matchId=match.id;
 }
 static update(match,countdown=null,bots=[],live=null) {
  if(this.matchId!==match.id)throw new Error('顶部战况未初始化。');
  // Two short-lived effects per match second, shared by all nearby clients.
  if(countdown===null&&match.phase==='ACTIVE'&&live?.length){
   try{for(const pt of match.points)drawObjective(dim(),pt);}
   catch(error){
    if(this.markerWarning!==match.id){
     this.markerWarning=match.id;
     console.warn('[PVP objective] '+error);
    }
   }
  }
  // The admission check and active match both pass their validated roster.
  const roster=[],viewers=[],alive={red:0,blue:0};
  for(const player of live||[]){
   try{
    const status=humanStatus(player,match);
    if(status){roster.push(status);viewers.push({player,status});}
   }catch(error){this.warnDisplay(error);}
  }
  for(const b of bots)roster.push({...b,duty:match.botStats[b.id]?.duty});
  for(const member of roster)if(!member.dead&&!member.downed)alive[member.team]++;
  const banners={red:hudRows(match,countdown,alive,'red')[0].banner,blue:hudRows(match,countdown,alive,'blue')[0].banner};
  for(const {player,status} of viewers){
   try{
    if(countdown===null&&(match.remaining===60)){
     player.playSound?.('random.orb',{volume:.65,pitch:.85});
    }
    // The drone's manual camera owns the title while its controller is held.
    if(player.getComponent('minecraft:inventory')?.container?.getItem(player.selectedSlotIndex)?.typeId==='ab_dr:drone_fire_control')continue;
    player.onScreenDisplay.setTitle(banners[status.team],{
     subtitle:squadPanel(status,roster,countdown===null?actorPoint(match,status.id):null),
     fadeInDuration:0,stayDuration:23,fadeOutDuration:2
    });
   }catch(error){this.warnDisplay(error);}
  }
 }
 static warnDisplay(error){
  if(this.displayWarning===this.matchId)return;
  this.displayWarning=this.matchId;
  console.warn('[PVP HUD] '+error);
 }
 static clear(matchId=null) {
  // On reload the previous match can finish before begin runs in this VM.
  if(!this.legacyCleaned)removeLegacyHud(matchId);
  if(!matchId||this.matchId===matchId)this.matchId=null;
 }
}
