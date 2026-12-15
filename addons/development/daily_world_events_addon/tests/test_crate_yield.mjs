
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as pools from '../daily_events_bp/scripts/rewards/lootCratePools.js';
import {DUNGEON_EPIC_BLUEPRINTS} from '../daily_events_bp/scripts/rewards/rewards.js';
import {citySupply} from '../daily_events_bp/scripts/rewards/citySupply.js';
import {trimCrate} from '../daily_events_bp/scripts/rewards/crateYield.js';
import {scaleLoot} from '../daily_events_bp/scripts/regionalSupply.js';
import {rareReward} from '../daily_events_bp/scripts/rewards/regionalCrateLoot.js';
const read=f=>readFileSync(new URL('../daily_events_bp/scripts/rewards/'+f+'.js',import.meta.url),'utf8').replace(/^import .*$/gm,"").replaceAll("export ","");
const env={...pools,DUNGEON_EPIC_BLUEPRINTS,rareReward,Deadlines:class{}};
const manager=f=>Function(...Object.keys(env),read(f)+';return '+f)(...Object.values(env));
const block=manager('LootCrateManager'),entity=manager('EntityLootCrateManager');
const seed=Math.random;
let counter=0;
Math.random=()=>((counter=Math.imul(1664525,counter)+1013904223>>>0)/4294967296);
const protectedId=id=>id.includes('blueprint')||id==='daily:mythic_supply_key'||id.startsWith('apoc_island:diving_')||['test_gun:ump45','test_gun:mp5k_relay'].includes(id);
const sum=rows=>rows.reduce((n,r)=>n+r.amount,0);
const history={};
function inspect(b,limit,city,kind){
 const before=b.items.map(r=>({...r})),coins=b.coins;
 trimCrate(b,city);
 assert(b.items.length>0);
 assert.equal(coins,b.coins);
 assert(b.items.filter(i=>!protectedId(i.id)).length<=limit);
 assert.deepEqual(b.items.filter(i=>protectedId(i.id)),before.filter(i=>protectedId(i.id)));
 assert(b.items.every(i=>Number.isInteger(i.amount)&&i.amount>=1));
 const row=history[kind]??=[0,0,0,0];
 row[0]+=before.length;row[1]+=b.items.length;row[2]+=sum(before);row[3]+=sum(b.items);
}
for(let i=0;i<1200;i++){
 const lv=1+(i%6);
 for(const [tier,max] of Object.entries({common:2,rare:2,epic:3,legendary:3,mythic:2,scavenger:2})){
  for(const city of [true,false]){
   const b=block.bundle(tier),coins=b.coins;
   if(city){
    citySupply(b,tier);
    assert.equal(b.coins,Math.floor(coins/2));
   }else if(tier!=='mythic')scaleLoot(b,lv,'',tier==='legendary'?2:1);
   inspect(b,max,city,city?'city':'surface');
   if(city&&tier==='legendary')assert(b.items.some(it=>['nano','superalloy','quantum','biofiber'].includes(it.id.slice(14))));
   if(tier==='mythic'){
    assert.equal(b.items.filter(i=>i.id.includes('blueprint')).length,1);
    assert.equal(b.items.filter(i=>i.id.startsWith('test_gun:part_')).length,city?1:0);
   }
  }
 }
 for(const tier of ['common','advanced','insured']){
  const b=entity.bundle(tier,{level:lv,material:'test_gun:part_mechanical'});
  scaleLoot(b,lv,'',tier==='insured'?2:1);
  inspect(b,2,false,'entity');
 }
}
Math.random=seed;
for(const counts of Object.values(history)){
 assert(counts[1]<counts[0]);assert(counts[3]<counts[2]);
}
assert.deepEqual(trimCrate({id:'dungeon_clear',items:[{id:'minecraft:bread',amount:6}]}).items[0].amount,6);
console.log('18000 crate rolls: ordinary caps, positive stacks, protected awards and coin rules passed.',history);

for(const [tier,expected] of Object.entries({common:16,scavenger:18,advanced:10,rare:10,epic:6,legendary:4,mythic:0,insured:0})){
 let junk=0;
 for(let n=0;n<100;n++){
  const row=pools.ordinaryLoot(tier,[],()=>null,()=>(n+.5)/100);
  if(row){assert.match(row.id,/^minecraft:(rotten_flesh|bone|paper|glass_bottle)$/);junk++;}
 }
 assert.equal(junk,expected);
}
