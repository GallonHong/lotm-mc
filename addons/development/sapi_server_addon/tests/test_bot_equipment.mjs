import assert from 'node:assert/strict';
import {botLoadout} from '../sapi_server_bp/scripts/modules/pvp/botLoadouts.js';
import {GUNS} from '../../test_guns_2d_addon/test_guns_bp/scripts/data/guns.js';
import {ARMOR_HEALTH_PROFILES} from '../../test_guns_2d_addon/test_guns_bp/scripts/data/armorHealth.js';
import {readGeneCombatAttributes} from '../../test_guns_2d_addon/test_guns_bp/scripts/feature/utils/geneCombatBuff.js';
import {pvpBlocksDamage} from '../../test_guns_2d_addon/test_guns_bp/scripts/feature/utils/pvpRules.js';
import {legendaryImpact} from '../../test_guns_2d_addon/test_guns_bp/scripts/feature/paintingExecution.js';
const seen=new Set();
const grades=['common','uncommon','rare','epic','legendary'];
let different=0;
for(let m=0;m<500;m++)for(const team of ['red','blue']){
 const rank=m%5;
 const seats=[0,1,2,3].map(i=>botLoadout(team,i,m,rank));
 assert(seats.filter(k=>k.shield).length<=1);
 assert.equal(seats.filter(k=>k.secondary==='test_gun:m79').length,rank>=2?1:0);
 for(const k of seats)assert(seats.filter(a=>a.role===k.role).length<=2);
 let gold=0;
 for(let i=0;i<4;i++){
  const k=botLoadout(team,i,m,rank);
  assert.deepEqual(k,botLoadout(team,i,m,rank));
  if(team==='red'&&k.gun!==botLoadout('blue',i,m,rank).gun)different++;
  const g=GUNS.find(g=>g.id===k.gun),armor=ARMOR_HEALTH_PROFILES[k.armor];
  assert.equal(g.tier,grades[rank]);
  assert.equal(armor.rarity,rank===1?'common':grades[rank]);
  if(rank===1){assert.equal(ARMOR_HEALTH_PROFILES[k.head].rarity,'uncommon');assert.equal(ARMOR_HEALTH_PROFILES[k.head].slot,'Head');}
  else assert(!k.head);seen.add(g.tier);
  if(g.tier==='legendary')gold++;
  assert.deepEqual([g.maxAmmo,g.fireRate,g.reloadTime,g.shootSound,g.stats.damage],[k.magazine,k.interval,k.reload,k.sound,k.damage]);
  assert.equal(!!k.shield,k.role==='shield');
  assert.equal(k.range,k.role==='anchor'?Math.min(48,g.stats.maxRange):38);
  assert(k.range<=g.stats.maxRange);
  const gene=readGeneCombatAttributes({getTags:()=>k.tags});
  assert.equal(gene.maxHp,12*k.levels.hp);
  const suit=k.shield?[0,0,220,316,444]:[20,36,172,268,396];
  assert.equal(k.healthBonus,suit[rank]+gene.maxHp);
  assert.equal(k.regen,gene.naturalRegen);
  assert.equal(k.tags.length,[0,3,6,7,7][rank]);
  assert.equal(Object.values(k.levels).reduce((sum,v)=>sum+v,0),[0,3,6,10,14][rank]);
  assert(Object.values(k.levels).every(n=>n===0||n===1||n===2));
  assert.equal(gene.damageReduction,k.levels.dr*.025);
 }
 assert.equal(gold,rank===4?4:0);
}
assert(different>1000,'opposing seats should roll independently');
assert.deepEqual([...seen].sort(),[...grades].sort());
const bot=(team,match='a',extra='')=>{
 const tags=['pvp:participant','pvp:bot','pvp:team:'+team,'pvp:active','pvp:match:'+match,extra];
 return {typeId:'apoc:pvp_bot',getTags:()=>tags,hasTag:t=>tags.includes(t),matches:()=>true,getComponent:()=>({currentValue:8,effectiveMax:50})};
};
assert.equal(pvpBlocksDamage(bot('red'),bot('blue')),false);
assert(pvpBlocksDamage(bot('red'),bot('red')));
assert(pvpBlocksDamage(bot('red'),bot('blue','b')));
assert(pvpBlocksDamage(bot('red'),bot('blue','a','pvp:protected')));
assert.equal(legendaryImpact(bot('blue'),{id:'test_gun:type19_scroll'},2,()=>0),2);
console.log('4000 independently rolled bot seats passed, including gear, talents, team guards and execution immunity');
