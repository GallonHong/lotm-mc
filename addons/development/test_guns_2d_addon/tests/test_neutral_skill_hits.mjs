import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as rules from '../test_guns_bp/scripts/feature/utils/pvpRules.js';
import {isProtectedTeammate} from '../test_guns_bp/scripts/feature/utils/teamRules.js';
let pool=[],hits=[];
const dim={id:'minecraft:overworld',getEntities(q){
 assert.equal(q.families,undefined);return pool.slice();
},playSound(){},spawnParticle(){}};
function actor(id,typeId,tags=[]){
 return {id,typeId,isValid:true,dimension:dim,location:{x:0,y:0,z:2},getHeadLocation:()=>({x:0,y:1,z:2}),
  hasTag:t=>tags.includes(t),getTags:()=>tags,hasComponent:k=>k==='minecraft:tameable'&&id==='pet',
  getComponent:k=>k==='minecraft:health'?{currentValue:100}:k==='minecraft:tameable'&&id==='pet'?{isTamed:true}:undefined,
  matches:({families})=>families.includes(typeId==='minecraft:villager'?'npc':'animal'),
  addEffect(){},applyDamage:()=>hits.push(id)};
}
const api={...rules,isProtectedTeammate,system:{currentTick:30},clipSegment:()=>({blocked:false}),
 tracerStyle(){},EntityDamageCause:{override:0},DamageHandler:{handleHit:(_,p,e)=>{hits.push(e.id);return true;}}};
function load(file,names){
 const code=readFileSync(new URL('../test_guns_bp/scripts/feature/'+file+'.js',import.meta.url),'utf8')
  .replace(/^import .*$/gm,'').replace(/^export /gm,'');
 return Function(...Object.keys(api),code+';return {'+names+'}'+ ';')(...Object.values(api));
}
const {flare,fieldPulse,advanceBlade,hostileSplash,LegendaryGunSkills}=load('legendaryGunSkills','flare,fieldPulse,advanceBlade,hostileSplash,LegendaryGunSkills');
const {pulse}=load('possession','pulse');
const p=actor('owner','minecraft:player'),point={x:0,y:1,z:2};
pool=[actor('villager','minecraft:villager'),actor('cow','minecraft:cow'),actor('custom','mod:neutral'),
 actor('pet','minecraft:wolf'),actor('vendor','minecraft:villager',['daily_merchant_supplies']),
 actor('quest','minecraft:villager',['quest_npc']),actor('npc','minecraft:npc'),p];
for(const e of pool)assert.equal(hostileSplash(p,e),false);
for(const run of [
 ()=>flare(p,{},point),
 ()=>fieldPulse(p,{}, {field:point,inkPower:0}),
 ()=>advanceBlade(p,{}, {head:{x:0,y:1,z:0},v:{x:0,y:0,z:1},travel:0,end:{x:0,y:1,z:4},hit:new Set(),gun:{},amount:26,blocked:true}),
 ()=>LegendaryGunSkills.loiterPulse(p,{},point,3,10,new Set()),
 ()=>pulse(p,{full:true,nextBurst:0,arena:false},{id:'trigger',location:point})
]){
 hits=[];run();assert.deepEqual(hits,['villager','cow','custom']);
}
console.log('Neutral creatures take manual area hits. NPC, pet, owner and automatic lock exclusions passed.');
