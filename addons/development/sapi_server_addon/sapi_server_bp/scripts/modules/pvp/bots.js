import {actorPoint,teamPoint} from './rules.js';
import {deploy,mayDirect,setDuty,botPoint} from './deployment.js';
import {botFortify,tossBot} from './cover.js';
import {shoot,visible,probeWall} from './botShots.js';
import {findCover} from './botCover.js';
import { world, system } from '@minecraft/server';
import { PVP_CONFIG as C, inBounds, onPoint } from './rules.js';
import { PvpRescue, RESCUE_RULES as R } from './rescue.js';
import { botLoadout } from './botLoadouts.js';
import { route,patrolPath } from './botRoutes.js';
import { detour } from './botDetour.js';

const styles={
 anchor:{label:'架枪',hold:60,dodge:85,cover:120},
 strafe:{label:'游斗',hold:6,dodge:10,cover:26},
 shield:{label:'盾卫',hold:8,dodge:60,cover:30},
 rush:{label:'突击',hold:0,dodge:22,cover:24},
 support:{label:'支援',hold:30,dodge:30,cover:70},
 solo:{label:'独狼',hold:18,dodge:26,cover:60}
};
const style=b=>styles[b.kit?.role]||styles.support;
const TYPE='apoc:pvp_bot', STEP=2;
// Times are ticks aligned to STEP. Proficiency belongs to the seat, independent of its role.
const levels={
 rookie:{label:'新手',first:[12,20],again:[6,10],wind:[10,16],yaw:21,pitch:10,spread:1.48},
 regular:{label:'普通',first:[8,14],again:[4,8],wind:[8,12],yaw:30,pitch:13,spread:1.22},
 veteran:{label:'熟练',first:[6,10],again:[4,6],wind:[6,10],yaw:38,pitch:16,spread:1.10},
 elite:{label:'精英',first:[4,8],again:[2,4],wind:[4,8],yaw:46,pitch:19,spread:1.0}
};
const level=b=>b.level??(b.elite?levels.elite:levels.regular);
function drawLevels(peers,needed,matchId){
 // Equal team sizes get the same mix. Backfill cannot reroll existing seats.
 const pool=String(matchId).slice(-1).charCodeAt(0)%2===0
  ?[levels.elite,levels.regular,levels.rookie,levels.veteran]
  :[levels.elite,levels.regular,levels.veteran,levels.rookie];
 const open=pool.slice(0,needed).filter(v=>!peers.some(b=>b.level===v));
 for(let i=open.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [open[i],open[j]]=[open[j],open[i]];
 }
 return open;
}
function decisionDelay([min,max],focused){
 const roll=Math.random();
 const draw=focused?Math.min(roll,Math.random()):roll;
 return min+STEP*Math.floor(draw*(1+(max-min)/STEP));
}
const HELP_RANGE=16, ALONE_TICKS=60;
const dimension=()=>world.getDimension(C.dimension);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const valid=e=>e?.isValid() && e.dimension.id===C.dimension;
const health=e=>e.getComponent('minecraft:health');
const liveReady=e=>valid(e)&&e.hasTag('pvp:active')&&!e.hasTag('pvp:dead')&&!e.hasTag('pvp:protected')&&!e.hasTag('pvp:downed');
const liveStunned=e=>e.hasTag('tg_flash_stunned')||e.hasTag('tg:rail_stunned');
const liveDown=e=>valid(e)&&e.hasTag('pvp:downed')&&!e.hasTag('pvp:downed_waiting');
// Short-lived decision snapshot. Never cache damage permissions, hit rays or inventory writes.
let frame;
function snapshot(actors,now,downed){
 const byId=new Map(),counts=new Map();
 for(const a of actors){
  const e=a.e,loc=e.location;
  // Actors were validated by the caller. Read shared state once per decision frame.
  const downed=e.hasTag('pvp:downed');
  byId.set(e.id,{a,loc,
   ready:!downed&&e.hasTag('pvp:active')&&!e.hasTag('pvp:dead')&&!e.hasTag('pvp:protected'),
   stunned:liveStunned(e),down:downed&&!e.hasTag('pvp:downed_waiting')});
  if(a.kit&&a.target&&a.focusUntil>now&&!a.downUntil)counts.set(a.target,(counts.get(a.target)||0)+1);
 }
 const helpers=new Set(Object.values(downed||{}).map(r=>r.reviver).filter(Boolean));
 return {byId,counts,helpers,sight:new Map(),remaining:10,probes:0};
}
function sight(b,other){
 if(!frame)return visible(b.e,other,b.crouching);
 const key=b.id+'|'+other.id;
 if(frame.sight.has(key))return frame.sight.get(key);
 if(!frame.remaining)return undefined;
 frame.remaining--;frame.probes++;
 const ok=visible(b.e,other,b.crouching);
 frame.sight.set(key,ok);
 return ok;
}
const ready=e=>e&&valid(e)&&(frame?.byId.get(e.id)?.ready??liveReady(e));
const down=e=>e&&valid(e)&&(frame?.byId.get(e.id)?.down??liveDown(e));
const stunned=e=>frame?.byId.get(e.id)?.stunned??liveStunned(e);
const stats=(m,id)=>m.stats[id]||m.botStats[id];
// Keep native handles, timers and paths out of the persisted match journal.
let arena;

// Commands live on match seats, never on the persisted match or entities.
const PERSONAL=new Set(['follow','move','free','build','break']);
const GROUP=new Set(['gather','attack','defend']);
function clearOrder(b){
 b.order=null;b.path=null;b.radioRoute=null;b.search=null;
}
function refreshOrder(s,b,now){
 const o=b.order;
 if(!o)return;
 if(now>=o.until||!valid(o.owner)||!s.m.players.includes(o.owner.id)||!o.owner.hasTag('pvp:active')||
    o.owner.hasTag('pvp:dead')||o.owner.hasTag('pvp:downed')||b.downUntil||!valid(b.e)||
    (o.objective&&o.objective!==teamPoint(s.m,b.team,o.kind).id))clearOrder(b);
}
function issueOrder(s,p,kind,target,now,botId=null){
 const m=s.m,team=m.stats[p.id]?.team;
 if(!team||!m.players.includes(p.id)||!valid(p)||!p.hasTag('pvp:active')||p.hasTag('pvp:dead')||
    (p.hasTag('pvp:downed')&&kind!=='rescue'))return '当前状态无法指挥';
 if(!PERSONAL.has(kind)&&!GROUP.has(kind)&&kind!=='support'&&kind!=='rescue')return '未知指令';
 const squad=s.bots.filter(b=>b.team===team);
 if(!squad.length)return '全队均为真人，已发送队伍信号';
 const available=squad.filter(b=>valid(b.e)&&!b.downUntil);
 for(const b of squad)refreshOrder(s,b,now);
 if(kind==='rescue'){
  const allies=s.live.filter(e=>valid(e)&&m.players.includes(e.id)&&m.stats[e.id]?.team===team&&down(e))
   .concat(squad.filter(b=>b.downUntil&&down(b.e)).map(b=>b.e));
  const victim=down(p)?p:allies.sort((a,b)=>distance(a.location,p.location)-distance(b.location,p.location))[0];
  if(!victim)return '没有倒地的队友';
  if(s.jobs.has(victim.id)||m.downed?.[victim.id]?.reviver)return '队友正在施救';
  if(!available.length)return '当前没有可派出的人机';
  s.requests.set(victim.id,now+300);
  return '已呼叫最近的队友前往救援';
 }
 if(kind==='move'&&(!target||![target.x,target.y,target.z].every(Number.isFinite)||!inBounds(target,C.combat)))return '请选择战区内的标记位置';
 let selected=available.filter(b=>(!botId||botId===b.id)&&mayDirect(m,p.id,b.id));
 if(kind==='break'){
  const b=selected[0];
  if(!b||!target||!inBounds(target,C.combat))return '请先标记可拆墙面';
  clearOrder(b);
  b.mark={x:target.x+.5,y:target.y+.5,z:target.z+.5,until:now+300,site:m.points[0].id};
  b.probeAt=0;b.wall=null;
  return '已标记，队员将在视线通畅时破坏方块';
 }
 if(kind==='build'){
  const b=selected[0];
  if(!b||!botId)return '该队员暂时无法接受指派';
  if((m.botStats[b.id].timber??C.timber)<1)return '该队员已用完木料';
  if(!setDuty(m,p.id,b.id,'defend'))return '队伍分工已更新';
  clearOrder(b);b.requestBuild=true;b.buildAt=0;
  return '已安排修补或布防';
 }
 // A temporary personal order owns the shared seat for at most 15 seconds.
 selected=selected.filter(b=>!b.order?.personal||b.order.owner.id===p.id);
 if(kind==='free'){
  for(const b of selected){b.mark=null;b.wall=null;clearOrder(b);setDuty(m,p.id,b.id,null);}
  return selected.length?'已恢复自由行动':'队友正在指挥人机';
 }
 if(kind==='support'){
  selected=selected.filter(b=>!b.rescuing&&!stunned(b.e)).sort((a,b)=>distance(a.e.location,p.location)-distance(b.e.location,p.location)).slice(0,1);
 }
 if(!selected.length)return '暂无空闲人机，已发送队伍信号';
 for(const b of selected){
  clearOrder(b);b.chase=null;b.cover=null;b.holdUntil=0;
  b.order={kind,owner:p,personal:!GROUP.has(kind),direct:kind!=='attack'&&kind!=='defend',until:now+300,
   objective:kind==='attack'||kind==='defend'?teamPoint(m,team,kind).id:null,
   target:kind==='move'?{x:target.x,y:target.y,z:target.z}:kind==='gather'?{...p.location}:null};
 }
 return selected.length+' 名人机收到指令，救援优先';
}

// Join the precomputed street paths at their common suffix. Reuse until the
// leader has moved substantially. Recovery is shared with objective movement.
function directedGoal(b,to,now){
 const from=b.e.location;
 if(distance(from,to)<=6&&Math.abs(from.y-to.y)<=2)return to;
 if(b.radioRoute&&(now<b.radioRoute.after||distance(b.radioRoute,to)<4))return b.radioRoute;
 const nearest=C.points.concat(arena?.m?.points||[]).reduce((best,p)=>distance(p,to)<distance(best,to)?p:best);
 const start=route(from,nearest),end=route(to,nearest);
 let i=start.length-2,j=end.length-2;
 while(i>=0&&j>=0&&start[i]===end[j]){i--;j--;}
 const road=start.slice(0,i+2).concat(end.slice(0,j+1).reverse(),[{...to}]);
 b.radioRoute={...to,road,after:now+40};
 b.path=null;
 return b.radioRoute;
}

