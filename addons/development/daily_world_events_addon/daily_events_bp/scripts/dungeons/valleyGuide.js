import { system, EntityDamageCause, MolangVariableMap } from "@minecraft/server";
import { VALLEY_MAP } from "./valleyMap.js";

const CAMERA="daily_valley_camera", FOG="daily_valley_fog";
const locations=new Map(VALLEY_MAP.checkpoints.map(c=>[c.id,c.offset]));
const shift=(p,x,y,z)=>({x:p.x+x,y:p.y+y,z:p.z+z});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function valid(e){try{return !!e && (typeof e.isValid==="function"?e.isValid():!!e.isValid);}catch{return false;}}
function optional(fn){try{return fn();}catch{}}
function remove(e){if(valid(e))optional(()=>e.remove());}
function point(i,key){
 const {x,y,z}=locations.get(key);
 return shift(i.slot.origin,x+.5,y,z+.5);
}
function floorNear(dim,at,dx,dz){
 for(const [x,z] of [[dx,dz],[-dz,dx],[dz,-dx],[-dx,-dz],[1,0],[0,-1],[-1,0],[0,1],[0,0]]){
  const v={x:Math.floor(at.x+x)+.5,y:Math.floor(at.y),z:Math.floor(at.z+z)+.5};
  if(optional(()=>dim.getBlock(v)?.isAir && dim.getBlock(shift(v,0,1,0))?.isAir && dim.getBlock(shift(v,0,-1,0))?.isAir===false))return v;
 }
}
function person(i,p,key,name,center,dx,dz){
 const at=floorNear(p.dimension,center,dx,dz);
 if(!at)return;
 const e=p.dimension.spawnEntity("daily:valley_"+key,at);
 e.addTag(i.tag);e.addTag("daily_dungeon_entity");e.nameTag=name;
 optional(()=>e.teleport(at,{facingLocation:p.location}));
 return e;
}
function equip(e,slot,item="air"){
 optional(()=>e.runCommand("replaceitem entity @s slot."+slot+" 0 "+item+" 1"));
}
function pose(e,key){optional(()=>e.playAnimation("animation.daily.valley."+key));}
function cast(i,p,stage){
 const s=i.guide;
 if(stage.chapter>16 || s.gone){remove(s.actor);s.actor=null;return;}
 if(!valid(s.actor)){
  s.actor=person(i,p,"luyuan","§6陆远 §7· 搜救队",p.location,2,1);

 }
 if(s.actor){
  optional(()=>s.actor.setProperty("daily:acting",!!stage.scene));
  optional(()=>s.actor.setProperty("daily:gift",0));
  equip(s.actor,"weapon.mainhand",stage.scene||stage.campTalk||stage.explore==="street"?"air":"test_gun:qbz95");
 }
}
function extras(i,p,stage){
 const s=i.guide;
 const zone=stage.chapter===2?"convoy":stage.chapter===5?"camp":stage.chapter===8?"school":stage.scene==="extract"?"extract":"";
 const patient=zone==="convoy"||zone==="school";
 if(zone===s.zone && zone!=="camp" && (!patient || valid(s.extras[0])))return;
 if(zone!==s.zone || zone!=="camp"){s.extras.forEach(remove);s.extras=[];s.zone=zone;}
 if(!zone)return;
 const at=point(i,zone);
 const group=zone==="convoy"?[["passenger","后车乘客",0,1]]:zone==="school"?[["father","小满的父亲",0,1]]:zone==="extract"?[["xiaoman","小满",2,1]]:
  [["zhou","老周",3,1],["suhe","苏禾",-3,1],["xiaoman","小满",-2,-2],["aqi","阿七",2,-2]];
 for(const [index,[key,name,x,z]] of group.entries()){
  if(valid(s.extras[index]))continue;
  const e=optional(()=>person(i,p,key,name,at,x,z));
  if(e){
   s.extras[index]=e;
   if(patient){
    e.nameTag="§c✚ "+name+" · 受伤";
    optional(()=>e.teleport(e.location,{facingLocation:shift(e.location,zone==="convoy"?-1:1,0,-1)}));
   }
  }
 }
}
function release(p){
 if(!valid(p))return;
 if(p.hasTag("daily_valley_airlift")){
  for(const sound of ["flyby_engine","flyby_radio","flyby_strafe","flyby_impact"])optional(()=>p.runCommand("stopsound @s test_gun."+sound));
  p.removeTag("daily_valley_airlift");
 }
 if(p.hasTag("daily_valley_echo")){
  optional(()=>p.runCommand("stopsound @s daily.valley_gate_fall"));
  p.removeTag("daily_valley_echo");
 }
 if(p.hasTag(FOG)){
  optional(()=>p.runCommand("fog @s remove valley_story_mist"));
  optional(()=>p.runCommand("stopsound @s daily.valley_siren"));
  p.removeTag(FOG);
 }
 if(!p.hasTag(CAMERA))return;
 optional(()=>p.camera.clear());
 optional(()=>p.runCommand("camera @s clear"));
 optional(()=>p.runCommand("inputpermission set @s movement enabled"));
 p.removeTag(CAMERA);
}
function shot(p,focus,dx,dy,dz,seconds=0){
 const loc=shift(focus,dx,dy,dz);
 const opts={location:loc,facingLocation:focus};
 if(seconds)opts.easeOptions={easeTime:seconds,easeType:"linear"};
 try{p.camera.setCamera("minecraft:free",opts);}
 catch{optional(()=>p.runCommand("camera @s set minecraft:free pos "+loc.x+" "+loc.y+" "+loc.z+" facing "+focus.x+" "+focus.y+" "+focus.z));}
}
function mist(p,at,after,say){
 p.addTag(FOG);
 optional(()=>p.runCommand("fog @s push daily:valley_mist valley_story_mist"));
 after(20,()=>p.playSound("daily.valley_siren",{location:shift(at,-3,1,1),volume:1.55,pitch:.83}));
 after(66,()=>say("§7你：陆远，山里有人拉警报？"));
 after(111,()=>say("§6陆远：不知道。像有什么在模仿。"));
 after(161,()=>say("§6陆远：101市政府三楼半夜也响过。那里的喇叭早拆了。"));
 after(226,()=>say("§6陆远：别应声。等雾散了再走。"));
}
function crowd(i,p,at,after) {
 // Eight inert extras use the existing infected rig. They never enter the combat list.
 const s=i.guide;
 s.crowd=[];
 for(let k=0;k<8;k++)after(65+5*k,()=>{
  const x=(k%4-1.5)*1.05,z=-9-Math.floor(k/4)*1.65;
  const pos=shift(at,x,0,z),actor=p.dimension.spawnEntity("daily:valley_extra",pos);
  actor.addTag(i.tag);actor.addTag("daily_dungeon_entity");
  actor.teleport(pos,{facingLocation:at});
  s.crowd.push({actor,x,z});
 });
 for(let step=1;step<=14;step++)after(1320+step*15,()=>{
  for(const {actor,x,z} of s.crowd)if(valid(actor)){
   const v=shift(at,x,0,z+step*.39);
   optional(()=>actor.teleport(v,{facingLocation:at}));
  }
 });
 after(1552,()=>clearCrowd(s));
}
function clearCrowd(s){remove(s.door);s.door=null;for(const row of s.crowd||[])remove(row.actor);s.crowd=[];}
function clearDrop(s){
 remove(s.flyby);remove(s.cargo);s.flyby=s.cargo=null;
}
function allianceDrop(i,p,center,after,frame){
 const s=i.guide;
 // Match the block placed by placeStageCrate, one block south of the checkpoint.
 const landing=shift(center,0,0,1);
 const spawn=(id,pos)=>{
  const actor=p.dimension.spawnEntity(id,pos);
  optional(()=>actor.addTag(i.tag));
  optional(()=>actor.addTag("daily_dungeon_entity"));
  return actor;
 };
 const planeAt=t=>shift(landing,(t-48)*.75,20+Math.max(0,t-62)*.13,0);
 const boxAt=t=>{
  const u=Math.min(1,Math.max(0,(t-44)/106));
  return shift(landing,-3*(1-u)**3,18*(1-u)**1.22,Math.sin(2*Math.PI*u)*.65*(1-u));
 };
 frame(planeAt(0),16,-10,-16);
 after(2,()=>frame(planeAt(44),11,-9,-17,2.1));
 after(46,()=>frame(boxAt(46),-4,1,-8));
 after(48,()=>frame(boxAt(106),-4,1,-8,2.9));
 after(106,()=>frame(shift(landing,0,3.8,0),-3,-2,-5));
 after(152,()=>frame(shift(landing,0,.65,0),-2,.68,-2.8,1.2));
 // Single short-lived chain, guarded by the cutscene token and camera state.
 function move(t){
  if(t<=96){
   if(t===0)s.flyby=optional(()=>spawn("test_gun:flyby",planeAt(t)));
   if(valid(s.flyby))optional(()=>s.flyby.teleport(planeAt(t),{rotation:{x:t>62?-10:0,y:-90}}));
  }else if(s.flyby){remove(s.flyby);s.flyby=null;}
  if(t===44)s.cargo=optional(()=>spawn("daily:valley_drop",boxAt(t)));
  if(valid(s.cargo))optional(()=>s.cargo.teleport(boxAt(t),{rotation:{x:0,y:0}}));
  if(t===150){
   for(const x of [-.55,.55])optional(()=>p.dimension.spawnParticle("minecraft:basic_smoke_particle",shift(landing,x,.1,0)));
  }else after(1,()=>move(t+1));
 }
 move(0);
}
// Seven animated figures per row, no combat AI or loot. The alley runs east from
// the northern pickup. All offsets are local to the currently occupied instance.
function evacuationRun(i,p,at,after,frame){
 const s=i.guide,dim=p.dimension;
 const spawn=(id,v)=>{
  const actor=dim.spawnEntity(id,v);
  optional(()=>actor.addTag(i.tag));optional(()=>actor.addTag("daily_dungeon_entity"));
  return actor;
 };
 const rowAt=(k,t)=>shift(at,20+k*1.63-.143*t,0,.43*Math.sin(k*3.7+t*.043));
 const jet=t=>shift(at,-13+(t-45)*.5,13+Math.max(0,t-121)*.32,-.7);
 const fx=(id,pos)=>optional(()=>dim.spawnParticle(id,pos));
 function streak(a,b){
  const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,len=Math.hypot(x,y,z);
  const vars=new MolangVariableMap();
  vars.setVector3("variable.tracer_dir",{x:x/len,y:y/len,z:z/len});
  vars.setFloat("variable.half_length",len/2);
  vars.setFloat("variable.half_width",.075);
  vars.setColorRGB("variable.tracer_color",{red:1,green:.56,blue:.16});
  dim.spawnParticle("test_gun:directional_tracer",shift(a,x/2,y/2,z/2),vars);
 }
 // Face the coach until the last row is ready; never show the crowd popping in.
 frame(shift(at,0,1.7,0),3.5,.8,-3.5);
 after(24,()=>frame(shift(at,20,1.45,0),-12,-.89,.4));
 after(27,()=>frame(shift(at,18,1.3,0),-11,-.65,1.25,1.1));
 after(51,()=>frame(jet(51),13,-10,4.75));
 after(53,()=>frame(jet(79),8,-8,5.6,1.25));
 after(80,()=>frame(shift(at,9,1.1,0),-6,2.85,-5.5));
 after(104,()=>frame(shift(at,15,1,0),1,9,7));
 after(106,()=>frame(shift(at,22,1,0),1,8,6,1.35));
 after(139,()=>frame(shift(at,4,2,0),-6,1,-3.6));
 after(155,()=>frame(shift(at,.5,1.3,7),2.7,.6,-4));
 after(167,()=>optional(()=>p.camera.fade({fadeColor:{red:0,green:0,blue:0},fadeTime:{fadeInTime:.35,holdTime:.28,fadeOutTime:.48}})));
 function play(t){
  if(t<=20 && t%2===0){
   const k=t/2,actor=optional(()=>spawn("daily:evac_horde",rowAt(k,t)));
   if(actor)s.crowd.push({actor,k});
  }
  if(t%3===0 || t<=20)for(const row of s.crowd){
   if(!row.actor)continue;
   const k=row.k;
   optional(()=>row.actor.teleport(rowAt(k,t),{rotation:{x:0,y:90+Math.sin(k*11)*5}}));
  }
  if(t===45)s.flyby=optional(()=>spawn("test_gun:flyby",jet(t)));
  if(t>=45 && valid(s.flyby))optional(()=>s.flyby.teleport(jet(t),{rotation:{x:t>121?-24:0,y:-90}}));
  if(t>=82 && t<=136 && t%2===0){
   const k=Math.min(10,Math.floor((t-82)/5)),row=rowAt(k,t);
   const hit=shift(row,(t%3)*.3,.18,((t*7)%13-6)*.45);
   optional(()=>streak(shift(jet(t),1,-1,0),hit));
   fx("test_gun:air_splash",hit);
   if(t%4===0){
    fx("test_gun:air_plume",hit);
    fx("daily:gate_dust",shift(row,0,.5,0));
   }
   if(t%10===4)fx("daily:gate_fire",hit);
   for(const entry of s.crowd)if(entry.actor && t>=86+entry.k*5){
    remove(entry.actor);entry.actor=null;
   }
  }
  if(t===138)clearCrowd(s);
  if(t<154)after(1,()=>play(t+1));
  else clearDrop(s);
 }
 play(0);
}
function scene(i,p,stage){
 const s=i.guide,e=s.actor,token=s.token;
 const data=i.stageData||{};
 data.cut=0;
 const cue=stage.cueTick, end=stage.sourceTicks;
 let cursor=0;
 const frame=(target,x,y,z,seconds=0)=>{
  data.cut++;
  shot(p,target,x,y,z,Math.max(0,cue(cursor+seconds*20)-cue(cursor))/20);
 };
 const after=(delay,fn)=>{
  const when=cursor+delay;
  system.runTimeout(()=>{
   if(i.guide?.token!==token || !valid(p) || p.dimension.id!==i.slot.dimension || !p.hasTag(CAMERA))return;
   cursor=when;
   optional(fn);
  },Math.max(1,cue(when)-cue(cursor)));
 };
 p.addTag(CAMERA);
 optional(()=>p.runCommand("inputpermission set @s movement disabled"));
 const key=stage.scene, center=point(i,key==="mist"?"cabin":key==="evacRun"?"extract":key);
 if(valid(e)){
  const at=floorNear(p.dimension,center,key==="gate"?0:2,key==="gate"?-2:0);
  if(at)optional(()=>e.teleport(at,{facingLocation:shift(at,0,0,key==="gate"?2:-2)}));
 }
 const focus=shift(valid(e)?e.location:center,0,1.42,0);
 const yaw=key==="gate"?1:-1;
 const view=(x,y,z,time=0)=>frame(focus,x,y,z*yaw,time);
 const fade=(r,g,b,hold=.5)=>optional(()=>p.camera.fade({fadeColor:{red:r,green:g,blue:b},fadeTime:{fadeInTime:.4,holdTime:hold,fadeOutTime:1}}));
 after(end,()=>release(p));
 const title=subtitle=>{
  data.hideDevUntil=system.currentTick+50;
  p.onScreenDisplay.setTitle("§l§f明日世界§r",{subtitle,fadeInDuration:8,stayDuration:30,fadeOutDuration:10});
 };
 if(key==="crash")optional(()=>title("§6曙光谷 · 第一次撤离"));
 if(key==="extract")after(end-80,()=>title("§7曙光谷 · 谨记归途"));
 if(key==="evacRun"){
  optional(()=>p.addTag("daily_valley_airlift"));
  evacuationRun(i,p,center,after,frame);return;
 }
 if(key==="wreck"){allianceDrop(i,p,center,after,frame);return;}
 if(key==="mist"){
  frame(shift(center,-3,1.5,0),3,.3,1);
  after(24,()=>pose(e,"listen"));
  after(97,()=>view(.8,.11,2.5,1.4));
  mist(p,center,after,line=>{data.dialogue=line;i.devAt=0;});
  after(68,()=>frame(shift(center,-4,1.55,0),2,.25,-1));
  after(148,()=>view(-.65,.16,1.53));
  after(210,()=>frame(shift(center,-4,1.55,0),3,.05,.32,1));return;
 }
 if(key==="gate"){
  crowd(i,p,center,after);
  if(valid(e))optional(()=>{e.nameTag="";});
  // Keep every cut on the same guarded clock as the shutter and the gift.
  const insert=(t,x,y,z,dx,dy,dz,ease=0)=>after(t,()=>frame(shift(center,x,y,z),dx,dy,dz,ease));
  const reverse=t=>after(t,()=>{
   const face=shift(p.location,0,1.46,0);
   frame(face,-.74,.09,-2.15);
  });
  // Cut from the warning light to the approaching feet, then back to his arm.
  insert(78,-4,1.94,-2,1.35,.08,.8);
  insert(184,.5,.48,-9,1.48,-.18,2.1);
  insert(227,0,1.44,-9,-1.62,.25,3.4);
  reverse(349);
  insert(451,.34,1.04,-2,.74,.14,1.1);
  insert(503,.3,1.18,-2,.54,.1,.98,1.7);
  insert(646,0,1.4,-2,-2.3,.22,-1.85);
  reverse(741);
  // A sound bridge recalls the promise in the cabin. Do not force-load its sector.
  after(784,()=>fade(.48,.28,.12,.08));
  after(795,()=>{
   const hearth=shift(i.slot.origin,30.5,1.7,40.5);
   const seat=shift(i.slot.origin,34.5,1.5,48.5);
   const open=optional(()=>p.dimension.getBlock(shift(hearth,-1,1.05,2.05))?.isAir &&
    p.dimension.getBlock(shift(seat,.8,.9,-2.5))?.isAir &&
    p.dimension.getBlock(hearth)?.typeId==="minecraft:glowstone");
   if(open)frame(hearth,-1,1.05,2.05);
   else view(-.45,.12,1.18);
   after(46,()=>{
    if(open && optional(()=>p.dimension.getBlock(shift(seat,.8,.9,-2.5))?.isAir))frame(seat,.8,.9,-2.5);
    else frame(shift(center,0,1.4,5),1.75,.2,-3);
   });
  });
  after(884,()=>view(.3,.04,1.08));
  insert(1035,-.26,1.14,-1.44,-.5,.15,1.12);
  reverse(1080);
  insert(1170,0,1.46,-2,-1.4,.12,2.62);
  insert(1213,0,1.4,-8,1.8,.6,3.6);
  // Stay outside the descending shutter for the final reaction.
  insert(1368,-.35,.82,-7,1.12,-.36,2.24);
  insert(1410,-3.32,1.77,-2,1.14,.06,1.28);
  insert(1470,-2.9,1.54,-2,-.55,.04,1.55);
  insert(1473,-2.9,1.54,-2,-.46,.03,1.26,2.1);
  const safe=floorNear(p.dimension,center,0,5);
  if(safe)optional(()=>p.teleport(safe,{facingLocation:focus}));
  after(1320,()=>{
   const gate=p.dimension.spawnEntity("daily:valley_shutter",shift(center,0,0,1));
   s.door=gate;gate.addTag(i.tag);gate.addTag("daily_dungeon_entity");
   gate.teleport(gate.location,{rotation:{x:0,y:0}});
   p.playSound("random.anvil_land",{volume:.42,pitch:.54});
  });
  after(1430,()=>p.playSound("random.door_close",{pitch:.65}));
  view(1.5,1.2,4);
  after(10,()=>view(.4,.25,2,5));
  after(128,()=>{frame(shift(center,0,1,-7),1,2,5,1);p.playSound("mob.zombie.say",{pitch:.64});});
  after(270,()=>{view(.65,.2,2.4,1);pose(e,"kneel");});
  after(415,()=>{view(-.8,.05,1.7,1);pose(e,"hurt");});
  after(560,()=>view(-.1,.05,1.4,5));
  after(730,()=>view(1,.15,2.25,3));
  after(917,()=>view(.4,.02,1.55,3));
  after(1015,()=>pose(e,"give"));
  after(1029,()=>e.setProperty("daily:gift",1));
  after(1062,()=>e.setProperty("daily:gift",2));
  after(1070,()=>p.playSound("random.pop",{pitch:.7}));
  after(1075,()=>view(-.58,.17,2.25,4));
  after(1110,()=>{pose(e,"farewell");view(0,.3,4.2,5);});
  after(1620,()=>{data.hideDevUntil=system.currentTick+stage.durationTicks-cue(1620);});
  // The red switch is at (105,3,91) in the gate structure.
  const panel=shift(center,-4,1.94,-2);
  after(1255,()=>{frame(panel,2.2,.15,1.8);});
  for(let j=1;j<=10;j++)after(1256+j*5,()=>{
   if(valid(e))e.teleport(shift(center,-.29*j,0,-2),{facingLocation:shift(panel,0,-1.94,0)});
  });
  after(1307,()=>{pose(e,"override");p.playSound("random.click",{pitch:.65});});
  after(1321,()=>frame(shift(center,-2.45,1.5,-2),1,.36,5.8));
  after(1442,()=>p.playSound("random.click",{pitch:.48}));
  for(let n=0;n<8;n++)after(1350+n*26,()=>{
   const at=shift(center,(n%3)-1,0,-5-n%2);
   p.playSound("mob.zombie.say",{location:at,pitch:.65+.06*n});
   optional(()=>p.dimension.spawnParticle("minecraft:basic_smoke_particle",shift(at,0,1,0)));
  });
  const fx=(id,x,y,z)=>optional(()=>p.dimension.spawnParticle("daily:gate_"+id,shift(center,x,y,z)));
  after(1522,()=>frame(shift(center,-1.6,1.35,-3.1),2.75,.83,2.7));
  after(1540,()=>{
   optional(()=>p.addTag("daily_valley_echo"));
   optional(()=>p.playSound("daily.valley_gate_fall",{volume:.95}));
   fx("glare",-2.55,1.65,-4.4);fx("fire",-2.7,1.3,-4.1);
   fx("cinder",-3,1.3,-3.4);
  });
  for(const [t,x,z] of [[1543,.2,-4.2],[1547,2.75,-5.4],[1550,-1.5,-2.7]]){
   after(t,()=>{fx("glare",x,1.55,z);fx("fire",x,1.1,z);fx("cinder",x,1.45,z);});
   after(t+7,()=>fx("soot",x,1.1,z));
  }
  after(1547,()=>optional(()=>p.camera.fade({fadeColor:{red:1,green:.83,blue:.55},
   fadeTime:{fadeInTime:.2,holdTime:.13,fadeOutTime:.48}})));
  after(1553,()=>frame(shift(center,0,1.5,0),.4,.02,4.2));
  for(const x of [-2,0,2])after(1557,()=>fx("dust",x,3.1,2));
  after(1565,()=>frame(shift(center,0,1,0),.52,.15,4.5,.8));
  after(1640,()=>p.removeTag("daily_valley_echo"));
  after(1552,()=>{s.gone=true;remove(e);s.actor=null;});
  after(1588,()=>fade(0,0,0,2.5));
  after(1650,()=>p.onScreenDisplay.setTitle("§7陆远",{subtitle:"§8已失去生命信号",fadeInDuration:7,stayDuration:42,fadeOutDuration:12}));
  return;
 }
 if(key==="crash"){
  frame(shift(center,0,1,0),-4,2,2);
  after(180,()=>{fade(0,0,0,.45);p.playSound("random.anvil_land",{volume:.45,pitch:.7});});
  after(198,()=>view(.2,-1,1.6));
  after(222,()=>pose(e,"kneel"));after(305,()=>view(.4,.1,2.2,3));
 }else if(key==="extract" || key==="boss"){
  frame(shift(center,0,1,0),-2,1,3);
  after(12,()=>frame(shift(center,0,1,0),-4,4,6,7));
  if(key==="extract"){
   after(95,()=>{const kid=s.extras[0];if(valid(kid)){pose(kid,"wave");frame(shift(kid.location,0,1.1,0),-1.3,.1,-1,1.6);}});
   after(215,()=>frame(shift(center,0,1.5,0),3,3,5,6));
   after(end-25,()=>fade(0,0,0,.35));
  }
 }else{
  view(.4,.2,2.4);
  after(16,()=>view(-.6,.1,1.8,Math.min(7,end/35)));
  if(key==="cabin"){
   after(24,()=>{pose(e,"sit");view(-1.4,-.48,2.25,2);});
   after(185,()=>{view(.75,.08,1.7,3);pose(e,"speak");});
   after(296,()=>{pose(e,"hurt");view(-.85,-.22,1.35,1.6);});
   after(435,()=>{pose(e,"speak");view(.15,.12,1.65,4);});
   after(555,()=>frame(shift(center,-4,1.35,0),4,0,1,2));
  }
  if(key==="market"){
   after(28,()=>pose(e,"speak"));
   after(Math.round(end*.58),()=>frame(shift(center,0,1.05,0),-3,1,-2,2));
  }
  if(["clinic","tower"].includes(key))after(95,()=>{view(-.6,.2,1.55,1.7);pose(e,"radio");});
  if(key==="convoy"||key==="school"){
   const patient=s.extras[0];
   if(valid(patient))frame(shift(patient.location,0,.96,0),key==="convoy"?-2:2,.35,-2);
   after(15,()=>pose(e,"kneel"));
   if(key==="school")after(40,()=>{const father=s.extras[0];if(valid(father)){pose(father,"wave");frame(shift(father.location,0,1.25,0),.8,.18,-2.35,1.2);}});
   after(143,()=>{view(-1,.24,2.4,2);pose(e,"speak");});
  }
  if(key==="tower"||key==="camp")after(15,()=>pose(e,"wave"));
 // Main cuts follow the speaker. An occasional reverse angle holds on the listener.
 const portrait=(actor,side=1,close=1.8)=>{
  if(!valid(actor))return;
  const look=shift(actor.location,0,actor.typeId==="daily:valley_xiaoman"?1.07:1.53,0);
  const a=p.location,dx=a.x-look.x,dz=a.z-look.z,len=Math.hypot(dx,dz)||1;
  frame(look,(dx*close-dz*.55*side)/len,.09,(dz*close+dx*.55*side)/len);
 };
 const reaction=(at,side=1)=>after(at,()=>view(.82*side,.06,1.65));
 const wide=(at,x,z)=>after(at,()=>frame(shift(center,0,1.1,0),x,1.15,z));
 if(key==="workshop"){
  equip(e,"weapon.mainhand","test_gun:qbz95");
  after(35,()=>frame(shift(e.location,0,1.18,0),-.92,.13,-1.04));
  reaction(89,-1);
  // Flashback only when the bridge is actually loaded. Never force-load a distant sector.
  after(134,()=>{
   const bridge=shift(i.slot.origin,37.5,2.25,78.5);
   fade(.58,.45,.28,.1);
   after(12,()=>{
    if(optional(()=>p.dimension.getBlock(bridge)?.isAir))frame(bridge,-5,1.45,-2.6);
    else frame(shift(center,-5,1.1,0),4,.12,-1.5);
   });
  });
  after(194,()=>{
   const wreck=shift(i.slot.origin,35,2.2,16);
   if(optional(()=>p.dimension.getBlock(wreck)?.isAir))frame(shift(wreck,2,0,3),-1,.45,-2.25);
   else view(-1.4,.12,2.6);
  });
  after(239,()=>frame(shift(e.location,0,1.26,0),.85,.23,-1.32));
  reaction(292);after(335,()=>view(-.2,.12,1.28,2));
  after(393,()=>{equip(e,"weapon.mainhand");pose(e,"listen");p.playSound("random.door_close",{volume:.62,pitch:.57});});
  after(406,()=>view(-.85,.14,2.2));
  // Harmless stand-ins occupy the same lane as the following encounter.
  for(const [k,x,z] of [[0,-7,0],[1,-6,1],[2,-6,-1],[3,6,0]])after(416+k*5,()=>{
   const pos=shift(center,x,0,z),actor=p.dimension.spawnEntity("daily:valley_extra",pos);
   s.crowd.push({actor});actor.addTag(i.tag);actor.addTag("daily_dungeon_entity");
   actor.teleport(pos,{facingLocation:center});pose(actor,"rise");
  });
  after(432,()=>{frame(shift(center,-6.4,.74,0),2.7,-.27,.55);p.playSound("mob.zombie.say",{pitch:.72});});
  after(456,()=>frame(shift(center,-6,1.23,0),3.4,.29,-1.45,1.4));
  after(478,()=>frame(shift(center,6,1.1,0),-2.8,.15,1));
  after(499,()=>{equip(e,"weapon.mainhand","test_gun:qbz95");view(.65,.05,2.6);});
 }
 if(key==="clinic"){wide(72,-2,-3);reaction(158,-1);after(217,()=>view(.25,.05,1.6,2));}
 if(key==="tower"){wide(59,3,-3);reaction(164);wide(215,-3,2);reaction(288,-1);}
 if(key==="garage"){
  if(valid(i.bike)){
   const bike=shift(i.bike.location,0,.72,0);
   frame(bike,-2.4,.47,-2.2);
   after(12,()=>frame(bike,-.8,.14,-2.05,3));
   after(82,()=>frame(bike,2,.5,-2.3));
   after(164,()=>frame(bike,-1.2,1.3,-3.6,1.6));
  }else wide(16,-2,-2.5);
  reaction(105);
 }
 if(key==="warehouse"){wide(10,3,1);reaction(105);after(202,()=>{pose(e,"radio");view(.54,.05,1.72);});}
 if(key==="patrol"){wide(14,4,-1);reaction(110,-1);}
 if(key==="camp"){
  wide(1,0,-4);
  [0,1,2,-1,3].forEach((idx,n)=>after(n*92+12,()=>{
   const actor=idx<0?e:s.extras[idx];portrait(actor,n%2?-1:1);
   pose(actor,idx===2?"wave":"speak");
  }));
  reaction(68,-1);after(242,()=>frame(shift(e.location,0,1.75,0),.7,.04,-1));
  after(335,()=>portrait(s.extras[2],-1));wide(430,1,4);
 }
 if(key==="school"){after(78,()=>portrait(s.extras[0]));reaction(183);}
 if(key==="convoy"){after(58,()=>portrait(s.extras[0]));reaction(121,-1);}
 if(key==="mist")return;
  if(key==="anomaly")after(130,()=>frame(shift(center,7,1.3,0),-4.6,.25,0,1));
  if(key==="anomaly")after(98,()=>{fade(.62,.55,.22,.18);p.playSound("random.click",{pitch:.5});});
 }
}

