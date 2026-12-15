import {bulletFilterFor} from '../test_guns_bp/scripts/feature/utils/raycastUtils.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getGunById } from '../test_guns_bp/scripts/data/guns.js';
import {resolveBlockRaycastHit} from '../test_guns_bp/scripts/feature/utils/raycastUtils.js';
const raw=readFileSync(new URL('../test_guns_bp/scripts/feature/utils/shootUtils.js',import.meta.url),'utf8');
const util=raw.slice(raw.indexOf('export function spawnMuzzleFlash'),raw.indexOf('export function fireBullet')).replaceAll('export function ','function ');
const effects=[];
let contact;
const dim={getBlockFromRay:()=>contact,getEntitiesFromRay:()=>[],spawnParticle:(key,pos)=>effects.push({key,pos})};
const ray=new Function('tracerStyle','drawTracerSegment','FireMode','LegendaryGunSkills','clipSegment','bulletFilterFor','resolveBlockRaycastHit','MolangVariableMap','SkillManager',util+';return processBulletRay;')(
 (...args)=>args,()=>{},{},{supports:()=>false,assistDirection:()=>undefined},()=>({blocked:false}),bulletFilterFor,resolveBlockRaycastHit,class {setFloat(){}},{isOverdriveActive:()=>false});
let count=0;
for(const id of ['ak47','scarh','deagle','p90','m134','vector','ak47_commander','dualblade_saint','kc17_creation','type19_scroll']){
 const gun=getGunById('test_gun:'+id);assert(gun,id);
 for(const [face,k,d] of [['North','z',1],['South','z',-1],['West','x',1],['East','x',-1],['Up','y',-1],['Down','y',1]]){
  for(const seam of [0,1]){
   const dir={x:0,y:0,z:0,[k]:d};
   const location={x:2018,y:2,z:1323};location[k]+=d*4;
   const head={x:2018.5,y:2.5,z:1323.5};
   contact={block:{location},face,faceLocation:{x:.5,y:.5,z:.5,[k]:seam}};
   effects.length=0;
   ray({dimension:dim,getHeadLocation:()=>head},gun,dir,{location:head,blocked:false},80);
   const particles=effects.filter(x=>/impact|bullet_hit/.test(x.key));
   assert(particles.length,id);
   for(const {pos} of particles){
    const expected=location[k]+(d===1?0:1);
    assert((expected-pos[k])*d>.1 && (expected-pos[k])*d<.2,id+' '+face);
   }
   count++;
  }
 }
}
console.log(count+' wall FX cases: standard, heavy, prism and legendary routes.');
