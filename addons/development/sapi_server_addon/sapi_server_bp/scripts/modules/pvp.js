import {Integration} from './integration.js';
import {issueThrowable,throwables} from './pvp/vault.js';
import {clearStationLabels,installStations,requestSupply,cancelSupply} from './pvp/stations.js';
import { squadRadio } from './pvp/radioMenu.js';
import { deploy, dutyName } from './pvp/deployment.js';
import { throwFrag,damageCover,restoreCover,meleeCover,useTimber,TIMBER } from './pvp/cover.js';
import { lobbyTier, rankCard, rankLine, settleRank, divisions } from './pvp/ranking.js';
import { BattlePassManager } from './battle_pass.js';
import { Bots } from './pvp/bots.js';
import { EconomyManager } from './economy.js';
import { PvpRescue } from './pvp/rescue.js';
import { withLoadedTile, ensurePersistentArea, beginInstaller, recoverInstaller, removeOwnArea } from './pvp/chunk_loading.js';
import { world, system, GameMode } from '@minecraft/server';
import { ActionFormData, MessageFormData } from '@minecraft/server-ui';
import { Utils } from '../utils.js';
import { PVP_CONFIG as C, inBounds, onPoint, advanceFronts, marker, navigationLine, freshFronts, actorPoint, canEditArena } from './pvp/rules.js';
import { RADIO, CHANNELS, canUseRadio, requestRadio, radioTarget, sendOrder } from './pvp/radio.js';
import { recordHit, noteDown, clearHits, creditAssists, matchReport } from './pvp/matchReport.js';
import { readTransaction, writeTransaction, reserveVault, vaultLocation, vaultContainers, storeOriginals, issueMatchEquipment, restoreOriginals, releaseVault } from './pvp/vault.js';
import { ARENA_TILES } from './pvp/arena.generated.js';
import { PvPHud } from './pvp/hud.js';

const MATCH_KEY = 'pvp:match_v1', READY_KEY = 'pvp:district_ready_v1';
const delay = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
const tell = (p,s) => { try { p.sendMessage(`§6[废土争夺战] §r${s}`); } catch {} };
// A tile is queried only while its columns are loaded. Recheck each item
// because a batch may cross a tick and Bedrock may include the far face.
async function clearTileDrops(d,tile){
 const low=tile.location,size=tile.size;
 let removed=0;
 for(const item of d.getEntities({type:'minecraft:item',location:low,volume:size})){
  if(!Utils.isValid(item))continue;
  const at=item.location;
  if(at.x<low.x||at.x>=low.x+size.x||at.y<low.y||at.y>=low.y+size.y||at.z<low.z||at.z>=low.z+size.z)continue;
  item.remove();
  if(++removed%32===0)await delay(1);
 }
 return removed;
}
function layoutSignature(){
 return JSON.stringify(ARENA_TILES.map(t=>[t.name,t.location,t.size,t.foundation]));
}
function installedCity(record){
 return ready()&&(!record||(record.phase==='DONE'&&record.signature===layoutSignature()));
}
function byId(id){
 if(!id)return;
 if(world.getEntity){
  try{const p=world.getEntity(id);return p?.typeId==='minecraft:player'?p:undefined;}catch{}
 }
 return world.getAllPlayers().find(p=>p.id===id);
}
const dimension = () => world.getDimension(C.dimension);
// Bound the JS work to the arena, plus any roster members outside it. The
// circumscribed sphere includes every corner and the exact box check below
// still decides admission. A respawn or dimension change can move a member
// outside this query, so resolve missing IDs independently.
let arenaQuery;
function arenaPlayers(m) {
 if (!world.getEntity || !C.bounds || !m.players) return world.getAllPlayers();
 try {
  const d=dimension();
  if (!d.getPlayers) return world.getAllPlayers();
  if (!arenaQuery) {
   const {minX:x,maxX:X,minY:y,maxY:Y,minZ:z,maxZ:Z}=C.bounds;
   arenaQuery={location:{x:(x+X)/2,y:(y+Y)/2,z:(z+Z)/2},
    maxDistance:Math.ceil(Math.hypot(X-x,Y-y,Z-z)/2)+2};
  }
  const near=d.getPlayers(arenaQuery);
  const present=new Set(near.map(p=>p.id));
  for(const id of m.players)if(!present.has(id)){
   const member=byId(id);
   if(member)near.push(member);
  }
  return near;
 } catch { return world.getAllPlayers(); }
}
function matchPlayers(m) {
 return world.getEntity ? m.players.map(byId).filter(Boolean) :
  world.getAllPlayers().filter(p=>m.players.includes(p.id));
}
const REPORT_KEY='pvp:last_report_v1';
const SIDE_KEY='pvp:side_streak_v1';
// Positive streaks are red, negative streaks blue. Only completed admissions count.
function sideStreak(p){
 try{const n=p.getDynamicProperty(SIDE_KEY);return [-2,-1,1,2].includes(n)?n:0;}catch{return 0;}
}
function drawTeams(players){
 // Queue was shuffled once already. Only a two-game streak outranks the draw.
 const seats=players.map(p=>({p,priority:Math.trunc(sideStreak(p)/2)}));
 seats.sort((a,b)=>a.priority-b.priority);
 let red=Math.floor(seats.length/2);
 if(seats.length%2){
  const middle=seats[red].priority;
  if(middle<0||(!middle&&Math.random()<.5))red++;
 }
 return new Map(seats.map(({p},i)=>[p.id,i<red?'red':'blue']));
}
function rememberSide(p,team){
 const sign=team==='red'?1:-1;
 try{p.setDynamicProperty(SIDE_KEY,sign*(sideStreak(p)*sign>0?2:1));}
 catch(e){console.warn('[PvP] Could not record side: '+e);}
}
function payMatchReward(m,p){
 const row=m.stats[p.id];
 if(!row||row.rewardPaid||!m.players.includes(p.id)||p.typeId!=='minecraft:player')return;
 if(![row.kills,row.assists,row.rescues,row.contribution].some(n=>n>0)){
  tell(p,'本局无击败、助攻、救援或占点记录，未发放金币。');return;
 }
 const {red,blue}=m.score;
 const win=row.team===(red>blue?'red':'blue');
 const amount=red===blue?C.rewardDraw:win?C.rewardWin:C.rewardLoss;
 EconomyManager.addBalance(p,amount);
 row.rewardPaid=amount;
}
function lastReport(p){
 try{
  const raw=p.getDynamicProperty(REPORT_KEY);
  const report=raw&&JSON.parse(raw);
  if(report?.cells?.length===56)return report;
 }catch{}
}
function showReport(p,report){
 const form=new ActionFormData().title('争夺战战绩').body(report.body);
 for(const value of report.cells)form.button(value);
 Utils.showForm(p,form.button(report.reward?`关闭 · +${report.reward} 金币`:'关闭'),()=>{},6,()=>!PvPManager.isParticipant(p));
}
function actorId(e){
 if(e?.typeId==='minecraft:player')return e.id;
 if(e?.typeId==='apoc:pvp_bot')return Bots.actorId(e);
}
function eliminated(m,victim,killer){
 creditAssists(m,victim,killer,system.currentTick);
 const get=id=>m.stats[id]||m.botStats[id];
 const a=get(killer),v=get(victim);
 if(!v)return;
 const label=row=>(row.team==='red'?'§c':'§9')+row.name;
 const message=a&&a.team!==v.team?label(a)+' §7击败 '+label(v):label(v)+' §7阵亡';
 for(const p of matchPlayers(m)){
  try{p.sendMessage(message);}catch{}
 }
}
const prefixTags = ['pvp:rappel','pvp:participant','pvp:admission','pvp:active','pvp:protected','pvp:dead','pvp:downed','pvp:downed_waiting','pvp:life_ready','pvp:life_rejected','pvp:life_finished','pvp:guns_ready','pvp:guns_rejected','pvp:guns_finished','pvp:rescue_life_ready','pvp:rescue_guns_ready'];
const objectivePrefix='pvp:objective:';
const clearTags = p => { for(const t of p.getTags()) if(prefixTags.includes(t)||t.startsWith('pvp:team:')||t.startsWith('pvp:match:')||t.startsWith(objectivePrefix)) p.removeTag(t); };
// Life reads this persisted target independently of the optional ground trail.
function syncObjective(p,m){
 const point=actorPoint(m,p.id);
 const tag=point&&!onPoint(p.location,point)&&!p.hasTag('pvp:downed')&&!p.hasTag('pvp:dead')
  ?objectivePrefix+[m.id,point.id,point.x,point.y,point.z].join(':'):null;
 if(tag&&p.hasTag(tag))return;
 for(const old of p.getTags())if(old.startsWith(objectivePrefix))p.removeTag(old);
 if(tag)p.addTag(tag);
}
const mode = p => p.getGameMode();
function lock(p) { p.setGameMode(GameMode.spectator); try { p.inputPermissions.movementEnabled=false; } catch {} }
function unlockMovement(p) { try { p.inputPermissions.movementEnabled=true; } catch {} }
function event(p, id, matchId) { dimension().runCommand(`scriptevent ${id} ${JSON.stringify({playerId:p.id,matchId})}`); }
function validKeepInventory() { try { return world.gameRules.keepInventory === true; } catch { return false; } }
function ready() { return world.getDynamicProperty(READY_KEY) !== false; }
function hasForeignMatch(p) {
 return ['weekly:participant','weekly:admission','pvp:admission','extract:admission','apoc_extraction_active','apoc:downed','apoc_downed','apoc:true_death','daily_in_dungeon'].some(t=>p.hasTag(t)) || p.dimension.id==='apoc_extract:city' || p.getTags().some(t=>/^(dungeon:|lotm:dungeon|apoc_dungeon)/.test(t));
}
function saveMatch(m) { world.setDynamicProperty(MATCH_KEY,m ? JSON.stringify(m) : undefined); }
function markItems(p, matchId) {
 const c=p.getComponent('minecraft:inventory')?.container;
 for(let i=0;i<(c?.size||0);i++) { const item=c.getItem(i); if(!item)continue; if(!item.getLore().includes(marker(matchId))) { item.setLore([...item.getLore().slice(0,19),marker(matchId)]);c.setItem(i,item); } }
}
// Probe once per match before creating any vault transaction, movement lock or participant tag.
async function checkPacks(p,id){
 const life='pvp:probe_life:'+id,guns='pvp:probe_guns:'+id;
 try{
  event(p,'pvp:probe',id);
  for(let t=0;t<=60;t+=2){
   if(!Utils.isValid(p))throw new Error('联动检查期间玩家离线。');
   const missing=[!p.hasTag(life)&&'Life',!p.hasTag(guns)&&'Guns'].filter(Boolean);
   if(!missing.length)return;
   if(t===60)throw new Error(missing.join('、')+' 未响应。请检查行为包是否完整，装备尚未托管。');
   await delay(2);
  }
 }finally{
  if(Utils.isValid(p)){p.removeTag(life);p.removeTag(guns);}
 }
}
async function waitTag(p, success, rejected, ticks=100) {
 for(let i=0;i<ticks;i+=2) { if(!Utils.isValid(p)) throw new Error('玩家已离线，将在重登时恢复。'); if(rejected?.some(t=>p.hasTag(t))) throw new Error('联动包拒绝准备，请先召回货运无人机、退出其他活动并查看内容日志。'); if(success.every(t=>p.hasTag(t)))return; await delay(2); }
 const missing=success.filter(tag=>!p.hasTag(tag));
 const names=[...new Set(missing.map(tag=>tag.includes('life')?'Life':'Guns'))];
 console.warn('[PVP] Missing acknowledgements: '+missing.join(', '));
 throw new Error(names.join('、')+' 响应超时，请检查行为包和内容日志');
}