// Radio is team-only. A downed voice is positional and only audible nearby.
function callout(s,team,kind,now,location){
 if(!s?.live||s.m.phase!=='ACTIVE')return;
 const radio=s.radio[team]??={next:0};
 if(now<radio.next||now<(radio[kind]||0))return;
 radio.next=now+32;
 radio[kind]=now+({alert:200,push:120,fallen:80,down:60})[kind];
 for(const p of s.live){
  if(!valid(p)||!p.hasTag('pvp:active')||p.hasTag('pvp:dead'))continue;
  if(location?distance(p.location,location)>16:s.m.stats[p.id]?.team!==team)continue;
  try{p.playSound?.('sapi.pvp.voice.'+kind,location?{location,volume:.85}:{volume:.85});}
  catch(error){if(!s.voiceWarning){s.voiceWarning=true;console.warn('[PVP voice] '+error);}}
 }
}

// Only choose a solid landing with two free blocks at spawn.
function landing(dim,p){
 for(const [dx,dz] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]]){
  const x=Math.floor(p.x)+dx,z=Math.floor(p.z)+dz;
  for(const dy of [0,-1,1,-2,-3]){
   const y=Math.floor(p.y)+dy;
   if(!inBounds({x,y,z},C.combat))continue;
   const floor=dim.getBlock({x,y:y-1,z});
   if(!floor||floor.isAir||floor.isLiquid||/carpet|ladder|fence|wall$|door|chain|torch/.test(floor.typeId))continue;
   if(dim.getBlock({x,y,z})?.isAir&&dim.getBlock({x,y:y+1,z})?.isAir)return {x:x+.5,y,z:z+.5};
  }
 }
}
function spawn(m,b,location,lead=0){
 b.firingUntil=b.hopUntil=b.dodgeUntil=b.dodgeNext=0;
 if(!b.downUntil)b.sideAmmo=b.kit.secondary?2:b.index===0?1:0;
 if(!b.downUntil){b.sniperAmmo=undefined;b.normalAmmo=undefined;b.atPost=0;b.alternate=false;}
 b.swap=null;b.skillUntil=0;b.wind=null;b.visualSample=null;b.lastSeenId=null;b.lastSeenAt=-Infinity;b.assist=null;
 b.target=null;b.attackedBy=null;b.threatUntil=0;b.dangerUntil=0;b.safeCheck=0;b.wave=null;b.scanAt=0;
 clearOrder(b);
 b.rescuing=false;b.lookAt=null;b.look=null;b.idleUntil=0;b.flinchUntil=0;
 if(!b.downUntil){
  const home=C[b.team],offset=[0,-2,2,0][b.index];
  location=landing(dimension(),{x:home.x+offset,y:home.y,z:home.z+(b.index===3?2:0)})||home;
 }
 Object.assign(b,{post:null,chase:null,recall:null,rest:0,spray:undefined,cover:null,crouching:false,aiming:false,focus:null,respawn:0,next:0,coverAt:0,holdUntil:0,guardUntil:0});
 const e=dimension().spawnEntity(TYPE,location);
 try {
  const {gun,shield,armor,healthBonus}=b.kit;
  for(const tag of ['pvp:bot','pvp:participant',...(m.phase==='COUNTDOWN'?[]:['pvp:active']),'pvp:guns_ready',`pvp:match:${m.id}`,`pvp:team:${b.team}`,`pvp:seat:${b.id}`])e.addTag(tag);
  if(b.kit.role==='anchor')e.addTag('pvp:role:anchor');
  if(b.kit.secondary||b.index===0){
   e.addTag('pvp:secondary:'+(b.kit.secondary||'test_gun:m79'));
   if(b.sideAmmo<2)e.addTag(b.sideAmmo?'pvp:m79_used':'pvp:m79_empty');
  }
  for(const tag of b.kit.tags)e.addTag(tag);
  e.nameTag=(b.team==='red'?'§c':'§9')+m.botStats[b.id].name;
  e.triggerEvent('apoc:bot_'+b.team);
  for(const [kind,slot,item] of [['gun','weapon.mainhand',gun],['armor','armor.chest',armor],['head','armor.head',b.kit.head],['shield','weapon.offhand',shield]]){
   if(!item)continue;
   e.addTag(`pvp:${kind}:${item}`);
   e.runCommand(`replaceitem entity @s slot.${slot} 0 ${item} 1`);
  }
  const levels=Math.round((healthBonus||0)/4);
  if(levels>0)e.addEffect('health_boost',C.durationSeconds*20,{amplifier:levels-1,showParticles:false});
  const hp=health(e);
  b.maxHealth=hp.effectiveMax;
  if(b.downUntil){
   b.baseName=e.nameTag;e.nameTag+=' §e[倒地]';e.addTag('pvp:downed');e.triggerEvent('apoc:bot_down');hp.setCurrentValue(4);
  }else{
   hp.setCurrentValue(hp.effectiveMax);
   b.safeUntil=system.currentTick+C.protectionSeconds*20;
   e.addTag('pvp:protected');
   e.addEffect('resistance',C.protectionSeconds*20+lead,{amplifier:255,showParticles:false});
   b.flankUntil=0;b.memoryAt=0;b.wall=null;b.mark=null;b.blockCheck=0;b.opened=0;b.deckOpen=false;b.deckStep=0;b.peek=null;b.peekAt=0;b.peekStep=0;b.ammo=b.kit.magazine;b.reload=0;b.stock=new Map();b.refill=null;b.utility=rollUtility();b.utilityAt=system.currentTick+80;b.castingUntil=0;b.sniperAmmo=b.normalAmmo=undefined;
  }
  b.bandage=null;b.bandageReady=system.currentTick+100;
  b.healAt=system.currentTick+100;b.depart=system.currentTick+(b.kit.role==='rush'?0:2*b.index);b.moving=false;b.e=e;b.entityId=e.id;b.path=null;b.target=null;
 }catch(error){e.remove();throw error;}
}

function finishLife(m,b,killer){
 callout(arena,b.team,'fallen',system.currentTick);
 const credited=[killer,b.attacker].find(id=>id&&stats(m,id)&&stats(m,id).team!==b.team);
 if(credited)stats(m,credited).kills++;
 m.botStats[b.id].deaths++;
 if(valid(b.e))b.e.remove();
 b.e=null;b.entityId=null;b.downUntil=0;b.attacker=null;
 b.respawn=system.currentTick+C.respawnSeconds*20;
 arena?.onElimination?.(b.id,credited??null);
}

function died({deadEntity,damageSource}){
 if(!arena||arena.m.phase!=='ACTIVE'||deadEntity.typeId!==TYPE)return;
 const {m,bots}=arena,b=bots.find(b=>b.entityId===deadEntity.id);
 if(!b)return;
 const source=damageSource?.damagingEntity;
 const killer=PvpRescue.enemyId(source,{id:b.id});
 const pos=deadEntity.location;
 b.e=null;b.entityId=null;
 if(b.downUntil||!inBounds(pos,C.combat))return finishLife(m,b,killer);
 b.downUntil=system.currentTick+R.bleedTicks;b.aloneSince=null;b.attacker=killer;b.fall={...pos};
 callout(arena,b.team,'down',system.currentTick,pos);
 // A fresh entity is needed after a native death. Rebuild on the next update.
}

function stopRescue(s,id){
 const job=s.jobs.get(id);
 if(job?.bot&&valid(job.bot.e)&&job.bot.e.id===id)job.bot.e.nameTag=job.bot.baseName+' §e[倒地]';
 s.jobs.delete(id);
 const record=s.m.downed?.[id];
 if(record){delete record.botHelper;delete record.botTicks;}
}

function hurt({hurtEntity,damageSource}){
 if(!arena)return;
 const source=damageSource?.damagingEntity;
 if(hurtEntity.typeId===TYPE||source?.typeId===TYPE){
  for(const b of arena.bots)if(b.entityId&&(b.entityId===hurtEntity.id||b.entityId===source?.id)){
   if(b.entityId===hurtEntity.id){
    b.attackedBy=source?.id;b.threatUntil=system.currentTick+40;
    b.safeCheck=0;b.scanAt=0;b.dangerUntil=b.threatUntil;b.duckUntil=system.currentTick+12;
    if(!b.flinchUntil||system.currentTick>b.flinchUntil+16)b.flinchUntil=system.currentTick+6;
   }
   b.healAt=system.currentTick+100;
  }
 }
 if(!arena.m.players.includes(hurtEntity.id)&&hurtEntity.typeId!==TYPE)return;
 if(source&&source.id!==hurtEntity.id&&ready(hurtEntity)&&ready(source)){
  const team=arena.m.stats[hurtEntity.id]?.team||arena.bots.find(b=>b.entityId===hurtEntity.id)?.team;
  const now=system.currentTick;
  if(team&&source.hasTag('pvp:team:'+(team==='red'?'blue':'red'))&&now>=(arena.supportAt[team]||0)){
   arena.signals[team]={ally:hurtEntity,loc:{...hurtEntity.location},until:now+56,point:teamPoint(arena.m,team,"defend").id};
   arena.supportAt[team]=now+90;
  }
 }
 for(const [id,job] of arena.jobs)if(id===hurtEntity.id||job.helper===hurtEntity.id)stopRescue(arena,id);
}

