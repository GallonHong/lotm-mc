import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MEDICAL_TYPES, matchItem} from '../apocalypse_life_bp/scripts/pvp/PvpLifePolicy.js';
const source=readFileSync(new URL('../apocalypse_life_bp/scripts/pvp/PvpLifeManager.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replace('export class','class');
class ItemStack{
 constructor(typeId,amount){this.typeId=typeId;this.amount=amount;}
 setLore(v){this.lore=v;}
 getLore(){return this.lore??[];}
}
let saved,reads=0;
const inventory=Array(36).fill(null);
const box={size:36,getItem(i){reads++;return inventory[i];},setItem(i,item){inventory[i]=item;}};
const tags=new Set(['pvp:active','pvp:participant']);
const p={id:'p1',hasTag:t=>tags.has(t),getComponent:()=>({container:box})};
const env={MEDICAL_TYPES,matchItem,ItemStack,lifeState:()=>structuredClone(saved),saveLifeState:(_,s)=>saved=structuredClone(s),
 participant:q=>q.hasTag('pvp:participant'),matchId:()=>'match',canPlayerAct:q=>q.hasTag('pvp:active')&&!q.hasTag('pvp:dead'),
 DroneClass:{getActiveDrone:()=>null}};
const Life=Function(...Object.keys(env),source+';return PvpLifeManager;')(...Object.values(env));
const start=()=>{saved={matchId:'match',disabled:true,status:'prepared'};Life.start(p,'match');};
inventory[0]=new ItemStack('some:equipment',1);
inventory[8]=new ItemStack('sapi:pvp_radio',1);
start();
assert.equal(reads,36);
assert.deepEqual(inventory.slice(0,4).map(i=>i.typeId),['some:equipment',...MEDICAL_TYPES,'minecraft:bread']);
assert.equal(inventory[8].typeId,'sapi:pvp_radio');
const bread=inventory[3];assert.equal(bread.amount,16);assert.equal(bread.lockMode,'inventory');
assert.ok(bread.keepOnDeath&&matchItem(bread,'match')&&!matchItem(bread,'other'));
inventory[3]=null;
Life.start(p,'match');Life.supply(p);assert.equal(reads,36);
saved.pendingMedicine[MEDICAL_TYPES[0]]=1;Life.supply(p);assert.equal(inventory[1].amount,3);
assert.equal(inventory[3],null);
inventory.fill(new ItemStack('some:gear',1));start();
assert.equal(saved.pendingBread,true);
inventory.fill(null,17,20);tags.add('pvp:dead');Life.supply(p);assert.equal(inventory[19],null);
tags.delete('pvp:dead');Life.supply(p);assert.equal(inventory[19].amount,16);assert.equal(saved.pendingBread,false);
assert.ok(inventory.slice(0,17).every(item=>item.typeId==='some:gear'));
const write=box.setItem;
for(const committed of [false,true]){
 inventory.fill(null);
 box.setItem=(slot,item)=>{
  if(item.typeId!=='minecraft:bread')return write(slot,item);
  if(committed)write(slot,item);
  throw Error('simulated bread write failure');
 };
 start();
 assert.equal(saved.pendingBread,!committed);
 box.setItem=write;
 Life.supply(p);
 assert.equal(saved.pendingBread,false);
 assert.deepEqual(inventory.filter(i=>i?.typeId==='minecraft:bread').map(i=>i.amount),[16]);
}
console.log('PvP food: single grant, one inventory pass, no overwrite or duplication, failed writes reconciled');
