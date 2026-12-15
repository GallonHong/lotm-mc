import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const res=f=>JSON.parse(read('test_guns_rp/'+f+'.json'));
class Vars {
 setVector3(k,v){this[k]=v;}
 setFloat(k,v){this[k]=v;}
}
const fx=Function('MolangVariableMap',read('test_guns_bp/scripts/feature/dbssFx.js')
 .replace(/^import .*$/gm,'').replaceAll('export ','')+';return pactTrails')(Vars);
const events=[],dim={spawnParticle:(id,p,v)=>events.push({id,p,v})};
const point=(x)=>({x,y:0,z:0});
const count=k=>events.filter(x=>x.id==='test_gun:dbss_'+k).length;
const shot=fx(12);
for(let i=0;i<8;i++)shot(dim,point(1),point(8),'mob',null);
assert.equal(count('red_cross')+count('black_cross'),1);
assert.equal(count('comet'),8);
assert.equal(events[0].v['variable.db_heat'],1);
assert.equal(events[0].v['variable.db_ray'].x,7);
const wall=fx(0);
for(const x of [1,1.1,2,3,4])wall(dim,point(1),point(x),null,{faceNormal:point(-1),effectOrigin:point(x)});
assert.equal(count('cinders'),2);
assert.equal(count('comet'),11);
const rng=Math.random;
try {
 for (const val of [.1,.92]) {
  Math.random=()=>val;
  fx(0)(dim,point(1),point(6),'target',null);
 }
} finally { Math.random=rng; }
assert(count('black_cross') && count('red_cross'));
assert.equal(count('wall'),1); // Point-blank contact suppresses the wall flame.
for(const k of ['breath','sparks','thorns','thorn_glow','feathers','embers','corona','black_cross','red_cross','wall','offering','cinders','comet']){
 const {description,components}=res('particles/dbss_'+k+'.particle').particle_effect;
 assert.equal(description.identifier,'test_gun:dbss_'+k);
 assert.equal(description.basic_render_parameters.material,['black_cross','red_cross','thorns','feathers'].includes(k)?'particles_blend':'particles_add');
 assert(!('minecraft:particle_appearance_lighting' in components));
}
const desc=res('attachables/dbss')['minecraft:attachable'].description;
assert.equal(desc.particle_effects.muzzle_flash,'test_gun:dbss_corona');
const geo=res('models/entity/showcase/dbss.geo')['minecraft:geometry'][0];
const names=new Set(geo.bones.map(b=>b.name));
const clips=res('animations/dbss_actions.animation').animations;
for(const a of Object.values(clips))for(const name in a.bones)assert(names.has(name),name);
const motion=clips[desc.animations.dbss_reliquary].bones;
assert.equal(Object.keys(motion).length,11);
const math={sin:x=>Math.sin(x*Math.PI/180),pow:Math.pow,min:Math.min,mod:(x,y)=>x%y,clamp:(x,l,h)=>Math.min(h,Math.max(l,x))};
const pre=desc.scripts.pre_animation.filter(line=>/^v\.dbss_(beat|ritual|lift|star|open|turn) =/.test(line)).join('');
for(const demon of [0,1,2])for(const level of [0,6,12])for(const fire of [0,1])for(const reload of [0,1]){
 const v={dbss_demon:demon,dbss_level:level,tg3d_owner_age:.45,tg3d_kick:fire,tg3d_aim:0,tg3d_reload_shape:reload,dbss_inspecting:0};
 Function('math','v',pre)(math,v);
 if(fire)assert(v.dbss_lift>=.36 && v.dbss_star>1);
 for(const bone of Object.values(motion))for(const x of Object.values(bone).flat()){
  assert(Number.isFinite(Function('math','v','return '+x)(math,v)));
 }
}
console.log('DBSS: 11 moving parts, 13 FX definitions, seal deduplication and contact caps passed.');