// Rotate along the shortest arc. Only the last visible position enters the
// animation; a hidden player cannot be tracked by reading their new position.
const yawDelta=(from,to)=>((to-from+540)%360+360)%360-180;
function turn(b,x,y){
 const look=b.look??=b.e.getRotation?.()??{x:0,y:0};
 const yaw=yawDelta(look.y,y),pitch=x-look.x;
 if(Math.abs(yaw)<1.5&&Math.abs(pitch)<1.5)return;
 const max=b.lookAt?level(b).yaw:23,vertical=b.lookAt?level(b).pitch:15;
 b.look={x:look.x+Math.max(-vertical,Math.min(vertical,pitch)),y:look.y+Math.max(-max,Math.min(max,yaw))};
 b.look.y=yawDelta(0,b.look.y);
 return b.look;
}
function glance(b,now){
 if(b.lookAt){
  const rotation=turn(b,b.lookAt.x,b.lookAt.y);
  if(rotation)b.e.setRotation(rotation);
 }else if(now>=b.idleUntil&&!b.rescuing&&!b.reload){
  const rotation=turn(b,Math.random()*10-5,(b.look?.y??0)+(Math.random()<.5?-22:22));
  if(rotation)b.e.setRotation(rotation);
  b.idleUntil=now+40+Math.floor(Math.random()*40);
 }
}
function hasShield(a){
 if(a.kit)return !!a.kit.shield&&a.e.hasTag('pvp:shield:'+a.kit.shield);
 const row=frame?.byId.get(a.e.id);
 if(row)return row.shield??=readShield(a);
 return readShield(a);
}
function readShield(a){
 try{return ['minecraft:shield','test_gun:riot_shield','test_gun:flash_shield'].includes(a.e.getComponent('minecraft:equippable')?.getEquipment('Offhand')?.typeId);}catch{return false;}
}
function pressure(m,team,point){
 const enemy=team==='red'?'blue':'red';
 const urgent=point.capturing===enemy&&point.progress>=60;
 const final=m.remaining<=60||!!m.overtime;
 const behind=m.score?.[team]<m.score?.[enemy];
 return {urgent,final,behind,fast:urgent||final||behind};
}
function reaction(b,id,now){
 // Reacquisition always requires fresh line of sight.
 const stats=level(b);
 const recent=b.lastSeenId===id&&now-b.lastSeenAt<=40;
 const focused=b.pressure?.fast||b.kit.role==='anchor'&&!b.moving;
 return decisionDelay(recent?stats.again:stats.first,focused);
}
// A single short-lived rally per team. Reuse the friendly position, never the attacker's.
function assignSupport(s,assigned,now){
 for(const team of ['red','blue']){
  const point=teamPoint(s.m,team,'defend');
  const state=pressure(s.m,team,point);
  const signal=s.signals?.[team];
  let pick,best=Infinity;
  for(const b of s.bots){
   if(b.team!==team)continue;
   b.pressure=b.objective===point?state:pressure(s.m,team,b.objective);
   if(b.objective!==point)continue;
   if(!signal||signal.helper||signal.until<=now||state.urgent||signal.point!==point.id||!ready(signal.ally)||
    b.e===signal.ally||!ready(b.e)||b.order||b.post||b.recall||b.chase||b.focus||b.reload||b.wind||b.swap||
    b.bandage||stunned(b.e)||assigned.has(b.id)||now<b.threatUntil||onPoint(b.e.location,point))continue;
   const d=distance(b.e.location,signal.loc);
   if(d<4||d>16||Math.abs(b.e.location.y-signal.loc.y)>3)continue;
   const score=d-(b.kit.role==='support'?7:b.kit.role==='shield'?4:0)-(b.elite?2:0);
   if(score<best){pick=b;best=score;}
  }
  if(!signal)continue;
  if(signal.helper){
   if(signal.until<=now||signal.point!==point.id||state.urgent||!ready(signal.ally)||!ready(signal.helper.e)||
      signal.helper.order||assigned.has(signal.helper.id)||signal.helper.focus||signal.helper.post||
      signal.helper.reload||stunned(signal.helper.e)||distance(signal.helper.e.location,signal.loc)<=3.5){
    signal.helper.assist=null;signal.helper.radioRoute=null;
    delete s.signals[team];
   }
  }else if(pick){
   signal.helper=pick;pick.assist=signal.loc;pick.cover=null;pick.holdUntil=0;pick.radioRoute=null;
  }else delete s.signals[team];
 }
}
function chooseTargets(b,actors,origin,now){
 const point=b.objective,candidates=[];
 for(const a of actors){
  if(a.team===b.team||!ready(a.e))continue;
  const row=frame?.byId.get(a.e.id),range=distance(origin,row?.loc??a.e.location);
  if(range>b.kit.range)continue;
  const assigned=Math.max(0,(frame?.counts.get(a.e.id)||0)-(b.target===a.e.id&&b.focusUntil>now?1:0));
  const retaliation=b.attackedBy===a.e.id&&now<b.threatUntil;
  const inZone=onPoint(row?.loc??a.e.location,point?.vertical?(arena?.m?.points?.[0]??point):point);
  const crisis=inZone&&(b.pressure?.urgent||b.pressure?.final&&point.contested);
  if(assigned>=(crisis||retaliation?3:2)&&!(point?.vertical&&inZone))continue;
  const score=(point?.vertical&&inZone?55:0)+(retaliation?35:0)+(a.rescuing||frame?.helpers.has(a.e.id)?15:0)+(inZone?25:0)+20*(1-range/b.kit.range)+
   (b.target===a.e.id?8:0)-(assigned>=2?50:assigned*20)+(b.sideAmmo&&hasShield(a)?18:0);
  candidates.push({a,score:score+Math.random()*.01});
 }
 return candidates.sort((x,y)=>y.score-x.score).map(x=>x.a);
}
function sniperKit(tier){
 if(tier>=3)return {gun:'test_gun:m82',interval:24,magazine:5,reload:65,damage:75,sound:'test_gun.tg3d_native_vep_gm6lynx_shoot'};
 if(tier>=2)return {gun:'test_gun:svd',interval:10,magazine:10,reload:50,damage:36,sound:'test_gun.native_svd_shoot'};
 return {gun:'test_gun:echo_single',interval:18,magazine:1,reload:60,damage:20,sound:'test_gun.hx_martinihenry'};
}
function changePost(b,active,tier,now){
 if(!!b.regularKit===active||!valid(b.e)||b.downUntil||b.swap||b.wind)return;
 const e=b.e,old=b.kit;
 const next=active?{...old,...sniperKit(tier),role:'anchor',range:48}:b.regularKit;
 equipBot(b,next.gun);
 e.removeTag('pvp:gun:'+old.gun);e.addTag('pvp:gun:'+next.gun);
 if(next.role==='anchor')e.addTag('pvp:role:anchor');else e.removeTag('pvp:role:anchor');
 if(active){b.regularKit=old;b.normalAmmo=b.ammo;b.ammo=b.sniperAmmo??next.magazine;}
 else{b.sniperAmmo=b.ammo;b.ammo=b.normalAmmo??next.magazine;b.regularKit=null;}
 b.kit=next;b.target=b.focus=b.lookAt=b.visualSample=null;b.spray=undefined;
 b.next=now+14;b.reload=b.ammo>0?0:now+next.reload;
}
function equipBot(b,id){
 b.e.runCommand('replaceitem entity @s slot.weapon.mainhand 0 '+id+' 1');
}
function specialAction(b,a,len,now){
 const e=b.e,enemy=a.e;
 // aim() already confirmed a clear view; recheck the same conditions after switching.
 const upper=b.objective?.vertical&&e.location.y-enemy.location.y>=4&&len>=4&&len<=14;
 const useSecondary=upper||(b.kit.secondary&&len>6&&len<=20&&hasShield(a));
 if(b.swap){
  if(now<b.swap.ready)return true;
  if(b.swap.target===enemy.id&&useSecondary&&!e.hasTag('pvp:m79_cd')&&!e.hasTag('pvp:m79_empty')){
   e.runCommand('scriptevent tg:bot_m79 use');
   b.sideAmmo--;b.secondaryAt=now+140;
   e.triggerEvent('apoc:bot_fire');
  }
  b.swap.back=now+10;b.next=b.swap.back;return true;
 }
 if(b.wind){
  if(now<b.wind.ready)return true;
  if(b.wind.target===enemy.id){
   e.runCommand('scriptevent tg:bot_skill '+enemy.id);
   b.skillAt=now+(b.kit.gun==='test_gun:vector'?500:600);
   b.skillUntil=now+(b.kit.gun==='test_gun:vector'?100:0);
  }
  b.wind=null;b.next=now+4;return true;
 }
 if(hasShield(b)&&now>=(b.shieldAt||0)&&
    ((b.kit.shield==='test_gun:flash_shield'&&len<=6.8)||
     (b.kit.shield==='test_gun:riot_shield'&&(len<19||now<b.threatUntil)))){
  e.runCommand('scriptevent tg:bot_shield use');b.shieldAt=now+280;
 }
 if(b.sideAmmo&&now>=(b.secondaryAt||0)&&useSecondary){
  equipBot(b,b.kit.secondary||'test_gun:m79');
  b.swap={target:enemy.id,ready:now+12,back:now+32};
  b.next=now+12;return true;
 }
 if(now>=(b.skillAt||0)&&['test_gun:ak47_commander','test_gun:vector'].includes(b.kit.gun)&&
    (b.kit.gun==='test_gun:vector'?len<=(b.elite||b.pressure?.final?30:24):len>=8&&len<=40)){
  b.wind={target:enemy.id,ready:now+decisionDelay(level(b).wind,b.pressure?.final)};
  b.next=b.wind.ready;
  e.dimension.spawnParticle('minecraft:critical_hit_emitter',e.getHeadLocation());
  return true;
 }
 return false;
}
function rollUtility(){return ['sapi:pvp_frag','sapi:pvp_flash','sapi:pvp_smoke'][Math.floor(Math.random()*3)];}
function useUtility(b,target,now){
 const e=b.e,s=arena,item=b.utility;
 if(!item||now<b.utilityAt||b.swap||b.wind||!ready(e)||stunned(e)||!target)return false;
 const range=distance(e.location,target);
 if(range<2||range>11||now<(s.utilityAt?.[b.team]??0))return false;
 const start=e.location;
 b.castingUntil=now+12;b.next=b.castingUntil;b.wallNext=b.next;
 (s.utilityAt??={})[b.team]=now+60;
 b.utilityAt=now+80;
 const active=()=>arena===s&&s.m.phase==='ACTIVE'&&b.e===e&&valid(e)&&!b.downUntil;
 const restore=()=>{
  if(b.e===e&&valid(e)&&!b.swap)try{equipBot(b,b.kit.gun);}catch{}
 };
 try{equipBot(b,item);e.playAnimation('animation.sapi.bot_toss',{blendOutTime:.05,stopExpression:'!q.is_alive || q.any_animation_finished'});}catch{}
 system.runTimeout(()=>{
  if(!active()||!ready(e)||stunned(e)||distance(start,e.location)>2){restore();return;}
  // Release at tick five, restore the held model only after the follow-through.
  try{equipBot(b,'minecraft:air');}catch{}
  system.runTimeout(restore,5);
  b.utility=null;
  tossBot(s.m,e,active,item,target);
 },5);
 return true;
}
function stockCap(b){
 const g=b.kit.gun?.split(':')[1];
 return Math.ceil(1.5*(({echo_single:30,svd:60,m82:35,rpk:300,pkm:300,glock:90,mp5k_relay:240,mp7:240,ump45:240,bizon:240,p90:240,vector:240,m1014:48,shotgun:48,usas12:48})[g]??210));
}
function stockLeft(b){return b.stock?.get(b.kit.gun)??stockCap(b);}
function botSupply(b,now){
 if(!b.stock||b.downUntil||b.wind||b.swap)return null;
 const p=b.e.location;
 if(!b.refill){
  if(stockLeft(b)>stockCap(b)*.2||now<(b.supplyReady??0)||b.reload&&stockLeft(b)>0)return null;
  if(stockLeft(b)>0&&(b.focus||b.order||arena.bots.some(o=>o.team===b.team&&o.refill)))return null;
  const sites=[{...C.red,id:'red_supply'},{...C.blue,id:'blue_supply'},...C.points.filter(a=>a.id==='A1'||a.id==='B1')];
  b.refill={goal:sites.sort((a,c)=>distance(a,p)-distance(c,p))[0],start:now};
  b.path=b.goal=null;
 }
 const job=b.refill;
 // Once at the box, a hit only interrupts if it knocks the bot out of supply range.
 const box=job.goal.id==='A1'?[6323,6355.5]:job.goal.id==='B1'?[6381,6396.5]:
  job.goal.id==='red_supply'?[6351,6337.5]:[6353,6414.5];
 if(Math.hypot(p.x-box[0],p.y-288,p.z-box[1])>4){
  job.arrive=undefined;
  if(now-job.start>500){b.refill=null;b.path=b.goal=null;return null;}
  const lane=b.lane;b.lane=-1;
  try{return !!move(b,job.goal,now);}finally{b.lane=lane;}
 }
 if(job.arrive===undefined)job.arrive=now;
 if(now-job.arrive>=10){
  b.stock.clear();b.refill=null;
  if(!b.utility)b.utility=rollUtility();
  if(b.kit.secondary&&b.sideAmmo<2){
   b.sideAmmo++;b.e.removeTag('pvp:m79_empty');
   if(b.sideAmmo===2)b.e.removeTag('pvp:m79_used');else b.e.addTag('pvp:m79_used');
  }
  b.supplyReady=now+800;
  if(!b.ammo)b.reload=now+b.kit.reload;
  b.path=b.goal=null;
 }
 return false;
}
function aim(b,actors,now){
 if(b.focus&&(!ready(b.focus)||now>=b.focusUntil)){b.focus=null;b.lookAt=null;}
 const e=b.e;
 if(b.reload){
  if(now<b.reload)return;
  b.reload=0;
  const left=stockLeft(b);b.ammo=Math.min(left,b.kit.magazine);
  b.stock?.set(b.kit.gun,left-b.ammo);e.triggerEvent('apoc:bot_ready');
 }
 if(b.ammo<=0||now<b.next)return;
 const origin=e.getHeadLocation();
 // Keep a visible focus between scans. Every actual shot still tests walls and interceptors.
 const current=(now<b.scanAt||b.wind||b.swap)&&b.target&&actors.find(a=>a.e.id===b.target&&a.team!==b.team&&ready(a.e)&&distance(origin,a.e.location)<=b.kit.range);
 const enemies=current?[current]:chooseTargets(b,actors,origin,now);
 if(!current)b.scanAt=now+6;
 for(const actor of enemies){
  const enemy=actor.e;
  const pos=frame?.byId.get(enemy.id)?.loc??enemy.location;
  const to={...pos,y:pos.y+1.1},len=distance(origin,to);
  if(len<0.1)continue;
  const v={x:(to.x-origin.x)/len,y:(to.y-origin.y)/len,z:(to.z-origin.z)/len};
  const seen=sight(b,enemy);
  if(seen===undefined){b.next=now+STEP;return;}
  if(!seen)continue;
  if(b.wall?.pursuit)b.wall=null;
  b.memoryAt=0;
  const previous=b.visualSample;
  b.visualSample={id:enemy.id,tick:now,x:pos.x,y:pos.y+1.1,z:pos.z};
  b.lookAt={x:-Math.asin(v.y)*180/Math.PI,y:-Math.atan2(v.x,v.z)*180/Math.PI};
  if(!b.focus)callout(arena,b.team,'alert',now);
  const delay=b.target===enemy.id?0:reaction(b,enemy.id,now);
  b.lastSeenId=enemy.id;b.lastSeenAt=now;
  b.focus=enemy;b.focusUntil=now+14;
  if(b.target!==enemy.id){
   if(frame){
    if(b.target)frame.counts.set(b.target,Math.max(0,(frame.counts.get(b.target)||0)-1));
    frame.counts.set(enemy.id,(frame.counts.get(enemy.id)||0)+1);
   }
   b.target=enemy.id;
   b.next=now+delay;
   b.focusUntil=b.next+STEP;b.scanAt=b.next+STEP;
   return;
  }
  const facing=e.getRotation?.()??b.look;
  if(facing&&(Math.abs(yawDelta(facing.y,b.lookAt.y))>18||Math.abs(facing.x-b.lookAt.x)>20)){b.next=now+2;return;}
  if(b.utility==='sapi:pvp_flash'&&len>=4&&useUtility(b,to,now))return;
  if(specialAction(b,actor,len,now))return;
  b.next=now+b.kit.interval;
  b.wallNext=b.next;
  shoot(b,actors,enemy,now,null,previous);
  if(now>=(b.skillUntil||0)&&--b.ammo<=0){b.reload=now+b.kit.reload;e.triggerEvent('apoc:bot_reload');}

  return;
 }
 b.wind=null;
 if(b.swap)b.swap.back=now;
 b.target=null;b.focus=null;b.lookAt=null;b.next=now+(now-b.lastSeenAt<=40||b.elite||b.pressure?.fast?4:6);
}

