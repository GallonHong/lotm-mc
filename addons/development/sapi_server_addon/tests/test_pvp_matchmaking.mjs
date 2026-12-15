import * as deployment from '../sapi_server_bp/scripts/modules/pvp/deployment.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as ranking from '../sapi_server_bp/scripts/modules/pvp/ranking.js';
import * as rules from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import * as reports from '../sapi_server_bp/scripts/modules/pvp/matchReport.js';
import * as radio from '../sapi_server_bp/scripts/modules/pvp/radio.js';
const C=rules.PVP_CONFIG;
const source=readFileSync(new URL('../sapi_server_bp/scripts/modules/pvp.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replace('export class PvPManager','class PvPManager');
// Even a random stream that always picks the same color must not trap a solo player.
for(const roll of [0,.99]){
 const mock=Object.assign(Object.create(Math),{random:()=>roll});
 const {drawTeams,rememberSide}=Function('Math',source.slice(source.indexOf('const SIDE_KEY'),source.indexOf('function rememberSide')+source.slice(source.indexOf('function rememberSide')).indexOf('\n}')+2)+';return {drawTeams,rememberSide}')(mock);
 for(let n=1;n<=8;n++){
  const people=Array.from({length:n},(_,id)=>({id,history:[],getDynamicProperty(){return this.streak;},setDynamicProperty(k,v){this.streak=v;}}));
  for(let i=0;i<18;i++){
   const teams=drawTeams(people);
   const red=[...teams.values()].filter(t=>t==='red').length;
   assert(Math.abs(n-2*red)<=1);
   for(const p of people){
    const team=teams.get(p.id);
    if(i>=2)assert(!(team===p.history[i-1]&&team===p.history[i-2]));
    p.history.push(team);rememberSide(p,team);
   }
  }
 }
}
const noop=()=>{};
function fixture(missing=''){
 const panels=[],events=[];
 class Form{
  constructor(){this.labels=[];this.icons=[];}
  title(value){this.name=value;return this;}
  body(t){this.description=t;return this;}
  button(t,icon){this.labels.push(t);this.icons.push(icon);return this;}
  button1(t){return this.button(t);}
  button2(t){return this.button(t);}
 }
 const timers=new Map(),broadcasts=[],players=[],calls=[];
 let timerId=0;
 const system={run:fn=>system.runTimeout(fn,1),runInterval:noop,currentTick:0,runTimeout(fn,ticks){timers.set(++timerId,{fn,at:this.currentTick+ticks});return timerId;},clearRun:id=>timers.delete(id)};
 const dim={id:C.dimension,runCommand(cmd){
  if(cmd.startsWith("scriptevent pvp:deploy_menu "))events.push(JSON.parse(cmd.split(" ")[2]));
  if(cmd.startsWith('scriptevent pvp:probe ')){
   const {playerId,matchId}=JSON.parse(cmd.split(' ')[2]),p=players.find(p=>p.id===playerId);
   for(const pack of ['life','guns'])if(pack!==missing)p.addTag('pvp:probe_'+pack+':'+matchId);
  }
  if(cmd.startsWith('scriptevent pvp:prepare ')){
   const p=players.find(p=>p.id===JSON.parse(cmd.split(' ')[2]).playerId);
   for(const tag of ['pvp:life_ready','pvp:guns_ready','pvp:rescue_life_ready','pvp:rescue_guns_ready'])p.addTag(tag);
  }
 }};
 let disconnect;
 const world={afterEvents:{playerLeave:{subscribe:fn=>disconnect=fn}},getAllPlayers:()=>players,getDimension:()=>dim,gameRules:{keepInventory:true},sendMessage:s=>broadcasts.push(s),getDynamicProperty:key=>key.startsWith('pvp:arena_ready')||undefined,setDynamicProperty:noop};
 const Bots={
  async stage(m,delay,check){check();await delay(20);return [];},
  contest(){},status:()=>[],
  start(m,live){calls.push(['start',live.length]);m.botStats.b1={team:m.stats[m.players[0]].team==='red'?'blue':'red',name:'Bot',kills:0,deaths:0};},
  tick(m,live){calls.push(['tick',live.length]);},occupants:m=>m.botStats.b1.team==='blue'?{red:0,blue:1}:{red:1,blue:0},clear(){calls.push(['clear']);}
 };
 const env={clearStationLabels(){},installStations(){},cancelSupply(){},issueThrowable(){},throwables:[],...deployment,ActionFormData:Form,MessageFormData:Form,...ranking,BattlePassManager:{questSignal(p,signal){assert(p.hasTag('pvp:active'));p.first=signal;}},EconomyManager:{addBalance(p,n){return p.coins=(p.coins||0)+n;}}, ...rules,...reports,...radio,ensurePersistentArea(name,location,size){
  assert.deepEqual(location,{x:6304,y:288,z:6336});
  assert.deepEqual(size,{x:96,y:1,z:80});
 },C,system,world,Bots,Utils:{isValid:Boolean,isAdmin:p=>!!p.admin,showForm(p,form,action){panels.push({form,choose:selection=>action({selection})});}},PvPHud:{begin:noop,update:noop,clear:noop},PvpRescue:{configure:noop,clear:noop},removeOwnArea:noop,GameMode:{},reserveVault:noop,readTransaction:p=>p.tx,writeTransaction:(p,tx)=>p.tx=tx,storeOriginals:noop,issueMatchEquipment:noop};
 const Manager=Function(...Object.keys(env),source+'\nreturn PvPManager;')(...Object.values(env));
 Object.assign(Manager,{ensureVaultLoaded:noop,cleanupArena:noop,spawnLocation:t=>C[t],restore:async()=>true});
 Manager.init();
 function add(){
  const tags=new Set();
  const p={typeId:'minecraft:player',id:String(players.length+1),name:'P'+players.length,dimension:dim,location:C.red,getDynamicProperty:noop,getRotation:noop,getGameMode:noop,setGameMode:noop,sendMessage:noop,getComponent:noop,
   heard:[],playSound(id){this.heard.push(id);},getTags:()=>[...tags],hasTag:t=>tags.has(t),addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),teleport(loc){this.location=loc;}};
  p.setDynamicProperty=(key,value)=>{if(key==='sapi:street_rank_v1')p.rated=JSON.parse(value);if(key==='pvp:last_report_v1')p.report=JSON.parse(value);};
  players.push(p);Manager.join(p);return p;
 }
 async function advance(ticks){
  const until=system.currentTick+ticks;
  await new Promise(setImmediate);
  for(;;){
   const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
   if(!next||next[1].at>until)break;
   timers.delete(next[0]);system.currentTick=next[1].at;next[1].fn();await new Promise(setImmediate);
  }
  system.currentTick=until;
 }
 return {Manager,add,advance,broadcasts,calls,players,disconnect,panels,events};
}
{
 const {Manager,add,panels,advance}=fixture();
 const p=add(),menu=()=>{Manager.openMenu(p);return panels.pop();};
 const waiting=menu();
 assert.match(waiting.form.labels[1],/取消报名/);
 waiting.choose(1);
 const lobby=panels.pop();
 assert.equal(Manager.queue.size,0);
 assert.equal(lobby.form.description.split('\n').length,2);
 assert.match(lobby.form.labels[0],/青铜.*0 分\n.*距白银 100 分/);
 assert.match(lobby.form.labels[1],/开始匹配/);
 assert(!lobby.form.labels.some(x=>x.includes('管理员')));
 assert.equal(lobby.form.icons[0],ranking.divisions[0].icon);
 const rp=new URL('../sapi_server_rp/',import.meta.url);
 for(const path of [...ranking.divisions.map(d=>d.icon),lobby.form.icons[1]]){
  const file=readFileSync(new URL(path+'.png',rp));
  assert.equal(file.readUInt32BE(0),0x89504e47);
  assert.equal(file.readUInt32BE(16),96);assert.equal(file.readUInt32BE(20),96);
  assert.equal(file[25],6);
 }
 assert.equal(new Set(ranking.divisions.map(d=>d.icon)).size,5);
 lobby.choose(0);
 const ranks=panels.pop();
 assert.deepEqual(ranks.form.icons.slice(0,5),ranking.divisions.map(d=>d.icon));
 assert.match(ranks.form.labels[0],/当前段位/);
 ranks.choose(4);
 const diamond=panels.pop();
 assert.match(diamond.form.description,/钻石组.*金色装备/);
 assert.match(diamond.form.labels[4],/700 分及以上/);
 diamond.choose(5);
 panels.pop().choose(2);
 const rules=panels.pop();
 assert.match(rules.form.description,/胜 1000/);assert.match(rules.form.description,/动态占点/);
 rules.choose(0);panels.pop().choose(1);
 assert.equal(Manager.queue.size,1);
 await advance(400);
 const guest={...p,id:'outside',admin:true,hasTag:()=>false,getDynamicProperty:key=>key==='sapi:street_rank_v1'?JSON.stringify({points:800}):undefined};
 Manager.openMenu(guest);
 const ongoing=panels.pop();
 assert.match(ongoing.form.description,/红方.*蓝方.*比赛中/);
 assert.match(ongoing.form.labels[0],/最高段位/);
 assert.equal(ongoing.form.icons[0],ranking.divisions[4].icon);
 assert.match(ongoing.form.labels[1],/刷新赛况/);
 assert(!ongoing.form.labels.some(x=>x.includes('清理赛场')));
}
{
 const {Manager,add,advance,panels,events}=fixture();
 const p=add();await advance(400);
 assert.deepEqual(p.heard,['sapi.pvp.nancy_intro']);
 const m=Manager.match,team=m.stats[p.id].team;
 const menu=()=>{Manager.openMenu(p);return panels.pop();};
 const compass=menu();assert.equal(compass.form.name,'赛场指南针');
 assert(compass.form.labels[0].includes('无人机'));compass.choose(0);
 assert.deepEqual(events,[{playerId:p.id,matchId:m.id}]);
 const away=()=>({...C[team],x:C[team].x+10});
 p.location=away();menu().choose(1);p.location.x+=3;await advance(60);
 assert.equal(p.location.x,C[team].x+13);
 menu().choose(1);m.stats[p.id].lastHurt=1000;await advance(60);
 assert.equal(p.location.x,C[team].x+13);delete m.stats[p.id].lastHurt;
 menu().choose(1);await advance(60);assert.equal(p.location.x,C[team].x);
 p.location=away();menu().choose(1);await advance(60);assert.equal(p.location.x,away().x);
 menu().choose(3);await advance(1);panels.pop().choose(0);assert(m.players.includes(p.id));
 const old=menu();menu().choose(3);await advance(1);panels.pop().choose(1);
 await advance(1);assert(!m.players.includes(p.id));old.choose(0);assert.equal(events.length,1);
}
assert.equal(C.queueSeconds,5);
assert.equal(C.countdownSeconds,15);
{
 const {Manager,add,advance,broadcasts}=fixture();
 const first=add();Manager.join(first);assert.equal(broadcasts.length,1);
 await advance(60);Manager.unqueue(first.id);await advance(10);add();await advance(99);
 assert.equal(Manager.match,null);assert.equal(broadcasts.length,2);assert.match(broadcasts[0],/5 秒/);
 await advance(1);assert.equal(Manager.match.phase,'COUNTDOWN');
}
{
 const {Manager,add,advance,calls,players,disconnect}=fixture();
 add();add();await advance(100);
 disconnect({playerId:players.pop().id});await advance(300);
 assert.deepEqual(calls,[['start',1]]);
 disconnect({playerId:players.pop().id});await Manager.finishing;
 assert.equal(Manager.match,null);
}
for(const missing of ['life','guns']){
 const {Manager,add,advance}=fixture(missing);
 const p=add();await advance(240);
 assert.equal(Manager.match,null);
 assert.equal(p.tx,undefined);
 assert(!p.getTags().some(t=>t.startsWith('pvp:')));
}
for(let n=1;n<=8;n++){
 const {Manager,add,advance,broadcasts,calls,players}=fixture();
 add();await advance(50);
 for(let i=1;i<n;i++)add();
 assert.equal(broadcasts.length,1);
 if(n<8){await advance(49);assert.equal(Manager.match,null);await advance(1);}
 await advance(300);
 const m=Manager.match;
 assert.equal(m.phase,'ACTIVE');assert.equal(m.teamSize,4);
 assert.deepEqual(calls,[['start',n]]);
 assert.equal(m.players.length,n);assert(Math.abs(2*Object.values(m.stats).filter(s=>s.team==='red').length-n)<=1);
 if(n===2){
  const blue=players.find(p=>p.tx.team==='blue'); Manager.leave(blue);
  assert.equal(m.phase,'ACTIVE'); Manager.tick();assert.deepEqual(calls.at(-1),['tick',1]);
 }
 if(n===1){
  const opponent=players[0].tx.team==='blue'?'red':'blue';
  Manager.tick();
  assert.equal(m.score[opponent],0);
  players[0].removeTag('pvp:protected');players[0].location=rules.teamPoint(m,opponent,'attack');Manager.tick();
  assert.equal(rules.teamPoint(m,opponent,'attack').contested,true);assert.equal(m.score[opponent],0);
  Manager.death(players[0],{id:'b1'});assert.equal(m.botStats.b1.kills,1);
  Manager.leave(players[0]);await Manager.finishing;
 }else {
  await Manager.finish();
  for(const p of players.filter(p=>m.players.includes(p.id)))assert.equal(p.report.cells.length,56);
 }
 assert.equal(Manager.match,null);assert.deepEqual(calls.at(-1),['clear']);
}
for(const reason of ['比赛结束','管理员结束']){
 const {Manager,add,advance}=fixture();
 const p=add(),idle=add();
 for(const player of [p,idle]){player.addTag('hope_pvp_intro');player.addTag('hope_ch3_arena');}
 await advance(400);
 const m=Manager.match;
 assert.equal(m.botTier,0);
 m.stats[p.id].rescues=1;
 m.score[m.stats[p.id].team]=9;
 await Manager.finish(reason);
 assert(!idle.rated&&!idle.first&&idle.hasTag('hope_pvp_intro'));
 if(reason==='比赛结束'){
  assert.equal(p.rated.points,25);assert.equal(p.coins,C.rewardWin);
  assert.equal(p.first,'first|street');assert(p.hasTag('hope_pvp_done')&&!p.hasTag('hope_pvp_intro'));
  assert.match(p.report.body,/青铜/);
 }else assert(!p.rated&&!p.first&&p.hasTag('hope_pvp_intro'));
}
console.log('4v4 queue, cancellation, 1–8 human rosters, bot capture, K/D, replacement and cleanup hooks OK');
