import { system, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { VALLEY_ID, VALLEY_STAGES } from "./valleyStory.js";

const RADIO="sapi:pvp_radio", LOAN="§8曙光谷 · 搜救频道", TAG="daily_valley_radio";
const orders=["争夺据点","坚守据点","自由行动","前往标记","请求救援","请求支援","跟随我","集合","协助布防","破坏标记"];
const safe=fn=>{try{return fn();}catch{}};
const valid=e=>safe(()=>!!e && (typeof e.isValid==="function"?e.isValid():e.isValid));
const shift=(p,x,y,z)=>({x:p.x+x,y:p.y+y,z:p.z+z});
const center=i=>shift(i.slot.origin,60.5,1,43.5);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Mirror the standalone PvP pack. The school test compares these against live match rules.
const pointRadius=4,captureUnits=12,verticalTolerance=2;
const inside=(a,b)=>Math.abs(a.y-b.y)<=verticalTolerance && distance(a,b)<=pointRadius;
const isLoan=item=>item?.typeId===RADIO && item.getLore().includes(LOAN);
const feedback=(i,text)=>{i.stageData.reply=text;i.stageData.replyUntil=system.currentTick+46;i.devAt=0;};

export function removeSchoolRadio(p){
 if(!p?.hasTag(TAG))return;
 const bag=p.getComponent("minecraft:inventory")?.container;
 if(!bag)return;
 for(let n=0;n<bag.size;n++)if(isLoan(bag.getItem(n)))bag.setItem(n,undefined);
 p.removeTag(TAG);
}
export function issue(i,p){
 const d=i.stageData;
 p.addTag(TAG);
 const bag=p.getComponent("minecraft:inventory")?.container;
 if(!bag)return;
 let free=-1;
 for(let n=0;n<Math.min(9,bag.size);n++){
  const item=bag.getItem(n);
  if(item?.typeId===RADIO){d.slot=n+1;return;}
  if(!item && free<0)free=n;
 }
 if(free<0)return;
 const radio=new ItemStack(RADIO,1);
 radio.setLore([LOAN]);radio.keepOnDeath=true;radio.lockMode="slot";
 bag.setItem(free,radio);d.slot=free+1;
}
function available(i,p,d){
 return i?.templateId===VALLEY_ID && i.state==="active" && i.ownerId===p.id &&
  i.stageData===d && VALLEY_STAGES[i.stageIndex]?.chapter>=8 && !VALLEY_STAGES[i.stageIndex].scene && p.dimension.id===i.slot.dimension &&
  p.hasTag(TAG) && p.hasTag("daily_in_dungeon") && !p.hasTag("pvp:participant") &&
  !p.hasTag("apoc:downed") && !p.hasTag("apoc:downed_pending");
}
function required(s,d){
 if(!s.operation)return -1;
 if(s.operation==="capture")return !d.gathered?7:!d.started?0:-1;
 return !d.started?1:d.secured?6:-1;
}
export async function schoolRadio(i,p){
 const d=i?.stageData,now=system.currentTick;
 if(d?.arrival)return;
 if(!d || !available(i,p,d) || d.menu || now<(d.cooldown||0))return;
 d.menu=true;d.cooldown=now+8;
 try{
  const s=VALLEY_STAGES[i.stageIndex],want=required(s,d);
  const mark=safe(()=>p.getBlockFromViewDirection({maxDistance:36,includePassableBlocks:false})?.block.location);
  const silent=s.chapter>16;
  const body=silent?"搜救频道 · 无信号":!s.operation?"陆远在线 · 指令随当前任务结束":want<0?(s.operation==="capture"?"陆远在线 · 进入 A 点":"陆远和小满父亲在线"):"本次指令 · "+orders[want];
  const form=new ActionFormData().title("战术无线电").body(body);
  orders.forEach((name,k)=>form.button(silent||k>=8?"§8"+name:k===want?"§6▶ "+name:name));
  const r=await form.button("取消").show(p);
  if(r.canceled || !available(i,p,d) || !orders[r.selection])return;
  const k=r.selection,needed=required(s,d);
  if(needed>=0 && k!==needed){feedback(i,"陆远：先选「"+orders[needed]+"」。");return;}
  if(silent){
   safe(()=>p.playSound("random.fizz",{volume:.25,pitch:.52}));
   return feedback(i,"§7……呼叫失败，未收到队友回应。");
  }
  if(k>=8)return feedback(i,"陆远：这条指令在废土争夺战里用。");
  if(!s.operation){
   if(k===4)return feedback(i,"陆远：我在。倒地时我会过来救你。");
   if(k===3){
    const dest=mark&&shift(mark,.5,1,.5);
    if(!dest || distance(dest,p.location)>10 || Math.abs(dest.y-p.location.y)>1 ||
     !p.dimension.getBlock(dest)?.isAir || !p.dimension.getBlock(shift(dest,0,1,0))?.isAir)
     return feedback(i,"请对准附近十格内可站立的地面。");
    d.fieldTarget=dest;
   }else d.fieldTarget=k===1?i.guide?.actor?.location:null;
   d.fieldUntil=k===0 || k===2 ? 0 : system.currentTick+160;
   safe(()=>p.playSound("note.bit",{pitch:1.15,volume:.25}));
   return feedback(i,["陆远：收到，我来带路。","陆远：我先守这儿。","陆远：明白，按原计划走。","陆远：我去看看。","","陆远：来了！","陆远：你走前面。","陆远：这就过来。"][k]);
  }
  const a=center(i);
  if(k===3){
   if(!mark || Math.abs(mark.z+.5-a.z)>2 || mark.y!==i.slot.origin.y ||
      Math.abs(mark.x+.5-a.x)>10)return feedback(i,"请先对准广播室走廊的地面。");
   d.mark=shift(mark,.5,1,.5);
  }
  if(k===4)return feedback(i,"陆远：倒地时我会来救你。");
  if(needed===7)d.gathered=true;
  if(needed===0 || needed===1)d.started=true;
  if(needed===6){d.escort=true;d.escortAt=system.currentTick;}
  d.order=k;
  safe(()=>p.playSound("note.bit",{pitch:1.25,volume:.35}));
  feedback(i,(s.operation==="hold"?"小满父亲：":"陆远：")+["收到，一起进点！","我守广播台！","我看着走廊。","收到，去标记处。","","我来接应你。","跟上了！","收到，来你身边。"][k]);
 }catch{feedback(i,"关闭其他界面后，再用一次对讲机。");}
 finally{d.menu=false;}
}
function step(i,actor,to,look,speed){
 if(!valid(actor))return;
 const a=actor.location,dist=distance(a,to),k=Math.min(1,speed/(dist||1));
 const pos={x:a.x+(to.x-a.x)*k,y:to.y,z:a.z+(to.z-a.z)*k};
 const d=i.stageData;
 if(dist<.1)return;
 const face=dist>.4?shift(to,to.x-a.x,0,to.z-a.z):look;
 // Short interpolated strides stay inside the pre-cleared school corridor.
 const move=t=>{
  if(i.stageData!==d || !d.school || !valid(actor))return;
  safe(()=>actor.teleport({x:a.x+(pos.x-a.x)*t,y:pos.y,z:a.z+(pos.z-a.z)*t},{facingLocation:face}));
 };
 if(dist>30){move(1);return;}
 move(.2);
 for(let j=2;j<=5;j++)system.runTimeout(()=>move(j*.2),(j-1)*2);
}
const armored=new Map();
function alive(e){
 return valid(e) && (safe(()=>e.getComponent("minecraft:health")?.currentValue)??1)>0;
}
export function schoolArmorDeath(dead){
 const run=armored.get(dead.id);
 if(!run)return;
 armored.delete(dead.id);
 const {i,d,p}=run;
 if(i.stageData!==d || !d.school || d.secured || d.destroyed)return;
 d.destroyed=true;
 const at=safe(()=>dead.location)||shift(center(i),17,0,-1);
 feedback(i,"§a帝国装甲车已击毁 · 炮击停止");
 for(const [fx,y] of [["glare",1.4],["fire",1.2],["cinder",1.9],["soot",2.3]])
  safe(()=>p.dimension.spawnParticle("daily:gate_"+fx,shift(at,0,y,0)));
 safe(()=>p.playSound("random.explode",{volume:.83,pitch:.67,location:at}));
}
function assist(i,p,enemies,now){
 const d=i.stageData,f=d.father;
 if(!valid(f) || now<(d.fireAt||0) || d.escort)return;
 d.fireAt=now+20;
 // Share the school's existing enemy list; never search the dimension for targets.
 const eye=safe(()=>f.getHeadLocation());
 if(!eye)return;
 for(let k=0;k<=enemies.length;k++){
  const e=k===enemies.length?d.armor:enemies[k];
  if(!alive(e))continue;
  const to=e===d.armor?shift(e.location,0,1.4,0):safe(()=>e.getHeadLocation());
  if(!to)continue;
  const x=to.x-eye.x,y=to.y-eye.y,z=to.z-eye.z,r=Math.hypot(x,y,z);
  if(r<.1 || r>23)continue;
  const dir={x:x/r,y:y/r,z:z/r};
  try{
   if(p.dimension.getBlockFromRay(eye,dir,{maxDistance:r,includeLiquidBlocks:false,includePassableBlocks:false}))continue;
   f.setRotation({x:-Math.asin(dir.y)*180/Math.PI,y:Math.atan2(-x,z)*180/Math.PI});
   safe(()=>f.playAnimation("animation.daily.valley.fire"));
   safe(()=>p.playSound("test_gun.native_glock_shoot",{location:eye,volume:.26}));
   e.applyDamage(2,{cause:"entityAttack",damagingEntity:f});
   return;
  }catch{}
 }
}
function squad(i,p,s,a){
 const d=i.stageData,g=i.guide;
 const near=shift(a,Math.min(24,Math.max(-9,p.location.x-a.x)),0,Math.max(-1,Math.min(1,p.location.z-a.z)));
 const to=side=>{
  if(d.order===3 && d.mark)return shift(d.mark,side*.65,0,0);
  if(d.escort)return shift(near,side*.8,0,side);
  if(!d.started || [5,6,7].includes(d.order))return shift(near,side,0,side*.75);
  if(d.order===2)return shift(a,side*3,0,-1);
  return shift(a,d.order===0?side*1.6:side*2.2,0,side===1?-1:1.65);
 };
 const look=shift(a,s.operation==="hold"?12:-6,1,0);
 step(i,g?.actor,to(1),look,d.started?2.6:2);
 if(s.operation==="hold"){
  const father=g?.extras?.[0];
  if(valid(father)){
   if(d.father!==father){
    d.father=father;d.mobilized=false;
    safe(()=>father.runCommand("replaceitem entity @s slot.weapon.mainhand 0 test_gun:glock 1"));
    safe(()=>father.setProperty("daily:injured",false));
    father.nameTag="§a小满的父亲 · 等待指令";
    safe(()=>father.playAnimation("animation.daily.valley.helped_up"));
   }
   if(d.started && !d.mobilized){father.nameTag="§a小满的父亲 · 协防";d.mobilized=true;}
   if(d.started)step(i,father,to(-1),look,1.65);
   d.cover=inside(father.location,a)&&d.order===1;
  }else d.cover=false;
 }
}
function vehicle(i,p,key,x,z){
 const a=center(i),d=i.stageData;
 const e=safe(()=>p.dimension.spawnEntity("daily:school_"+key,shift(a,x+8,0,z)));
 if(!e)return;
 d.props.push(e);safe(()=>e.addTag(i.tag));safe(()=>e.addTag("daily_dungeon_entity"));
 if(key==="btr4e"){
  safe(()=>e.addTag("apoc:regional_knockback_immune"));
  safe(()=>e.addTag("apoc:regional_knockback_native"));
  safe(()=>e.addTag("daily:boss_steady"));
  d.armor=e;d.armorId=e.id;armored.set(e.id,{i,p,d});
  safe(()=>e.addTag("apoc_no_rewards"));
  safe(()=>e.addTag("apoc_hostile"));
 }
 function roll(t){
  if(i.stageData!==d || !d.props.includes(e)|| !valid(e))return;
  safe(()=>e.teleport(shift(a,x+8*(1-t/48)**2,0,z),{rotation:{x:0,y:90}}));
  if(t<48)system.runTimeout(()=>roll(t+2),2);
 }
 roll(0);
}
function arrival(i,p,a){
 const d=i.stageData;
 // Film only the street outside the east doors. No input permissions are changed.
 const shot=(x,y,z,focusX,seconds=0)=>{
  if(i.stageData!==d || !d.school || !valid(p) || p.dimension.id!==i.slot.dimension)return;
  const opt={location:shift(a,x,y,z),facingLocation:shift(a,focusX,1.65,0)};
  if(seconds)opt.easeOptions={easeType:"linear",easeTime:seconds};
  safe(()=>{p.addTag("daily_valley_camera");d.arrival=true;p.camera.setCamera("minecraft:free",opt);});
 };
 shot(13,1.1,1.55,24);
 system.runTimeout(()=>shot(10.2,2.45,1.4,17,1.15),3);
 system.runTimeout(()=>shot(5.6,1.42,-.75,16),32);
 system.runTimeout(()=>{if(i.stageData===d)restoreView(d,p);},47);
}
function restoreView(d,p){
 if(!d.arrival||!valid(p))return;
 d.arrival=false;
 safe(()=>p.camera.clear());safe(()=>p.runCommand("camera @s clear"));safe(()=>p.removeTag("daily_valley_camera"));
}
function impact(i,p,n){
 const a=center(i),d=i.stageData;
 const hit=shift(a,[8,6,5][n],.15,[-1.6,1.6,-1][n]);
 const fx=(name,pos)=>safe(()=>p.dimension.spawnParticle("daily:gate_"+name,pos));
 const muzzle=shift(a,14,2.2,-1.1);
 const radius=4.5,flight=10;
 const live=()=>i.stageData===d && d.school && !d.destroyed && !d.secured && alive(d.armor) && i.state==="active" && valid(p) && p.dimension.id===i.slot.dimension;
 fx("glare",muzzle);
 safe(()=>p.playSound("ab_ve.btr4e.cannon",{location:muzzle,volume:.72,pitch:.88+n*.04}));
 // A short moving glint and a fading smoke ribbon, confined to this scene.
 for(let frame=1;frame<flight;frame++)system.runTimeout(()=>{
  if(!live())return;
  const t=frame/flight;
  const pos=shift(muzzle,(hit.x-muzzle.x)*t,(hit.y-muzzle.y)*t+3*t*(1-t),(hit.z-muzzle.z)*t);
  safe(()=>p.dimension.spawnParticle("daily_events:objective_trail",pos));
  if(frame%2===0)safe(()=>p.dimension.spawnParticle("minecraft:basic_smoke_particle",pos));
 },frame);
 system.runTimeout(()=>{
  if(!live())return;
  fx("fire",hit);fx("cinder",hit);fx("dust",shift(hit,0,.5,0));fx("soot",shift(hit,0,1,0));
  for(let k=0;k<16;k++){
   const angle=k*Math.PI/8;
   safe(()=>p.dimension.spawnParticle("minecraft:basic_smoke_particle",shift(hit,radius*Math.cos(angle),.1,radius*Math.sin(angle))));
  }
  safe(()=>p.playSound("random.explode",{location:hit,volume:.67,pitch:.72}));
  if(distance(p.location,hit)<14)safe(()=>p.runCommand("camerashake add @s 0.18 0.34 positional"));
  // Scripted shock only. Never destroy blocks, ignite the school, or down a player.
  if(distance(p.location,hit)<radius && Math.abs(p.location.y-hit.y)<3 && !p.hasTag("apoc:downed") && !p.hasTag("apoc:downed_pending"))
   safe(()=>{const hp=p.getComponent("minecraft:health");if(hp.currentValue>2)hp.setCurrentValue(hp.currentValue-(d.cover ? .25:.5));});
 },flight);
}
function ring(i,p,a){
 const d=i.stageData,now=system.currentTick;
 if(now<(d.ringAt||0))return;
 d.ringAt=now+10;
 for(let n=0;n<16;n++){
  const r=n*Math.PI/8;
  safe(()=>p.dimension.spawnParticle("daily_events:objective_trail",shift(a,pointRadius*Math.cos(r),.22,pointRadius*Math.sin(r))));
 }
 safe(()=>p.dimension.spawnParticle("daily_events:objective_beacon",shift(a,0,2.8,0)));
}
export function clearSchool(i,p){
 const d=i?.stageData;
 if(!d?.school)return;
 restoreView(d,p);
 if(d.armor)armored.delete(d.armorId);
 if(valid(d.father))safe(()=>d.father.runCommand("replaceitem entity @s slot.weapon.mainhand 0 air"));
 for(const e of d.props||[])safe(()=>e.remove());
 d.props=[];d.school=false;
 if(p)safe(()=>p.runCommand("scriptevent daily:school_point off"));
}
export function schoolTick(i,s,p,manager){
 const d=i.stageData,a=center(i),now=system.currentTick,capture=s.operation==="capture";
 if(!d.school){
  d.school=true;d.props=[];d.progress=0;d.shots=0;d.nextSpawn=0;
  safe(()=>p.runCommand("scriptevent daily:school_point "+[a.x,a.y,a.z].join(" ")));
 }
 if(!d.slot && now>=(d.issueAt||0)){d.issueAt=now+40;safe(()=>issue(i,p));}
 squad(i,p,s,a);
 ring(i,p,a);
 const want=required(s,d);
 const radio=d.slot?"使用第 "+d.slot+" 格对讲机":"右键陆远打开无线电";
 d.tip=radio+" · "+(want>=0?"选「"+orders[want]+"」":"进入黄色圆圈");
 d.status=want>=0?"无线电 · "+orders[want]:"";
 if(!d.started){
  if(capture && d.gathered)d.tip=radio+" · 选「争夺据点」\n进入 A 点，单人 6 秒，双人 4 秒。";
  if(!capture)d.tip="父亲已加入小队。"+radio+" · 选「坚守据点」，守满 25 秒。";
  return false;
 }
 if(distance(p.location,a)>33 || Math.abs(p.location.y-a.y)>5){
  if(capture)d.progress=0;
  d.banner="";d.last=now;d.tip="返回学校一层，跟上陆远。";return false;
 }
 if(d.secured){
  d.tip=radio+" · 选「跟随我」接应父亲";
  if(d.escort)d.tip="小满父亲已跟上，等接应队进来。";
  return !!d.escort && now-(d.escortAt??d.start)>=50;
 }
 if(d.start===undefined){
  d.start=now;
  if(!capture){
   vehicle(i,p,"truck",22,1);vehicle(i,p,"btr4e",17,-1);
   arrival(i,p,a);
   safe(()=>p.playSound("ab_ve.truck.engine",{location:shift(a,16,0,0),volume:.65}));
  }
 }
 const elapsed=now-d.start;
 if(!capture && elapsed<50){d.tip="陆远：东门有车！小满爸爸，守住广播台！";d.status="帝国增援抵达";return false;}
 if(!d.spawned && elapsed>=(capture?0:50) && now>=d.nextSpawn){
  d.nextSpawn=now+40;
  d.spawned=manager.spawnStageGroups(i,s,false)>0;
  if(!d.spawned){d.tip="正在确认校门口的敌军位置…";return false;}
 }
 if(!capture && !d.destroyed && alive(d.armor) && d.shots<3 && elapsed>=[65,215,380][d.shots])impact(i,p,d.shots++);
 const enemies=manager.enemies(i).filter(valid);
 if(!capture && d.spawned)assist(i,p,enemies,now);
 const contested=enemies.some(e=>inside(e.location,a));
 const here=inside(p.location,a);
 const paired=capture&&valid(i.guide?.actor)&&inside(i.guide.actor.location,a);
 const rate=capture?(paired?3:2):1;
 const limit=(capture?captureUnits:s.holdSeconds)*20;
 const delta=Math.min(10,Math.max(0,now-(d.last??now)));d.last=now;
 if(!here && capture)d.progress=0;
 else if(here && !contested && (d.spawned||!capture))d.progress+=delta*rate;
 d.progress=Math.min(limit,d.progress);
 const state=contested?"§c争夺中":!here?"§e进入 A 点":capture?"§6占领中":"§a防守中";
 const bars=Math.floor(12*d.progress/limit);
 d.status=state+" §f"+(capture?Math.floor(100*d.progress/limit)+"%"+(here&&!contested?" · "+(paired?"双人":"单人")+" 剩余 "+Math.ceil((limit-d.progress)/(20*rate))+"秒":""):Math.floor(d.progress/20)+"/"+limit/20+"秒");
 d.banner="§eA  广播室   "+d.status+"\n§6"+"■".repeat(bars)+"§8"+"■".repeat(12-bars);
 d.tip=contested?"清除圈内敌人，争夺时暂停读条。":!here?"回到广播室黄圈内，跟陆远一起守点。":capture?"留在圈内占领广播室。离开会重置。":d.cover?"父亲守着广播台 · 冲击伤害减半。":"用「坚守据点」让父亲返回广播台。";
 if(!capture && here && !contested){
  if(d.destroyed)d.tip="装甲车已击毁，继续守住 A 点。";
  else if(alive(d.armor))d.tip="击毁东门装甲车可停止炮击。"+(d.cover?"父亲协防 · 冲击减半。":"留在圈内。");
 }
 if(d.progress<limit || !d.spawned)return false;
 // Only this instance's remaining opponents retreat. No death loot or extra waves.
 for(const e of enemies)safe(()=>e.remove());
 safe(()=>p.playSound("random.levelup",{volume:.48,pitch:1.14}));
 if(capture){
  i.respawnOffset={x:60,y:1,z:43};
  return true;
 }
 if(d.armor){armored.delete(d.armorId);if(valid(d.armor))safe(()=>d.armor.remove());}
 d.secured=true;d.banner="§aA  广播室守住了   §f占领成功 · 25秒防守 · 1人获救";feedback(i,"小满父亲：我还能走，叫我跟上！");return false;
}