// Route heights are whole voxels. Gravity settles a bot on the actual slab
// or hatch surface before the next update, sometimes 0.8125 blocks lower.
function reached(dim,p,q){
 const horizontal=Math.hypot(q.x-p.x,q.z-p.z);
 if(q.climb)return horizontal<.18&&Math.abs(q.y-p.y)<.15;
 if(horizontal>=.18)return false;
 const dy=q.y-p.y;
 if(Math.abs(dy)<.18)return true;
 if(dy<.18||dy>.84)return false;
 const floor=dim.getBlock({x:Math.floor(q.x),y:Math.floor(q.y)-1,z:Math.floor(q.z)});
 return /(_slab|_stairs|_trapdoor)$/.test(floor?.typeId);
}

// Monitor distance to this waypoint, not the final objective. Walking away
// from the point to exit a room is progress; repeated successful no-ops aren't.
function recoverPath(b,p){
 const q=b.path[0],gap=distance(p,q);
 if(!b.search){
  if(b.watch!==q||gap<b.bestGap-.09){
   b.watch=q;b.bestGap=gap;b.stalled=0;
   return false;
  }
  if((b.stalled+=STEP)<(b.retries?24:14))return false;
  b.cover=null;
  const road=b.path.filter(v=>!v.local);
  if(!road.length)road.push(b.goal);
  b.search=detour(b.e.dimension,p,road,b.retries++,q);
 }
 const next=b.search.next();
 if(!next.done)return true;
 b.search=null;b.watch=null;
 if(next.value)b.path=next.value;
 else if(b.retries>=2&&b.goal.id&&!b.goal.road){
  // The lane may be on the other side of a building. Rejoin the combined
  // street network, then try other approaches if this one also fails.
  b.path=route(p,b.goal,(b.retries-2)%4-1);
 }
 return true;
}

// Every role follows the same short collision-checked steps, including detours.
function fireStride(b,now){
 return now<b.firingUntil&&b.kit.gun!=='test_gun:ump45' ? .30 : .45;
}

// Use the same movement budget for a sidestep as for a forward step.
// Native gravity owns the jump. Never pull an airborne bot down to its route.
function dodge(b,enemy,point,now,at){
 const e=b.e,p=e.location;
 if(!(now<b.firingUntil)||b.reload||b.cover||b.recall||b.search||b.path?.[0]?.climb||b.path?.[0]?.door)return false;
 const dx=enemy.location.x-p.x,dz=enemy.location.z-p.z,len=Math.hypot(dx,dz);
 if(len<2||len>26)return false;
 const airborne=now<b.hopUntil&&!e.isOnGround;
 if(!airborne&&!(now<b.dodgeUntil)){
  if(now<b.dodgeNext||!e.isOnGround)return false;
  b.dodgeNext=now+(b.kit?.role?style(b).dodge:24)+Math.floor(Math.random()*(b.kit?.role==='strafe'?5:12));
  b.dodgeUntil=now+10;
  b.side=b.side&&Math.random()<.78?-b.side:Math.random()<.5?-1:1;
  b.dodgeY=p.y;
 }
 const step=fireStride(b,now)*b.side;
 const x=p.x-dz/len*step,z=p.z+dx/len*step;
 const q={x,y:p.y,z};
 if(!inBounds(q,C.combat)||(at&&!onPoint(q,point)))return false;
 const base={x:Math.floor(x),y:Math.floor(b.dodgeY-.1),z:Math.floor(z)};
 const floor=e.dimension.getBlock(base);
 if(!floor||floor.isAir||floor.isLiquid||floor.isSolid===false||/stairs|slab|fence|wall|trapdoor|ladder|torch|carpet|door/.test(floor.typeId))return false;
 if(airborne&&!e.dimension.getBlock({...base,y:base.y+1})?.isAir)return false;
 if(!e.tryTeleport(q,{checkForBlocks:true,keepVelocity:true}))return false;
 if(!airborne&&now+10===b.dodgeUntil&&now>=(b.jumpNext||0)&&Math.random()<.42&&
    e.dimension.getBlock({...base,y:base.y+3})?.isAir&&e.dimension.getBlock({...base,y:base.y+4})?.isAir){
  e.applyImpulse({x:0,y:.4,z:0});b.hopUntil=now+16;b.jumpNext=now+60;
 }
 b.watch=null;
 return true;
}
function move(b,dest,now=Infinity){
 const e=b.e,p=e.location;
 if(now<b.hopUntil&&!e.isOnGround)return;
 const tolerance=b.order?.direct&&(b.search||b.path?.[0]?.local)?2:.25;
 if(!b.path?.length||distance(b.goal,dest)>tolerance){
  b.goal=dest;
  if(dest.road){
   const road=dest.road;
   let nearest=0;
   for(let i=1;i<road.length;i++)if(distance(p,road[i])<distance(p,road[nearest]))nearest=i;
   b.path=road.slice(nearest);
  }else b.path=dest.id?[...route(p,dest,b.lane)]:[dest];
  b.watch=null;b.search=null;b.retries=0;
 }
 while(b.path.length&&reached(e.dimension,p,b.path[0])){
  if(!b.path.shift().local)b.retries=0;
  b.search=null;
 }
 const q=b.path[0];
 if(!q||recoverPath(b,p))return;
 if(q.door&&distance(p,q)<2){
  const door=e.dimension.getBlock({x:Math.floor(q.x),y:Math.floor(q.y),z:Math.floor(q.z)});
  if(/^minecraft:(wooden|oak|birch|spruce|acacia|jungle|dark_oak|cherry|mangrove|bamboo)_door$/.test(door?.typeId)&&
     door.permutation.getState('upper_block_bit')===false&&door.permutation.getState('open_bit')===false){
   door.setPermutation(door.permutation.withState('open_bit',true));
  }
 }
 const dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz)||1;
 let stride=fireStride(b,now);
 // Yield on a shared segment only to the teammate in front. Keep moving on stairs and doors.
 if(frame&&!q.climb&&!q.door&&!b.rescuing&&!b.order?.direct&&len>.2){
  for(const {a,loc} of frame.byId.values()){
   if(a.team!==b.team||a===b||Math.abs(loc.y-p.y)>1||a.downUntil)continue;
   const x=loc.x-p.x,z=loc.z-p.z;
   if(x*x+z*z<12 && (x*dx+z*dz)/len>.3 && Math.abs(x*dz-z*dx)/len<1.3){
    stride*=.57;break;
   }
  }
 }
 const step=Math.min(len,stride);
 const options={checkForBlocks:true};
 const rotation=b.lookAt?turn(b,b.lookAt.x,b.lookAt.y):(dx||dz)?turn(b,0,-Math.atan2(dx,dz)*180/Math.PI):null;
 if(rotation)options.rotation=rotation;
 const attempt=(x,y,z)=>{
  if(!inBounds({x,y,z},C.combat))return false;
  if(q.climb){
   if(!e.tryTeleport({x,y,z},options))return false;
   e.clearVelocity();
   return true;
  }
  const cell={x:Math.floor(x),y:Math.floor(y-.1),z:Math.floor(z)};
  const floor=e.dimension.getBlock(cell);
  if(!floor||floor.isAir||floor.isLiquid||/ladder|torch|chain|_door$|carpet|_fence$|_wall$/.test(floor.typeId))return false;
  if(e.tryTeleport({x,y,z},options))return true;
  // Carpet extends above the supporting block, including at the leading
  // edge before the entity's center enters the carpeted cell.
  return Number.isInteger(y)&&y<C.combat.maxY&&e.tryTeleport({x,y:y+.0625,z},options);
 };
 if(!q.climb&&!q.local&&Math.abs(q.y-p.y)>.84&&Math.abs(q.y-p.y)<=1.1&&len<=1.18&&
    attempt(q.x,q.y,q.z))return true;
 const x=p.x+dx/len*step,z=p.z+dz/len*step;
 const rise=q.climb?0.65:1;
 const y=p.y+Math.max(-rise,Math.min(rise,q.y-p.y));
 if(attempt(x,y,z)||y!==p.y&&attempt(x,p.y,z))return true;
 // A .45 step can leave the center over the ladder shaft or at the base
 // of a stair. Keep the fallback shorter than body width + a glass pane.
 const edge=Math.min(len,stride<.45?stride:.65);
 if(!q.climb&&edge>step&&attempt(p.x+dx/len*edge,y,p.z+dz/len*edge))return true;
 // Only inspect the next blocked step after a failed move. This works on
 // either floor and on approach routes, even far from the active objective.
 if(!q.climb&&!b.wall&&!b.rescuing&&len<2.2&&Number.isFinite(now)&&now>=(b.blockCheck??0)){
  b.blockCheck=now+8;
  const x=Math.floor(q.x),z=Math.floor(q.z);
  for(const h of [Math.floor(q.y)+1,Math.floor(q.y)]){
   if(e.dimension.getBlock({x,y:h,z})?.typeId!=='sapi:front_barricade')continue;
   b.wall={x:x+.5,y:h+.5,z:z+.5,until:now+80,blocking:true};
   break;
  }
 }
 return false;
}

