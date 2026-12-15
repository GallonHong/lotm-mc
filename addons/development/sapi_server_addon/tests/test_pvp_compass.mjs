import {SURVIVAL_MELEE} from '../sapi_server_bp/scripts/data/survivalMelee.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG,marker} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import {PVP_GUN_IDS} from '../sapi_server_bp/scripts/modules/pvp/guns.generated.js';
import {RADIO} from '../sapi_server_bp/scripts/modules/pvp/radio.js';
import {VANILLA_DAILY_SELL_CAP} from '../sapi_server_bp/scripts/data/merchantConfig.js';
assert.equal(VANILLA_DAILY_SELL_CAP,8000);
const read=f=>readFileSync(new URL('../sapi_server_bp/scripts/modules/'+f+'.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
class ItemStack{
 constructor(typeId,amount=1){Object.assign(this,{typeId,amount,lore:[]});}
 setLore(a){this.lore=a;}
 getLore(){return this.lore;}
 clone(){return Object.assign(new ItemStack(),structuredClone(this));}
}
function bag(size){
 const a=Array(size).fill(undefined);
 return {a,size,getItem:i=>a[i]?.clone(),setItem:(i,item)=>a[i]=item?.clone()};
}
const store=()=>{const data=new Map();return {getDynamicProperty:k=>data.get(k),setDynamicProperty:(k,v)=>data.set(k,v)}};
const boxes=[bag(27),bag(27)],inv=bag(36),eq={getEquipment(){},setEquipment(){}};
const world={...store(),getDimension:()=>({getBlock:pos=>({typeId:'minecraft:chest',getComponent:()=>({container:boxes[+(pos.x!==PVP_CONFIG.vault.x)]})})})};
const player={...store(),id:'p',selectedSlotIndex:7,getComponent:key=>key.endsWith('inventory')?{container:inv}:eq};
const timberItem=Function('ItemStack','TIMBER','marker',read('pvp/cover').match(/function timberItem[\s\S]+?\n\}/)[0]+';return timberItem;')(ItemStack,'sapi:pvp_timber',marker);
const api={SURVIVAL_MELEE,timberItem,world,ItemStack,EquipmentSlot:{},PVP_CONFIG,PVP_GUN_IDS,marker,RADIO};
const vault=Function(...Object.keys(api),read('pvp/vault')+';return {reserveVault,storeOriginals,issueMatchEquipment,restoreOriginals,releaseVault}')(...Object.values(api));
for(const type of ['test_gun:ak47','minecraft:shield','minecraft:stone',null,...Object.keys(SURVIVAL_MELEE)]){
 inv.a.fill(undefined);
 inv.setItem(8,new ItemStack('sapi:menu_compass'));
 if(type)inv.setItem(7,new ItemStack(type));
 if(type==='minecraft:shield')inv.setItem(0,new ItemStack('test_gun:ak47'));
 const tx={matchId:'m',slot:vault.reserveVault(player),selectedSlot:7};
 const before=inv.a.map(i=>i?.clone());
 vault.storeOriginals(player,tx);
 assert(vault.issueMatchEquipment(player,tx));assert(!vault.issueMatchEquipment(player,tx));
 const pin=inv.getItem(7);assert.equal(pin.typeId,'sapi:menu_compass');assert.equal(pin.lockMode,'slot');
 assert(pin.keepOnDeath&&pin.getLore().includes(marker('m')));assert.equal(inv.getItem(8).typeId,RADIO);
 assert(inv.a.some(item=>item?.typeId==='test_gun:ak47'));
 assert(inv.a.some(item=>item?.typeId==='sapi:pvp_timber'&&item.getLore().includes(marker('m'))));
 if(SURVIVAL_MELEE[type])assert(inv.a.some(item=>item?.typeId===type&&item.getLore().includes(marker('m'))));
 if(type==='minecraft:shield')assert(inv.a.some(item=>item?.typeId===type));
 vault.restoreOriginals(player,tx);
 assert.deepEqual(inv.a,before);assert.equal(player.selectedSlotIndex,7);
 tx.phase='RESTORED';vault.releaseVault(player,tx);
}
console.log('Slot 8 pin, displaced equipment, fallback, radio and original restoration passed.');