// Ordered road centre lines, checked against the baked sectors. No world path search.
const bends={market:[[110,14]],shelter:[[14,43]],garage:[[14,78]]};
function road(i,key){
 const idx=VALLEY_MAP.checkpoints.findIndex(c=>c.id===key);
 if(idx<1)return;
 const nodes=[point(i,VALLEY_MAP.checkpoints[idx-1].id),
  ...(bends[key]||[]).map(([x,z])=>shift(i.slot.origin,x+.5,1,z+.5)),point(i,key)];
 let length=0;
 const segments=[];
 for(let j=1;j<nodes.length;j++){
  const a=nodes[j-1],b=nodes[j],len=distance(a,b);
  segments.push({a,x:(b.x-a.x)/len,z:(b.z-a.z)/len,start:length,len});
  length+=len;
 }
 return {segments,length,key};
}
function atRoad(r,value){
 const v=Math.max(0,Math.min(r.length,value));
 const seg=r.segments.find(q=>q.start+q.len>=v)||r.segments.at(-1);
 return shift(seg.a,seg.x*(v-seg.start),0,seg.z*(v-seg.start));
}
function along(r,v){
 let best=Infinity,t=0;
 for(const s of r.segments){
  const offset=Math.max(0,Math.min(s.len,(v.x-s.a.x)*s.x+(v.z-s.a.z)*s.z));
  const gap=Math.hypot(s.a.x+s.x*offset-v.x,s.a.z+s.z*offset-v.z);
  if(gap<best){best=gap;t=s.start+offset;}
 }
 return {t,gap:best};
}
function walking(s,e,value){
 if(s.walking===value)return;
 s.walking=value;optional(()=>e.setProperty("daily:leading",value));
}
function lead(i,p,stage,e){
 const s=i.guide;
 if(stage.checkpoint==="clinic" && distance(e.location,point(i,"clinic"))<2.3){
  const state=i.stageData;
  const label=state.collected?"我在这儿":stage.search&&!state.accepted?"与我交谈":"搜救队";
  if(state.clinicActor!==e || state.clinicLabel!==label){
   state.clinicActor=e;state.clinicLabel=label;walking(s,e,false);
   e.nameTag="§6陆远 §7· "+label;
   optional(()=>e.teleport(e.location,{facingLocation:p.location}));
  }
  return;
 }
 if(stage.craft){
  if(!s.bench){
   const pos=shift(point(i,"workshop"),-1,0,2);
   e.teleport(pos,{facingLocation:p.location});s.bench=true;
  }
  e.nameTag=i.stageData.crafted?"§e陆远 · 互动交谈":"§6陆远 · 工作台在旁边";
  return;
 }
 const key=stage.checkpoint||stage.route?.[i.stageData.routeIndex||0];
 if(!key)return;
 if(s.road?.key!==key){s.road=road(i,key);s.pause=false;s.waited=false;}
 const r=s.road;if(!r)return;
 const player=along(r,p.location),guide=along(r,e.location);
 const stop=stage.craft||stage.holdTicks||stage.type==="interact"||key==="school"||key==="convoy";
 const finish=r.length-(stop?1.65:.55);
 const corner=r.segments[0].len;
 const waiting=r.segments.length>1 && player.t<corner-1.5;
 const dest=Math.min(finish,player.t+Math.max(0,8-player.gap),waiting?corner:Infinity);
 let t=guide.t;
 const place=(v,face)=>e.teleport(v,{facingLocation:{...face,y:v.y}});
 if(guide.gap>1.6 || (t<player.t-.5 && player.t<finish-1) || distance(e.location,p.location)>17){
  t=Math.min(dest,player.t+2.7);
  place(atRoad(r,t),atRoad(r,t+.65));
 }
 if(t>=dest-.12){
  walking(s,e,false);
  if(!s.pause || s.waited!==waiting){
   s.pause=true;s.waited=waiting;
   place(e.location,p.location);
   if(!stop && distance(e.location,p.location)>3.7)pose(e,"wave");
  }
  return;
 }
 s.pause=false;
 walking(s,e,true);
 const token=s.token,step=stage.type==="route"?1.05:.53;
 function advance(){
  if(!valid(e)||!valid(p)||i.guide?.token!==token||s.road!==r||p.hasTag("apoc:downed")||p.dimension.id!==i.slot.dimension)return;
  const next=Math.min(t+step,dest),v=atRoad(r,next);
  if(distance(v,p.location)>9){walking(s,e,false);return;}
  const face=atRoad(r,next+.45);
  place(v,face);t=next;
  if(t>=dest-.01 && (waiting || dest>=finish-.01)){
   walking(s,e,false);place(v,p.location);s.pause=true;
  }
 }
 advance();
 for(let j=2;j<10 && t+j/2*step<dest+step;j+=2)system.runTimeout(()=>optional(advance),j);
}

