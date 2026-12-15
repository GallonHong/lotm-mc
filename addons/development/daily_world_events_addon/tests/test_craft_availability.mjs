import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DAILY_QUEST_REGISTRY,QUEST_POOLS} from '../daily_events_bp/scripts/daily/dailyQuests.js';

import {CRAFT_GROUPS} from '../daily_events_bp/scripts/config.js';
import {GUNS} from '../../test_guns_2d_addon/test_guns_bp/scripts/data/guns.js';
const read=name=>readFileSync(new URL('../daily_events_bp/scripts/'+name+'.js',import.meta.url),'utf8');
const main=read('main');
const subscribe=main.slice(main.indexOf('function subscribe('),main.indexOf('\n}',main.indexOf('function subscribe('))+2);
const connect=Function('world','DailyQuestManager','console','findOnline','const workshopCrafted=()=>{};'+subscribe+'\n'+
 main.slice(main.indexOf('const craftedSignal'),main.indexOf('const interactAfter'))+';return receiveCraft;');
const ledger=new Set(),props=new Map();
let writes=0,grants=0,random=0;
const player={name:'tester',sendMessage(){},getDynamicProperty:k=>props.get(k),
 setDynamicProperty(k,v){writes++;props.set(k,v);}};
const env={DAILY_QUEST_REGISTRY,QUEST_POOLS,isPvpPlayer:()=>false,CRAFT_GROUPS:{...CRAFT_GROUPS,ammo:['round',...CRAFT_GROUPS.ammo]},
 CONFIG:{playerStateKey:'state',playerHistoryKey:'history',taskCount:4,timezoneOffsetHours:8},
 Math:Object.assign(Object.create(Math),{random:()=>random}),
 IntegrationBridge:{getSalesTotal:()=>42},
 RewardManager:{hasClaimed:(_,id)=>ledger.has(id),grant(_,reward,id){grants++;ledger.add(id);return true;}}};
const Q=Function(...Object.keys(env),read('daily/DailyQuestManager').replace(/^import .*$/gm,'')
 .replace('export class','class')+';return DailyQuestManager;')(...Object.values(env));
const setSignal=signal=>connect({afterEvents:{playerCraftedItem:signal}},Q,{warn(){}});
const day=Q.getDayKey();
const pool=QUEST_POOLS.comprehensive;
const available=pool.filter(key=>DAILY_QUEST_REGISTRY[key].type!=='craft_group');
function checkPool(keys){
 for(const [i,key] of keys.entries()){
  random=(i+.5)/keys.length;
  const {quests}=Q.generate(player);
  assert.equal(quests.length,4);
  assert.equal(quests[3].registryId,key);
  assert.equal(quests[3].activity,25);
  assert.equal(quests[3].rewardId,'daily_comprehensive');
 }
}
for(const signal of [undefined,{subscribe(){throw Error('unsupported');}}]){
 setSignal(signal);checkPool(available);
}
let craft;
setSignal({subscribe(fn){craft=fn;}});checkPool(pool);
const original=Q.generate(player);
original.quests[3]=Q.makeQuest('craft_ammo_100',day);
original.quests[0].progress=3;
Object.assign(original.quests[1],{completed:true,claimed:true,activityAwarded:true});
original.activity=25;original.activityClaims=[25];
Q.saveState(player,original);
craft({player,itemStack:{typeId:'round',amount:7}});
const partial=Q.ensureState(player);
assert.equal(partial.quests[3].progress,7);
setSignal(undefined);
const before=writes;
const migrated=Q.ensureState(player);
assert.deepEqual(migrated,{...partial,quests:[...partial.quests.slice(0,3),Q.makeQuest(available[0],day)]});
assert.equal(writes,before+1);
assert.deepEqual(Q.ensureState(player),migrated);
assert.equal(writes,before+1);
assert.equal(grants,0);assert.equal(props.get('history'),undefined);
for(const flags of [{completed:true},{completed:true,claimed:true},{claimed:true},{activityAwarded:true},{}]){
 const state=structuredClone(partial);
 Object.assign(state.quests[3],flags);
 if(!Object.keys(flags).length)ledger.add('daily:'+day+':quest:'+state.quests[3].id);
 Q.saveState(player,state);const saved=writes;
 assert.deepEqual(Q.ensureState(player),state);
 assert.equal(writes,saved);
}
ledger.clear();
ledger.add('daily:'+day+':quest:'+day+':'+available[0]);
original.quests[3]=Q.makeQuest('craft_weapon',day);
Q.saveState(player,original);
assert.equal(Q.ensureState(player).quests[3].registryId,available[1]);
assert.equal(grants,0);
ledger.clear();Q.saveState(player,original);Q.ensureState(player);
Q.onDungeonSuccess(player,'test');
assert.equal(Q.ensureState(player).activity,50);
assert.equal(Q.claimCompleted(player),1);
assert.equal(Q.claimCompleted(player),0);
assert.equal(grants,1);
const life=readFileSync(new URL('../../apocalypse_life_addon/apocalypse_life_bp/scripts/main.js',import.meta.url),'utf8');
const install=Function('world','system',life.slice(life.indexOf('function subscribeAfterEvent('),life.indexOf('const spawnerUseTick')));
player.id='42';
const receive=connect({afterEvents:{}},Q,console,id=>id===player.id?player:null);
let forward;
const system={run:fn=>fn(),sendScriptEvent(id,message){
 assert.equal(id,'daily:craft_v1');receive({message,sourceType:'Server'});
}};
install({afterEvents:{}},system);
assert.equal(Q.craftAvailable,false);
receive({message:'ready',sourceType:'Entity',sourceEntity:player});
assert.equal(Q.craftAvailable,false);
install({afterEvents:{playerCraftRecipe:{subscribe(fn){forward=fn;}}}},system);
assert.equal(Q.craftAvailable,true);
const reset=key=>{
 const state=Q.generate(player);
 state.quests[3]=Q.makeQuest(key,day);
 Q.saveState(player,state);
};
const fire=(typeId,amount=1)=>forward({player,itemStack:{typeId,amount}});
reset('craft_weapon');
for(const other of [...CRAFT_GROUPS.ammo,'test_gun:blueprint_yinglong','test_gun:gun_parts','minecraft:stick'])fire(other);
assert.equal(Q.ensureState(player).quests[3].progress,0);
assert(GUNS.length>=42);
for(const {id} of GUNS){
 reset('craft_weapon');
 fire(id);fire(id);
 const state=Q.ensureState(player);
 assert.equal(state.quests[3].completed,true,id);
 assert.equal(state.activity,25,id);
}
let direct;
const ignore=connect({afterEvents:{playerCraftRecipe:{subscribe(fn){direct=fn;}}}},Q,console,()=>player);
reset('craft_ammo_100');
direct({player,itemStack:{typeId:CRAFT_GROUPS.ammo[0],amount:10}});
ignore({sourceType:'Server',message:JSON.stringify([player.id,CRAFT_GROUPS.ammo[0],10])});
assert.equal(Q.ensureState(player).quests[3].progress,10);
console.log(GUNS.length,'registered guns passed direct/bridge coverage');
console.log('Craft signal success, fallback pools, migration, activity and single claim passed.');
