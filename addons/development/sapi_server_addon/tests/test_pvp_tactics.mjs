import * as deployment from '../sapi_server_bp/scripts/modules/pvp/deployment.js';
import * as rules from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../sapi_server_bp/scripts/'+p,import.meta.url),'utf8');
const gun='../../../test_guns_2d_addon/test_guns_bp/scripts/feature/';
for(const file of [gun+'damageHandler.js','vendor/baizhan_damage/feature/damageHandler.js','vendor/melee_damageHandler.js']){
 const method=read(file).match(/static calculateArmorReduction\([\s\S]+?\n \}/)[0];
 const reduce=Function('return class Armor{'+method+'}')().calculateArmorReduction;
 assert.equal(reduce(100,0,0),100);
 assert.equal(reduce(100,8,0),60);
 assert.equal(reduce(100,12,0),50);
 assert.equal(reduce(100,20,.4),50);
 assert.equal(reduce(100,48,0),20);
 assert.equal(reduce(100,96,0),20);
 assert.equal(reduce(100,72,0,.15),15);
 assert.equal(reduce(100,72,0,.4),40);
 assert.equal(reduce(.3,12,0,.2,true),.15);
}
const load=(src,env,ret)=>Function(...Object.keys(env),src.replace(/^import .*$/mg,'').replaceAll('export ','')+';return '+ret)(...Object.values(env));
const dim={id:'overworld',spawnParticle(){},playSound(){},getBlockFromRay(){return null}};
const actor=(id,x,team)=>({id,team,location:{x,y:1,z:0},dimension:dim,isValid:()=>true,hasTag:t=>t==='pvp:active',
 getHeadLocation(){return {...this.location,y:2.5}},getComponent(){},runCommand(){},triggerEvent(){}});
let clear=true;
const api=load(read('modules/pvp/bots.js'),{teamPoint:rules.teamPoint,C:{dimension:dim.id},visible:()=>clear,onPoint:()=>false},
 '{reaction,drawLevels,levels,decisionDelay,pressure,assignSupport,canRescue,chooseTargets,specialAction,sight,bind(s,a){arena=s;frame=snapshot(a,100)}}');
const b={id:'b',index:0,e:actor('b',1,'red'),kit:{gun:'test_gun:vector',role:'strafe'},team:'red',threatUntil:140};
const enemy={e:actor('a',5,'blue'),team:'blue'},other={e:actor('c',7,'blue'),team:'blue'};
const actors=[b,enemy,other];
api.bind({m:{points:[{}]},bots:[b]},actors);
assert(!api.canRescue(b,actors,101),'no rescue after hurt');
assert(!api.canRescue(b,actors,141),'no rescue with visible nearby threat');
clear=false;api.bind({m:{points:[{}]},bots:[b]},actors);
assert(api.canRescue(b,actors,170),'resume behind cover');
enemy.e.typeId='minecraft:player';other.e.typeId='apoc:pvp_bot';
const squad=[...actors,...[0,1].map(i=>({id:'s'+i,team:'red',kit:{},e:actor('s'+i,1,'red'),target:'a',focusUntil:190}))];
api.bind({m:{points:[{}]},bots:squad},squad);
assert.deepEqual(api.chooseTargets(b,squad,b.e.location,120),[other]);
const match={remaining:160,score:{red:3,blue:9},points:[{id:1},{id:2}]};
assert(api.pressure(match,'red',{}).behind);
assert(!api.pressure(match,'blue',{}).fast);
assert(api.pressure(match,'red',{capturing:'blue',progress:60}).urgent);
assert(api.pressure({...match,remaining:60},'blue',{}).final);
for(const match of ['qa','qb']){
 const seats=[];
 for(let n=1;n<=4;n++){
  const draw=api.drawLevels(seats,n,match);
  assert.equal(draw.length,1);seats.push({level:draw[0]});
  assert.equal(new Set(seats.map(s=>s.level)).size,n);
  assert.equal(seats.filter(s=>s.level===api.levels.elite).length,1);
  assert.deepEqual(new Set(api.drawLevels([],n,match)),new Set(seats.map(s=>s.level)));
 }
}
for(const level of Object.values(api.levels)){
 const bot={...b,level,lastSeenId:'a',lastSeenAt:94};
 for(let i=0;i<100;i++){
  for(const [key,delay] of [['first',api.reaction(bot,'b',110)],['again',api.reaction(bot,'a',110)],
    ['first',api.reaction(bot,'a',136)],['wind',api.decisionDelay(level.wind,true)]]){
   assert(delay>=level[key][0]&&delay<=level[key][1]&&delay%2===0);
  }
 }
}
const helper={...b,kit:{role:'support'},id:'h',e:actor('h',2,'red')};
const ally=actor('friendly',10,'red');
const signal={ally,loc:ally.location,until:240,point:1};
b.objective=helper.objective=match.points[0];
const state={m:match,bots:[helper,b],signals:{red:signal}};
api.assignSupport(state,new Map(),190);
assert.equal(signal.helper,helper);assert(!b.assist);assert.equal(helper.assist,ally.location);
match.points[0]=helper.objective=b.objective={id:1,capturing:'blue',progress:70};
api.assignSupport(state,new Map(),192);assert.equal(helper.assist,null);
const calls=[];b.e.runCommand=s=>calls.push(s);
api.specialAction(b,enemy,10,200);assert(!calls.length);
api.specialAction(b,enemy,10,220);assert(calls[0].includes('tg:bot_skill'));
b.sideAmmo=2;b.kit.secondary='test_gun:m79';enemy.kit={shield:'test_gun:flash_shield'};
enemy.e.hasTag=()=>true;
api.specialAction(b,enemy,10,350);assert(calls.at(-1).includes('replaceitem'));
api.specialAction(b,enemy,10,362);assert.equal(b.sideAmmo,1);assert(calls.at(-1).includes('tg:bot_m79'));
const Shield=load(read(gun+'shieldEngine.js'),{pvpCanAttack:()=>true,isPvpParticipant:()=>true,
 isPvpDowned:()=>false,isProtectedTeammate:()=>false,placeFlashLight(){},resolveBlockRaycastHit:()=>null,
 EquipmentSlot:{Head:'Head'},ArmorEngine:{hasRegionalKnockbackImmunity:()=>true}},'ShieldEngine');
const caster={...b.e,isValid:true,typeId:'apoc:pvp_bot',getViewDirection:()=>({x:1,y:0,z:0})};
const effects=[],tags=new Set();let spins=0;
const human={...enemy.e,isValid:true,hasTag:t=>tags.has(t),addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),
 setRotation:()=>spins++,addEffect:(id,t)=>effects.push([id,t])};
dim.getEntities=()=>[human];
assert(Shield.triggerFlash(caster,{typeId:'test_gun:flash_shield'}));
assert(effects.some(([id,t])=>id==='blindness'&&t===30));
for(let i=0;i<10;i++)Shield.tick();
assert.equal(spins,5);assert(!tags.has('tg_flash_stunned'));
dim.getBlockFromRay=()=>({block:{}});
Shield.flashCooldowns.clear();effects.length=0;
Shield.triggerFlash(caster,{typeId:'test_gun:flash_shield'});assert(!effects.length);
console.log('Armor, rescue danger, focus sharing, special actions and flash checks passed.');
