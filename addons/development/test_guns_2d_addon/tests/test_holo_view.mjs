import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUNS,getGunById} from '../test_guns_bp/scripts/data/guns.js';
import {ordinaryMuzzleOffset} from '../test_guns_bp/scripts/feature/utils/ordinaryMuzzle.js';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const rp=f=>JSON.parse(read('../test_guns_rp/'+f));
const v=Function('system','GUNS',read('../test_guns_bp/scripts/feature/gunVisuals.js').replace(/^import .*$/gm,'').replaceAll('export ','')+';return GunVisuals')({currentTick:2},GUNS);
const gun=getGunById('test_gun:m4a1_holo'),props={},p={id:'p',selectedSlotIndex:1,setProperty:(k,x)=>props[k]=x};
const action=()=>props['test_gun:visual_action'];
assert(v.supportsInspect(gun.id));
v.inspect(p,gun,30);assert(v.isInspecting(p));assert.equal(action()%64,8);
assert.equal((action()>>6)&7,5);assert.equal((action()>>9)&255,27);
v.fire(p,gun);assert(!v.isInspecting(p));assert.equal((action()>>6)&7,1);
const client=rp('entity/player.entity.json')['minecraft:client_entity'].description;
assert(client.scripts.animate.length<256);
const driver=rp('animation_controllers/holo_view.json').animation_controllers[client.animations.holo_drive];
assert(driver.states.default.animations.some(row=>row.holo_inspect));
const geo=part=>rp('models/entity/tg3d_native/holo_'+part+'.weapon.geo.json')['minecraft:geometry'][0].bones;
const shell=geo('eotech').find(b=>b.name==='gun').cubes;
const [lower,upper,...sides]=shell.slice(8);
for(const bar of [lower,upper])assert(Math.abs(bar.origin[0]+bar.size[0]/2+8.01)<.001);
assert.equal(upper.origin[1],10.91);
assert(Math.abs(lower.origin[1]+lower.size[1]-9.59)<.001);
assert.equal(sides.filter(c=>c.size[1]>1).length,2);
for(const c of shell.slice(8)){
 const [x,y]=c.origin,[w,h]=c.size;
 assert(x+w<=-8.76||x>=-7.26||y+h<=9.60||y>=10.90,'blocked center of holo window');
}
assert(!shell.some(c=>c.rotation?.[0]===-22.5));
const endpoint=geo('m4a1').find(b=>b.name==='g36c').locators.g36cmuzzle;
const ads=ordinaryMuzzleOffset(gun.id,1);
assert(Math.abs(ads.reach-(24.52-endpoint[2])*.9375/16)<.001);
assert(Math.abs(ads.vertical-(15.005+2.155+endpoint[1]-27.41)*.9375/16)<.001);
assert.equal(ads.lateral,0);
for(const phase of [0,.25,.5,.75,1])assert(ordinaryMuzzleOffset(gun.id,phase).reach>1.6);
console.log('Holo visual action, cancellation, view driver and ADS locator OK.');

const src=read('../test_guns_bp/scripts/feature/utils/shootUtils.js');
const origin={x:1,y:2,z:3}, barrel={x:1,y:1.85,z:4.87};
let start,end,ray,blocked=false;
const player={isSneaking:true,getHeadLocation:()=>origin,getViewDirection:()=>({x:0,y:0,z:1}),
 dimension:{getBlockFromRay:(pos,dir)=>{ray=dir;},getEntitiesFromRay:()=>[]}};
const api={pvpCanAttack:()=>true,FireMode:{SHOTGUN:99},SkillManager:{isOverdriveActive:()=>false},
 getMuzzle:()=>({location:barrel}),bulletFilterFor:()=>({}),clipSegment:()=>({blocked,location:{x:1,y:1.9,z:5}}),
 legendaryTrails:new Map(),EpicGunPassives:{beginShot(){},endShot(){}},LegendaryGunSkills:{supports:()=>false},
 RecoilManager:{beginShot(){},getShotDirection:()=>({x:.01,y:0,z:1})},
 drawBulletTracer:(d,a,b)=>{start=a;end=b;}};
const fire=Function(...Object.keys(api),src.slice(src.indexOf('function processBulletRay')).replaceAll('export ','')+';return fireBullet')(...Object.values(api));
fire(player,gun);assert.equal(ray.x,0);assert.equal(start.y,2);assert.equal(end.y,2);
blocked=true;fire(player,gun);assert.equal(end.z,5);assert.equal(start,barrel);
blocked=false;player.isSneaking=false;fire(player,gun);assert.equal(ray.x,.01);assert.equal(start,barrel);
player.isSneaking=true;fire(player,getGunById('test_gun:arx'));assert.equal(ray.x,.01);
