import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUNS} from '../test_guns_bp/scripts/data/guns.js';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const props=JSON.parse(read('test_guns_bp/entities/player.json'))['minecraft:entity'].description.properties;
assert(Object.keys(props).length<=32,'Bedrock rejects the whole property table beyond 32');
const values=new Map(Object.entries(props).map(([k,v])=>[k,v.default]));
const player={id:'test',selectedSlotIndex:0,getProperty:k=>values.get(k),setProperty(k,v){
 assert(props[k]?.client_sync,k);
 if(props[k].range)assert(v>=props[k].range[0]&&v<=props[k].range[1],k);
 values.set(k,v);
}};
const source=read('test_guns_bp/scripts/feature/gunVisuals.js').replace(/^import .*$/gm,'').replace('export const GunVisuals','const GunVisuals');
const visuals=Function('GUNS','system',source+';return GunVisuals')(GUNS,{currentTick:10});
for(const file of ['test_guns_rp/entity/player.entity.json','../apocalypse_test_guns_pose_compatibility/entity/player.entity.json','test_guns_rp/render_controllers/night.render_controllers.json']){
 for(const [,key] of read(file).matchAll(/(?:q|query)\.property\('(test_gun:[^']+)'\)/g))assert(props[key]?.client_sync,key);
}
const guns=GUNS.filter(g=>g.cyberRig);
assert.equal(guns.length,4);
for(const g of guns){
 const check=kind=>{
  const packet=values.get('test_gun:visual_action');
  assert.equal(packet%64,g.visualIndex);
  assert.equal(Math.floor(packet/64)%8,kind);
 };
 visuals.fire(player,g);check(1);
 for(const ammo of [0,1]){
  visuals.reload(player,g,40,ammo);check(2);
  assert.equal(values.get('test_gun:scroll_empty'),ammo===0);
  visuals.inspect(player,g,ammo);check(5);
  assert.equal(values.get('test_gun:scroll_empty'),ammo===0);
  visuals.cancelInspect(player);
 }
}
console.log('Player property budget and four Cyber weapon animation packets passed.');
