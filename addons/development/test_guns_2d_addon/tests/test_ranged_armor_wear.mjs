import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const slots={Head:'head',Chest:'chest',Legs:'legs',Feet:'feet',Offhand:'off'};
function item(typeId,damage=0){
 const durability={damage,maxDurability:1200};
 return {typeId,durability,getComponent:id=>id==='minecraft:durability'?durability:undefined,
  clone:()=>item(typeId,durability.damage),getLore:()=>[],setLore(){}};
}
const source=read('../test_guns_bp/scripts/feature/equipmentWear.js');
assert.equal(source,read('../../sapi_server_addon/sapi_server_bp/scripts/vendor/baizhan_damage/feature/equipmentWear.js'));
let roll=0;
const Wear=Function('EquipmentSlot','Math',source.replace(/^import .*$/gm,'').replace('export class','class')+';return EquipmentWear;')(slots,{...Object.create(Math),floor:Math.floor,max:Math.max,random:()=>roll});
let arena=true,accepted=true;
const gear={head:item('test_gun:armor_mob_mask'),off:item('test_gun:riot_shield')};
const eq={getEquipment:k=>gear[k],setEquipment:(k,i)=>gear[k]=i};
const target={hasTag:k=>arena&&k==='pvp:active',getTags:()=>[],getComponent:()=>eq,applyDamage:()=>accepted};
function sample(n,dmg){
 gear.head.durability.damage=0;
 for(let i=0;i<n;i++){roll=(i+.5)/n;Wear.apply(target,1,{},dmg,undefined,0,true);}
 return gear.head.durability.damage;
}
assert.equal(sample(800,1),10);
assert.equal(sample(100,8),10);
assert.equal(sample(10,800),10);
arena=false;assert.equal(sample(800,1),25);
accepted=false;assert.equal(sample(100,80),0);
accepted=true;roll=.99;
Wear.apply(target,1,{},1,'off',40,true);
assert.equal(gear.off.durability.damage,10);
assert.equal(gear.head.durability.damage,0);
Wear.apply(target,1,{},40);
assert.equal(gear.head.durability.damage,10);
const vault=read('../../sapi_server_addon/sapi_server_bp/scripts/modules/pvp/vault.js');
const issue=vault.slice(vault.indexOf(' for(let i=0;i<4;i++) {',vault.indexOf('export function issueMatchEquipment')),vault.indexOf(' if(isShield(off))'));
assert(issue.includes('durability.damage=0'));
const original=item('test_gun:armor_mob_mask',599);
Function('getSaved','matchCopy','EQUIPMENT','eq','boxes','tx',issue)((_,n)=>n===36?original:undefined,i=>i?.clone(),Object.values(slots),eq,{}, {});
assert.equal(gear.head.durability.damage,0);
assert.equal(original.durability.damage,599);
assert.equal(gear.off.durability.damage,10);
console.log('Ranged wear: match and PvE budgets, pellet scaling, rejected hits, shields, melee and untouched originals passed.');