// An interrupted rescue must not immediately reclaim the same exposed helper.
// Check only nearby visible threats, staggered across existing AI updates.
function canRescue(b,actors,now){
 if(!b.kit)return true;
 if(now<b.threatUntil||now<b.firingUntil||b.swap||b.wind||now<b.dangerUntil)return false;
 if(b.focus&&now<b.focusUntil&&ready(b.focus))return false;
 if(now<b.safeCheck)return true;
 b.safeCheck=now+6+2*(b.index%3);
 for(const other of actors){
  if(other.team===b.team||!ready(other.e)||distance(b.e.location,other.e.location)>15)continue;
  const seen=sight(b,other.e);
  if(seen===undefined){b.safeCheck=now;return false;}
  if(seen){
   b.dangerUntil=now+24;return false;
  }
 }
 return true;
}
function rescue(s,actors,now){
 const {m,jobs}=s,assigned=new Map();
 for(const [id] of jobs)if(!actors.some(a=>a.e.id===id&&down(a.e)))stopRescue(s,id);
 for(const [id,until] of s.requests)if(now>=until||!actors.some(a=>a.e.id===id&&down(a.e)))s.requests.delete(id);
 // Keep in-progress rescues intact even when a new distress call arrives.
 const priority=a=>jobs.has(a.e.id)?0:s.requests.has(a.e.id)?1:2;
 const targets=s.requests.size?[...actors].sort((a,b)=>priority(a)-priority(b)):actors;
 for(const target of targets){
  const {e,team}=target;
  if(!down(e)||(!target.kit&&m.downed?.[e.id]?.stage!=='DOWNED'))continue;
  // Human-to-human rescue is exclusively owned by PvpRescue.
  if(!target.kit&&m.downed[e.id].reviver){stopRescue(s,e.id);continue;}
  const old=jobs.get(e.id);
  const nearby=actors.filter(a=>a.team===team&&ready(a.e)&&!stunned(a.e)&&!assigned.has(a.id)&&
   (distance(e.location,a.e.location)<=HELP_RANGE||!target.kit&&a.kit&&s.requests.has(e.id)));
  // Give approaching players the same grace as AI helpers, before they crouch.
  if(target.kit){
   if(nearby.length)target.aloneSince=null;
   else {
    target.aloneSince??=now;
    // A protected or temporarily stunned teammate is still standing.
    const standing=actors.some(a=>a.team===team&&valid(a.e)&&a.e.hasTag('pvp:active')&&
     !a.e.hasTag('pvp:downed')&&!a.e.hasTag('pvp:dead'));
    if(!standing||now-target.aloneSince>=ALONE_TICKS){
     stopRescue(s,e.id);
     finishLife(m,target);
     continue;
    }
   }
  }
  const helpers=nearby.filter(a=>a.kit||target.kit&&a.e.isSneaking&&distance(e.location,a.e.location)<=R.radius);
  const cost=a=>(a.kit?100:0)+(a.e.id===old?.helper?-20:distance(e.location,a.e.location)-(a.kit?.role==='support'?2:0));
  helpers.sort((a,b)=>cost(a)-cost(b));
  const h=helpers.find(a=>a.kit?canRescue(a,actors,now):PvpRescue.clearLine(a.e,e));
  if(h)assigned.set(h.id,e.location);
  if(!h||distance(e.location,h.e.location)>R.radius||(h.kit&&!PvpRescue.clearLine(h.e,e))){stopRescue(s,e.id);continue;}
  assigned.set(h.id,null);
  if(!target.kit){
   m.downed[e.id].botHelper=stats(m,h.id).name;
   m.downed[e.id].botTicks=old?.helper===h.e.id?now-old.since:0;
  }
  if(old?.helper!==h.e.id){
   jobs.set(e.id,{helper:h.e.id,since:now,bot:target.kit?target:null});
   if(target.kit)e.nameTag=target.baseName+' §a[救援 0%]';
   if(!h.kit)h.e.sendMessage?.('§a正在救援 '+stats(m,target.id).name+'，保持潜行4秒。受伤、离开或被遮挡会中断。');
   continue;
  }
  if(target.kit&&now-old.since<R.rescueTicks){
   const progress=Math.floor((now-old.since)*10/R.rescueTicks)*10;
   if(progress!==old.progress){old.progress=progress;e.nameTag=target.baseName+' §a[救援 '+progress+'%]';}
  }
  if(now-old.since<R.rescueTicks)continue;
  stopRescue(s,e.id);
  if(target.kit){
   e.triggerEvent('apoc:bot_revive');e.removeTag('pvp:downed');health(e).setCurrentValue(8);
   e.nameTag=target.baseName;
   if(!h.kit)h.e.sendMessage?.('§a已救起 '+stats(m,target.id).name+'。');
   target.downUntil=0;target.attacker=null;target.path=null;target.crouching=target.aiming=target.moving=false;
   arena?.onRevive?.(target.id);
  }else PvpRescue.revive(e);
  stats(m,h.id).rescues++;
 }
 return assigned;
}

// Only the recipient renders the route. Limit traffic to the nearest 10 markers.
function guide(p,point){
 if(!point.id||!p.hasTag('pvp:active')||p.hasTag('pvp:downed')||p.hasTag('pvp:dead')||p.dimension.id!==C.dimension)return;
 const loc=p.location;
 if(onPoint(loc,point))return;
 const path=route(loc,point),first=path[0],gap=distance(loc,first);
 // Include the approach, stairs, ladder and final offset to the point.
 // The sidebar separately reports the straight-line horizontal distance.
 let length=gap;
 for(let i=1;i<path.length;i++)length+=distance(path[i-1],path[i]);
 const marks=[];
 for(let i=0;i<Math.min(18,path.length);i+=2){
  const q=path[i];
  const y=q.y+.68;
  if(distance(loc,q)<23&&Math.hypot(q.x-loc.x,y-loc.y-1.6,q.z-loc.z)>1.8)marks.push([q.x,y,q.z]);
 }
 const turn=gap<=4&&path.slice(0,7).find(q=>q.climb||q.door);
 const dest=gap>4?first:path[Math.min(4,path.length-1)];
 let hint=turn?.climb?(point.y>loc.y?'爬梯上楼':'沿梯下楼'):turn?.door?'穿过木门':'';
 if(!hint&&p.getRotation){
  const angle=(-Math.atan2(dest.x-loc.x,dest.z-loc.z)*180/Math.PI-p.getRotation().y+540)%360-180;
  hint=Math.abs(angle)>130?'回头':angle>35?'向右':angle< -35?'向左':marks.length?'沿金色光点前进':'返回引导路线';
 }
 // A bare JSON array is parsed as command syntax before Life receives it.
 try{
  const payload=[arena.m.id,point.id,Math.round(length),hint,marks,p.id,system.currentTick];
  p.runCommand('scriptevent pvp:trail v1:'+encodeURIComponent(JSON.stringify(payload)));
 }
 catch(error){if(!arena.trailWarning){arena.trailWarning=true;console.warn('[PVP trail] '+error);}}
}