// Mirrors the add-on's QBZ-95 (fireRate=1 plus the tick spent consuming cooldown).
const GUIDE_RATE=2;
function engage(i,p,e,s,here){
 const token=s.token,dim=p.dimension;
 const group=dim.getEntities({tags:[i.tag,"daily_dungeon_enemy"],location:here,maxDistance:17,closest:4});
 if(!group.length)return false;
 function fire(){
  if(i.guide?.token!==token||!valid(e)||!valid(p)||p.dimension.id!==i.slot.dimension||
     p.hasTag("apoc:downed")||p.hasTag("apoc:downed_pending")||distance(p.location,e.location)>11)return false;
  const eye=e.getHeadLocation();
  for(const foe of group){
   if(!valid(foe))continue;
   const hp=foe.getComponent("minecraft:health")?.currentValue;
   if(!(hp>0))continue;
   const target=foe.getHeadLocation(),len=distance(eye,target);
   if(len<.1||len>17)continue;
   const dir={x:(target.x-eye.x)/len,y:(target.y-eye.y)/len,z:(target.z-eye.z)/len};
   if(dim.getBlockFromRay(eye,dir,{maxDistance:len,includeLiquidBlocks:false,includePassableBlocks:false}))continue;
   optional(()=>e.setRotation({x:-Math.asin(dir.y)*180/Math.PI,y:Math.atan2(-dir.x,dir.z)*180/Math.PI}));
   pose(e,"fire");
   optional(()=>p.playSound("test_gun.qbz95_shoot",{location:e.location,volume:.28}));
   const hit=foe.applyDamage(2,{cause:EntityDamageCause.entityAttack,damagingEntity:e});
   if(hit){
    i.stageData.assists=(i.stageData.assists||0)+1;
    optional(()=>dim.spawnParticle("minecraft:critical_hit_emitter",target));
   }
   return true;
  }
  return false;
 }
 if(!fire())return false;
 for(let delay=GUIDE_RATE;delay<10;delay+=GUIDE_RATE)system.runTimeout(()=>optional(fire),delay);
 return true;
}
// A pair of overheard lines, a quiet interval, then a different conversation.
// Speakers use the same indices as the camp formation in extras().
const campLines=[
 [0,"§e老周：小满，你又把我的扳手拿走啦？"],
 [2,"§d小满：在你左边口袋里。你刚才还拿它敲锅呢。"],
 [3,"§b阿七：锅里还留着一碗，谁没吃？"],
 [1,"§a苏禾：陆队的。他给人分完饭，自己又走开了。"],
 [1,"§a苏禾：老周，医药箱里那卷新绷带呢？"],
 [0,"§e老周：陆队拿的。他说……给车上的人用。"],
 [2,"§d小满：明早还有人来接我们吗？"],
 [3,"§b阿七：你听老周那边。只要他还在敲，车就能走。"]
];
function rest(i,p,stage,e){
 const s=i.guide,d=i.stageData,now=system.currentTick,camp=stage.campTalk;
 let r=s.rest;
 if(!r || r.actor!==e){
  const center=point(i,camp?"camp":"workshop");
  const at=floorNear(p.dimension,center,camp?0:-1,camp?3:2);
  if(!at)return;
  r=s.rest={actor:e,at,facing:shift(at,camp?0:1,0,1),poseAt:now,beat:0,chatAt:now+180,line:0};
  e.nameTag=camp?"§6陆远 §7· 营地休整":"§6陆远 §7· 检修电台";
  walking(s,e,false);
 }
 if(!r.placed || distance(e.location,r.at)>1){
  e.teleport(r.at,{facingLocation:r.facing});
  r.placed=true;
 }
 if(d.leaving || now<(d.dialogueSession?.openedAt??-300)+240 || now<d.readUntil)return;
 if(now>=r.poseAt){
  const action=camp?["sit","hurt","listen","sit"][r.beat%4]:["radio","kneel","radio","listen"][r.beat%4];
  r.poseAt=now+(camp?(r.beat===0?380:230):190)+(r.beat%3)*20;
  r.beat++;
  optional(()=>pose(e,action));
  if(action==="hurt" && !r.bandageSeen && distance(e.location,p.location)<=6 && !(d.ambientUntil>now)){
   d.ambientLine="§7陆远背过身，把左臂上的旧绷带换了下来。";
   d.ambientUntil=now+75;i.devAt=0;r.bandageSeen=true;
   r.chatAt=Math.max(r.chatAt,now+95);
  }
  if(action==="hurt" || action==="radio" || action==="kneel"){
   d.restCue=action;d.restCueUntil=now+30;
  }
 }
 if(!camp || now<r.chatAt || r.line>=campLines.length)return;
 const [index,line]=campLines[r.line],speaker=s.extras[index];
 if(!valid(speaker) || distance(speaker.location,p.location)>9){
  r.chatAt=now+60;return;
 }
 d.ambientLine=line;d.ambientUntil=now+85;i.devAt=0;
 r.chatAt=now+(++r.line%2?90:430);
 optional(()=>pose(speaker,"speak"));
}
function support(i,p,stage,e){
 const s=i.guide,now=system.currentTick;
 const here=e.location, there=p.location, d=distance(here,there);
 const down=p.hasTag("apoc:downed");
 if(!down)s.rescue=0;
 if(!down && stage.operation){
  walking(s,e,false);
  if(i.stageData.spawned && !i.stageData.secured && now>=(s.next||0)){
   s.next=now+10;engage(i,p,e,s,here);
  }
  return;
 }
 if(!down && (stage.campTalk || stage.explore==="street")){
  rest(i,p,stage,e);return;
 }
 if(!down && i.stageData.fieldUntil>now && !stage.guideTalk){
  const target=i.stageData.fieldTarget;
  if(target && distance(here,target)>.5){
   const length=distance(here,target);
   const next=shift(here,(target.x-here.x)/length*Math.min(1,length),0,(target.z-here.z)/length*Math.min(1,length));
   if(optional(()=>p.dimension.getBlock(next)?.isAir && p.dimension.getBlock(shift(next,0,1,0))?.isAir))
    optional(()=>e.teleport(next,{facingLocation:there}));
   return;
  }
  if(target || d<=2.8){
   walking(s,e,false);
   if(["defend","eliminate"].includes(stage.type))engage(i,p,e,s,here);
   return;
  }
 }else if(!down && ["checkpoint","route","interact"].includes(stage.type)){
  lead(i,p,stage,e);return;
 }
 walking(s,e,false);
 if(!down && d<=11 && ["defend","eliminate","boss"].includes(stage.type)){
  if(now<(s.next||0))return;
  s.next=now+10;
  if(engage(i,p,e,s,here))return;
 }
 if(d>3 || (down && d>2.5)){
  if(d>10 || (s.stuck||0)>=3 || down){
   const pos=floorNear(p.dimension,there,-1,1);
   if(pos)e.teleport(pos,{facingLocation:there});
   s.stuck=0;
  }else{
   const x=(there.x-here.x)/d,z=(there.z-here.z)/d;
   optional(()=>e.applyImpulse({x:x*.36,y:0,z:z*.36}));
   optional(()=>e.setRotation({x:0,y:Math.atan2(-x,z)*180/Math.PI}));
   s.stuck=s.last && distance(here,s.last)<.32?(s.stuck||0)+1:0;
  }
  s.last=here;return;
 }
 s.stuck=0;
 if(down){
  if(!s.rescue){
   s.rescue=now;pose(e,"kneel");
   i.devPause="陆远正在救援你";
  }else if(now-s.rescue>=70){
   s.rescue=0;
   optional(()=>p.runCommand("scriptevent daily:valley_rescue "+i.tag));
  }
  return;
 }

}
export const ValleyGuide={
 recover:release,
 begin(i,stage,p){
  if(!valid(p))return;
  release(p);
  const s=i.guide??={extras:[]};
  clearDrop(s);clearCrowd(s);s.token={};s.rescue=0;s.gone=stage.chapter>16;
  optional(()=>cast(i,p,stage));optional(()=>extras(i,p,stage));
  if(valid(s.actor))s.actor.nameTag="§6陆远 §7· 搜救队";
  s.bench=false;s.road=null;s.rest=null;s.walking=undefined;walking(s,s.actor,false);
  if((stage.campTalk || stage.explore==="street") && valid(s.actor))optional(()=>rest(i,p,stage,s.actor));
  if(stage.rescue && valid(s.extras[0]))s.extras[0].nameTag="§c✚ "+stage.rescue+" §f· 靠近后潜行 4 秒";
  if(stage.scene==="convoy"||stage.scene==="school"){
   const patient=s.extras[0];
   if(valid(patient)){
    const justRescued=optional(()=>patient.getProperty("daily:injured"))!==false;
    optional(()=>patient.setProperty("daily:injured",false));
    patient.nameTag="§a已救援 · "+(stage.scene==="convoy"?"后车乘客":"小满的父亲");
    if(justRescued)pose(patient,"helped_up");
   }
  }
  if(stage.scene){
   try{scene(i,p,stage);}catch(err){release(p);throw err;}
  }
 },
 tick(i,stage,p){
  if(!stage || !valid(p) || stage.chapter>16 || stage.scene)return;
  if(!i.guide)this.begin(i,stage,p);
  const s=i.guide;
  if(stage.chapter===5 && system.currentTick>=(s.campRetry||0)){
   s.campRetry=system.currentTick+60;
   if(s.extras.filter(valid).length<4)extras(i,p,stage);
  }
  if((stage.chapter===2||stage.chapter===8)&&!valid(s.extras[0])&&system.currentTick>=(s.patientRetry||0)){
   if(stage.rescue)i.stageData.holdStart=undefined;
   s.patientRetry=system.currentTick+40;extras(i,p,stage);
   if(stage.rescue && valid(s.extras[0]))s.extras[0].nameTag="§c✚ "+stage.rescue+" §f· 靠近后潜行 4 秒";
  }
  if(!valid(s.actor)){
   s.walking=undefined;
   if(system.currentTick<(s.retry||0))return;
   s.retry=system.currentTick+60;cast(i,p,stage);
  }
  if(valid(s.actor))support(i,p,stage,s.actor);
 },
 stop(i,p){
  const s=i.guide;
  if(s){clearDrop(s);clearCrowd(s);remove(s.actor);s.extras.forEach(remove);delete i.guide;}
  release(p);
 }
};
