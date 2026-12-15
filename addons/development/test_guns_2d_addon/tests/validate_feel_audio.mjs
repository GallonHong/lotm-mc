import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GUNS } from '../test_guns_bp/scripts/data/guns.js';
import { playWeaponAudio,finishWeaponAudio } from '../test_guns_bp/scripts/feature/weaponAudio.js';
const read = path=>readFileSync(new URL('../test_guns_rp/'+path,import.meta.url));
const definitions=JSON.parse(read('sounds/sound_definitions.json')).sound_definitions;
const keys=['ak47','scarh','scarh_stripper','p90','ak47_commander','m134'];
const makePlayer=id=>{
 const events=[];
 return {id,events,location:{x:1,y:2,z:3},dimension:{playSound(name,pos,opts){events.push({name,pos,opts});}}};
};
const a=makePlayer('a'), b=makePlayer('b');
for(const g of GUNS){
 const key=g.id.slice('test_gun:'.length);
 if(!keys.includes(key)){
  assert.equal(playWeaponAudio(a,g,1),false,g.id);
  continue;
 }
 const prefix='test_gun.feel_'+(key==='scarh_stripper'?'scarh':key)+'_';
 const eventNames=['start','body','end',...(key==='m134'?['spin']:[])];
 for(const part of eventNames){
  const def=definitions[prefix+part];
  assert(def?.sounds?.length,prefix+part);
  for(const src of def.sounds){
   const path=typeof src==='string'?src:src.name;
   assert.equal(read(path+'.ogg').subarray(0,4).toString(),'OggS');
  }
 }
 a.events.length=b.events.length=0;
 const original=JSON.stringify(g);
 for(let i=0;i<13;i++){
  assert(playWeaponAudio(a,g,10+i*(g.fireRate+1)));
  if(i===1)assert(playWeaponAudio(b,g,10));
 }
 finishWeaponAudio(a);
 finishWeaponAudio(a);
 finishWeaponAudio(b);
 const count=(p,suffix)=>p.events.filter(e=>e.name===prefix+suffix).length;
 assert.equal(count(a,'start'),1);
 assert.equal(count(a,'body'),12);
 assert.equal(count(a,'end'),1);
 assert.equal(count(a,'spin'),key==='m134'?3:0);
 assert.equal(count(b,'start'),1);
 assert.equal(count(b,'end'),0);
 assert.equal(JSON.stringify(g),original);
 assert(playWeaponAudio(b,g,40));
 assert(playWeaponAudio(b,g,41));
 finishWeaponAudio(b.id);
 const size=b.events.length;
 finishWeaponAudio(b);
 assert.equal(b.events.length,size);
 assert.equal(playWeaponAudio({id:'missing',dimension:{playSound(){throw Error()}}},g,1),false);
}
console.log('Sound resources, taps, sustained fire, motor, release, fallback, player isolation and unchanged gun data passed.');
