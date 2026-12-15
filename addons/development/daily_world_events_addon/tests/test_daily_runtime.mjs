import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../daily_events_bp/scripts/'+name+'.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replaceAll('export ','');
const sig=()=>{const listeners=[];return {subscribe:f=>listeners.push(f),fire:e=>listeners.forEach(f=>f(e))};};
let reads=0,propertyReads=0,invReads=0,writes=0,scoreWrites=0,salesReads=0,dimensionScans=0;
const players=[],storage=new Map(),worldStorage=new Map(),boards=new Map(),afterEvents={playerSpawn:sig(),playerLeave:sig()};
const dimension={id:'minecraft:overworld',getPlayers(){dimensionScans++;return players;},getEntities:()=>[]};
const world={getAllPlayers(){reads++;return [...players];},getDimension:()=>dimension,afterEvents,
 getEntity:id=>players.find(p=>p.id===id),getDynamicProperty:k=>worldStorage.get(k),setDynamicProperty:(k,v)=>worldStorage.set(k,v),
 scoreboard:{getObjective:id=>({getScore:()=>boards.get(id),setScore:(t,n)=>{scoreWrites++;boards.set(id,n);}})}};
const system={currentTick:0,runTimeout:()=>1};
const CONFIG={playerStateKey:'state',playerHistoryKey:'history',taskCount:4,timezoneOffsetHours:8};
import {DUNGEON_TEMPLATES} from '../daily_events_bp/scripts/dungeons/dungeonTemplates.js';
const env={world,system,CONFIG,DUNGEON_TEMPLATES,isPvpPlayer:()=>false,isPvpExcluded:()=>false,isWeeklyExcluded:()=>false,
 COLLECT_GROUPS:{a:['wood','ore'],b:['ore']},IntegrationBridge:{getSalesTotal(){salesReads++;return 10;}},
 WeeklyRewards:{claimPending(){}},WEEKLY_BOSSES:{},WEEKLY_TIERS:{},getMapSlot:()=>({}),isWeeklyMapInstalled:()=>true};
const load=(f,expr)=>Function(...Object.keys(env),read(f)+';return '+expr)(...Object.values(env));
const roster=load('runtime/online','{onlinePlayers,playerNamed,playerById}');
Object.assign(env,{onlinePlayers:roster.onlinePlayers,online:roster.playerNamed});
const W=load('weekly/manager','WeeklyRaidManager');
function player(i){
 const props=new Map();
 return {id:'p'+i,name:'Name'+i,typeId:'minecraft:player',dimension,location:{x:2,y:68,z:4},props,
  isValid(){return !this.offline;},getDynamicProperty(k){propertyReads++;return props.get(k);},setDynamicProperty(k,v){props.set(k,v);writes++;},
  getTags:()=>[],hasTag:()=>false,sendMessage(){},getComponent:()=>({currentValue:20}),teleport(){this.returned=true;}};
}
for(let i=0;i<32;i++)players.push(player(i));
const p=players[0];
W.initialize();reads=propertyReads=0;
for(let i=0;i<120;i++){system.currentTick+=10;W.tick();}
assert.equal(reads,0);assert.equal(propertyReads,0);
const members=players.slice(0,8).map(p=>({id:p.id,name:p.name,status:'waiting'}));
W.rooms.set('test',{id:'test',state:'lobby',members,createdAt:Date.now()});
W.tick();assert.equal(reads,1);
assert.equal(roster.playerById(p.id),p);assert.equal(roster.playerNamed('NAME0'),p);
Object.assign(env,{playerNamed:roster.playerNamed});
const byName=load('ui/DungeonMenu','onlineByName');
for(const member of members)assert.equal(byName(' '+member.name.toUpperCase()+' ').id,member.id);
assert.equal(reads,1,'reuse one roster across room updates, menus, and group invitations');
assert.doesNotMatch(read('weekly/menu'),/world\.getAllPlayers\(/);
assert.equal(byName('offline'),null);
p.props.set('daily:weekly_return:v1',JSON.stringify({returnLocation:{x:4,y:67,z:8,dimension:dimension.id}}));
p.teleport=()=>{throw Error('temporarily unavailable');};
W.rooms.clear();assert.equal(W.restore(p),false);assert.equal(W.pendingReturns.size,1);
p.teleport=()=>{p.returned=true;};W.tick();assert.equal(p.returned,true);
assert.equal(W.pendingReturns.size,0);assert.equal(p.props.get('daily:weekly_return:v1'),undefined);
p.props.set('daily:weekly_return:v1',JSON.stringify({returnLocation:{x:4,y:67,z:8,dimension:dimension.id}}));
p.teleport=()=>{throw Error('offline');};W.restore(p);p.offline=true;
afterEvents.playerLeave.fire({playerId:p.id});assert.equal(W.pendingReturns.size,0);W.tick();
assert.ok(p.props.get('daily:weekly_return:v1'));
p.offline=false;p.teleport=()=>{};W.handlePlayerSpawn(p,true);assert.equal(p.props.get('daily:weekly_return:v1'),undefined);
const Q=load('daily/DailyQuestManager','DailyQuestManager');
env.DailyQuestManager=Q;
const N=load('ui/NpcDialogue','NpcDialogue');
let amount=4;
p.scoreboardIdentity={};p.getComponent=()=>({container:{size:36,getItem(i){invReads++;return i===0?{typeId:'ore',amount}:null;}}});
const state={activity:0,quests:['a','b'].map(id=>({id,type:'inventory',targetId:id,title:id,required:20,progress:0}))};
Q.pollInventory(p,state);N.syncPlayer(p,state);
assert.equal(invReads,36);assert.equal(scoreWrites,3);assert.equal(state.quests[0].inventorySeen,4);
const saved=writes;
Q.pollInventory(p,state);Q.pollSales(p,state);N.syncPlayer(p,state);
assert.equal(writes,saved);assert.equal(scoreWrites,3);assert.equal(salesReads,0);
amount=7;Q.pollInventory(p,state);assert.deepEqual(state.quests.map(q=>q.progress),[3,3]);
amount=2;Q.pollInventory(p,state);assert.equal(state.quests[0].progress,3);
const prev=invReads;state.quests.forEach(q=>q.completed=true);Q.pollInventory(p,state);assert.equal(invReads,prev);
N.syncPlayer(p,state);assert.equal(scoreWrites,5);
const nodes=Array.from({length:80},(_,i)=>({id:i,location:{x:200+i,y:68,z:3},dimension:'overworld'}));
nodes[3].location=p.location;nodes[4].location=p.location;nodes[4].dimension='minecraft:nether';
env.EventNodeRegistry={getNodes:()=>nodes};
Object.assign(env,{isPvpArea:()=>false,isWeeklyArea:()=>false,occupied:()=>false,regions:[]});env.IntegrationBridge.resolveZone=()=>({type:'safe'});
Object.assign(env,{isPvpArea:()=>false,isWeeklyArea:()=>false,occupied:()=>false,regions:[]});env.IntegrationBridge.resolveZone=()=>({type:'safe'});
const E=load('events/WorldEventManager','WorldEventManager');
const activated=[];E.start=n=>activated.push(n.id);E.scanNodes();
assert.deepEqual(activated,[3]);assert.equal(dimensionScans,0);
console.log('Daily runtime: 32 players, idle weekly rooms, 8-member snapshot, durable recovery, inventory deltas, NPC writes, 80 nodes passed');
