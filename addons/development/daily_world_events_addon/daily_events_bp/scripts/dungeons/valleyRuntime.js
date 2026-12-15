import { notice } from "../rewards/toast.js";
import { ItemStack, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { VALLEY_STAGES } from "./valleyStory.js";

const SAVE="daily:valley_chapter_v2", TAG="daily_valley_loan", LINE="§8曙光谷试用·撤离回收";
const trial=[
 ["test_gun:kc17_creation","造物纪元","晶体与浮游炮"],
 ["test_gun:vector","暴走狂潮","限时强化与吸血"],
 ["test_gun:malorian_3516","银手","爆裂与斩杀"]
];
const starter=["test_gun:ak74u","工坊 AK-74"];
const loanIds=new Set([starter,...trial].map(v=>v[0]));
const isLoan=item=>item && loanIds.has(item.typeId) && item.getLore().includes(LINE);
const inventory=p=>p.getComponent("minecraft:inventory")?.container;
// Supplies are real inventory stacks, once per character. Never overwrite a slot.
const KIT="daily:valley_kit_v1";
const parts=["test_gun:part_electronics","test_gun:part_barrel","test_gun:part_receiver","test_gun:part_stock"];
function counts(bag){
 const result=[0,0,0,0,0];
 for(let j=0;j<bag.size;j++){
  const it=bag.getItem(j);
  if(!it||isLoan(it))continue;
  const k=it.typeId===starter[0]?4:parts.indexOf(it.typeId);
  if(k>=0)result[k]+=it.amount||1;
 }
 return result;
}
// The objective and reward cards share the title channel. Reserve the initial
// dispatch delay once, then append the display time of each confirmed item.
function found(i,p,id,amount=1,name="",tier=""){
 try{
  notice(p,amount,{id,name},false,tier);
  i.rewardUntil=Math.max(i.rewardUntil||0,system.currentTick+12)+(tier==="legendary"?31:21);
 }catch{} // Presentation must never roll back a grant.
}
function grantKit(p,i){
 if(p.getDynamicProperty(KIT))return true;
 const bag=inventory(p),empty=[];
 for(let n=0;n<bag.size&&empty.length<parts.length;n++)if(!bag.getItem(n))empty.push(n);
 if(empty.length<parts.length)return false;
 const stacks=parts.map(id=>new ItemStack(id,1));
 let written=0;
 try{
  for(const stack of stacks){bag.setItem(empty[written],stack);written++;}
  p.setDynamicProperty(KIT,JSON.stringify({baseline:counts(bag)}));
  for(const id of parts)found(i,p,id);
  return true;
 }catch(err){
  while(written)bag.setItem(empty[--written],undefined);
  throw err;
 }
}
export function workshopCrafted(p,id){
 if(id!==starter[0] || !p.hasTag("daily_in_dungeon"))return;
 const raw=p.getDynamicProperty(KIT);
 if(raw && raw!=="done")p.setDynamicProperty(KIT,"done");
}
function workshop(i,p,point,dist){
 const d=i.stageData, now=system.currentTick;
 const table={x:i.slot.origin.x+point.offset.x+.5,y:i.slot.origin.y+1,z:i.slot.origin.z+point.offset.z+3.5};
 d.table=table;
 if(!d.crafted){
  const kit=p.getDynamicProperty(KIT);
  if(!kit && !grantKit(p,i)){d.tip="请腾出 4 格背包空间领取材料";return false;}
  if(kit==="done")d.crafted=true;
  else if(now>=(d.checkBagAt||0)){
   d.checkBagAt=now+20;
   const base=JSON.parse(p.getDynamicProperty(KIT)).baseline;
   const items=counts(inventory(p));
   // Legacy engines without a craft signal must see the output AND all four inputs consumed.
   if(items[4]>base[4] && items.slice(0,4).every((v,k)=>v<base[k])){
    p.setDynamicProperty(KIT,"done");d.crafted=true;
   }
  }
  if(!d.crafted){
   d.tip="打开绿棚下的工作台，搜索 AK-74。\n用箱里的四件半成品合成，取出成品。";
   highlight(p,local(table,0,1.25,0));
   return false;
  }
 }
 const guide=i.guide?.actor;
 let close=false;
 try{close=guide && dist(p.location,guide.location)<=3.5**2;}catch{}
 d.tip="找到陆远，右键或轻触他交谈。\n也可在他身旁保持潜行 2 秒。";
 if(!close||!p.isSneaking)d.talkStart=undefined;
 else d.talkStart??=now;
 if(!d.spoke && !(d.talkStart!==undefined && now-d.talkStart>=40))return false;
 d.tip="听陆远讲北桥的往事";
 return true;
}
export function clearLoans(p) {
 try {
  const bag=inventory(p);
  if(!bag) return false;
  for(let i=0;i<bag.size;i++) if(isLoan(bag.getItem(i))) bag.setItem(i,undefined);
  p.removeTag(TAG);
  return true;
 } catch { return false; }
}
function equip(p,entry) {
 try {
  const bag=inventory(p);
  if(!bag) return false;
  let slot=-1;
  for(let i=0;i<Math.min(9,bag.size);i++) {
   const item=bag.getItem(i);
   if(isLoan(item)) { slot=i;break; }
   if(!item && slot<0) slot=i;
  }
  if(slot<0) {
   p.sendMessage("§e请先腾出一个快捷栏位置，系统会重试。");
   return false;
  }
  const item=new ItemStack(entry[0],1);
  item.nameTag="§6[试用] "+entry[1];
  item.setLore([LINE]);
  item.lockMode="slot";
  item.keepOnDeath=true;
  p.addTag(TAG);
  bag.setItem(slot,item);
  p.sendMessage("§a试用装备已放入快捷栏第 "+(slot+1)+" 格。离开副本自动回收。");
  return true;
 } catch (err) {
  p.sendMessage("§c暂时无法领取试用装备，请检查快捷栏。");
  return false;
 }
}
export function restoreChapter(instance,p,template) {
 clearLoans(p);
 let saved;
 try { saved=JSON.parse(p.getDynamicProperty(SAVE) || "null"); } catch {}
 const i=VALLEY_STAGES.findIndex(s=>s.chapter===saved?.chapter && (saved.explore?s.explore===saved.explore:s.chapterStart));
 if(i<=0) return 0;
 if(saved.chapter>=15 && !trial[saved.choice]) return 0;
 // Resume at the previous completed checkpoint, never the unvisited objective.
 const point=template.checkpoints.find(c=>c.id===saved.from) || {offset:template.entryOffset};
 instance.respawnOffset=point.offset;
 instance.trialChoice=saved.choice;
 instance.diary=!!saved.diary;instance.caches=saved.caches||0;instance.visits=saved.visits||{};
 instance.sketchQuest=saved.sketchQuest===true;
 instance.sketchFound=saved.sketchFound===true;
 instance.boxes=Number(saved.boxes)||0;
 instance.kills=Number(saved.kills)||0;
 instance.elapsed=Number(saved.elapsed)||0;
 instance.participantScores[p.id]=Number(saved.score)||0;
 if(saved.chapter>=15) instance.needLoan=trial[saved.choice];
 else if(saved.chapter>=5 || saved.explore==="street") instance.needLoan=starter;
 p.sendMessage("§b继续曙光谷 · 第 "+saved.chapter+" 章。");
 return i;
}
export function saveChapter(instance,p,stage,template) {
 if(stage.chapterStart || stage.explore) {
  const from=template.checkpoints.find(c=>c.offset===instance.respawnOffset)?.id;
  const data={chapter:stage.chapter,from,explore:stage.explore,diary:!!instance.diary,caches:instance.caches||0,visits:instance.visits||{},choice:instance.trialChoice,boxes:instance.boxes||0,kills:instance.kills||0,
   sketchQuest:!!instance.sketchQuest,sketchFound:!!instance.sketchFound,
   elapsed:(instance.elapsed||0)+system.currentTick-instance.startTick,score:instance.participantScores[p.id]};
  try { p.setDynamicProperty(SAVE,JSON.stringify(data)); } catch {}
 }

}
// Small downward chevron facing the viewer. No raycast or entity search.
function highlight(p,center,range=32){
 const a=p.location,dx=center.x-a.x,dz=center.z-a.z;
 const dist=Math.hypot(dx,dz),gap=Math.hypot(dist,center.y-a.y);
 if(gap>range)return;
 const scale=Math.min(.25,.095+dist*.012);
 const y=center.y+.08*Math.sin(system.currentTick*.15);
 const rightX=dist>0?dz/dist:1,rightZ=dist>0?-dx/dist:0;
 try{
  for(let n=-2;n<=2;n++)p.dimension.spawnParticle("daily_events:valley_item",{
   x:center.x+n*rightX*scale,y:y+Math.abs(n)*scale,z:center.z+n*rightZ*scale});
 }catch{}
}
export function valleyTick(instance,stage,p) {
 const data=instance.stageData,now=system.currentTick;
 // Existing 10-tick dungeon heartbeat. Never outlive the instance or revive a downed player.
 if(now>=(instance.healAt||0) && !p.hasTag("apoc:downed") && !p.hasTag("apoc:downed_pending") && !p.hasTag("apoc:true_death")){
  instance.healAt=now+10;
  try{
   const hp=p.getComponent("minecraft:health");
   if(hp?.currentValue>0 && hp.currentValue<hp.effectiveMax)hp.setCurrentValue(Math.min(hp.effectiveMax,hp.currentValue+1));
  }catch{}
 }
 if(instance.needLoan) {
  if((instance.retryLoan??0)>now) return false;
  instance.retryLoan=now+80;
  if(!equip(p,instance.needLoan)) return false;
  instance.needLoan=null;
 }
 if(stage.type==="disaster"&&stage.disasterId==="lightning")shelterBeat(instance,stage,p,now-data.startedTick);
 if(stage.explore)walkTick(instance,stage,p);
 if(stage.type==="interact" && data.crateLocation && !data.busy)
  highlight(p,local(data.crateLocation,.5,1.24,.5));
 if(stage.inspectBike && instance.bike)try{highlight(p,local(instance.bike.location,0,1.85,0));}catch{}
 if(stage.scene && stage.messages.length) {
  const elapsed=now-data.startedTick;
  const i=data.line||0,entry=stage.messages[i];
  const timed=Array.isArray(entry);
  if(entry && elapsed>=(timed?entry[0]:i*stage.durationTicks/stage.messages.length)) {
   data.dialogue=timed?entry[1]:entry;instance.devAt=0;
   if(instance.sketchFound && sketchLines[stage.scene]?.[i])data.dialogue=sketchLines[stage.scene][i];
   if(instance.diary && stage.scene==="camp" && i===0)data.dialogue="§e老周：北桥最后那辆车到了。陆队，那个坐你位子的小姑娘也平安到了。";
   if(instance.visits?.aqi && stage.scene==="market" && i===0)data.dialogue="§b阿七：还记得咱们在营地说的吗？先认出口，再看货架。";
   data.line=i+1;
  }
 }
 return true;
}
// One pass on the existing dungeon heartbeat. The lamp belongs to this room,
// and its original permutation is journalled even if the participant exits early.
function shelterBeat(i,s,p,t){
 const d=i.stageData,o=i.slot.origin;
 const beat=t<20?0:t<40?1:t<70?2:3;
 if(d.stormBeat===beat)return;
 d.stormBeat=beat;
 const at=(x,y,z)=>local(o,x,y,z);
 const sound=(id,volume,pitch,location)=>{try{p.playSound(id,{location,volume,pitch});}catch{}};
 const fx=(id,pos)=>{try{p.spawnParticle(id,pos);}catch{}};
 d.dialogue=s.messages[beat<2?0:beat-1];i.devAt=0;
 if(beat===0){
  fx("daily:valley_rain",at(14.5,7,39.5));
  sound("ambient.weather.rain",.68,.88,at(14.5,2,48));
  try{p.camera.fade({fadeColor:{red:.36,green:.46,blue:.62},fadeTime:{fadeInTime:.08,holdTime:0,fadeOutTime:.25}});}catch{}
 }else if(beat===1){
  sound("ambient.weather.thunder",.72,.78,at(14,5,52));
  fx("daily:gate_dust",at(14.5,4.6,55.5));
  fx("daily:gate_dust",at(15.6,4.6,56.5));
  try{
   const lamp=p.dimension.getBlock(at(14,5,57));
   if(lamp?.typeId==="minecraft:sea_lantern"&&i.remember){
    i.remember(lamp);d.ceilingLamp=lamp.permutation;
    lamp.setType("minecraft:black_concrete");
   }
  }catch{}
 }else{
  if(d.ceilingLamp)try{
   p.dimension.getBlock(at(14,5,57)).setPermutation(d.ceilingLamp);d.ceilingLamp=null;
  }catch{}
  if(beat===2){
   sound("xp_backrooms:switches.on",.46,.93,at(17,2,54));
   sound("fall.gravel",.38,.85,at(15,1,56));
  }else{
   sound("hit.wood",.52,.82,at(14,2,61));
   fx("daily:gate_dust",at(14.5,4.5,60));
  }
 }
}
const sketchLines={
 school:{1:"§e小满的父亲：画背后是她写的字。她等了好久，想亲手交给陆队长。"},
 cabin:{2:"§6陆远：画里这个戴墨镜的是我？她还给我留了一张椅子……你替我收好，别让火星燎着。"},
 gate:{9:"§7你把墨镜裹进小满的画里。纸背上歪歪扭扭地写着「陆叔叔也要回家」。"},
 extract:{2:"§7小满接过那张画，把墨镜放在空座上。她挨着那张椅子坐下，没再问。"}
};
const campChoices={zhou:"garage",suhe:"medical",aqi:"market",xiaoman:"sketch"};

function present(i,p){
 return i.state==="active" && i.ownerId===p.id && i.slot.dimension===p.dimension.id &&
  !p.hasTag("apoc:downed") && !p.hasTag("apoc:downed_pending") && !p.hasTag("apoc:true_death");
}
export function recordValleyTalk(i,p,key,choice){
 if(!present(i,p))return false;
 const s=VALLEY_STAGES[i.stageIndex],d=i.stageData;
 if(s?.craft && d.crafted && key==="luyuan" && choice==="bridge")d.spoke=true;
 else if(s?.search==="clinic" && key==="luyuan" && choice==="triage" && !d.accepted){
  d.accepted=true;d.tip="先查红十字前的白色柜台，靠近金色箭头后潜行。";
 }
 else if(s?.checkpoint==="clinic" && s.type==="interact" && key==="luyuan" && choice==="collected" && d.collected && !d.reported)d.reported=true;
 else if(s?.guideTalk && key==="luyuan" && choice===s.guideTalk && d.talkReady && !d.spoke)d.spoke=true;
 else if(s?.explore && key==="luyuan" && choice===(s.campTalk?"depart":"radio") && !d.leaving)d.leaving=true;
 else if(s?.campTalk && typeof choice==="string" && campChoices[key]===choice){
  d.talks??={};
  if(d.talks[key])return false;
  d.talks[key]=true;
  if(key==="xiaoman")i.sketchQuest=true;
  i.visits={...d.talks};persistWalk(i,p);
 }else return false;
 i.devAt=0;
 return true;
}
// Local coordinates of existing props in build_valley.py. No entity queries or new heartbeat.
const clues={
 clinic:[
  ["triage",53,2,18,"paper","红十字下的分诊台","登记簿最后一行写着「停电。备用电池放在旁边的白床上。」"],
  ["cell",59,1,18,"radio","分诊台旁的白床","找到备用电池。回到诊所门前的公路。"]
 ],
 sketch:[["drawing",62,1,39,"paper","地灯旁的木长椅","你在椅缝里找到一本画册。最后一页，四个人坐在一轮大太阳下。"]],
 power:[
  ["fuse",17,1,56,"switch","东侧铁柜末端","跳闸了。标签上写着「别开黄门」。"],
  ["lamp",17,2,54,"switch","铁柜上的暗灯","灯亮了。退到通道中央。"]
 ],
 radio:[
  ["lead",109,0,74,"switch","电台北侧的地灯","灯座下有一截断线，另一头正好通往东边的天线。"],
  ["receiver",113,2,75,"radio","天线底座的白灯","信号接通了！回到路中间，和陆远一起听林岚的广播。"]
 ]
};
const gapSq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;
// The three marked spaces are reserved in valley/sector_02. No world scans.
const caches=[
 [82,1,5,"minecraft:bread",2,"便利店 · 面包 ×2"],
 [92,1,5,"ab_ve:bandage",2,"药房 · 绷带 ×2"],
 [68,6,5,"minecraft:golden_apple",1,"阁楼暗格 · 金苹果 ×1"]
];
const local=(o,x,y,z)=>({x:o.x+x,y:o.y+y,z:o.z+z});
function persistWalk(i,p){
 try{
  const data=JSON.parse(p.getDynamicProperty(SAVE)||"null");
  if(!data || data.chapter!==VALLEY_STAGES[i.stageIndex].chapter)return;
  Object.assign(data,{diary:!!i.diary,caches:i.caches||0,sketchQuest:!!i.sketchQuest,visits:i.visits||{}});
  p.setDynamicProperty(SAVE,JSON.stringify(data));
 }catch{}
}
function note(i,text,duration=85){
 i.stageData.note=text;i.stageData.noteUntil=system.currentTick+duration;i.devAt=0;
}
function diary(i,p){
 const d=i.stageData;
 if(d.noteUntil>system.currentTick && d.note?.startsWith("§6窗边"))return;
 note(i,"§6窗边的日记§r\n妈，我跟上北桥最后那辆车了。戴墨镜的叔叔把座位让给了我。给你留的吃的藏在阁楼。",155);
 d.cue="paper";
 if(!i.diary){i.diary=true;persistWalk(i,p);}
}
export function exploreBlock(i,p,s,block){
 if(s.explore!=="street" || !present(i,p) || block.dimension.id!==i.slot.dimension || gapSq(block.location,p.location)>32)return false;
 const o=i.slot.origin;
 if(!gapSq(local(o,68,2,8),block.location)){diary(i,p);return true;}
 if(block.typeId!=="daily:loot_crate_common")return false;
 const index=caches.findIndex(([x,y,z])=>!gapSq(local(o,x,y,z),block.location));
 if(index<0)return false;
 const mask=1<<index;
 if(i.caches&mask)return true;
 const [,,,id,count,label]=caches[index];
 const bag=inventory(p);
 if(!bag || !bag.emptySlotsCount){note(i,"背包已满，空出一格再来。");return true;}
 const stack=new ItemStack(id,count);
 if(bag.addItem(stack)){note(i,"没有足够空间，整理背包再试。");return true;}
 i.caches=(i.caches||0)|mask;
 persistWalk(i,p);
 found(i,p,id,count);
 note(i,label+"\n谷内使用，离开时回收。");
 try{block.setPermutation(block.permutation.withState("daily:opened",true));}catch{}
 try{p.playSound("random.chestopen",{volume:.45});}catch{}
 return true;
}
function walkTick(i,s,p){
 const d=i.stageData,o=i.slot.origin;
 if(s.campTalk){
  if(!d.talks)d.talks={...i.visits};
  if(system.currentTick>=(d.embersAt||0)){
   d.embersAt=system.currentTick+30;
   try{p.dimension.spawnParticle("minecraft:basic_flame_particle",local(o,107.5,2.05,21.5));}catch{}
   try{p.dimension.spawnParticle("minecraft:basic_smoke_particle",local(o,107.5,2.32,21.5));}catch{}
  }
  return;
 }
 if(!d.placed && system.currentTick>=(d.placeAt||0)){
  d.placeAt=system.currentTick+60;d.placed=true;
  caches.forEach(([x,y,z],index)=>{
   if(i.caches&(1<<index))return;
   try{
    const b=p.dimension.getBlock(local(o,x,y,z));
    if(!b){d.placed=false;return;}
    if(b.isAir){i.remember?.(b);b.setType("daily:loot_crate_common");}
   }catch{d.placed=false;}
  });
 }
 if(!i.diary)highlight(p,local(o,68.5,2.35,8.5),4);
 for(let n=0;n<caches.length;n++){
  const [x,y,z]=caches[n];
  if(!(i.caches&(1<<n)) && Math.abs(p.location.y-o.y-y)<2.5)highlight(p,local(o,x+.5,y+1.22,z+.5),4);
 }
 d.nearDiary=gapSq(p.location,local(o,68.5,2,8.5))<=8;
 if(d.nearDiary && p.isSneaking && !d.reading)diary(i,p);
 d.reading=d.nearDiary && p.isSneaking;
}
function discover(i,s){
 const d=i.stageData,entry=clues[s.search]?.[d.found.length];
 if(!entry||!d.inspectAt)return false;
 if(entry[0]==="lamp"){
  // Called either from a block before-event or the dungeon heartbeat. Apply the visual change on tick.
  d.lightPending=d.inspectAt;
 }
 if(entry[0]==="drawing")i.sketchFound=true;
 d.found.push(entry[0]);d.inspectAt=null;d.cue=entry[4];d.tip=entry[6];
 d.readUntil=system.currentTick+(s.search==="power"?(entry[0]==="lamp"?20:30):70);i.devAt=0;
 return true;
}
export function storyInspect(i,p,s,block){
 if(!s.search || !block || !present(i,p) || block.dimension.id!==i.slot.dimension)return false;
 const at=i.stageData.inspectAt;
 if(!at || gapSq(p.location,at)>25)return false;
 const b=block.location;
 const adjacent=s.search==="clinic" && b.z===at.z && b.y===i.slot.origin.y+1 &&
  (i.stageData.found.length===0?Math.abs(b.x-at.x)<=1:b.x===at.x-1);
 if(!adjacent && gapSq(at,b)!==0)return false;
 return discover(i,s);
}
function searchReady(i,p,s,point){
 if(s.search==="clinic"&&!i.stageData.accepted){i.stageData.tip=s.hint;return false;}
 if(s.search==="sketch"&&!i.sketchQuest)return true;
 const d=i.stageData,o=i.slot.origin,now=system.currentTick;
 if(d.lightPending){
  try{const lamp=p.dimension.getBlock(d.lightPending);if(lamp?.typeId==="minecraft:redstone_lamp"){i.remember?.(lamp);lamp.setType("minecraft:sea_lantern");}}catch{}
  d.lightPending=null;
 }
 if(now<d.readUntil)return false;
 d.found??=[];
 const list=clues[s.search],entry=list[d.found.length];
 if(!entry){
  d.tip=s.search==="clinic"?"回到诊所门前的公路，找到陆远。":"回到"+point.name+"中央，和陆远会合。";
  return true;
 }
 const at=d.inspectAt??={x:o.x+entry[1],y:o.y+entry[2],z:o.z+entry[3]};
 const center={x:at.x+.5,y:at.y+.5,z:at.z+.5},dist=Math.sqrt(gapSq(p.location,center));
 const dx=center.x-p.location.x,dz=center.z-p.location.z;
 const dir=(Math.abs(dz)>1?(dz>0?"南":"北"):"")+(Math.abs(dx)>1?(dx>0?"东":"西"):"");
 d.tip="调查"+entry[5]+"  "+(d.found.length+1)+"/"+list.length+"\n"+dir+Math.ceil(dist)+" 格 · 互动或靠近潜行";
 if(dist<=2.5 && p.isSneaking && present(i,p)){discover(i,s);return false;}
 highlight(p,{...center,y:at.y+1.23});
 if(s.search==="clinic"){
  d.tip=(entry[0]==="triage"?"① 红十字前的白色柜台":"② 柜台东侧的白床")+"\n"+(dist<=2.5?"按住潜行调查":"靠近金色箭头后潜行 · "+Math.ceil(dist)+" 格");
 }
 return false;
}
export function holdReady(instance,stage,p,point,distanceSquared) {
 const data=instance.stageData;
 if(stage.guideTalk){
  const at={x:instance.slot.origin.x+point.offset.x,y:instance.slot.origin.y+point.offset.y,z:instance.slot.origin.z+point.offset.z};
  data.talkReady=distanceSquared(p.location,at)<=(point.radius||4)**2;
  data.tip=!data.talkReady?stage.hint:stage.guideTalk==="cabin"?"右键或轻触陆远，问问他的伤。":"右键或轻触陆远，核对车队线索。";
  return data.talkReady && !!data.spoke;
 }
 if(stage.explore)return data.leaving===true;
 if(stage.search)return searchReady(instance,p,stage,point);
 if(stage.craft)return workshop(instance,p,point,distanceSquared);
 if(stage.rescue){
  const patient=instance.guide?.extras?.[0];
  const show=text=>{data.rescueHint=text;try{p.onScreenDisplay.setActionBar(text);}catch{}};
  let gap=Infinity;
  try{if(patient)gap=Math.sqrt(distanceSquared(p.location,patient.location));}catch{}
  if(!Number.isFinite(gap)||gap>2.8||!p.isSneaking){
   const interrupted=data.holdStart!==undefined;
   data.holdStart=undefined;
   if(!Number.isFinite(gap))show("§e正在重新定位伤员…");
   else if(gap>2.8)show("§e靠近"+stage.rescue+" §f"+Math.ceil(gap)+"格 · 保持潜行4秒");
   else show((interrupted?"§c救援中断 · ":"§e")+"保持潜行 4 秒救援 §f[Shift / 潜行键]");
   return false;
  }
  data.holdStart??=system.currentTick;
  const elapsed=system.currentTick-data.holdStart;
  if(elapsed>=stage.holdTicks){
   show("§a救援成功 · "+stage.rescue+"已脱险");
   p.sendMessage("§a救援成功！§f"+stage.rescue+"已脱险。");
   try{p.playSound("random.levelup",{volume:.5,pitch:1.2});}catch{}
   return true;
  }
  const bars=Math.floor(10*elapsed/stage.holdTicks);
  show("§a救援中 "+"■".repeat(bars)+"§8"+"□".repeat(10-bars)+" §f"+((stage.holdTicks-elapsed)/20).toFixed(1)+"秒 · 保持潜行");
  return false;
 }
 const target={x:instance.slot.origin.x+point.offset.x,y:instance.slot.origin.y+point.offset.y,z:instance.slot.origin.z+point.offset.z};
 if(stage.inspectBike){
  let at=null;
  try{at=instance.bike?.location;}catch{}
  if(!at && (instance.bikeErrors||0)<3){
   data.tip="正在调取老周的越野摩托…";data.holdStart=undefined;return false;
  }
  if(!at)data.tip="载具暂时不可用，检查车库后可步行过桥。";
  else{
   const gap=Math.sqrt(distanceSquared(p.location,at));
   if(gap>2.8){data.holdStart=undefined;data.tip="走到老周的摩托旁 · "+Math.ceil(gap)+" 格";return false;}
   const hp=instance.bike.getComponent?.("minecraft:health");
   data.tip="正在检查越野摩托"+(hp?" · 耐久 "+Math.ceil(hp.currentValue)+"/"+hp.effectiveMax:"")+"。请留在车旁。";
  }
 }
 if(distanceSquared(p.location,target)>point.radius**2) {
  if(data.holdStart!==undefined) p.sendMessage("§7已离开目标区域，读条中断。");
  data.holdStart=undefined;
  return false;
 }
 data.holdStart??=system.currentTick;
 const elapsed=system.currentTick-data.holdStart;
 const filled=Math.min(10,Math.floor(10*elapsed/stage.holdTicks));
 try { p.onScreenDisplay.setActionBar("§6"+stage.name+" §a"+"■".repeat(filled)+"§8"+"□".repeat(10-filled)+" §f"+Math.max(0,Math.ceil((stage.holdTicks-elapsed)/20))+"秒"); } catch {}
 if(elapsed<stage.holdTicks) return false;
 if(stage.evac==="market") {
  p.sendMessage("§a超市西门 · 撤离成功\n§f带出演练物资：罐头、零件。阿七已签收。\n§7正式摸金中，沿导航找到绿色光柱，读条结束才能保全战利品。死亡会损失非保险物资。");
 }
 return true;
}
export function openStoryBox(instance,p,stage,block,isCurrent,advance) {
 const data=instance.stageData;
 if(data.busy || data.collected) return;
 data.busy=true;
 function finish() {
  if(!isCurrent() || instance.stageData!==data) return;
  try { block.setType("minecraft:air"); } catch {}
  instance.boxes=(instance.boxes||0)+1;
  instance.participantScores[p.id]++;
  if(stage.checkpoint==="clinic"){
   data.collected=true;data.busy=false;data.crateLocation=null;data.dialogueSession=null;
   data.tip="回到陆远身边交谈，选择「我收集好了」。";instance.devAt=0;
   return;
  }
  advance();
 }
 system.run(async()=>{
  if(!isCurrent() || instance.stageData!==data) return;
  if(!stage.trial) {
   if(stage.checkpoint==="clinic"){
    try{
     if(!grantKit(p,instance)){data.tip="请腾出 4 个背包空格，再打开箱子。";data.busy=false;return;}
    }catch(error){data.busy=false;data.tip="材料发放失败，请重开箱子";console.warn("[Valley] kit: "+error);return;}
   }
   // The market and archive are narrative finds, not additional inventory stacks.
   if(stage.checkpoint==="market")found(instance,p,"ab_ve:canned_beef_stew",1,"演练物资 · 罐头与零件");
   if(stage.checkpoint==="warehouse")found(instance,p,"minecraft:paper",1,"档案 · 封存的转运记录");
   finish();
   return;
  }
  try {
   const form=new ActionFormData().title("曙光谷 · 联盟装备箱").body("选择一件试用装备，需要一个空快捷栏，离开时回收试用品和谷内新制作、拾取的物品。");
   for(const [,name,desc] of trial) form.button("§6"+name+"\n§7"+desc);
   const result=await form.show(p);
   if(!isCurrent() || instance.stageData!==data || result.canceled || !trial[result.selection]) return;
   if(!equip(p,trial[result.selection])) return;
   const [id,name]=trial[result.selection];
   found(instance,p,id,1,"试用 · "+name,"legendary");
   instance.trialChoice=result.selection;
   finish();
  } catch { try { p.sendMessage("§e请关闭其他界面后重新开启物资箱。"); } catch {} }
  finally { data.busy=false; }
 });
}
export function finishValley(instance,p) {
 const seconds=Math.floor(((instance.elapsed||0)+system.currentTick-instance.startTick)/20);
 const clock=Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
 try { p.setDynamicProperty(SAVE,undefined); } catch {}
 const report="§6曙光谷 · 在黎明到来之前\n§f行动时间  "+clock+"\n搜查物资箱  "+(instance.boxes||0)+"\n个人击败  "+(instance.kills||0)+"\n\n§a你　成功撤离\n§7陆远　未能撤离\n\n§f随身遗物 · 陆远的旧墨镜"+(instance.diary?"\n§6窗边日记 · 北桥末班车平安抵达":"")+(instance.caches?"\n街区补给："+[1,2,4].filter(bit=>instance.caches&bit).length+" 箱":"")+(instance.visits && Object.keys(instance.visits).length?"\n营地交谈："+Object.keys(instance.visits).length+" 人":"")+(instance.sketchFound?"\n§d小满的委托 · 已归还画册":"");
 p.sendMessage(report);
 try { p.addTag("hope_valley_clear"); } catch {}
 system.runTimeout(()=>{try { new ActionFormData().title("撤离成功").body(report).button("继续旅程").show(p).catch(()=>{}); }catch{}},30);
}

