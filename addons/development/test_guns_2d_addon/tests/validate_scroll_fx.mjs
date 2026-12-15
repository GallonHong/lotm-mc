import {bulletFilterFor} from '../test_guns_bp/scripts/feature/utils/raycastUtils.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getGunById } from '../test_guns_bp/scripts/data/guns.js';
const source=name=>readFileSync(new URL('../test_guns_bp/scripts/'+name+'.js',import.meta.url),'utf8');
const body=src=>src.replace(/^import .*$/gm,'').replaceAll('export function ','function ');
const aim=new Function('held','player','return '+source('main').match(/const aimRequested = (.+);/)[1]);
const elements=[];
const hud=new Function('Heavy','LegendaryGunSkills',body(source('feature/ui'))+';return showAmmoHUD')({supports:()=>false,assistDirection:()=>undefined},{supports:()=>true,status:()=>'skill',getRemainingCooldown:()=>0});
for(const key of ['type19_scroll','dualblade_saint','kc17_creation']){
 const gun=getGunById('test_gun:'+key);
 for(const isSneaking of [false,true]) assert.equal(aim({gun},{isSneaking}),isSneaking);
 hud({onScreenDisplay:{setActionBar(t){elements.push(t)}}},gun,12);
 assert(elements.at(-1).startsWith('【弹药栏】'+ '§6'+gun.name));
 assert(elements.at(-1).endsWith('\nskill'));
}
const util=source('feature/utils/shootUtils');
const fx=[],lines=[];
let entity,block;
const dim={getBlockFromRay:()=>block,getEntitiesFromRay:()=>entity?[{entity,distance:5}]:[],
 spawnParticle:(key,pos)=>fx.push({key,pos})};
const ray=new Function('tracerStyle','drawTracerSegment','FireMode','LegendaryGunSkills','clipSegment','bulletFilterFor','resolveBlockRaycastHit','MolangVariableMap',
 body(util.slice(util.indexOf('export function spawnMuzzleFlash'),util.indexOf('export function fireBullet')))+';return processBulletRay;')(
 (...args)=>args,(_,a,b,style)=>lines.push({a,b,style}),{}, {supports:()=>true,directShot(){}},()=>({blocked:false}),bulletFilterFor,x=>x,class {setFloat(){}});
const gun=getGunById('test_gun:type19_scroll');
for(const isSneaking of [false,true]) for(const kind of ['miss','mob','block']){
 fx.length=lines.length=0;
 const origin={x:.1,y:1,z:1.5};
 block=kind==='block'?{surface:{x:0,y:1,z:6},visual:{x:0,y:1,z:5.98},faceNormal:{x:0,y:0,z:-1}}:null;
 entity=kind==='mob'?{id:'enemy',isValid:true}:null;
 ray({dimension:dim,isSneaking,getHeadLocation:()=>({x:0,y:1,z:0})},gun,{x:0,y:0,z:1},{location:origin,blocked:false},80);
 assert.equal(lines.length,1);
 assert.equal(lines[0].a,origin);
 assert.equal(fx[0].key,'test_gun:muzzle_flash_circle');
 assert.equal(fx[1].key,'test_gun:scroll_ink_flash');
 assert.equal(fx[1].pos,origin);
 assert.equal(fx.length,kind==='miss'?2:3);
 if(kind!=='miss')assert.equal(fx[2].key,'test_gun:legendary_scroll_impact');
 if(kind==='block')assert(fx[2].pos.z<6);
}
console.log('Hip/ADS, ammo routing, shared tracer, flash and impact checks passed.');
