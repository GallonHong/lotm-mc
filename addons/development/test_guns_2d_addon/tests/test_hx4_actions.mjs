import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {GUNS} from "../test_guns_bp/scripts/data/guns.js";
const read=name=>JSON.parse(readFileSync(new URL("../test_guns_rp/"+name+".json",import.meta.url),"utf8"));
const pd=read("entity/player.entity")["minecraft:client_entity"].description;
const defs=read("sounds/sound_definitions").sound_definitions;
const gates=Object.assign({},...read("animation_controllers/hx.controller").animation_controllers["controller.animation.tg3d.hx"].states.active.animations);
const math={mod:(x,y)=>x%y,max:Math.max,floor:Math.floor};
const evalFrame=Function("v","q","math",pd.scripts.pre_animation.filter(x=>x.startsWith("v.hx_")||x.startsWith("v.hx4_")).join("\n"));
const anim=read("animations/hx_m1897.animation").animations;
const gun=GUNS.find(x=>x.id==="test_gun:m1897");
assert.equal(GUNS.indexOf(gun)+1,4);assert.equal(gun.tier,"uncommon");assert.equal(gun.maxAmmo,6);
for(const [k,c] of Object.entries(anim)){
 if(!k.endsWith(".third"))assert(Object.values(pd.animations).includes(k));
 for(const cue of Object.values(c.sound_effects||{}))assert(defs[pd.sound_effects[cue.effect]]);
}
const tests=Object.entries(gates).filter(([k])=>k.startsWith("hx4_")&&!["hx4_space","hx4_stride"].includes(k))
 .map(([k,expr])=>[k,Function("v","math","return "+expr)]);
for(const empty of [0,1])for(let fill=1;fill<=6;fill++){
 const q={is_item_name_any:(_,__,id)=>id===gun.id,has_property:()=>true,property:k=>k.endsWith("fill")?fill:empty};
 const seq=[];
 for(const kind of [0,1,2,5,0])for(let frame=0;frame<=200;frame++){
  const v={carry_fp:1,tg3d_gun:4,tg3d_kind:kind,tg3d_progress:frame/200};
  evalFrame(v,q,math);const active=tests.filter(([,fn])=>fn(v,math));
  assert.equal(active.length,1);const key=active[0][0];if(seq.at(-1)!==key)seq.push(key);
 }
 assert.equal(seq.filter(x=>x.startsWith("hx4_insert")).length,fill-empty);
 assert.equal(seq.at(-1),"hx4_static_idle");assert(seq.includes("hx4_reload_end"));
}
const old=read("animations/hx_m1887.animation").animations;
const armBones=read("models/entity/hx/hx3_arms.geo")["minecraft:geometry"][0].bones;
assert.equal(armBones.find(b=>b.name==="hx3_lefthand").parent,"hx3_root");
const grip=old["animation.tg3d.hx3.grip"];
const arms=new Set(armBones.map(b=>b.name));
assert(grip.loop);
for(const side of ["left","right"]){
 const hand=grip.bones["hx3_"+side+"hand"];
 assert(hand.position.every(Number.isFinite)&&hand.rotation.every(Number.isFinite));
}
const fpBone=read("models/entity/hx/hx3.geo")["minecraft:geometry"][0].bones.find(b=>b.name==="hx3_m1887");
assert.equal(fpBone.parent,"hx3_root");
for(const stage of ["shoot","bolt"]){
 const clip=old["animation.tg3d.hx3."+stage],bones=clip.bones;
 assert(!Object.keys(bones).some(key=>arms.has(key)),stage+" moves the arm hierarchy");
 const path=Object.values(bones.hx3_m1887.position).map(frame=>frame.post);
 assert(path.every(v=>v[1]===0 && Math.abs(v[2])<.5));
 assert(path.some(v=>v[2]!==0));
 for(const v of [path[0],path.at(-1)])assert.deepEqual(v,[0,0,0]);
}
for(const pack of ["entity/player.entity","../../apocalypse_test_guns_pose_compatibility/entity/player.entity"]){
 const player=read(pack)["minecraft:client_entity"].description;
 const layers=Object.entries(gates).filter(([k])=>k.startsWith("hx3_"))
  .map(([id,expr])=>[id,Function("v","q","return "+expr),old[player.animations[id]]]);
 assert(layers.every(([, ,clip])=>clip));
 for(const action of [0,1,1,0,2,5])for(const empty of [0,1])for(let i=0;i<=200;i++){
  const v={hx_slot:3,hx_act:action,hx_age:2,tg3d_progress:i/200,hx_empty:empty};
  const playing=layers.filter(([,fn])=>fn(v,{is_sprinting:false}));
  for(const side of ["hx3_lefthand","hx3_righthand"]){
   const tracks=playing.filter(([, ,a])=>a.bones[side]);
   assert.equal(tracks.length,1,side+" duplicate or absent pose");
   if(action<2)assert.equal(tracks[0][0],"hx3_grip");
   else assert(tracks[0][0].includes(action===2?"reload":"inspect"));
  }
  if(action===1)assert.equal(playing.filter(([k])=>k==="hx3_shoot"||k==="hx3_bolt").length,1);
 }
}
for(const style of ["reload_empty","reload_tactical"]){
 const clip=old["animation.tg3d.hx3."+style];
 assert(clip.anim_time_update.includes("tg3d_progress"));
 assert(Object.keys(clip.sound_effects).length>0);
}
console.log("M1897 hands, cues, reload stages and M1887 shared two-arm pose in both render packs passed.");
