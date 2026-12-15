import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as weekly from '../apocalypse_boss_bp/scripts/weeklyRaid.js';
const text=readFileSync(new URL('../apocalypse_boss_bp/scripts/raidBosses.js',import.meta.url),'utf8');
const system={currentTick:50,runTimeout(){}};
const {tickRaidBoss,hitPlayers}=Function('system','world','isCombatExcluded','isPvpArea',...Object.keys(weekly),
 text.replace(/^import .*$/gm,'').replace('export { RAID_TYPES, RAID_ARMOR, tickRaidBoss, hitPlayers };','return {tickRaidBoss,hitPlayers};')
)(system,{},()=>false,()=>false,...Object.values(weekly));
let scans=0,hits=0;
const dimension={id:'minecraft:overworld',getEntities(){scans++;return []}};
function actor(id,typeId,tags){
 return {id,dimension,typeId,isValid:()=>true,hasTag:x=>tags.includes(x),getTags:()=>tags,
  addTag:t=>tags.push(t),location:{x:7427,y:244,z:7177},applyDamage(){hits++},
  getComponent:()=>({currentValue:20,effectiveMax:20})};
}
const boss=actor('boss','apoc_boss:abomination',['weekly:room:mogathul','weekly:boss']);
const tags=['weekly:room:mogathul','weekly:participant'];
const p=actor('p','minecraft:player',tags);
const other=actor('other','minecraft:player',['weekly:room:sirok','weekly:participant']);
const strike=()=>hitPlayers(boss,boss.location,4,10);
tickRaidBoss(boss,p,[{p},{p:other}]);
strike();assert.equal(hits,1);
p.location.x+=8;strike();assert.equal(hits,1);
p.location.x-=8;tags.pop();strike();assert.equal(hits,1);
assert.equal(scans,0);
system.currentTick+=11;strike();assert.equal(scans,1);
console.log('Mogathul group reuse, live position, room isolation and expired snapshot fallback passed.');
