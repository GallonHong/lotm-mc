import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const source=read('test_guns_bp/scripts/feature/artilleryEngine.js').replace(/^import .*$/gm,'').replace('export class','class');
class Vars { setFloat(k,v){this[k]=v;} }
const Engine=new Function('MolangVariableMap','GunVisuals','pvpMatch','pvpCanAttack','world',source+';return ArtilleryEngine;')(Vars,{starWind(){}},p=>p.match,p=>p.isValid,{getEntity(){}});
let tick=0,live=0;
const damage=[],spatial=[],local=[],levels=[];
const explode=Engine.explodeShell;
Engine.explodeShell=function(shell){damage.push(shell.damage);explode.call(this,shell);};
const effects=[],hits=[],sounds=new Set();
const dim={id:'overworld',getBlockFromRay:()=>({block:{location:{y:20}}}),
 spawnParticle:(id,pos,v)=>effects.push({id,pos,v,tick}),
 playSound:id=>{sounds.add(id);spatial.push(id)},
 spawnEntity(id){if(id==='test_gun:star_clock')live++;return {remove(){live--;}};},
 getEntities(){hits.push(tick);return [];}};
function player(id){
 const wear={damage:0,maxDurability:2100};
 const item={typeId:'test_gun:ak47_commander',getComponent:()=>wear};
 return {id,wear,playSound:(id,opts)=>{local.push(id);levels.push(opts.volume)},isValid:true,location:{x:0,y:21,z:0},dimension:dim,getComponent:()=>({getEquipment:()=>item,setEquipment(){}})};
}
function advance(t){while(tick<t){tick++;Engine.tick();}}
const a=player('a'),b=player('b');
for(const p of [a,a,b])Engine.startBarrage(p,{...p.location,x:50},'test');
assert.equal(a.wear.damage,10);
assert.equal(Engine.cooldowns.get(a.id),600);
advance(32);assert.equal(live,2);
b.match='another';advance(33);assert.equal(live,1);
advance(126);assert.equal(live,0);
assert.equal(hits.length,24);assert.equal(hits[0],38);assert.equal(hits.at(-1),118);
assert.equal(Engine.fallingShells.length+Engine.activeBarrages.length,0);
assert.equal(effects.length,127);
assert.deepEqual(damage,[...Array(23).fill(20),60]);
assert.deepEqual(local,[...Array(23).fill('test_gun.star_hit'),'test_gun.star_final']);
assert.deepEqual(spatial.filter(k=>/star_(hit|final)$/.test(k)),local);
assert.equal(effects.filter(e=>e.id.endsWith(':stellar_burst')).length,24);
assert.equal(sounds.size,6);
for(const id of new Set(effects.map(e=>e.id))){
 const json=JSON.parse(read('test_guns_rp/particles/test_gun_'+id.split(':')[1]+'.particle.json'));
 assert.equal(json.particle_effect.description.identifier,id);
}
for(const e of effects.filter(e=>e.id.endsWith(':stellar_meteor'))){
 assert.ok(Math.abs(e.pos.y+e.v['variable.stellar_dy']-21.1)<.001);
}
assert.deepEqual(levels,[...Array(23).fill(.44),.92]);
const fall=JSON.parse(read('test_guns_rp/sounds/sound_definitions.json')).sound_definitions['test_gun.star_fall'];
assert.ok(fall.sounds.every(x=>x.volume===.65)&&fall.max_distance>=80);
for(const [x,expected] of [[8,0],[21,.22],[30,.44],[50,.44]]){
 levels.length=0;
 explode.call(Engine,{dim,player:a,x,z:0,targetY:21,phase:0,damage:20});
 assert.deepEqual(levels,expected?[expected]:[]);
}
advance(600);assert.equal(Engine.cooldowns.size,0);
console.log('Stellar schedule, effects, cancellation, concurrent casts and cooldown passed.');