export class PvPManager {
 static queue = new Set(); static queueDeadline = 0; static queueTimer = null; static match = null; static busy = false; static restoring = new Map(); static respawning = new Map(); static finishing = null; static protectionEpoch = new Map(); static menuHold = new Map();
 static isParticipant(p) { try{return !!p?.hasTag('pvp:participant');}catch{return false;} }
 static isArenaLocation(d,location) { return d===C.dimension && inBounds(location); }
 static isVaultLocation(d,p) { return d===C.dimension && !!p && p.x>=C.vault.x-2&&p.x<=C.vault.x+34&&p.y>=C.vault.y-2&&p.y<=C.vault.y+4&&p.z>=C.vault.z-2&&p.z<=C.vault.z+14; }
 static requestFrag(p){
  const m=this.match;
  if(!p)return;
  if(this.isParticipant(p)){
   if(m?.phase==='ACTIVE'&&m.players.includes(p.id))system.run(()=>throwFrag(m,p,()=>this.match===m&&Utils.isValid(p)));
   return;
  }
  system.run(()=>{
   if(!Utils.isValid(p))return;
   const dim=p.dimension.id,raid=p.hasTag('sapi_manor_raider'),dungeon=p.hasTag('daily_in_dungeon');
   const allowed=q=>!inBounds(q)&&Integration.resolveCurrentZone(dim,q)?.type!=='safe';
   const current=()=>Utils.isValid(p)&&p.dimension.id===dim&&p.hasTag('sapi_manor_raider')===raid&&
    p.hasTag('daily_in_dungeon')===dungeon&&!['pvp:participant','pvp:admission','weekly:participant','apoc:downed','apoc:downed_pending'].some(t=>p.hasTag(t));
   if(dim!=='minecraft:overworld'||!current())return;
   if(!allowed(p.location)){p.onScreenDisplay.setActionBar('§e安全区内不能使用投掷物');return;}
   throwFrag(null,p,()=>current()&&allowed(p.location),allowed);
  });
 }
 static requestHook(p){
  const m=this.match;
  if(m?.phase!=='ACTIVE'||!m.players.includes(p?.id))return;
  system.run(()=>{
   if(this.match!==m||m.phase!=='ACTIVE'||!Utils.isValid(p)||!p.hasTag('pvp:active')||!p.hasTag('pvp:match:'+m.id))return;
   const item=p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex);
   if(item?.typeId==='sapi:pvp_hook'&&item.getLore().includes(marker(m.id)))
    p.runCommand('scriptevent sapi:rappel '+m.id);
  });
 }
 static placeTimber(p,block=null,face=null){
  const m=this.match;
  if(m?.phase!=='ACTIVE'||!p||!m.players.includes(p.id))return;
  const loc=block?.location,slot=p.selectedSlotIndex;
  system.run(()=>{
   if(this.match!==m||!Utils.isValid(p)||slot!==p.selectedSlotIndex||m.phase!=='ACTIVE')return;
   try{
    const hit=p.getBlockFromViewDirection({maxDistance:5.5,includeLiquidBlocks:false,includePassableBlocks:false});
    if(!hit?.block)return;
    const at=hit.block.location;
    if(loc&&(at.x!==loc.x||at.y!==loc.y||at.z!==loc.z))return;
    useTimber(m,p,{block:hit.block,face:face??hit.face});
   }catch(e){console.warn('[PVP build] '+e);}
  });
 }
 static requestRadio(p){
  if(p?.hasTag("daily_valley_radio") && p.hasTag("daily_in_dungeon") && !p.hasTag("pvp:participant")){
   system.run(()=>{try{p.runCommand("scriptevent daily:school_radio open");}catch{}});
   return;
  }
  const m=this.match;
  if(!requestRadio(m,p,system.currentTick))return;
  system.run(()=>{
   const current=()=>this.match===m&&Utils.isValid(p)&&canUseRadio(m,p);
   if(!current())return;
   const dispatch=(i,target,id=null)=>sendOrder(m,p,i,target,system.currentTick,Bots.command,matchPlayers(m),tell,id);
   if(p.hasTag('pvp:downed'))return dispatch(4,null);
   const target=radioTarget(p),row=m.stats[p.id];
   const notify=(message,self=false)=>{
    if(self)return tell(p,message);
    for(const q of matchPlayers(m))if(m.stats[q.id]?.team===row.team)tell(q,message);
   };
   const commit=()=>{for(const q of matchPlayers(m))syncObjective(q,m);saveMatch(m);};
   const point=actorPoint(m,p.id);
   const form=new ActionFormData().title('战术无线电').body(dutyName(row.duty)+' '+point.id+' · '+point.label+'   木料 '+(row.timber??C.timber));
   for(const [i,[,label]] of CHANNELS.slice(0,8).entries())form.button(i===2?'小队部署':label);
   Utils.showForm(p,form.button('取消'),r=>{
    if(r.canceled||!current()||r.selection>=8)return;
    if(r.selection===2)return squadRadio(m,p,current,dispatch,target,()=>Bots.status(m),notify,commit);
    dispatch(r.selection,target);
   },2,current);
  });
 }
 static canUseCompass(p,m){
  return !!m && this.match===m && Utils.isValid(p) && this.isParticipant(p) &&
   canUseRadio(m,p) && !p.hasTag('pvp:downed') && !!m.stats[p.id];
 }
 static unstuck(p,m){
  if(!this.canUseCompass(p,m))return;
  const row=m.stats[p.id],now=system.currentTick;
  if(row.relocating)return tell(p,'正在脱离卡死，请保持原地。');
  if(row.relocateAfter>now)return tell(p,`还需等待 ${Math.ceil((row.relocateAfter-now)/20)} 秒。`);
  const origin={...p.location};
  row.relocating=true;
  tell(p,'保持原地 3 秒，将返回己方出生点。移动或受到伤害会取消。');
  system.runTimeout(()=>{
   row.relocating=false;
   if(!this.canUseCompass(p,m))return;
   const loc=p.location;
   if(row.lastHurt>=now||Math.hypot(loc.x-origin.x,loc.y-origin.y,loc.z-origin.z)>1)
    return tell(p,'位置改变或受到伤害，已取消脱离。');
   try{
    const target=this.spawnLocation(row.team,p.id);
    p.teleport(target,{dimension:dimension(),rotation:{x:0,y:row.team==='blue'?180:0}});
    row.relocateAfter=system.currentTick+600;
    tell(p,'已返回己方出生点。');
   }catch{tell(p,'出生点暂不可用，请稍后重试。');}
  },60);
 }
 static confirmLeave(p,m){
  system.run(()=>{
   if(!Utils.isValid(p)||this.match!==m||!this.isParticipant(p))return;
   Utils.showForm(p,new MessageFormData().title('退出比赛').body('退出将恢复赛前装备，本局不结算积分、金币和任务进度。').button1('继续比赛').button2('确认退出'),r=>{
    if(!r.canceled&&r.selection===1&&Utils.isValid(p)&&this.match===m&&this.isParticipant(p))this.leave(p);
   });
  });
 }
 static openMenu(p,onBack=null) {
  if(!Utils.isValid(p))return;
  if(this.isParticipant(p)) {
   if(p.hasTag('pvp:downed')){
    const rec=PvpRescue.record(p.id);
    Utils.showForm(p,new ActionFormData().title('倒地救援').body(`等待同队潜行救援，剩余${Math.ceil((rec?.bleedTicks||0)/20)}秒。长按跳跃3秒或点击下方放弃。无人机仍自动作战。`).button('请求救援').button('继续等待救援').button('放弃救援并回出生点'),r=>{
     if(!rec||PvpRescue.record(p.id)!==rec)return;
     if(r.selection===0)this.requestRadio(p);
     if(r.selection===2)PvpRescue.finalize(p,rec.attacker);
    });return;
   }
   const team=this.match?.stats[p.id]?.team;
   const navigation=(this.match?.points||freshFronts()).map(point=>
    '§6争夺 '+navigationLine(p.location,point)+' §f· '+point.progress+'%').join('\n');
   const match=this.match;
   const menu=new ActionFormData().title('赛场指南针').body(`${navigation}\n脱离卡死需原地等待 3 秒，冷却 30 秒。\n每局可用一台自有无人机，赛前已出战的计入本局。`)
    .button('部署无人机\n从个人机库选择')
    .button('脱离卡死\n返回己方出生点')
    .button('战术无线电')
    .button('§c退出比赛\n§r恢复赛前装备')
    .button('继续比赛');
   Utils.showForm(p,menu,r=>{
    if(r.canceled||!Utils.isValid(p)||!this.isParticipant(p)||this.match!==match)return;
    if(r.selection===3)return this.confirmLeave(p,match);
    if(!this.canUseCompass(p,match))return tell(p,'请在比赛开始且角色可行动时使用。');
    if(r.selection===0){
     try{event(p,'pvp:deploy_menu',match.id);}catch{tell(p,'暂时无法打开机库。');}
    }else if(r.selection===1)this.unstuck(p,match);
    else if(r.selection===2)this.requestRadio(p);
   });
   return;
  }
  const acts=[],match=this.match,queued=this.queue.has(p.id),installed=ready();
  const refresh=()=>this.openMenu(p,onBack);
  const waiting=this.queue.size;
  const state=match?.phase==='ACTIVE'
   ? '§c红方 '+match.score.red+' §7: §9'+match.score.blue+' 蓝方  §f'+(match.overtime?'加时中':'比赛中')
   : match?'§e'+(['PREPARING','COUNTDOWN'].includes(match.phase)?'开赛准备中':'赛后整理中')
   : this.busy?'§e赛场整理中':!installed?'§7等待安装赛场'
   : waiting?'§e匹配中  '+waiting+'/'+C.maximumPlayers+' 人  ·  剩余 '+this.queueSecondsLeft()+' 秒':'§a开放报名';
  const form=new ActionFormData().title('废土争夺战')
   .body('§6101 封锁街区  §f4v4  §7·  动态占点  ·  10 分钟\n'+state);
  const add=(label,icon,fn)=>{form.button(label,icon);acts.push(fn);};
  const rank=rankCard(p);
  add(rankLine(p,rank),rank.division.icon,()=>this.openRanks(p,refresh));
  if(queued){
   add('§c取消报名\n§7已加入本轮匹配','textures/ui/cancel',()=>{
    if(this.queue.has(p.id))this.unqueue(p.id);
    refresh();
   });
  }else if(installed&&!match&&!this.busy){
   add('§a开始匹配\n§7最多等待 '+C.queueSeconds+' 秒 · 人机补位','textures/ui/sapi/pvp/play',()=>this.join(p));
  }else{
   add('刷新赛况\n§7查看当前报名状态','textures/ui/apocalypse/battle_duel',refresh);
  }
  const previous=lastReport(p);
  if(previous)add('上局战绩\n§7比分与个人贡献','textures/ui/achievements',()=>showReport(p,previous));
  add('玩法与奖励\n§7占点规则 · 参赛装备 · 金币','textures/ui/apocalypse/archive_field',()=>this.openRules(p,refresh));
  if(Utils.isAdmin(p)){
   if(!installed)add('管理员：恢复赛场','textures/ui/gear',()=>this.installMenu(p));
   if(match)add('§c结束本局并恢复装备','textures/ui/cancel',()=>{
    if(Utils.isAdmin(p)&&this.match===match)this.finish('管理员结束');
   });
  }
  add(onBack?'返回':'关闭','textures/ui/undo',()=>onBack?.());
  Utils.showForm(p,form,r=>{
   if(r.canceled||!Utils.isValid(p)||this.isParticipant(p))return;
   acts[r.selection]?.();
  });
 }
 static openRanks(p,back,selected){
  const rank=rankCard(p),index=selected??rank.index,band=divisions[index];
  const form=new ActionFormData().title('争夺战段位')
   .body('§f我的段位  §6'+rank.division.name+' · '+rank.points+' 分\n§7胜 +25  /  平 +5  /  负 -10  ·  最低 0 分\n§f'+band.name+'组  §7双方人机使用'+band.gear+'色装备');
  divisions.forEach((d,i)=>{
   const next=divisions[i+1];
   const range=next?d.floor+' - '+(next.floor-1)+' 分':d.floor+' 分及以上';
   form.button((i===index?'§6':'§f')+d.name+(i===rank.index?'  §a当前段位':'')+'\n§7'+range+'  ·  '+d.gear+'色装备',d.icon);
  });
  form.button('返回大厅','textures/ui/undo');
  Utils.showForm(p,form,r=>{
   if(r.canceled||!Utils.isValid(p)||this.isParticipant(p))return;
   if(r.selection===divisions.length)return back();
   if(divisions[r.selection])this.openRanks(p,back,r.selection);
  });
 }
 static openRules(p,back){
  const text=[
   '§6动态占点 · 4v4',
   '§f双方争夺同一据点。每 90 秒换点，提前 15 秒预告。',
   '§7单人 6 秒、两人 4 秒、三人以上 3 秒占领，控制期间每秒得 1 分。',
   '§7双方同时进圈或敌方夺点时停分。倒地、复活保护和其他楼层不计人数。',
   '§f先到 300 分获胜。限时 10 分钟，同分平局，复活等待 6 秒。',
   '',    '§6战术绳降',
   '§f手持钩锁，12 格内对准建筑外墙使用。前后升降，左右横移，松开悬停。切枪仍可悬挂。',
   '§7对齐两格高的窗口，按跳跃破玻璃翻入。潜行松绳，3 秒后可再次挂接。',
   '§6战场补给',
   '§f双方出生区、旧医院 A1 和商业中心 B1 各有一座绿色补给箱。点击后站稳 2 秒，受伤中断。',
   '§7常规备弹补满，特殊备弹补充一部分。没有投掷物时随机补一件。所有箱子共用 40 秒个人冷却。',
   '§7复活恢复弹药并随机发放一件投掷物，救援起身不补发。M67 破障，闪光弹致盲敌人，烟雾弹遮挡视线。',
   '§6分工与布防',
   '§f对讲机 → 小队部署，指派狙击手、垂直支援或转点。潜行 4 秒可救起身边的队友。',
   '§7每人 4 块木料，点击地面搭建，点击钢架修复。潜行点击自己的完好木障可收回。',
   '§7玻璃和木隔墙可打碎。木楼板击破后留下钢架，能站人，子弹能穿过。',
   '', '§6结算奖励',
   '§f胜 '+C.rewardWin+'  /  平 '+C.rewardDraw+'  /  负 '+C.rewardLoss+' 金币',
   '§7完成比赛并参与击败、助攻、救援或占点，才能获得金币和段位积分。',
   '', '§6匹配与装备',
   '§f满员提前开赛。人机按真人段位中位数配装，人数为偶数时取较低档。',
   '§7携带枪械、近战、盾牌和身上护甲的副本，赛后归还原件。无枪时提供普通 AK47。',
   '§7医疗品不限量，备弹有限。每局发放 16 个面包，复活不补发，赛后回收。',
   '§7第 8 格指南针可部署一台自有无人机，赛后保留损耗。货运机无法参赛。'
  ];
  const form=new ActionFormData().title('玩法与奖励').body(text.join('\n')).button('返回大厅','textures/ui/undo');
  Utils.showForm(p,form,r=>{if(!r.canceled&&Utils.isValid(p)&&!this.isParticipant(p))back();});
 }
 static queueSecondsLeft() { return Math.max(0,Math.ceil((this.queueDeadline-system.currentTick)/20)); }
 static resetQueue() {
  this.queue.clear();
  if(this.queueTimer!==null)system.clearRun(this.queueTimer);
  this.queueTimer=null;this.queueDeadline=0;
 }
 static unqueue(id) {
  if(this.queue.delete(id)&&!this.queue.size)this.resetQueue();
 }
 static join(p) {
  if(!ready())return tell(p,'赛场尚未安装，无法报名。');
  if(this.busy||this.match)return tell(p,'上一场正在进行或清理，请稍后。');
  if(this.isParticipant(p)||hasForeignMatch(p))return tell(p,'请先退出其他活动或等待装备恢复。');
  if(this.queue.has(p.id)||this.queue.size>=C.maximumPlayers)return;
  const old=readTransaction(p);if(old&&(!['RESTORED','CANCELLED'].includes(old.phase)||old.unlockPending))return this.restore(p);
  this.queue.add(p.id);
  if(this.queue.size===1){
   this.queueDeadline=system.currentTick+C.queueSeconds*20;
   this.queueTimer=system.runTimeout(()=>{this.queueTimer=null;this.start();},C.queueSeconds*20);
   world.sendMessage(`§6[废土争夺战] §f${p.name} 发起了封锁街区 4v4 匹配，${C.queueSeconds} 秒内可在废土争夺战菜单报名。空位由人机补齐。`);
  }
  tell(p,`报名成功，候场 ${this.queue.size}/${C.maximumPlayers}，剩余 ${this.queueSecondsLeft()} 秒。再次打开菜单可取消。`);
  if(this.queue.size===C.maximumPlayers)this.start();
 }
 static async start() {
  if(this.busy||this.match){this.resetQueue();return;}
  const players=[...this.queue].map(byId).filter(p=>p&&Utils.isValid(p)&&!this.isParticipant(p)&&!hasForeignMatch(p));
  this.resetQueue();
  if(players.length<C.minimumPlayers)return;
  for(let i=players.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[players[i],players[j]]=[players[j],players[i]];}
  if(!validKeepInventory()){for(const p of players)tell(p,'世界 keepInventory 尚未开启，安全检查拒绝开赛。请等待 Life 初始化或管理员检查。');return;}
  this.busy=true;
  const m={id:`${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`,phase:'PREPARING',teamSize:C.teamSize,players:[],allPlayers:[],score:{red:0,blue:0},points:freshFronts(),remaining:C.durationSeconds,stats:{},botStats:{}};
  this.match=m;saveMatch(m);this.ensureMatchLoop();
  try {
   await checkPacks(players[0],m.id);
   this.assertPreparing(m);
   await this.ensureVaultLoaded();
   await this.ensureSpawnsLoaded();
   const city=dimension();
   if(city.getBlock && [C.red,C.blue].some(loc=>city.getBlock({x:Math.floor(loc.x),y:loc.y-2,z:Math.floor(loc.z)})?.typeId!=='minecraft:sea_lantern')){
    world.setDynamicProperty(READY_KEY,false);
    throw new Error('封锁街区地图未就绪，请管理员恢复赛场。');
   }
   this.assertPreparing(m);
   installStations(city);
   const draw=players.filter(p=>Utils.isValid(p)&&byId(p.id));
   m.botTier=lobbyTier(draw);
   const teams=drawTeams(draw);
   for(const p of draw) {
    this.assertPreparing(m);
    if(!Utils.isValid(p)||!byId(p.id))throw new Error('分队后有人离线，正在恢复装备。');
    if(hasForeignMatch(p)||this.isParticipant(p))throw new Error(`${p.name} 已进入另一活动。`);
    const previous=readTransaction(p);
    if(previous){if(!['RESTORED','CANCELLED'].includes(previous.phase)||previous.unlockPending)throw new Error(`${p.name} 尚有未完成的装备恢复。`);releaseVault(p,previous);}
    const team=teams.get(p.id);
    const tx={version:1,matchId:m.id,phase:'PREPARING',slot:reserveVault(p),team,dimension:p.dimension.id,location:{...p.location},rotation:p.getRotation(),gameMode:mode(p),selectedSlot:p.selectedSlotIndex};
    writeTransaction(p,tx);clearTags(p);p.addTag('pvp:admission');p.addTag('pvp:participant');p.addTag(`pvp:match:${m.id}`);p.addTag(`pvp:team:${team}`);p.addTag('pvp:protected');
    m.players.push(p.id);m.allPlayers.push(p.id);m.stats[p.id]={name:p.name,team,kills:0,deaths:0,rescues:0,contribution:0};saveMatch(m);
    lock(p);
    event(p,'pvp:prepare',m.id);
    await waitTag(p,['pvp:life_ready','pvp:guns_ready','pvp:rescue_life_ready','pvp:rescue_guns_ready'],['pvp:life_rejected','pvp:guns_rejected']);
    this.assertPreparing(m);lock(p);
    storeOriginals(p,tx);issueMatchEquipment(p,tx);
    p.teleport(this.spawnLocation(team,p.id),{dimension:dimension(),rotation:{x:0,y:team==='blue'?180:0}});
    tell(p,`${team==='red'?'§c红':'§9蓝'}方，原装备已托管。本局使用自带装备的副本，赛后归还原件。`);
   }
   if(!m.players.length)throw new Error('所有报名玩家已离线。');
   await PvPHud.begin(m);this.assertPreparing(m);
   m.phase='COUNTDOWN';saveMatch(m);
   let staged=[];
   // The intro lasts 8.63 s. Its downbeat is 5.33 s after the first sample.
   const playIntro=player=>{
    try{player.playSound('sapi.pvp.nancy_intro',{volume:1,pitch:1});}
    catch(error){
     console.warn('[PVP audio] '+error);
     try{player.runCommand('playsound sapi.pvp.nancy_intro @s ~ ~ ~ 1 1');}
     catch(fallback){console.warn('[PVP audio fallback] '+fallback);}
    }
   };
   for(let n=C.countdownSeconds;n>0;n--) {
    if(this.match!==m||m.phase!=='COUNTDOWN'||m.cancelRequested)throw new Error('比赛已取消。');
    const present=matchPlayers(m);
    if(present.length!==m.players.length)throw new Error('开局前有人离线，正在恢复所有装备。');
    PvPHud.update(m,n,[],present);
    // First beat at 0.33s, start cue at 5.33s. Split one existing second.
    if(n===6){
     await delay(13);
     if(this.match!==m||m.phase!=='COUNTDOWN'||m.cancelRequested)throw new Error('比赛已取消。');
     for(const p of matchPlayers(m))playIntro(p);
     await delay(7);
    }else if(n===1){
     const band=divisions[m.botTier];
     for(const p of draw)tell(p,`封锁街区 · ${band.name}组　双方人机按${band.gear}色品质配装`);
     staged=await Bots.stage(m,delay,()=>{
      if(this.match!==m||m.phase!=='COUNTDOWN'||m.cancelRequested)throw new Error('比赛已取消。');
     });
    }else await delay(20);
   }
   if(this.match!==m||m.phase!=='COUNTDOWN'||m.cancelRequested)throw new Error('比赛已取消。');
   const live=matchPlayers(m);
   if(live.length!==m.players.length)throw new Error('开赛前玩家离线。');
   for(const p of live){
    const tx=readTransaction(p);
    p.teleport(this.spawnLocation(tx.team,p.id),{dimension:dimension(),rotation:{x:0,y:tx.team==='blue'?180:0}});
    p.removeTag('pvp:admission');p.addTag('pvp:active');p.setGameMode(GameMode.adventure);
    unlockMovement(p);event(p,'pvp:start',m.id);this.protect(p);
   }
   m.phase='ACTIVE';
   // One bounded sweep at match start. New spawns are handled by the event below.
   const bounds=C.bounds;
   if(bounds && dimension().getEntities)try{
    for(const mob of dimension().getEntities({families:['monster'],
     location:{x:bounds.minX,y:bounds.minY,z:bounds.minZ},
     volume:{x:bounds.maxX-bounds.minX,y:bounds.maxY-bounds.minY,z:bounds.maxZ-bounds.minZ}})){
     if(mob.typeId.startsWith('minecraft:')&&inBounds(mob.location))mob.remove();
    }
   }catch(error){console.warn('[PvP mobs] '+error);}
   Bots.start(m,live,(victim,killer)=>eliminated(m,victim,killer),id=>clearHits(m,id),staged);
   for(const p of live){
    syncObjective(p,m);
    tell(p,'§6争夺 '+actorPoint(m,p.id).id+'  §f对讲机可指派狙击手。手持钩锁对准外墙使用，潜行松绳。');
   }
   PvPHud.update(m,null,Bots.status(m),live);saveMatch(m);
   for(const p of live)rememberSide(p,m.stats[p.id].team);
  }catch(e){for(const p of players)tell(p,`入场中止：${e.message}`);this.busy=false;await this.finish('准备失败');}
  finally{this.busy=false;}
 }
 static assertPreparing(m) { if(this.match!==m||m.phase!=='PREPARING'||m.cancelRequested)throw new Error('比赛准备已取消。'); }
 static spawnLocation(team,playerId) {
  const base=C[team],members=(this.match?.players||[]).filter(id=>this.match?.stats[id]?.team===team),index=Math.max(0,members.indexOf(playerId));
  const offsets=[[0,0],[2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,2],[2,-2],[-2,-2],[3,0],[-3,0],[0,3],[0,-3]];
  const candidates=offsets.map(([x,z])=>({x:base.x+x,y:base.y,z:base.z+z})).filter(p=>{
   try{const d=dimension(),below=d.getBlock({x:Math.floor(p.x),y:p.y-1,z:Math.floor(p.z)}),feet=d.getBlock({x:Math.floor(p.x),y:p.y,z:Math.floor(p.z)}),head=d.getBlock({x:Math.floor(p.x),y:p.y+1,z:Math.floor(p.z)});const support=below&&!below.isAir&&!below.isLiquid&&/^(minecraft:)?(.*terracotta|.*hardened_clay|.*concrete|.*stone|.*planks|.*bricks|gravel|dirt|grass_block|grass|sand|red_sand|.*stone_bricks|.*cobblestone|.*_block)$/.test(below.typeId);
    if(!support||!feet?.isAir||!head?.isAir)return false;
    for(const x of new Set([Math.floor(p.x-0.31),Math.floor(p.x+0.31)]))for(const z of new Set([Math.floor(p.z-0.31),Math.floor(p.z+0.31)]))for(const y of [p.y,p.y+1])if(!d.getBlock({x,y,z})?.isAir)return false;
    return true;}catch{return false;}
  });
  if(!candidates.length)throw new Error('出生点未加载或被堵塞，已停止传送。');
  return candidates[index%candidates.length];
 }
 static protect(p) {
  p.addTag('pvp:protected');
  try { p.extinguishFire(); for (const effect of ['poison','wither','slowness','weakness','blindness','nausea']) p.removeEffect(effect); p.addEffect('resistance',C.protectionSeconds*20,{amplifier:255,showParticles:false}); } catch {}
  const id=this.match?.id, epoch=(this.protectionEpoch.get(p.id)||0)+1;this.protectionEpoch.set(p.id,epoch);
  system.runTimeout(()=>{if(Utils.isValid(p)&&this.isParticipant(p)&&this.match?.id===id&&this.protectionEpoch.get(p.id)===epoch&&!p.hasTag('pvp:dead'))p.removeTag('pvp:protected');},C.protectionSeconds*20);
 }
 static death(p,killer) {
  const m=this.match;if(!m||m.phase!=='ACTIVE'||!m.players.includes(p.id)||p.hasTag('pvp:dead'))return;
  PvpRescue.clear(p);p.addTag('pvp:dead');p.addTag('pvp:protected');m.stats[p.id].deaths++;
  const attacker=killer?.id&&(m.stats[killer.id]||m.botStats?.[killer.id]);if(attacker&&attacker.team!==m.stats[p.id].team)attacker.kills++;
  eliminated(m,p.id,killer?.id);
  event(p,'pvp:death',m.id);saveMatch(m);
 }
 static handleSpawn(p,initialSpawn) {
  PvpRescue.resetPose(p);
  if(recoverInstaller(p))return true;
  if(!this.isParticipant(p)) {
   const tx=readTransaction(p);if(tx&&(!['RESTORED','CANCELLED'].includes(tx.phase)||tx.unlockPending)){p.addTag('pvp:participant');this.restore(p);return true;}
   return false;
  }
  const m=this.match;
  if(initialSpawn||!m||m.phase!=='ACTIVE'||!m.players.includes(p.id)){this.restore(p);return true;}
  try{if(PvpRescue.spawn(p))return true;}catch(e){console.warn(`[PVP downed spawn] ${e}`);this.finish('倒地恢复异常，安全结束');return true;}
  this.respawn(p);return true;
 }
 static async respawn(p) {
  if(this.respawning.has(p.id))return;const respawnToken=Symbol('respawn');this.respawning.set(p.id,respawnToken);
  const m=this.match;
  try{lock(p);p.addTag('pvp:dead');p.addTag('pvp:protected');tell(p,`${C.respawnSeconds} 秒后复活，保留死亡时的本局装备。`);await delay(C.respawnSeconds*20);
   if(!Utils.isValid(p))return;
   if(this.respawning.get(p.id)!==respawnToken)return;
   if(this.match!==m||m.phase!=='ACTIVE'||!m.players.includes(p.id)||!this.isParticipant(p)){const pending=readTransaction(p);if(pending?.matchId===m.id&&!['RESTORED','CANCELLED'].includes(pending.phase))return this.restore(p);return;}
   const tx=readTransaction(p);if(tx?.phase!=='ACTIVE'||tx.matchId!==m.id)return this.restore(p);p.teleport(this.spawnLocation(tx.team,p.id),{dimension:dimension(),rotation:{x:0,y:tx.team==='blue'?180:0}});const hp=p.getComponent('minecraft:health');if(!hp)throw new Error('复活生命组件不可用');hp.setCurrentValue(hp.effectiveMax??20);p.removeTag('pvp:dead');p.setGameMode(GameMode.adventure);unlockMovement(p);this.protect(p);PvpRescue.resetPose(p);
   event(p,'pvp:stock',m.id);issueThrowable(p,m.id,true);
  }catch(e){console.warn(`[PVP respawn] ${e}`);this.restore(p);}finally{if(this.respawning.get(p.id)===respawnToken)this.respawning.delete(p.id);}
 }
 static leave(p) {
  this.unqueue(p.id);if(!this.isParticipant(p))return;
  const m=this.match;if(m&&['PREPARING','COUNTDOWN'].includes(m.phase)){m.cancelRequested=true;saveMatch(m);tell(p,'正在取消准备并恢复装备，请稍候。');return;}
  if(m){m.players=m.players.filter(id=>id!==p.id);saveMatch(m);}
  this.restore(p);
  if(m?.phase==='ACTIVE'&&!m.players.length)this.finish('真人全部离场');
 }
 static restore(p) {
  if(!Utils.isValid(p))return Promise.resolve(false);
  if(this.restoring.has(p.id))return this.restoring.get(p.id);
  const work=this.restorePlayer(p);this.restoring.set(p.id,work);
  work.then(()=>this.restoring.delete(p.id),()=>this.restoring.delete(p.id));
  return work;
 }
 static async restorePlayer(p) {
  try{
   const tx=readTransaction(p);if(!tx){tell(p,'缺少装备托管记录，已保留隔离状态，请管理员检查。');return false;}
   PvpRescue.clear(p);this.respawning.delete(p.id);
   if(tx.phase==='RESTORED'||tx.phase==='CANCELLED'){if(tx.unlockPending){p.setGameMode(tx.gameMode);unlockMovement(p);tx.unlockPending=false;writeTransaction(p,tx);}clearTags(p);await this.ensureVaultLoaded();releaseVault(p,tx);return true;}
   p.addTag('pvp:participant');p.addTag('pvp:protected');p.removeTag('pvp:active');lock(p);
   const originalUntouched=tx.phase==='PREPARING';
   if(!originalUntouched){tx.phase='RESTORING';writeTransaction(p,tx);}
   p.removeTag('pvp:life_finished');p.removeTag('pvp:guns_finished');
   event(p,'pvp:finish',tx.matchId);
   await waitTag(p,['pvp:life_finished','pvp:guns_finished'],null,160);
   await this.ensureVaultLoaded();lock(p);
   if(!originalUntouched)restoreOriginals(p,tx);
   p.teleport(tx.location,{dimension:world.getDimension(tx.dimension),rotation:tx.rotation});
   // Persist terminal phase only after deterministic inventory and position restoration.
   tx.phase=originalUntouched?'CANCELLED':'RESTORED';tx.unlockPending=true;writeTransaction(p,tx);
   p.setGameMode(tx.gameMode);unlockMovement(p);clearTags(p);tx.unlockPending=false;writeTransaction(p,tx);releaseVault(p,tx);tell(p,'已离场，原装备和弹匣已恢复。');return true;
  }catch(e){tell(p,`恢复暂未完成：${e.message}。原件保留在托管区，请勿删除托管箱；重新打开比赛菜单重试。`);console.warn(`[PVP restore] ${p.id}: ${e.stack||e}`);system.runTimeout(()=>{if(Utils.isValid(p))this.openMenu(p);},20);return false;}
 }
 static finish(reason='比赛结束') {
  const m=this.match;if(!m)return Promise.resolve();
  if(this.busy&&['PREPARING','COUNTDOWN'].includes(m.phase)){m.cancelRequested=true;saveMatch(m);return Promise.resolve();}
  if(this.finishing)return this.finishing;
  const work=this.finishMatch(reason);this.finishing=work;
  work.then(()=>{this.finishing=null;},()=>{this.finishing=null;});return work;
 }
 static async finishMatch(reason) {
  const m=this.match;if(!m)return;
  const completed=m.phase==='ACTIVE'&&reason==='比赛结束';
  if(m.phase==='COUNTDOWN')for(const p of matchPlayers(m)){
   try{p.runCommand('stopsound @s sapi.pvp.nancy_intro');}catch{}
  }
  const roster=m.allPlayers||m.players;
  m.phase='FINISHING';saveMatch(m);
  let cleanupError;
  try { Bots.clear(m); } catch(e) { cleanupError=e; }
  let report=null;
  // Display failures must never block inventory restoration.
  if(reason==='比赛结束')try{report=matchReport(m);}catch(error){console.warn('[PVP report] '+error);}
  const result=m.score.red===m.score.blue?'平局':m.score.red>m.score.blue?'红方获胜':'蓝方获胜';
  if(completed)for(const id of m.players){
   const p=byId(id);if(!p)continue;
   try{
    const summary=settleRank(m,p);
    if(summary){
     m.stats[id].rankResult=summary;

     if(p.hasTag("hope_pvp_intro")&&p.hasTag("hope_ch3_arena")&&!p.hasTag("hope_trial_active")){
      BattlePassManager.questSignal(p,"first|street");
      p.addTag("hope_pvp_done");p.removeTag("hope_pvp_intro");
     try{p.runCommand("scriptevent hope:lesson pvp");}catch{}
     }
    }
   }catch(error){console.warn(`[PVP rank] ${m.id} ${id}: ${error}`);}
   try{payMatchReward(m,p);}catch(error){
    console.warn(`[PVP reward] ${m.id} ${id}: ${error}`);
    tell(p,'§c结算金币入账失败，请联系管理员。');
   }
  }
  for(const id of m.players){const p=byId(id);if(p){p.removeTag('pvp:active');p.addTag('pvp:protected');tell(p,`${reason} · ${result}，红 ${m.score.red} : 蓝 ${m.score.blue}。`);}}
  // Stop producers before cleaning; per-player restore has durable records for offline recovery.
  const results=await Promise.all(roster.map(id=>{const p=byId(id);return p?this.restore(p):Promise.resolve(true);}));
  if(results.some(ok=>!ok)){
   m.phase='RECOVERY_FAILED';saveMatch(m);
   for(const p of world.getAllPlayers())if(Utils.isAdmin(p))tell(p,'部分在线玩家尚未恢复，已暂停清场和下一局。修复后在废土争夺战菜单重试结束比赛。');
   return;
  }
  if(report)for(const id of m.players){
   const p=byId(id);if(!p)continue;
   const personal={...report,body:report.body+'\n破坏 '+(m.stats[id].breaches||0)+' 格 · 争夺 '+(m.stats[id].contest||0)+' 秒'+(m.stats[id]?.rankResult?"\n"+m.stats[id].rankResult:""),reward:m.stats[id]?.rewardPaid||0};
   try{p.setDynamicProperty(REPORT_KEY,JSON.stringify(personal));}catch(e){console.warn('[PVP report] '+e);}
   system.runTimeout(()=>{if(Utils.isValid(p)&&!this.isParticipant(p))showReport(p,personal);},8);
  }
  try { if(cleanupError)throw cleanupError;await PvPHud.clear(m.id);await this.cleanupArena(m.id);this.match=null;saveMatch(null);for(const team of ['red','blue'])try{dimension().runCommand(`tickingarea remove pvp_spawn_${team}`);}catch{} }
  catch(e){console.warn(`[PVP cleanup] ${e}`);m.phase='CLEANUP_FAILED';saveMatch(m);for(const p of world.getAllPlayers())if(Utils.isAdmin(p))tell(p,'赛场清理失败，暂不接受新比赛。重新载入会重试清理。');}
 }
 static async ensureSpawnsLoaded() {
  // The 96 x 80 district is exactly 6 x 5 chunks. Never pin the surrounding city.
  await ensurePersistentArea('pvp_spawn_red',{x:C.bounds.minX,y:C.red.y,z:C.bounds.minZ},{x:96,y:1,z:80},{label:'封锁街区'});
 }
 static async ensureVaultLoaded(options={}) {
  await ensurePersistentArea('pvp_vault',{x:C.vault.x-2,y:C.vault.y,z:C.vault.z-2},{x:37,y:5,z:17},{label:'装备托管区',...options});
 }
 static loadedTile(tile,callback,options={}) { return withLoadedTile(tile,callback,options); }
 static async cleanupArena(matchId) {
  clearStationLabels(dimension());
  for(const tile of ARENA_TILES) await this.loadedTile(tile,async(d,p,s)=>{
   await restoreCover(this.match,d,tile,saveMatch);
   for(const e of d.getEntities({type:'apoc:pvp_bot',tags:['pvp:match:'+matchId],location:p,volume:s}))e.remove();
   await clearTileDrops(d,tile);
  });
 }
 static async sweepCity(p,session){
  let count=0,done=0;
  // A later neighbouring structure can dislodge a decoration on an earlier
  // tile. Visit every slice, including those skipped when resuming a build.
  for(const tile of ARENA_TILES){
   await this.loadedTile(tile,async d=>{
    await delay(5);
    count+=await clearTileDrops(d,tile);
   },{player:p,session});
   if(++done%5===0)tell(p,'清理掉落物 '+done+'/'+ARENA_TILES.length);
  }
  return count;
 }
 static installMenu(p) {
  if(!Utils.isAdmin(p))return;
  let previous;
  try{previous=JSON.parse(String(world.getDynamicProperty('pvp:district_install_v1')||'null'));}catch{}
  const clean=installedCity(previous);
  const status=previous&&previous.phase!=='DONE'?'\n继续施工 · 已完成 '+(previous.nextTile||0)+'/'+ARENA_TILES.length+' 片。':'';
  const text=clean?'仅清理封锁街区地面掉落物，保留现有建筑、装饰和托管箱。':
   '载入封锁街区及装备托管箱。'+status;
  Utils.showForm(p,new MessageFormData().title(clean?'清理封锁街区掉落物':'安装封锁街区争夺战赛场')
   .body(text+'\nX6304–6399 · Y280–309 · Z6336–6415')
   .button1('取消').button2(clean?'清理掉落物':'确认安装'),r=>{
    if(r.selection===1&&Utils.isAdmin(p))this.install(p,clean).catch(e=>{tell(p,'赛场操作失败：'+e.message);console.warn('[PVP install unexpected] '+e);});
   });
 }
 static async install(p,cleanOnly=false) {
  if(!Utils.isAdmin(p))return;
  if(this.busy||this.match||this.queue.size)return tell(p,'有比赛或候场，不能安装。');
  if(this.isParticipant(p)||hasForeignMatch(p))return tell(p,'请先退出其他活动后安装赛场。');
  this.busy=true;let session=null,journal=null;
  const journalKey='pvp:district_install_v1';
  const signature=layoutSignature();
  try{
   const allocated=JSON.parse(String(world.getDynamicProperty('pvp:vault_index_v1')||'{}'));
   if(Object.keys(allocated).length)throw new Error('存在未释放托管记录，先恢复所有玩家装备。');
   // Fixed manifest bounds, not user-supplied command coordinates. Never expand scope on retry.
   for(const t of ARENA_TILES.flatMap(t=>t.foundation?[t.foundation,t]:[t])){const a=t.location,b={x:a.x+t.size.x-1,y:a.y+t.size.y-1,z:a.z+t.size.z-1};if(!inBounds(a)||!inBounds(b))throw new Error(`结构 ${t.name} 超出已确认赛区，拒绝安装。`);}
   let previous=null;try{previous=JSON.parse(String(world.getDynamicProperty(journalKey)||'null'));}catch{}
   if(installedCity(previous)){
    session=beginInstaller(p);
    tell(p,'正在逐片清理封锁街区掉落物。');
    const total=await this.sweepCity(p,session);
    return tell(p,'封锁街区已清理 '+total+' 组掉落物。');
   }
   if(cleanOnly)return tell(p,'赛场安装状态已变化，请重新打开菜单。');
   const resume=previous?.signature===signature&&['RUNNING','FAILED'].includes(previous.phase)&&Number.isInteger(previous.nextTile)&&previous.nextTile>=0&&previous.nextTile<=ARENA_TILES.length;
   journal=resume?previous:{version:1,signature,nextTile:0};
   journal.phase='RUNNING';journal.installerId=p.id;delete journal.error;
   world.setDynamicProperty(journalKey,JSON.stringify(journal));world.setDynamicProperty(READY_KEY,false);
   session=beginInstaller(p);
   tell(p,`开始施工，已完成 ${journal.nextTile}/${ARENA_TILES.length} 片。首次远端生成可能较慢，请保持在线。`);
   let clearedDrops=0;
   for(let i=journal.nextTile;i<ARENA_TILES.length;i++){
    const tile=ARENA_TILES[i];
    await this.loadedTile(tile,async d=>{
     clearedDrops+=await clearTileDrops(d,tile);
     // Both parts share the same chunk columns: one load wait per group.
     for(const part of tile.foundation?[tile.foundation,tile]:[tile]){
      const command=`structure load ${part.name} ${part.location.x} ${part.location.y} ${part.location.z} 0_degrees none true true`;
      const r=typeof d.runCommandAsync==='function'?await d.runCommandAsync(command):d.runCommand(command);
      if(!r||!(r.successCount>0))throw new Error(`结构未加载：${part.name}，请检查行为包。`);
     }
    },{player:p,session});
    journal.nextTile=i+1;world.setDynamicProperty(journalKey,JSON.stringify(journal));
    tell(p,`安装地图 ${journal.nextTile}/${ARENA_TILES.length}`);
   }
   tell(p,'赛场已生成，正在清理施工掉落物。');
   clearedDrops+=await this.sweepCity(p,session);
   tell(p,'封锁街区共清理 '+clearedDrops+' 组掉落物。');
   await this.ensureVaultLoaded({player:p,session});
   for(let slot=0;slot<C.vault.slots;slot++)for(let side=0;side<2;side++){
    const v=vaultLocation(slot,side),existing=dimension().getBlock(v),container=existing?.getComponent('minecraft:inventory')?.container;
    if(container&&container.emptySlotsCount!==container.size)throw new Error('发现非空托管箱，拒绝覆盖。');
    if(existing?.typeId!=='minecraft:chest'){
     const r=dimension().runCommand(`setblock ${v.x} ${v.y} ${v.z} chest`);if(!(r?.successCount>0))throw new Error(`创建托管箱失败：${v.x},${v.y},${v.z}`);
    }
   }
   for(let slot=0;slot<C.vault.slots;slot++)vaultContainers(slot);
   journal.phase='DONE';delete journal.error;world.setDynamicProperty(journalKey,JSON.stringify(journal));
   world.setDynamicProperty(READY_KEY,true);tell(p,'赛场和全部托管箱安装完成。请先在测试服检查路线、出生点与边界，再开启正式比赛。');
  }catch(e){
   if(journal){journal.phase='FAILED';journal.error=String(e.message||e).slice(0,1500);try{world.setDynamicProperty(journalKey,JSON.stringify(journal));}catch{}}
   if(!journal){tell(p,`赛场操作中止：${e.message}。`);console.warn("[PVP check] "+e);return;}
   tell(p,`安装未完成：${e.message}。已保留${journal?.nextTile||0}/${ARENA_TILES.length}片进度；修正后重新确认安装即可继续。`);
   console.warn(`[PVP install ${e.code||'ERROR'}] tile=${journal?.nextTile??0}: ${e.stack||e}`);
  }finally{removeOwnArea(dimension(),'pvp_work');session?.finish();this.busy=false;}
 }
 static tick(online) {
  const m=this.match;if(!m||m.phase!=='ACTIVE')return;
  if(!validKeepInventory()){this.finish('背包保留规则被关闭，安全中止');return;}
  const live=online?online.filter(p=>m.players.includes(p.id)):matchPlayers(m);
  if(!live.length){this.finish('真人全部离线');return;}
  Bots.tick(m,live);
  for(const p of live){
   if(p.hasTag('pvp:dead')||p.hasTag('pvp:downed'))continue;
   if(p.dimension.id!==C.dimension||!inBounds(p.location,C.combat)){p.teleport(C[m.stats[p.id].team],{dimension:dimension()});this.protect(p);tell(p,'超出战区，已返回出生点。');}
   markItems(p,m.id);
  }
  const counts=m.points.map(point=>Bots.occupants(m,point));
  for(const p of live){
   if(!p.hasTag('pvp:active')||p.hasTag('pvp:dead')||p.hasTag('pvp:downed')||p.hasTag('pvp:protected')||p.dimension.id!==C.dimension)continue;
   const i=m.points.findIndex(pt=>onPoint(p.location,pt));
   if(i<0)continue;
   const row=m.stats[p.id];row.contribution++;counts[i][row.team]++;
  }
  if(counts[0].red&&counts[0].blue)for(const p of live){
   const row=m.stats[p.id];
   if(row.team!==m.points[0].owner&&onPoint(p.location,m.points[0])&&p.hasTag('pvp:active')&&
    !['dead','downed','protected'].some(t=>p.hasTag('pvp:'+t)))row.contest=(row.contest||0)+1;
  }
  if(counts[0].red&&counts[0].blue)Bots.contest(m,m.points[0]);
  const next=advanceFronts(m,counts);
  m.score=next.score;m.points=next.points;m.remaining=next.remaining;
  if(next.finished){this.finish('比赛结束');return;}
  if(next.changes.length){
   for(const team of ['red','blue'])deploy(m,team,true);
   for(const p of live){
    try{p.playSound('note.pling',{volume:.65,pitch:1.1});}catch{}
    for(const c of next.changes)tell(p,c.preview?'§e15 秒后转点 · '+c.next.label:
     c.rotate?'§6新据点 · '+c.next.id+' '+c.next.label:(m.stats[p.id].team===c.team?'§b我方占领 ':'§c对方占领 ')+c.next.label);
   }
  }
  for(const p of live)syncObjective(p,m);
  PvPHud.update(m,null,Bots.status(m),live);
  if(next.changes.length||m.remaining%5===0)saveMatch(m);
 }
 // One arena snapshot per five ticks serves rescue, menu input, arena access and
 // the one-second score/HUD pass. No scheduled work outside a match.
 static ensureMatchLoop(){
  if(this.loopId!==undefined)return;
  let step=0;
  this.loopId=system.runInterval(()=>{
   const m=this.match;
   if(!m){system.clearRun(this.loopId);this.loopId=undefined;return;}
   const online=arenaPlayers(m);
   if(m.phase==='ACTIVE'&&m.downed){
    try{PvpRescue.tick(online);}catch(e){console.warn(`[PVP rescue] ${e.stack||e}`);this.finish('救援流程异常，安全结束');return;}
   }
   for(const p of online)try{
    if(!this.isParticipant(p)){
     if(this.isArenaLocation(p.dimension.id,p.location)){
      p.teleport(world.getDefaultSpawnLocation(),{dimension:dimension()});
      tell(p,'赛场进行中，仅本场参赛者可进入。');
     }
     continue;
    }
    // Hold sneak with an empty hand for two seconds, except while rescuing.
    const holding=p.isSneaking&&p.hasTag('pvp:active')&&!p.hasTag('pvp:dead')&&!p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex);
    if(!holding||Bots.nearDownedAlly(p)){this.menuHold.delete(p.id);continue;}
    const n=(this.menuHold.get(p.id)||0)+1;this.menuHold.set(p.id,n);if(n===8)this.openMenu(p);
   }catch(e){console.warn(`[PVP boundary/menu] ${e}`);}
   if(m.phase!=='ACTIVE'){step=0;return;}
   if(++step<4)return;
   step=0;
   try{this.tick(online);}catch(e){console.warn(`[PVP tick] ${e}`);this.finish('比赛异常，安全结束');}
  },5);
 }
 static init() {
  PvpRescue.configure({getMatch:()=>this.match,save:saveMatch,byId,dimension,signal:event,valid:Utils.isValid,canDownAt:p=>p.dimension.id===C.dimension&&inBounds(p.location,C.combat),formalDeath:(p,k)=>this.death(p,k),respawn:p=>this.respawn(p),onRevive:id=>clearHits(this.match,id)});
  system.afterEvents?.scriptEventReceive?.subscribe(e=>{if(e.id!=='pvp:surrender')return;const p=e.sourceEntity;if(p?.typeId!=='minecraft:player'||!this.isParticipant(p)||!p.hasTag('pvp:downed'))return;try{const q=JSON.parse(e.message);const rec=PvpRescue.record(p.id);if(q.matchId===this.match?.id&&rec?.stage==='DOWNED')PvpRescue.finalize(p,rec.attacker);}catch{}});
  removeOwnArea(dimension(),'pvp_work');
  const old=world.getDynamicProperty(MATCH_KEY);
  if(old){try{this.match=JSON.parse(String(old));this.match.phase='RECOVERING';this.ensureMatchLoop();system.run(()=>this.finish('服务器重启，安全结束比赛'));}catch(e){console.warn(`[PVP journal] ${e}`);this.busy=true;}}
  for(const p of world.getAllPlayers()){
   recoverInstaller(p);
   const tx=readTransaction(p);if(tx&&(!['RESTORED','CANCELLED'].includes(tx.phase)||tx.unlockPending)){p.addTag('pvp:participant');system.run(()=>this.restore(p));}
  }
  const sub=(events,name,fn)=>{try{events?.[name]?.subscribe(fn);}catch(e){console.warn(`[PVP subscribe ${name}] ${e}`);}};
  sub(system.afterEvents,'scriptEventReceive',e=>{
   if(e.id==='sapi:pvp_throw'){
    const p=e.sourceEntity,m=this.match;
    if(p?.typeId!=='minecraft:player'||!Utils.isAdmin(p))return;
    const choice='sapi:pvp_'+e.message.trim().toLowerCase();
    if(!throwables.includes(choice))return tell(p,'可选 smoke、flash 或 frag。');
    if(m?.phase!=='ACTIVE'||!m.players.includes(p.id)||!p.hasTag('pvp:active')||!p.hasTag('pvp:match:'+m.id)||
       p.hasTag('pvp:dead')||p.hasTag('pvp:downed'))return tell(p,'请在参赛且站立时切换投掷物。');
    const swapped=issueThrowable(p,m.id,true,choice);
    return tell(p,swapped?'已切换为'+['M67 破障手雷','闪光弹','烟雾弹'][throwables.indexOf(choice)]+'。':'没有本局投掷物，请先到补给箱补充。');
   }
   if(e.id==='sapi:arena_melee'&&this.match?.phase==='ACTIVE'&&e.message.length<160){
    meleeCover(this.match,e.sourceEntity,e.message.trim().split(/\s+/));return;
   }
   if(e.id!=='sapi:arena_hit'||this.match?.phase!=='ACTIVE')return;
   const source=e.sourceEntity;
   if(!source || !(this.match.players.includes(source.id)||source.typeId==="apoc:pvp_bot"&&source.hasTag("pvp:bot")) || e.message.length>700)return;
   const args=e.message.trim().split(/\s+/).map(Number);
   if(!args.length||args.length>64||args.length%4)return;
   for(let i=0;i<args.length;i+=4)damageCover(this.match,source,args.slice(i,i+4));
  });
  sub(world.afterEvents,'entitySpawn',({entity})=>{
   if(!this.match || !entity?.typeId?.startsWith('minecraft:') || entity.typeId==='minecraft:player')return;
   try{
    if(this.isArenaLocation(entity.dimension.id,entity.location)&&entity.matches({families:['monster']}))entity.remove();
   }catch{}
  });
  sub(world.afterEvents,'entityDie',e=>{
   const m=this.match;if(m?.phase!=='ACTIVE')return;
   try{
    const victim=actorId(e.deadEntity);
    if(!victim||!(m.stats[victim]||m.botStats[victim]))return;
    noteDown(m,victim,system.currentTick);
    if(e.deadEntity.typeId==='minecraft:player'&&this.isParticipant(e.deadEntity))PvpRescue.nativeDeath(e.deadEntity,e.damageSource?.damagingEntity);
   }catch(error){console.warn(`[PVP death] ${error}`);this.finish('阵亡流程异常，安全结束');}
  });
  sub(world.afterEvents,'entityHurt',e=>{
   const m=this.match;if(m?.phase!=='ACTIVE')return;
   const victim=actorId(e.hurtEntity);
   if(!victim||!(m.stats[victim]||m.botStats[victim]))return;
   if(e.hurtEntity.typeId==='minecraft:player')PvpRescue.hurt(e.hurtEntity);
   if(!(e.damage>0))return;
   cancelSupply(m,victim);
   if(m.stats[victim]?.relocating)m.stats[victim].lastHurt=system.currentTick;
   const attacker=PvpRescue.enemyId(e.damageSource?.damagingEntity,{id:victim});
   if(attacker)recordHit(m,victim,attacker,system.currentTick);
  });
  sub(world.beforeEvents,'itemUse',e=>{
   if(throwables.includes(e.itemStack?.typeId)){e.cancel=true;this.requestFrag(e.source);return;}
   if(e.itemStack?.typeId==='sapi:pvp_hook'){e.cancel=true;this.requestHook(e.source);return;}
   if(e.itemStack?.typeId===TIMBER){e.cancel=true;this.placeTimber(e.source);return;}
   if(e.itemStack?.typeId===RADIO){e.cancel=true;this.requestRadio(e.source);return;}
   if(this.isParticipant(e.source)&&e.source.hasTag('pvp:downed'))e.cancel=true;
  });
  sub(world.afterEvents,'playerLeave',e=>{
   this.unqueue(e.playerId);this.protectionEpoch.delete(e.playerId);this.menuHold.delete(e.playerId);const m=this.match;
   if(!m?.players.includes(e.playerId))return;
   // A partially completed admission must still roll back. During countdown
   // each player already has an independent vault transaction for rejoin.
   if(m.phase==='PREPARING'){m.cancelRequested=true;saveMatch(m);return;}
   if(m.phase==='COUNTDOWN'){
    m.players=m.players.filter(id=>id!==e.playerId);
    if(!m.players.length)m.cancelRequested=true;
    saveMatch(m);return;
   }
   // Disconnect cannot preserve an active rescue or award repeat deaths. Return originals on rejoin.
   if(m.downed)delete m.downed[e.playerId];
   m.players=m.players.filter(id=>id!==e.playerId);saveMatch(m);
   if(m.phase==='ACTIVE'&&!m.players.length)this.finish('真人全部离线');
  });
  const editor=p=>{
   try{return canEditArena(Utils.isAdmin(p),String(mode(p)).toLowerCase()==='creative',this.isParticipant(p),this.busy,this.match);}catch{return false;}
  };
  const protectedBlock=e=>this.isVaultLocation(e.block?.dimension?.id,e.block?.location)||
   (this.isArenaLocation(e.block?.dimension?.id,e.block?.location)&&!editor(e.player??e.source));
  sub(world.beforeEvents,'playerPlaceBlock',e=>{if(this.isParticipant(e.player)||protectedBlock(e))e.cancel=true;});
  sub(world.beforeEvents,'playerBreakBlock',e=>{if(this.isParticipant(e.player)||protectedBlock(e))e.cancel=true;});
  // Stable 1.15 has no before playerPlaceBlock. Cancel placement through itemUseOn and interaction instead.
  sub(world.beforeEvents,'itemUseOn',e=>{
   if(e.block?.typeId?.startsWith('sapi:depot_')){
    e.cancel=true;requestSupply(this.match,e.source,e.block,()=>this.match,issueThrowable);return;
   }
   if(throwables.includes(e.itemStack?.typeId)){e.cancel=true;this.requestFrag(e.source);return;}
   if(e.itemStack?.typeId==='sapi:pvp_hook'){e.cancel=true;this.requestHook(e.source);return;}if(e.itemStack?.typeId===TIMBER)this.placeTimber(e.source,e.block,e.blockFace);if(e.itemStack?.typeId===RADIO)this.requestRadio(e.source);if(this.isParticipant(e.source)||protectedBlock(e))e.cancel=true;});
  sub(world.beforeEvents,'playerInteractWithBlock',e=>{
   if(e.block?.typeId?.startsWith('sapi:depot_')){
    e.cancel=true;
    if(e.isFirstEvent!==false)requestSupply(this.match,e.player,e.block,()=>this.match,issueThrowable);
    return;
   }
   if(throwables.includes(e.itemStack?.typeId)){e.cancel=true;if(e.isFirstEvent!==false)this.requestFrag(e.player);return;}
   if(e.itemStack?.typeId==='sapi:pvp_hook'){e.cancel=true;if(e.isFirstEvent!==false)this.requestHook(e.player);return;}
   if(e.itemStack?.typeId===TIMBER||(!e.itemStack&&e.player.isSneaking&&e.block.typeId==='sapi:front_barricade'&&this.isParticipant(e.player))){
    e.cancel=true;if(e.isFirstEvent!==false)this.placeTimber(e.player,e.block,e.blockFace);return;
   }
   if(e.itemStack?.typeId===RADIO){e.cancel=true;if(e.isFirstEvent!==false)this.requestRadio(e.player);return;}
   if(this.isVaultLocation(e.block?.dimension?.id,e.block?.location)){e.cancel=true;return;}
   if(this.isArenaLocation(e.block?.dimension?.id,e.block?.location)&&!this.isParticipant(e.player)&&!editor(e.player)){e.cancel=true;return;}
   if(this.isParticipant(e.player)&&(e.player.hasTag('pvp:downed')||!/(door|trapdoor|fence_gate|button|lever)$/.test(e.block?.typeId||'')))e.cancel=true;
  });
  sub(world.beforeEvents,'playerInteractWithEntity',e=>{
   if(e.itemStack?.typeId===RADIO){e.cancel=true;this.requestRadio(e.player);return;}
   if(this.isParticipant(e.player)||this.isArenaLocation(e.target?.dimension?.id,e.target?.location)||this.isVaultLocation(e.target?.dimension?.id,e.target?.location))e.cancel=true;
  });
  sub(world.beforeEvents,'explosion',e=>{try{e.setImpactedBlocks(e.getImpactedBlocks().filter(b=>!this.isArenaLocation(b.dimension.id,b.location)&&!this.isVaultLocation(b.dimension.id,b.location)));}catch{if(this.isArenaLocation(e.dimension?.id,e.source?.location))e.cancel=true;}});
 }
}
