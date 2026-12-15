import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = name => JSON.parse(readFileSync(new URL('../daily_events_rp/'+name+'.json',import.meta.url),'utf8'));
const geo = read('models/entity/valley_luyuan.geo')['minecraft:geometry'][0];
const guide = read('entity/valley_luyuan.entity')['minecraft:client_entity'].description;
assert.equal(guide.geometry.default,geo.description.identifier);
const bones=new Set(geo.bones.map(b=>b.name));
const clips=read('animations/valley_guide.animation').animations;
const lengths={wave:2.4,kneel:3.6,give:3.2,hurt:4,sit:8,fire:.25};
assert.equal(Object.keys(clips).length,Object.keys(lengths).length);
const sample=(frames,time)=>{
 const points=Object.entries(frames);
 let i=1;
 while(i<points.length-1 && +points[i][0]<time)i++;
 const [a,prev]=points[i-1],[b,next]=points[i];
 return prev.map((v,j)=>v+(next[j]-v)*(time-a)/(b-a));
};
for(const [key,seconds] of Object.entries(lengths)){
 const anim=clips['animation.daily.valley.'+key];
 assert.equal(anim.loop,false);
 assert.equal(anim.animation_length,seconds);
 for(const [name,channels] of Object.entries(anim.bones)){
  assert(bones.has(name),name);
  for(const [channel,frames] of Object.entries(channels)){
   assert(['rotation','position'].includes(channel));
   const t=Object.keys(frames).map(Number);
   assert(t.every((x,i)=>i===0?x===0:x>t[i-1])&&t.at(-1)===seconds,key);
   assert.deepEqual(Object.values(frames)[0],[0,0,0]);
   assert.deepEqual(Object.values(frames).at(-1),[0,0,0]);
   for(let frame=0;frame<=seconds*60;frame++){
    const xyz=sample(frames,frame/60);
    assert(xyz.length===3&&xyz.every(v=>Number.isFinite(v)&&Math.abs(v)<=(channel==='position'?10:160)));
   }
  }
 }
 if(key==='sit'||key==='kneel'){
  for(const leg of ['leftLeg','rightLeg']){
   for(let i=0;i<=60*seconds;i++){
    const t=i/60;
    const angle=sample(anim.bones[leg].rotation,t)[0]*Math.PI/180;
    const foot=12+sample(anim.bones.waist.position,t)[1]-12*Math.cos(angle)-2*Math.abs(Math.sin(angle));
    assert(foot>-.7 && foot<1.15,[key,t,foot]);
   }
  }
 }
}
console.log('Six non-looping guide animations, bind pose, 60Hz interpolation and ground contact passed.');
