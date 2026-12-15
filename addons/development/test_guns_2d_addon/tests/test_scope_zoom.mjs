import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUNS,getGunById} from '../test_guns_bp/scripts/data/guns.js';
const source=readFileSync(new URL('../test_guns_bp/scripts/feature/gunVisuals.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replace('export const GunVisuals','const GunVisuals');
const system={currentTick:0};
const visuals=Function('system','EasingType','GUNS',source+';return GunVisuals')(system,{InOutSine:'smooth'},GUNS);
const calls=[],tags=new Set();
let fail=false;
const p={id:'a',isSneaking:true,addTag:k=>tags.add(k),removeTag:k=>tags.delete(k),hasTag:k=>tags.has(k),
 camera:{setFov(v){if(fail)throw Error('camera busy');calls.push(v)},clear(){assert.fail('must keep camera preset')}}};
function tick(id,on=true){
 system.currentTick++;
 visuals.updateScope(p,getGunById('test_gun:'+id),on);
}
for(const g of GUNS)assert.equal(!!g.scopeZoom,g.type==='sniper',g.id);
tick('ak47');assert.equal(calls.length,0);
for(let i=0;i<200;i++)tick('svd');
assert.equal(calls.length,1);
tick('wa2000');tick('m82');tick('overwatch');
assert.deepEqual(calls.map(x=>x.fov),[38.59,33,30]);
assert(calls.every(x=>x.easeOptions.easeTime===.18));
tick('overwatch',false);assert(!('fov'in calls.at(-1)));
tick('overwatch');tick('ak47');assert.equal(tags.size,0);
tick('overwatch');visuals.resetScope(p,false,true);
const count=calls.length;
tick('overwatch');assert.equal(calls.length,count);
p.isSneaking=false;tick('overwatch',false);p.isSneaking=true;tick('overwatch');
assert.equal(calls.at(-1).fov,30);
assert(calls.every(x=>x.fov===undefined || (x.fov>=30 && x.fov<=110)));
visuals.clearPlayer(p.id);visuals.resetScope(p,true);assert.equal(tags.size,0);
tick('svd');fail=true;tick('none');assert.equal(tags.size,1);
fail=false;system.currentTick+=10;tick('none');assert.equal(tags.size,0);
assert(!('fov'in calls.at(-1)));
console.log('Scope changes, default restore, pause, reconnect and retry passed.');
