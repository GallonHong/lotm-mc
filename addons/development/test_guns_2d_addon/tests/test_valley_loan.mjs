import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getGunById } from '../test_guns_bp/scripts/data/guns.js';
import * as pvp from '../test_guns_bp/scripts/feature/utils/pvpRules.js';

const noop = () => {};
const env = { ...pvp, getGunById, EquipmentSlot:{Mainhand:'main',Chest:'chest'},
 EpicGunPassives:{clearPlayer:noop}, GunVisuals:{reset:noop,reload:noop},
 showReloadingHUD:noop,showAmmoHUD:noop,showAmmoActionBar:noop };
for (const file of ['utils/inventoryUtils','utils/gunUtils','reload']) {
 const src=readFileSync(new URL('../test_guns_bp/scripts/feature/'+file+'.js',import.meta.url),'utf8');
 const names=Array.from(src.matchAll(/^export (?:class|function) (\w+)/gm),m=>m[1]);
 Object.assign(env,Function(...Object.keys(env),src.replace(/^import .*$/gm,'').replaceAll('export ','')+
  ';return {'+names.join(',')+'};')(...Object.values(env)));
}
const {getHeldGun,getCurrentAmmo,setCurrentAmmo,getGunDynamicKey,ReloadManager:R}=env;
const marker='§8曙光谷试用·撤离回收',tag='daily_valley_loan';
const props=()=>{
 const data=new Map();
 return {getDynamicProperty:k=>data.get(k),setDynamicProperty:(k,v)=>data.set(k,v)};
};
const loan=gun=>({...props(),typeId:gun.id,getLore:()=>['other',marker],lockMode:'slot',keepOnDeath:true});
let held,ammo,scans=0;
const bag={size:1,getItem(){scans++;return ammo;},setItem(i,v){ammo=v;}};
const gear={getEquipmentSlot:()=>held,getEquipment:s=>s==='main'?held:undefined};
const tags=new Set();
const player={...props(),id:'newcomer',isValid:true,selectedSlotIndex:1,
 hasTag:t=>tags.has(t),getTags:()=>[...tags],getGameMode:()=> 'Survival',
 getComponent:k=>k==='minecraft:equippable'?gear:{container:bag}};
for (const id of ['ak74u','vector','kc17_creation','malorian_3516']) {
 const gun=getGunById('test_gun:'+id);
 const inventoryItem={typeId:gun.id,lockMode:'none',getLore:()=>[]};
 const key=getGunDynamicKey(gun.id);
 player.setDynamicProperty(key,2);
 tags.clear();tags.add(tag);
 held=loan(gun);const copy=held;
 scans=0;ammo={typeId:gun.ammoTypeId,amount:5};
 assert.equal(getHeldGun(player).gun,gun);
 assert.equal(getCurrentAmmo(player,gun),gun.maxAmmo);
 setCurrentAmmo(player,gun,0);
 assert.equal(getCurrentAmmo(player,gun),0);
 assert(R.startReload(player,gun));
 for(let i=0;i<100;i++)R.tick(player,gun);
 assert.equal(getCurrentAmmo(player,gun),gun.maxAmmo);
 assert.equal(player.getDynamicProperty(key),2);
 assert.equal(scans,0);
 assert.equal(ammo.amount,5);
 setCurrentAmmo(player,gun,1);
 assert(R.startReload(player,gun));
 held=inventoryItem;
 R.completeReload(player,gun);
 assert.equal(getCurrentAmmo(player,gun),2);
 assert.equal(ammo.amount,5);
 assert(R.startReload(player,gun));
 held=copy;R.tick(player,gun);
 assert(!R.isReloading(player));
 assert.equal(getCurrentAmmo(player,gun),1);
 assert(R.startReload(player,gun));
 player.selectedSlotIndex++;R.tick(player,gun);
 assert(!R.isReloading(player));
 assert(R.startReload(player,gun));
 tags.delete(tag);R.completeReload(player,gun);
 assert(!getHeldGun(player));
 assert.equal(getCurrentAmmo(player,gun),0);
 assert.equal(setCurrentAmmo(player,gun,3),undefined);
 assert(!R.startReload(player,gun));
 assert.equal(player.getDynamicProperty(key),2);
 tags.add(tag);
 assert.equal(getCurrentAmmo(player,gun),1);
 for(const bad of [{lockMode:'none'}, {keepOnDeath:false}]) {
  held={...copy,...bad};assert(!getHeldGun(player));assert(!R.startReload(player,gun));
 }
 held=copy;
 for(const t of ['pvp:participant','pvp:match:101','pvp:active','pvp:guns_ready'])tags.add(t);
 assert(!R.startReload(player,gun));
 assert.equal(getCurrentAmmo(player,gun),0);
 held={...inventoryItem,lockMode:'slot',getLore:()=>['PVP_MATCH:101']};
 setCurrentAmmo(player,gun,3);
 assert.equal(getCurrentAmmo(player,gun),3);
 assert.equal(player.getDynamicProperty(key),2);
 tags.clear();tags.add(tag);
 held=inventoryItem;
 assert(R.startReload(player,gun));
 R.completeReload(player,gun);
 assert.equal(getCurrentAmmo(player,gun),7);
 assert.equal(ammo,undefined);
 tags.clear();tags.add('daily_in_dungeon');
 assert(!R.startReload(player,gun));
 tags.add('daily_valley_reserve');scans=0;
 assert(R.startReload(player,gun));R.completeReload(player,gun);
 assert.equal(getCurrentAmmo(player,gun),gun.maxAmmo);assert.equal(scans,0);
 setCurrentAmmo(player,gun,7);
 assert(R.startReload(player,gun));tags.delete('daily_in_dungeon');R.completeReload(player,gun);
 assert.equal(getCurrentAmmo(player,gun),7);assert(!R.startReload(player,gun));
 tags.clear();tags.add(tag);
 held=copy;assert.equal(getCurrentAmmo(player,gun),1);
 held=loan(gun);assert.equal(getCurrentAmmo(player,gun),gun.maxAmmo);
}
console.log('Valley: 4 loans. Magazine, no inventory reads, interruption, stale, PvP and same-id isolation passed.');
