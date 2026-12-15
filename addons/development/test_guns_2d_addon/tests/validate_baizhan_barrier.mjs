import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {deployBarrier,intercept,updateBarrier,pruneBarriers,barrierText} from '../test_guns_bp/scripts/feature/baizhanBarrier.js';
const read=f=>JSON.parse(readFileSync(new URL('../test_guns_rp/'+f,import.meta.url),'utf8'));
const player={id:'p',location:{x:0,z:0},isSneaking:true,dimension:{playSound(){}},getRotation:()=>({y:0})};
const mount=()=>({readyAt:20,entity:{setProperty(_,p){this.phase=p;}}});
const state={player,mount:mount()};
const hit=(tick,damage,x=0,z=1,cause='entityAttack')=>{
 const ev={hurtEntity:player,damage,damageSource:{cause,damagingEntity:{id:'enemy',location:{x,z}}}};
 intercept(state,ev,tick);
 return ev.cancel?0:ev.damage;
};
deployBarrier(state,0);
assert.equal(hit(19,2),2);
assert.equal(hit(20,2,0,-1),2);
assert.equal(hit(20,2,1,0),2);
assert.equal(hit(20,2,0,1,'fall'),2);
assert.equal(hit(20,320),310);
assert.equal(hit(20,2.5),0);
assert.equal(hit(20,7.5),0);
assert.equal(hit(20,100,0,1,'override'),100); // the script path already settled this hit
assert.equal(hit(20,20,0,1,'projectile'),10);
updateBarrier(state,21);assert.equal(state.mount.entity.phase,3);
state.mount=mount();deployBarrier(state,22);
assert.equal(state.mount.bank.charge,570);
for(let i=0;i<56;i++)assert.equal(hit(22,300),290);
assert.equal(hit(22,6),0);
assert.equal(hit(22,300),296);
updateBarrier(state,23);assert.equal(state.mount.entity.phase,0);
assert.equal(hit(321,40),40);
for(let i=0;i<45;i++)assert.equal(hit(322,450),440);
updateBarrier(state,330);assert.equal(state.mount.entity.phase,2);
updateBarrier(state,442);assert.equal(state.mount.bank.charge,190);
updateBarrier(state,700);assert.match(barrierText(state,700),/600\/600/);
pruneBarriers(1300);
const geos=['baizhan_tp','fort_base','fort_flux','fort_twin'].flatMap(name=>read('models/entity/ea/ea_'+name+'.geo.json')['minecraft:geometry']);
const animations={...read('animations/baizhan.animation.json').animations,...read('animations/ea_baizhan.animation.json').animations};
const rc={...read('render_controllers/baizhan.render_controllers.json').render_controllers,...read('render_controllers/ea.render_controllers.json').render_controllers};
for(const file of ['attachables/baizhan.json','entity/baizhan_mount.entity.json']){
 const data=read(file),d=(data['minecraft:attachable']??data['minecraft:client_entity']).description;
 const models=Object.values(d.geometry).map(id=>geos.find(g=>g.description.identifier===id));
 const bones=new Set(models.flatMap(g=>g.bones.map(b=>b.name)));
 for(const g of models)for(const b of g.bones)if(b.parent)assert(g.bones.some(k=>k.name===b.parent));
 for(const id of d.render_controllers)assert(rc[typeof id==='string'?id:Object.keys(id)[0]]);
 for(const id of Object.values(d.animations)){
  for(const n of Object.keys(animations[id].bones))assert(bones.has(n),n);
 }
 for(const t of Object.values(d.textures))readFileSync(new URL('../test_guns_rp/'+t+'.png',import.meta.url));
}
// First-person station tracks the render camera. Remote observers still use synced aim.
const mounted=animations['animation.baizhan.mount_aim'].bones;
assert.match(mounted.mount_root.rotation[1],/v.fort_local .*q.camera_rotation\(1\)-q.body_y_rotation : 0/);
assert.match(mounted.weapon.rotation[0],/v.fort_pitch/);
const pre=read('entity/baizhan_mount.entity.json')['minecraft:client_entity'].description.scripts.pre_animation;
assert(pre.some(x=>x.includes("v.fort_local ? q.camera_rotation(0) : q.property('test_gun:aim_pitch')")));
assert.deepEqual(mounted.mg_wrapper.position,[0,'-5.25*v.fort_local','-6.5*v.fort_local']);
assert(rc['controller.render.baizhan.mount'].part_visibility.some(x=>x.mount_tripod==='!v.fort_local'));
console.log('Baizhan shield direction, partial damage, recharge, remount, reboot, animations and assets passed.');


const station=geos.find(geo=>geo.description.identifier==='geometry.tg3d.ea_fort_twin');
const parent=station.bones.find(b=>b.locators?.muzzle);
assert.equal(parent.name,'ea8_root');
assert.equal(parent.parent,'ea8_fire_mode_fix');
assert.equal(station.bones.find(b=>b.name===parent.parent).parent,'mg_wrapper');
assert.deepEqual(parent.locators.muzzle,[0,18,-24.5]);
