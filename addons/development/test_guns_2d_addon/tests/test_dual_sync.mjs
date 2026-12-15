import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUNS} from '../test_guns_bp/scripts/data/guns.js';
const read=k=>readFileSync(new URL('../'+k,import.meta.url),'utf8');
const source=k=>read('test_guns_bp/scripts/feature/'+k+'.js').replace(/^import .*$/gm,'').replaceAll('export ','');
const gun=GUNS.find(g=>g.dualAuto);
assert.equal(gun.fireRate+1,2);assert.equal(gun.maxAmmo,30);assert.equal(gun.stats.damage,12.5);
const visuals=Function('GUNS','system',source('gunVisuals')+';return GunVisuals')(GUNS,{currentTick:0});
const estimate=Function('MUZZLES','ordinaryMuzzleOffset',source('utils/muzzleUtils')+';return estimateMuzzle')({},()=>undefined);
let packet;
const p={id:'p',setProperty:(_,v)=>packet=v,getViewDirection:()=>({x:0,y:0,z:1}),getHeadLocation:()=>({x:0,y:0,z:0})};
const gates=Object.assign({},...JSON.parse(read('test_guns_rp/animation_controllers/ea.animation_controllers.json')).animation_controllers['controller.animation.tg3d.ea'].states.active.animations);
const gate=(name,v)=>Function('v','math','return '+gates[name])(v,{mod:(a,b)=>a%b});
for(let i=1;i<=260;i++){
 const serial=visuals.fire(p,gun);
 assert.equal(serial,Math.floor(packet/131072));
 const v={ea_slot:7,ea_action:1,tg3d_shot:serial};
 const right=gate('ea7_shoot_right_1',v);
 assert.equal(right,!gate('ea7_shoot_left_1',v));assert.equal(right,!!(i%2));
 const loc=estimate(p,{...gun,dualSide:serial%2===0?-1:1});
 assert.equal(loc.x<0,right);assert(loc.y<0&&loc.z>0);
}
for(const t of [0,.84,.85,1,5,11.99]){
 const v={ea_slot:9,ea_action:3,tg3d_elapsed:t};
 assert.equal(gate('ea9_full_draw',v),t>=.85);
 assert.equal(gate('ea9_pull_in',v),t<.85);
 v.ea_action=1;assert(!gate('ea9_full_draw',v));
}
console.log('Dual animation serial wrap and camera sides, draw/hold/release gates passed.');

const clock={currentTick:0};
const mv=Function('GUNS','system',source('gunVisuals')+';return GunVisuals')(GUNS,clock);
for (const [i,id] of ['salvage_cleaver','breach_hammer','pulse_spear','tactical_axe','katana','kukri_machete','tactical_shovel','combat_knife','chainsaw'].entries()){
 const item=JSON.parse(read('test_guns_bp/items/'+id+'.json'))['minecraft:item'].components;
 assert(item['minecraft:damage']===0 && item['minecraft:use_modifiers']);
 const key='test_gun:'+id;
 clock.currentTick+=40;p.isSneaking=false;
 assert(mv.melee(p,key));mv.meleeStrike(p,key,0,false,12);const first=packet;
 assert.equal(packet%64,i<6?i+45:i+48);assert.equal((packet>>6)&7,1);
 mv.melee(p,key);assert.equal(first,packet);
 clock.currentTick+=8;p.isSneaking=true;mv.meleeStrike(p,key,0,true,14);
 assert.equal((packet>>6)&7,4);
}
console.log('Nine melee item definitions, swing deduplication and heavy packets passed.');
