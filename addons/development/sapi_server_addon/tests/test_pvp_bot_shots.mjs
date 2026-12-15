import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {botLoadout} from '../sapi_server_bp/scripts/modules/pvp/botLoadouts.js';
import {getGunById} from '../sapi_server_bp/scripts/vendor/baizhan_damage/data/guns.js';
import {getGunById as gameGun} from '../../test_guns_2d_addon/test_guns_bp/scripts/data/guns.js';
import * as spread from '../sapi_server_bp/scripts/vendor/baizhan_damage/feature/utils/spreadUtils.js';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replaceAll('\r\n','\n');
assert.equal(read('../sapi_server_bp/scripts/vendor/baizhan_damage/feature/utils/spreadUtils.js'),
 read('../../test_guns_2d_addon/test_guns_bp/scripts/feature/utils/spreadUtils.js'));
const guns=new Set();
for(let i=0;i<100;i++)for(let j=0;j<4;j++)guns.add(botLoadout('red',j,i,i%5).gun);
assert.equal(guns.size,12);
for(const id of guns)if(id!=='test_gun:ump45')assert.equal(getGunById(id).recoil,gameGun(id).recoil);

const code=read('../sapi_server_bp/scripts/modules/pvp/botShots.js').replace(/^import .*$/gm,'').replaceAll('export function','function');
let radius=0;
const env={obscured:()=>false,isCover:()=>false,getGunById,...spread,sampleSpreadDirection:(v,p)=>spread.sampleSpreadDirection(v,p,false,()=>radius),
 MolangVariableMap:class{setVector3(k,v){this[k]=v;}setFloat(k,v){this[k]=v;}setColorRGB(){}}};
const {visible,shoot,sprintKit}=Function(...Object.keys(env),code+'\nreturn {visible,shoot,sprintKit};')(...Object.values(env));
assert(guns.has(sprintKit.id));assert.equal(sprintKit.recoil,gameGun(sprintKit.id).recoil);assert.equal(sprintKit.sprintFire,gameGun(sprintKit.id).sprintFire);
let block,intersections=[],ray,tracer,fire=0,sounds=0;
const commands=[];
const d={id:'overworld',getBlockFromRay:(a,v,o)=>block?.(a,v,o),
 getEntitiesFromRay(a,v,o){ray={a,v,o};return intersections;},
 spawnParticle(name,center,vars){tracer={name,center,n:vars['variable.half_length']*2,v:vars['variable.tracer_dir']};},
 playSound(){sounds++;}};
const entity=(id,z)=>({id,location:{x:6144,y:232,z},dimension:d,getComponent:()=>({}),hasTag:t=>t==='pvp:active'});
const e={...entity('bot',6144),triggerEvent(name){assert.equal(name,'apoc:bot_fire');fire++;},
 getHeadLocation(){return {...this.location,y:233.6};},runCommand:c=>commands.push(c)};
const enemy=entity('enemy',6164),ally=entity('ally',6147),other=entity('other',6153);
const b={e,team:'red',kit:{gun:'test_gun:scarh',range:38,sound:'shot'}};
const actors=[b,{e:enemy,team:'blue'},{e:ally,team:'red'},{e:other,team:'blue'}];
const hit=(entity,distance)=>({entity,distance});
const wall=(a,v)=>({block:{location:{x:6144,y:233,z:6149}},faceLocation:{x:0,y:a.y+5*v.y/v.z-233,z:0}});
assert.ok(visible(e,enemy));
block=a=>a.y<233.5?wall(a,{y:0,z:1}):undefined;
assert.equal(visible(e,enemy),false,'low cover blocks the shoulder even with clear head vision');
block=wall;intersections=[hit(enemy,19.7)];
shoot(b,actors,enemy,1);
assert.equal(commands.length,0);
assert.ok(Math.abs(ray.o.maxDistance*ray.v.z-5)<1e-6);
assert.equal(tracer.n,ray.o.maxDistance);
block=undefined;
intersections=[hit(enemy,19.7),hit(ally,2.7),hit(e,0),hit(other,8.7)];
assert.equal(shoot(b,actors,enemy,5),ally);
assert.equal(commands.length,0);assert.equal(tracer.n,2.7);
const mob=entity('mob',6145);
intersections.push(hit(mob,0.7));assert.equal(shoot(b,actors,enemy,9),mob);assert.equal(commands.length,0);
intersections=[hit(enemy,19.7),hit(other,8.7)];
assert.equal(shoot(b,actors,enemy,13),other);
assert.equal(tracer.n,8.7);
const command=commands.pop().split(' ');
assert.deepEqual(command.slice(0,3),['scriptevent','tg:bot_hit','other']);
for(const [i,k] of ['x','y','z'].entries()){
 assert.equal(Number(command[3+i]),ray.a[k]+ray.v[k]*8.7);
 assert.equal(tracer.v[k],ray.v[k]);assert.equal(tracer.center[k],ray.a[k]+ray.v[k]*4.35);
}
intersections=[];radius=1;
shoot(b,actors,enemy,30);const hip=Math.abs(ray.v.x);
assert.equal(b.spray.count,1);assert.equal(tracer.n,38);
shoot(b,actors,enemy,34);assert.ok(Math.abs(ray.v.x)>hip);
b.crouching=true;shoot(b,actors,enemy,50);assert.ok(Math.abs(ray.v.x)<hip*.56);
assert.equal(commands.length,0);assert.equal(fire,7);assert.equal(sounds,7);
block=()=>{throw Error('unavailable');};
assert.equal(visible(e,enemy),false);shoot(b,actors,enemy,60);
assert.equal(fire,7);assert.equal(commands.length,0);
block=undefined;radius=0;
enemy.location.z=6189;intersections=[hit(enemy,44.7)];
shoot(b,actors,enemy,70);assert.equal(commands.length,0);
b.kit.range=48;
assert.equal(shoot(b,actors,enemy,76),enemy);assert.equal(commands.length,1);
block=wall;shoot(b,actors,enemy,82);assert.equal(commands.length,1);
block=undefined;intersections=[hit(enemy,48.1)];
shoot(b,actors,enemy,88);assert.equal(commands.length,1);
console.log('PvP bot rays: actual gun data, spread, posture, occlusion, first contact, effects and hit position passed');

// An unchanged target stays centered at zero random spread. A moving target can evade.
intersections=[];radius=0;
const previous={id:enemy.id,tick:100,x:enemy.location.x-1,y:enemy.location.y+1.1,z:enemy.location.z};
shoot(b,actors,enemy,105,null,previous);const lag=ray.v.x;
shoot(b,actors,enemy,106,null,{...previous,id:'other'});
assert(lag<ray.v.x);
const neutral=ray.v.x;
shoot(b,actors,enemy,140,null,previous);assert.equal(ray.v.x,neutral);
console.log('Visible target lag, target changes and stale sightings OK.');