function posture(b,aim,crouch){
 if(b.aiming!==aim){b.e.setProperty('apoc:bot_aim',aim);b.aiming=aim;}
 if(b.crouching!==crouch){b.e.setProperty('apoc:bot_crouch',crouch);b.crouching=crouch;}
}
function assignPosts(bots,point,assigned,now){
 const team=point.owner;
 const open=team&&!point.contested&&!point.capturing;
 const field=bots.filter(b=>b.team===team&&!b.order?.direct&&ready(b.e)&&!assigned.has(b.id)&&!stunned(b.e));
 // Keep the same anchor until incapacitated. Prefer someone already inside.
 const anchor=field.find(b=>!b.post&&onPoint(b.e.location,point))||field.find(b=>onPoint(b.e.location,point))||field[0];
 const used=new Set();
 for(const b of bots){
  if(b.recall&&(b.recall.point!==point.id||!valid(b.e)||onPoint(b.e.location,point)))b.recall=null;
  if(!open||!field.includes(b)||b===anchor||b.post&&b.post.point!==point.id){
   if(b.post){
    if(b.post.point===point.id)b.recall={...b.post.road[0],road:[...b.post.road].reverse(),point:point.id};
    b.path=null;b.cover=null;b.holdUntil=0;b.post=null;
   }
   if(!open||b===anchor)b.chase=null;
  }else if(b.post)used.add(b.post.index);
 }
 if(!open||!anchor)return;
 for(const b of field){
  if(b===anchor||b.post||!onPoint(b.e.location,point))continue;
  const index=[0,1,2].find(i=>!used.has(i));
  const road=patrolPath(point.site||point.id,index);
  if(!road.length)continue;
  used.add(index);b.post={...road[road.length-1],road,point:point.id,index};b.path=null;
 }
 // At most one pursuer at once, without disclosing hidden enemies.
 if(field.some(b=>b.chase))return;
 const candidates=field.filter(b=>b.post&&b.order?.kind!=='defend'&&!b.holdSite&&!b.reload&&valid(b.focus)&&now<b.focusUntil&&now>=b.rest&&
  distance(b.e.location,b.post)<4&&distance(b.focus.location,b.e.location)<15&&distance(b.focus.location,b.e.location)>4);
 const pursuit=b=>distance(b.e.location,b.focus.location)+({rush:-6,solo:-4,anchor:12,shield:5}[b.kit?.role]||0);
 candidates.sort((a,b)=>pursuit(a)-pursuit(b));
 const scout=candidates[0];
 if(scout){scout.chase={until:now+(scout.kit?.role==='rush'?84:60),enemy:scout.focus};scout.cover=null;}
}

// Compare the existing street graphs only when a wave forms. The combined
// graph (-1) reuses surveyed edges; never splice routes at a nearby wall.
function waveLane(s,group,point){
 const starts=group.map(b=>b.e.location);
 const options=[];
 for(const lane of [-1,0,1,2]){
  let length=0;
  for(const p of starts){
   const path=route(p,point,lane),entry=path[0];
   // A restricted lane may start across a building or on a different floor.
   // In that case keep the full network and its local collision recovery.
   const gap=distance(p,entry);
   if(lane!==-1&&(gap>3||Math.abs(entry.y-p.y)>1)){length=Infinity;break;}
   length+=gap;
   for(let i=1;i<path.length;i++)length+=distance(path[i-1],path[i]);
  }
  options.push({lane,length:length/starts.length});
 }
 const best=Math.min(...options.map(o=>o.length));
 // Keep comparable flanks in play without assigning the long way to one color.
 const near=options.filter(o=>o.lane!==-1&&o.length<=best+Math.min(4,best*.03));
 if(!near.length)return -1;
 const seed=String(s.m?.id||'0').slice(-1).charCodeAt(0)+(point.stage??0);
 return near[(seed+(group[0].team==='blue'?1:0))%near.length].lane;
}

// Prefer different surveyed lanes, falling back to the connected graph if an entry is unsafe.
const formations=[[0,0,1,1],[0,1,0,2],[0,1,2,-1],[1,1,0,2],[0,0,0,1],[2,1,1,0]];
function assignLane(b,wave,point){
 if(b.wave===wave)return;
 b.wave=wave;
 const slot=(b.index+wave.offset)%4;
 const branch=b.kit?.role==='solo'?2:formations[wave.strategy][slot];
 let lane=branch<0?-1:(wave.lane+3+branch)%3;
 const p=b.e.location;
 if(lane>=0){
  const road=route(p,point,lane),entry=road[0];
  const length=path=>path.reduce((n,v,i)=>n+distance(v,path[i-1]||p),0);
  if(!entry||distance(p,entry)>3||Math.abs(p.y-entry.y)>1||length(road)>length(route(p,point,-1))+4)lane=-1;
 }
 b.lane=lane;b.path=null;
}
function planPushes(s,assigned,now){
 const orders=new Map();
 for(const team of ['red','blue']){
  const point=teamPoint(s.m,team,"attack");
  const group=s.bots.filter(b=>b.team===team&&b.objective===point&&!b.order?.direct&&valid(b.e)&&!b.downUntil&&!assigned.has(b.id)&&!stunned(b.e));
  if(point.owner===team||!group.length){delete s.waves[team];continue;}
  let wave=s.waves[team];
  const gap=b=>distance(b.e.location,point);
  if(!wave||wave.point!==point.id||now>=wave.review){
   const score=s.m?.score,behind=score&&score[team]<score[team==='red'?'blue':'red'];
   let seed=2166136261;
   for(const c of [s.m?.id,point.id,team,Math.floor(now/300)].join('|'))seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
   const strategy=behind&&seed%100<35?4:seed%formations.length;
   wave=s.waves[team]={point:point.id,deadline:wave&&wave.point===point.id?wave.deadline:undefined,lane:waveLane(s,group,point),strategy,
    committed:!!(wave&&wave.point===point.id&&wave.committed),offset:(seed>>>8)%4,review:now+300+(seed>>>12)%201};
  }
  // Rescue, respawn and personal orders can keep seats out of the initial wave.
  for(const b of group)assignLane(b,wave,point);
  if(group.length<2)continue;
  const wasCommitted=wave.committed;
  const pace=pressure(s.m||{},team,point);
  if(pace.urgent)wave.committed=true;
  if(group.some(b=>onPoint(b.e.location,point)||b.order?.kind==='attack'&&gap(b)<=10))wave.committed=true;
  if(!wave.committed&&group.some(b=>gap(b)<=10)){
   wave.deadline=Math.min(wave.deadline??Infinity,now+(pace.final?10:pace.behind?18:40));
   wave.committed=now>=wave.deadline||group.every(b=>gap(b)<=13);
  }
  if(!wasCommitted&&wave.committed)callout(s,team,'push',now);
  for(const b of group){
   orders.set(b,!wave.committed&&gap(b)<=10&&!['rush','solo','shield'].includes(b.kit?.role)?'wait':'push');
  }
 }
 return orders;
}

// Recheck closed lanes only on a staggered schedule. Firing still uses the shared
// magazine, recovery, spread, friendly interception and first-solid-block ray.
// Probe one short-lived, last visible position. Do not query the hidden actor.
function rememberedCover(b,actors,now){
 const last=b.visualSample;
 if(!last||now-last.tick>60||now<(b.memoryAt||0)||b.order||b.mark||now<b.flankUntil)return;
 b.memoryAt=now+8;
 if(!actors.some(a=>a.e.id===last.id&&a.team!==b.team&&ready(a.e)))return;
 const wood=block=>block?.typeId==='sapi:front_barricade'||block?.typeId==='minecraft:spruce_planks';
 const hit=probeWall(b,last,Math.min(36,b.kit.range));
 if(wood(hit))return hit;
 // A retreat behind the corner can leave the old line clear. Cycle one
 // adjacent sample per check; solid obstructions still terminate the ray.
 if(!hit){
  const side=[0,1,-1][Math.floor((now-last.tick)/8)%3];
  const from=b.e.location,dx=last.x-from.x,dz=last.z-from.z;
  const scale=side*1.25/Math.max(1,Math.hypot(dx,dz));
  const edge=probeWall(b,{x:last.x-dz*scale,y:last.y-(side?0:.75),z:last.z+dx*scale},Math.min(36,b.kit.range));
  if(wood(edge))return edge;
 }
}
// A second bot at the same obstruction may use a surveyed parallel lane.
// All choices are made from existing path arrays, without additional block scans.
function splitBreach(b,point,now){
 const wall=b.wall,p=b.e.location;
 if(!wall||wall.marked||b.order||b.rescuing||b.post||point.vertical||now<b.flankUntil||
    b.pressure?.urgent||onPoint(p,point)||!arena?.bots)return false;
 const peer=arena.bots.find(o=>o!==b&&o.team===b.team&&o.wall&&o.wall.until>=now&&
   ready(o.e)&&!o.rescuing&&distance(o.wall,wall)<2.1&&distance(o.e.location,p)<12);
 if(!peer)return false;
 b.flankUntil=now+80;
 const direct=route(p,point,-1);
 let best;
 for(const lane of [0,1,2]){
  if(lane===b.lane)continue;
  const path=route(p,point,lane);
  if(path.length<2||distance(p,path[0])>2.5||Math.abs(path[0].y-p.y)>1||
     path.length>direct.length+12||path.some((q,i)=>i>0&&Math.abs(q.y-wall.y)<2&&Math.hypot(q.x-wall.x,q.z-wall.z)<.9))continue;
  if(!best||path.length<best.path.length)best={lane,path};
 }
 if(!best)return false;
 b.wall=b.watch=b.cover=b.search=b.lookAt=null;b.probeAt=now+40;
 b.path=best.path;b.goal=point;b.lane=best.lane;b.holdUntil=0;b.retries=0;
 return true;
}
const deckOffsets=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
// Scan fixed floor cells around the objective. Never read a concealed actor's location.
function deckTarget(b,point,site,now){
 const y=Math.max(point.y,site.y)-1;
 b.probeAt=now+6;
 for(let i=0;i<3;i++){
  const n=(b.probeIndex||0)%deckOffsets.length;
  b.probeIndex=n+1;
  const [dx,dz]=deckOffsets[n],x=Math.floor(point.x+dx),z=Math.floor(point.z+dz);
  const tile=b.e.dimension.getBlock({x,y,z});
  if(tile?.typeId==='sapi:front_grate'){
   b.deckOpen=true;
   continue;
  }
  if(tile?.typeId!=='sapi:front_panel')continue;
  const hit=probeWall(b,{x:x+.5,y:y+.5,z:z+.5});
  // A diagonal can hit the nearer panel first. Always use the real contact.
  if(hit?.location.y===y&&hit.typeId==='sapi:front_panel')return hit;
 }
}
function workCover(b,actors,point,now){
 const p=b.e.location,site=arena?.m.points[0]??point;
 if(b.mark&&(b.mark.until<=now||b.mark.site!==site.id)){b.mark=null;b.wall=null;}
 if(b.reload||b.focus||b.wind||b.swap||(b.order?.direct&&!b.wall?.blocking)||!ready(b.e))return false;
 const vertical=point.vertical&&Math.abs(p.y-point.y)<1.5&&distance(p,point)<3.1;
 if(vertical&&!b.wall&&!b.deckStep&&!b.mark){
  // Do not inherit the previous corridor probe's delay on arrival.
  b.deckStep=1;b.probeAt=now;
 }
 if(!vertical&&!b.wall&&b.visualSample){
  const target=rememberedCover(b,actors,now);
  if(target){
   const {x,y,z}=target.location;
   b.wall={x:x+.5,y:y+.5,z:z+.5,until:b.visualSample.tick+60,pursuit:true};
  }
 }
 if(!b.wall&&now>=(b.probeAt||0)){
  b.probeAt=now+20+2*b.index;
  let hit;
  if(b.mark){
   hit=probeWall(b,b.mark,36);
   const q=hit?.location;
   if(!q||q.x!==Math.floor(b.mark.x)||q.y!==Math.floor(b.mark.y)||q.z!==Math.floor(b.mark.z))return false;
  }
  else if(vertical){
   hit=deckTarget(b,point,site,now);
  }else if(!point.vertical&&!point.sniper&&Math.abs(p.y-point.y)<2&&distance(p,point)<12&&
     (site.owner!==b.team||site.contested)){
   hit=probeWall(b,{x:point.x,y:point.y+1.1,z:point.z});
   if(!hit&&b.path?.length){
    const q=b.path[0];
    if(Math.abs(q.y-p.y)<.6)hit=probeWall(b,{x:q.x,y:q.y+.3,z:q.z},4);
   }
  }
  if(hit){
   const {x,y,z}=hit.location;
   b.wall={x:x+.5,y:y+.5,z:z+.5,until:now+(vertical?90:50),deck:vertical&&!b.mark,marked:!!b.mark};
  }
 }
 const wall=b.wall;
 if(!wall)return false;
 if(now>wall.until){b.wall=null;b.lookAt=null;return false;}
 if(splitBreach(b,point,now))return false;
 const dx=wall.x-p.x,dy=wall.y-p.y-(b.crouching?1.06:1.34),dz=wall.z-p.z;
 b.lookAt={x:-Math.atan2(dy,Math.hypot(dx,dz))*180/Math.PI,y:-Math.atan2(dx,dz)*180/Math.PI};
 if(wall.deck&&Math.hypot(dx,dz)<.15)b.lookAt.y=b.look?.y??b.e.getRotation?.().y??0;
 if(now<(b.wallNext||0)||now<b.firingUntil-6)return true;
 const face=b.look||b.e.getRotation?.();
 if(face&&(Math.abs(yawDelta(face.y,b.lookAt.y))>16||Math.abs(face.x-b.lookAt.x)>16))return true;
 const hit=probeWall(b,wall,36);
 if(!hit||distance(hit.location,{x:wall.x-.5,y:wall.y-.5,z:wall.z-.5})>.01){
  if(wall.marked)b.mark=null;
  else if(wall.pursuit){b.next=now;b.scanAt=now;b.memoryAt=now+6;}
  else if(point.vertical&&!wall.blocking){
    b.opened++;b.deckOpen=true;b.probeAt=now+6;b.peekAt=now+12;
    b.peek={x:wall.x,y:point.y,z:wall.z};
    b.target=null;b.next=now;b.scanAt=now;
   }
  b.wall=null;b.lookAt=null;return false;
 }
 if(!wall.deck&&b.utility==='sapi:pvp_frag'&&useUtility(b,wall,now))return true;
 if(b.ammo<=0)return false;
 shoot(b,actors,null,now,wall);
 b.next=b.wallNext=now+Math.max(2,b.kit.interval);
 if(--b.ammo<=0){b.reload=now+b.kit.reload;b.e.triggerEvent('apoc:bot_reload');}
 return true;
}

