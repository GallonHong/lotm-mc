import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isProtectedTeammate} from '../../test_guns_2d_addon/test_guns_bp/scripts/feature/utils/teamRules.js';
import {canTargetPvpBot} from '../../test_guns_2d_addon/test_guns_bp/scripts/feature/utils/pvpRules.js';
import {createJumpHold,readJumpPressed,updateJumpHold} from '../../apocalypse_life_addon/apocalypse_life_bp/scripts/rescue/JumpHoldInput.js';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const guns='../../test_guns_2d_addon/test_guns_bp/scripts/feature/';
const skill=read(guns+'skillManager.js');
const {canTrackBot:canTrack,canSmartAim}=Function('canTargetPvpBot','isProtectedTeammate','return class {'+skill.slice(skill.indexOf(' static canTrackBot'),skill.indexOf(' static getJavelinTarget'))+'}')(canTargetPvpBot,isProtectedTeammate);
const actor=(team,id='a',extra='')=>{
 const tags=['pvp:participant','pvp:active','pvp:guns_ready','pvp:bot','pvp:team:'+team,'pvp:match:'+id,extra];
 return {id:team,typeId:'apoc:pvp_bot',getTags:()=>tags,hasTag:t=>tags.includes(t),dimension:{id:'minecraft:overworld'},getComponent:()=>({currentValue:20}),isValid:true};
};
const player={...actor('red'),typeId:'minecraft:player'};
for(const select of [canTrack,canSmartAim]){
 assert(select(player,actor('blue')));
 for(const other of [actor('red'),actor('blue','b'),actor('blue','a','pvp:protected'),
  actor('blue','a','pvp:downed'),actor('blue','a','pvp:dead'),player,
  {...actor('blue'),dimension:{id:'nether'}},{...actor('blue'),getComponent:()=>({currentValue:0})}])
  assert(!select(player,other));
}
const life=read('../../apocalypse_life_addon/apocalypse_life_bp/scripts/pvp/PvpLifeManager.js');
let pressed=false,requests=0;
const p={id:'1',location:{x:0,y:0,z:0},hasTag:t=>t==='pvp:active'||t==='pvp:downed',inputInfo:{getButtonState:()=>pressed?'Pressed':'Released'}};
const env={world:{getAllPlayers:()=>[p]},system:{currentTick:1},participant:()=>true,matchId:()=>1,createJumpHold,updateJumpHold,readJumpPressed};
const L=Function(...Object.keys(env),'return class {'+life.slice(life.indexOf(' static tickSurrender()'),life.indexOf(' static requestSurrender('))+'}')(...Object.values(env));
p.isValid=true;L.downedPlayers=new Map([[p.id,p]]);
L.jumpHolds=new Map();L.surrenderMenus=new Map();L.requestSurrender=()=>requests++;
const hold=(state,n)=>{pressed=state;while(n--)L.tickSurrender();};
hold(false,1);hold(true,59);hold(false,1);hold(true,59);assert.equal(requests,0);hold(true,20);assert.equal(requests,1);
const txt=read(guns+'shieldEngine.js');
const Shield=Function(txt.slice(txt.indexOf('export class')).replace('export class','class')+';return ShieldEngine;')();
const bot=actor('blue'),tags=new Set();
Object.assign(bot,{addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),addEffect(){throw Error()},runCommand(){}});
Shield.stunTarget(bot,6);
for(let i=0;i<5;i++)Shield.tick();
assert(tags.has('tg_flash_stunned'));Shield.tick();assert(!tags.size);
console.log('Enemy lock, hold-to-surrender, paralysis expiry OK');
import {PVP_GUN_IDS} from '../sapi_server_bp/scripts/modules/pvp/guns.generated.js';
import {GUNS} from '../../test_guns_2d_addon/test_guns_bp/scripts/data/guns.js';
assert.deepEqual(PVP_GUN_IDS,new Set(GUNS.map(g=>g.id)));
for(const k of ['m134','mgl','javelin'])assert(PVP_GUN_IDS.has('test_gun:'+k));
const heavy=read(guns+'heavySkills.js');
const valid=Function('canTargetPvpBot',heavy.slice(heavy.indexOf('function valid('),heavy.indexOf('function targets('))+';return valid;')(canTargetPvpBot);
assert(valid(player,actor('blue')));
for(const other of [actor('red'),actor('blue','b'),actor('blue','a','pvp:protected'),actor('blue','a','pvp:downed'),player])assert(!valid(player,other));
console.log(GUNS.length,'guns, MGL enemy bot targeting and exclusions OK');
