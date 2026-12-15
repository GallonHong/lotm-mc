import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getGunById} from '../test_guns_bp/scripts/data/guns.js';
import {bulletFilterFor} from '../test_guns_bp/scripts/feature/utils/raycastUtils.js';
import {isPvpParticipant} from '../test_guns_bp/scripts/feature/utils/pvpRules.js';
const gun=id=>getGunById('test_gun:'+id);
for(const id of ['svd','m82','wa2000','kc17_creation','ak47']){
 const filter=bulletFilterFor(gun(id)).excludeTypes;
 for(const block of ['glass','glass_pane','tinted_glass','black_stained_glass','light_gray_stained_glass_pane'])
  assert.equal(filter.includes('minecraft:'+block),['svd','m82','wa2000'].includes(id));
 assert(!filter.includes('minecraft:stone'));
}
const src=readFileSync(new URL('../test_guns_bp/scripts/main.js',import.meta.url),'utf8');
const body=src.slice(src.indexOf(' leftClickGun(player, gun) {'),src.indexOf("  subscribeAfter(world.afterEvents, 'projectileHitEntity'"));
let swing,held;
const calls=[];
const deps={system:{currentTick:10},ShootManager:{playerShooting:new Map()},getGunById,isPvpParticipant,world:{afterEvents:{}},getHeldGun:()=>({gun:held}),
 subscribeAfter:(_,name,fn)=>{assert.equal(name,'playerSwingStart');swing=fn;return true},
 Heavy:{supports:()=>false},GunVisuals:{supportsInspect:()=>false,melee:()=>false},startWeaponReload:(_,g)=>calls.push(g.id)};
const Controller=Function(...Object.keys(deps),'return class {'+body+'}}')(...Object.values(deps));
new Controller().registerEvents();
const player={hasTag:t=>t==='pvp:participant'};
for(const id of ['javelin','wa2000']){
 held=gun(id);
 const heldItemStack={typeId:held.id};
 calls.length=0;
 for(const swingSource of ['Attack','Mine','None','UseItem']) swing({player,heldItemStack,swingSource});
 swing({player,heldItemStack:{typeId:gun('ak47').id},swingSource:'Attack'});
 swing({player:{hasTag:()=>false},heldItemStack,swingSource:'Attack'});
 assert.deepEqual(calls,[held.id,held.id,held.id,held.id]);
 deps.ShootManager.playerShooting.set(player.id,true);
 swing({player,heldItemStack,swingSource:'Mine'});
 assert.equal(calls.length,4);deps.ShootManager.playerShooting.clear();
}
console.log('PvP swing reload and precision glass filters passed.');

const {pvpBlocksDamage}=await import('../test_guns_bp/scripts/feature/utils/pvpRules.js');
const fighter=team=>{
 const tags=['pvp:active','pvp:participant','pvp:match:42','pvp:team:'+team];
 return {typeId:'minecraft:player',getTags:()=>tags,hasTag:k=>tags.includes(k)};
};
const red=fighter('red');
assert.equal(pvpBlocksDamage(red,fighter('red')),true);
assert.equal(pvpBlocksDamage(red,fighter('blue')),false);
assert.equal(pvpBlocksDamage(red,{typeId:'minecraft:player',hasTag:()=>false}),true);
assert.equal(pvpBlocksDamage(red,{typeId:'minecraft:zombie',matches:q=>q.families.includes('monster')}),false);
const stopOn=src.slice(src.indexOf("subscribeAfter(world.afterEvents, 'itemStopUseOn'"),src.indexOf("subscribeAfter(world.afterEvents, 'entityHurt'"));
let stop=0;
Function("subscribeAfter","world","NightOwl","getGunById","stopTrigger",stopOn)(
 (_,name,fn)=>fn({itemStack:{typeId:'test_gun:ak47'},source:player}),{afterEvents:{}},{drawing:()=>false},getGunById,()=>stop++);
assert.equal(stop,0);