function advanceSquad(b,actors,point,now,guard,order){
 const e=b.e,p=e.location,at=onPoint(p,point);
 if(ready(e))aim(b,actors,now);
 if(b.swap||b.wind||now<b.castingUntil){posture(b,true,false);return false;}
 const opponent=valid(b.focus)?b.focus:null;
 if(point.sniper){
  if(!opponent&&workCover(b,actors,point,now)){posture(b,true,false);return false;}
  const arrived=distance(p,point)<.62;
  if(arrived&&!b.atPost)b.atPost=now;
  const moving=!arrived&&!opponent&&!!move(b,point,now);
  posture(b,!!opponent||arrived,!moving&&!!b.reload);
  return moving;
 }
 if(!opponent&&workCover(b,actors,point,now)){posture(b,true,false);return false;}
 if(point.vertical&&opponent&&Math.abs(p.y-opponent.location.y)>3){
  // Stay on this storey while engaging through an open panel.
  posture(b,true,false);return false;
 }
 if(point.vertical&&!opponent){
  // Reposition on either storey after opening the first tile. Only use surveyed point
  // positions, never the coordinates of an opponent concealed by a floor.

  let walk=point;
  if((b.deckOpen||b.opened)&&distance(p,point)<3.1){
   if(!b.peek||now>=b.peekAt){
    const [dx,dz]=deckOffsets[(b.peekStep||0)%deckOffsets.length];
    b.peekStep=(b.peekStep||0)+1;b.peekAt=now+16;
    b.peek={x:point.x+dx,y:point.y,z:point.z+dz};
   }
   walk=b.peek;
  }
  const moving=distance(p,walk)>.35&&!!move(b,walk,now);
  posture(b,false,!moving);return moving;
 }
 if(b.order?.direct){
  const target=b.order.target??b.order.owner.location;
  const radius=(b.order.kind==='move'?1.3:2.6)+b.index*.65;
  const moving=distance(p,target)>radius&&!!move(b,directedGoal(b,target,now),now);
  posture(b,!!opponent&&!b.reload,!moving&&!!(opponent||now<b.flinchUntil));
  return moving;
 }
 if((b.order?.kind==='attack'||point===arena?.m.points[0]&&arena.m.botStats[b.id]?.fixedDuty==='attack')&&!at&&!order)order='push';
 const pressing=!at&&!b.order&&!b.reload&&(b.pressure?.urgent||
  b.pressure?.fast&&b.kit?.role!=='anchor'||b.kit?.role==='rush'||b.kit?.role==='shield'&&hasShield(b));
 if(pressing){b.cover=null;b.holdUntil=0;}
 if(b.assist&&!opponent&&!b.order&&!at&&!b.recall&&!b.post&&!b.reload){
  const moved=!!move(b,directedGoal(b,b.assist,now),now);
  posture(b,false,false);return moved;
 }
 if(order==='wait'&&!opponent&&!pressing){posture(b,!!opponent&&!b.reload,true);return false;}
 if(b.cover&&(now>=b.cover.until||b.cover.objective!==point.id||distance(p,b.cover.peek)>5))b.cover=null;
 const support=['anchor','support'].includes(b.kit?.role)||guard||(b.kit?.role==='shield'&&!hasShield(b));
 // Stagger local cover probes. Leave the shield carrier free to advance.
 if(!pressing&&opponent&&!b.cover&&now>=b.coverAt&&arena.frame%8===b.index+(b.team==='red'?0:4)&&
    (support||b.reload||now<b.threatUntil||b.kit.role==='solo')){
  b.coverAt=now+40;
  const pair=findCover(e,opponent,point);
  if(pair&&!arena.bots.some(other=>other!==b&&other.team===b.team&&other.cover&&distance(other.cover.peek,pair.peek)<3))
   b.cover={...pair,until:now+(b.kit.role==='anchor'?60+Math.floor(Math.random()*61):style(b).cover),objective:point.id};
 }
 let dest=null;
 if(b.chase){
  const enemy=b.chase.enemy;
  if(!b.post||guard||b.reload||now>=b.chase.until||distance(p,b.post)>=8||!ready(enemy)||!sight(b,enemy)){
   b.chase=null;b.rest=now+100;b.path=null;
  }else if(distance(p,enemy.location)>4)dest={...enemy.location};
 }
 if(b.recall)dest=b.recall;
 if(!dest&&b.cover){
  const hide=b.reload||now<b.duckUntil||(now+8*b.index)%44<12;
  dest=hide?b.cover.hide:b.cover.peek;
 }else if(!pressing&&opponent&&support&&!at&&!b.order){
  // A short covering pause, followed by a mandatory push even under fire.
  if(now>=b.guardUntil){b.holdUntil=now+style(b).hold+Math.floor(Math.random()*40);b.guardUntil=b.holdUntil+80;}
 }
 if(!dest&&!b.chase&&now>=b.holdUntil){
  if(b.post){if(distance(p,b.post)>.35)dest=b.post;}
  else if(!at)dest=point;
  else if(!b.post&&!b.recall){
   // Claim different positions inside the radius; the normal collision checks still apply.
   const angle=(b.index+(b.team==='blue'?.5:0))*Math.PI/2;
   const slot={x:point.x+3.2*Math.cos(angle),z:point.z+3.2*Math.sin(angle),y:point.y};
   if(distance(slot,p)>.65)dest=slot;
  }
 }
 if(!pressing&&opponent&&!guard&&!b.swap&&!b.wind&&dodge(b,opponent,point,now,at)){
  posture(b,true,false);glance(b,now);return true;
 }
 const moving=!!(dest&&distance(dest,p)>.18&&move(b,dest,now));
 posture(b,!!opponent&&!b.reload,!moving&&!!(opponent||b.cover||guard||b.post||at)||now<b.flinchUntil);
 return moving;
}

