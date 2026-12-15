import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUNS} from '../test_guns_bp/scripts/data/guns.js';
const read=f=>readFileSync(new URL('../test_guns_bp/scripts/'+f,import.meta.url),'utf8');
let ammo,stock,clock,boost;
const nil=()=>false;
const api={getCurrentAmmo:()=>ammo,setCurrentAmmo:(_,g,n)=>ammo=n,
 countAmmoInInventory:()=>stock,consumeAmmoFromInventory:(_,id,n)=>{const used=Math.min(stock,n);stock-=used;return used},
 isCreativePlayer:nil,hasInfinitePvpReserve:nil,hasValleyReserve:nil,pvpMatch:nil,pvpCanOperate:()=>true,isPvpParticipant:nil,
 valleyLoanSlot:nil,EquipmentSlot:{Chest:1},showAmmoHUD:nil,showAmmoActionBar:nil,showReloadingHUD:nil,
 EpicGunPassives:{clearPlayer:nil},GunVisuals:{reload:(_,g,t)=>clock=t,reset:nil}};
const p={setProperty(key,n){assert.equal(key,'test_gun:guts_fill');this.fill=n;},id:'1',selectedSlotIndex:0,getComponent:()=>({getEquipment:()=>boost?{typeId:'test_gun:armor_wasp_rig'}:null})};
const rm=Function(...Object.keys(api),read('feature/reload.js').replace(/^import .*$/gm,'').replace('export class','class')+';return ReloadManager')(...Object.values(api));
let checked=0;
for(const [id,start,reserve,expected] of [['m79',0,1,46],['rpg',0,1,74],['rpk',0,45,126],['scarh',0,30,66],['scarh',10,5,58],['scarh_stripper',0,20,100],['scarh_stripper',10,5,83],['ump45',0,35,70],['ump45',10,25,72],['m1897',0,6,136],['m1897',5,5,44],['m1897',0,2,72],['m1014_ward',0,8,98],['m1014_ward',3,2,38],
 ['deagle',0,6,170],['deagle',2,4,84],['shotgun',0,8,170],['shotgun',3,3,84],
 ['m1014',0,8,78],['m1014',4,2,58],['scrap_single',0,1,56],['echo_single',0,1,60]]){
 for(boost of [false,true]){
 const g=GUNS.find(g=>g.id==='test_gun:'+id);
 ammo=start;stock=reserve;clock=0;p.fill=undefined;rm.startReload(p,g);
 if(id==='m1897')assert.equal(p.fill,Math.min(g.maxAmmo-start,reserve));
 assert.equal(clock,Math.round(expected*(boost ? .8:1)),id);
 for(let i=1;i<clock;i++)rm.tick(p,g);
 assert.equal(ammo,start);
 rm.tick(p,g);assert.equal(ammo,Math.min(g.maxAmmo,start+reserve));assert(!rm.isReloading(p));checked++;
 }
}
assert.equal(checked,44);
console.log(checked+' normal/boosted reload cases passed, including partial reserves and exact completion ticks.');