// Match the Life bandage's 1.5 s use time and +4 HP. Admission uses
// unlimited match supplies; bots never create, drop or transfer an item.
function bandageStep(b,now,blocked){
 if(!b.bandage)return false;
 if(!blocked&&now>=b.healAt&&now<b.bandage.end)return true;
 b.e.nameTag=b.bandage.name;
 b.bandage=null;
 if(blocked||now<b.healAt)return false;
 const hp=health(b.e);
 hp.setCurrentValue(Math.min(hp.effectiveMax,hp.currentValue+8+hp.effectiveMax*.08));
 b.bandageReady=now+300;
 b.healAt=now+60;
 return false;
}
function update(s){
 const {m,bots,live}=s,now=system.currentTick;
 if(m.phase!=='ACTIVE')return;
 s.frame=(s.frame||0)+1;
 for(const b of bots){
  if(b.order)refreshOrder(s,b,now);
  if(b.downUntil&&now>=b.downUntil)finishLife(m,b);
  if(!valid(b.e)&&now>=b.respawn)spawn(m,b,b.downUntil?b.fall:C[b.team]);
  if(b.safeUntil&&now>=b.safeUntil&&valid(b.e)){b.e.removeTag('pvp:protected');b.safeUntil=0;}
 }
 const actors=live.filter(e=>m.players.includes(e.id)&&valid(e)).map(e=>({e,id:e.id,team:m.stats[e.id].team})).concat(bots.filter(b=>valid(b.e)));
 for(const b of bots){
  const row=m.botStats[b.id];
  if(b.revision!==row.revision){clearOrder(b);b.revision=row.revision;}
  b.holdSite=row.fixedDuty==='defend';
  const sniper=!b.order&&row.duty==='sniper';
  if(!sniper||b.watchSite!==m.points[0].id){b.watchSite=m.points[0].id;b.alternate=false;b.atPost=0;}
  if(!(now<b.castingUntil))changePost(b,sniper,m.botTier||0,now);
  if(sniper&&b.atPost&&now-Math.max(b.atPost,b.lastSeenAt??0)>=200){
   b.alternate=!b.alternate;b.atPost=0;
  }
  const pt=b.order?teamPoint(m,b.team):botPoint(m,row,b.alternate);
  if(b.objective?.id!==pt.id){
   b.path=b.goal=b.watch=b.post=b.recall=b.chase=b.cover=b.wave=b.assist=b.search=null;
   b.visualSample=null;b.flankUntil=0;b.memoryAt=0;b.wall=null;b.opened=0;b.deckOpen=false;b.deckStep=0;b.peek=null;b.peekAt=0;b.peekStep=0;b.probeIndex=0;b.probeAt=0;b.holdUntil=0;b.lane=(pt.vertical||pt.sniper)?-1:[0,2,1,0][b.index];
  }
  b.objective=pt;
 }
 frame=snapshot(actors,now,m.downed);
 try{
 const assigned=rescue(s,actors,now);
 for(const pt of m.points)assignPosts(bots.filter(b=>b.objective===pt),pt,assigned,now);
 assignSupport(s,assigned,now);
 const orders=planPushes(s,assigned,now);
 // Rotate the first decision each update, so a depleted budget cannot starve one team.
 for(let i=0;i<bots.length;i++){
  const b=bots[(i+s.frame)%bots.length];
  if(!valid(b.e)||b.downUntil)continue;
  const rescuing=assigned.has(b.id);
  if(rescuing||stunned(b.e))b.wind=null;
  if(b.swap&&(now>=b.swap.back||rescuing||stunned(b.e))){
   equipBot(b,b.kit.gun);b.swap=null;b.next=Math.max(now+4,b.next);
  }
  const interrupted=rescuing||stunned(b.e)||!!b.order||!!b.reload||!!b.focus||orders.get(b)==='push';
  if(!b.bandage&&b.kit.regen&&now>=b.healAt){
   const hp=health(b.e);
   if(hp.currentValue<hp.effectiveMax)hp.setCurrentValue(Math.min(hp.effectiveMax,hp.currentValue+hp.effectiveMax*(b.kit.regen >= 2 ? .007 : .004)));
   if(!interrupted&&now>=b.bandageReady&&hp.currentValue<=hp.effectiveMax*.35){
    b.bandage={name:b.e.nameTag,end:now+30};
    b.e.nameTag+=' §a[包扎]';
   }else b.healAt=now+20;
  }
  let moving=false;
  if(b.rescuing!==rescuing){b.radioRoute=null;b.path=null;b.rescuing=rescuing;}
  if(now<b.castingUntil){posture(b,false,false);}else if(bandageStep(b,now,interrupted)){
   posture(b,false,true);
  }else if(stunned(b.e)||now<b.depart){
   if(stunned(b.e)){b.chase=null;b.next=Math.max(b.next,now+2);}
   b.target=null;b.focus=null;b.lookAt=null;b.cover=null;posture(b,false,false);
  }else if(b.rescuing){
   const dest=assigned.get(b.id);
   b.target=null;b.focus=null;b.lookAt=null;
   if(dest&&b.utility==='sapi:pvp_smoke'&&b.lastSeenAt>now-140)useUtility(b,dest,now);
   if(dest&&!(now<b.castingUntil))moving=!!move(b,directedGoal(b,dest,now),now);
   posture(b,false,!dest);
  }else{
   const guard=assigned.size>0&&actors.some(a=>a.team===b.team&&down(a.e)&&distance(a.e.location,b.e.location)<12);
   const supply=botSupply(b,now);
   moving=supply===null?advanceSquad(b,actors,b.objective,now,guard,orders.get(b)):supply;
   if(!b.refill&&b.objective.owner===b.team&&b.e&&ready(b.e)&&!moving&&!b.wind&&!b.swap&&!b.reload)
    botFortify(m,b,b.objective,now);
   if(!moving)glance(b,now);
  }
  if(b.moving!==moving){b.e.setProperty('apoc:bot_moving',moving);b.moving=moving;}
 } 
 }finally{s.probes=frame.probes;frame=null;}
}

const rosterNames=['阿列克谢','拉扎罗夫','伊莲娜','尼古拉','安德烈','娜塔莎','米哈伊尔','索菲娅',
 '维克多','尤里','伊万','卡捷琳娜','瓦西里','达莉娅','列夫','奥莉加','马卡洛夫','谢尔盖','薇拉','罗曼'];
function seatName(m,team,index){
 const used=new Set([...Object.values(m.stats),...Object.values(m.botStats)].map(row=>row.name));
 const offset=String(m.id).split('').reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
 const start=index===0?(team==='red'?0:1):2+(offset+index*2+(team==='red'?0:1))%(rosterNames.length-2);
 for(let i=0;i<rosterNames.length;i++){
  const name=rosterNames[(start+i)%rosterNames.length];
  if(!used.has(name))return name;
 }
}
function* vacantSeats(m,bots){
  for(const team of ['red','blue']){
   const needed=C.teamSize-m.players.filter(id=>m.stats[id].team===team).length;
   const peers=bots.filter(b=>b.team===team),seats=peers.length;
   if(seats>=needed)continue;
   const draw=drawLevels(peers,needed,m.id);
   for(let index=seats;index<needed;index++){
    const base=draw[index-seats];
    const rank=m.botTier===0?levels.rookie:m.botTier===1&&base!==levels.rookie?levels.regular:base,elite=rank===levels.elite;
    const id=`bot_${team}_${index}`;
    const kit=botLoadout(team,index,m.id,m.botTier);
    // Reserve one vertical specialist even when the normal draw has no secondary.
    const grenadier=kit.secondary?2:index===0?1:0;
    m.botStats[id]={team,grenadier,name:seatName(m,team,index),skill:rank.label,role:style({kit}).label,kills:0,deaths:0,rescues:0,contribution:0};
    const b={id,team,index,elite,level:rank,lane:[0,2,1,0][index],kit,respawn:0,next:0};
    yield b;
   }
  }
}

export class Bots {
 // Prepare models during the last second, before the HUD switches to the live score.
 // Seats stay local to this admission. No callbacks, pathfinding or AI until start().
 static async stage(m,delay,check){
  const seats=[];
  m.botStats||={};
  for(const b of vacantSeats(m,seats)){
   check();
   spawn(m,b,C[b.team],20-seats.length*2);
   seats.push(b);
   await delay(2);
  }
  await delay(20-seats.length*2);
  return seats;
 }
 static command(m,p,kind,target=null,botId=null){
  if(!arena||arena.m!==m||m.phase!=='ACTIVE')return '比赛未进行';
  return issueOrder(arena,p,kind,target,system.currentTick,botId);
 }
 static actorId(entity){
  if(!arena||entity?.typeId!==TYPE)return null;
  return arena.bots.find(b=>b.entityId===entity.id)?.id??null;
 }
 static status(m){
  if(!arena||arena.m!==m)return [];
  return arena.bots.map(b=>{
   const alive=valid(b.e),hp=alive?health(b.e):null,job=arena.jobs.get(b.entityId);
   return {id:b.id,name:m.botStats[b.id].name,team:b.team,
    location:alive?{...b.e.location}:b.downUntil?b.fall:null,downed:!!b.downUntil,dead:!alive&&!b.downUntil,
    bleedTicks:b.downUntil?Math.max(0,b.downUntil-system.currentTick):0,
    rescueTicks:b.downUntil&&job?Math.max(0,system.currentTick-job.since):0,
    health:hp?.currentValue??0,maxHealth:hp?.effectiveMax??b.maxHealth??20};
  });
 }
 static start(m,live,onElimination,onRevive,staged=[]){
  if(arena)Bots.clear(arena.m);
  const s=arena={m,live,bots:staged,jobs:new Map(),waves:{},radio:{},signals:{},supportAt:{},requests:new Map(),onElimination,onRevive};
  m.botStats||={};
  world.afterEvents.entityDie.subscribe(died);
  world.afterEvents.entityHurt.subscribe(hurt);
  for(const b of staged){
   if(!valid(b.e))throw new Error('开赛前人机加载失败');
   b.e.addTag('pvp:active');
   b.safeUntil=system.currentTick+C.protectionSeconds*20;
   b.depart=system.currentTick+(b.kit.role==='rush'?0:2*b.index);
  }
  Bots.tick(m,live);
  s.run=system.runInterval(()=>{
   if(arena!==s)return;
   const start=Date.now(),gap=start-(s.lastUpdate??start);
   s.lastUpdate=start;
   try{update(s);}catch(error){
    if(!s.warned||system.currentTick-s.warned>=100){s.warned=system.currentTick;console.warn(`[PVP bots] ${error.stack||error}`);}
   }
   const ms=Date.now()-start;
   if((ms>=25||gap>750)&&start-(s.lastSlow??0)>15000){
    s.lastSlow=start;
    console.warn('[PVP timing] updateMs='+ms+' gapMs='+gap+' bots='+s.bots.length+' sightChecks='+(s.probes||0));
   }
  },STEP);
 }
 static tick(m,live){
  if(arena?.m!==m)return;
  arena.live=live;
  let changed=false;
  for(const b of vacantSeats(m,arena.bots)){
   spawn(m,b,C[b.team]);arena.bots.push(b);changed=true;
  }
  for(const team of ['red','blue'])deploy(m,team,changed);
  for(const p of live)if(valid(p)&&m.stats[p.id])guide(p,actorPoint(m,p.id));
 }
 static nearDownedAlly(p){
  if(!arena||arena.m.phase!=='ACTIVE')return false;
  const {m,bots}=arena,team=m.stats[p.id]?.team;
  return !!team&&(bots.some(b=>b.team===team&&b.downUntil&&valid(b.e)&&distance(p.location,b.e.location)<=R.radius)||
   arena.live.some(q=>q.id!==p.id&&m.stats[q.id]?.team===team&&down(q)&&distance(p.location,q.location)<=R.radius));
 }
 static contest(m,point){
  if(arena?.m===m)for(const b of arena.bots)if(b.team!==point.owner&&ready(b.e)&&onPoint(b.e.location,point)){
   const r=m.botStats[b.id];r.contest=(r.contest||0)+1;
  }
 }
 static occupants(m,point){
  const counts={red:0,blue:0};
  if(arena?.m===m)for(const b of arena.bots)if(ready(b.e)&&onPoint(b.e.location,point)){
   counts[b.team]++;m.botStats[b.id].contribution++;
  }
  return counts;
 }
 static clear(m){
  if(arena?.m===m){
   if(arena.run!==undefined)system.clearRun(arena.run);
   world.afterEvents.entityDie.unsubscribe(died);
   world.afterEvents.entityHurt.unsubscribe(hurt);
   arena=null;
  }
  for(const e of dimension().getEntities({type:TYPE,tags:[`pvp:match:${m.id}`]}))e.remove();
 }
}
