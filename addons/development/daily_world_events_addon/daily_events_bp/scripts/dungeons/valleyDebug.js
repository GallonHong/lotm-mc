import { system } from "@minecraft/server";
import { VALLEY_ID, VALLEY_STAGES } from "./valleyStory.js";
import { VALLEY_MAP } from "./valleyMap.js";

// Development build only. No new timers, entity scans or global scoreboard.
export const VALLEY_DEV = true;
const LAST="daily:valley_last_debug",OFF="daily:hide_valley_debug";
const cp=new Map(VALLEY_MAP.checkpoints.map(c=>[c.id,c]));
const pad=n=>String(n).padStart(2,"0");
const coords=v=>v?[v.x,v.y,v.z].map(Math.floor).join(","):"-";
const time=t=>Math.max(0,Math.floor(t/20));
function snapshot(i,p){
 const n=i.stageIndex+1, s=VALLEY_STAGES[n-1], d=i.stageData||{};
 const sec=time(system.currentTick-(d.startedTick??i.startTick));
 if(!s)return {code:"V00-00",label:"地图准备中",wait:"等待场地区块",sec};
 const code="V"+pad(s.chapter)+"-"+pad(n);
 const key=s.scene||s.checkpoint||s.route?.[d.routeIndex||0]||s.defensePoint||s.groups?.[0]?.spawnPoint||s.type;
 const t=cp.get(key)?.offset,o=i.slot.origin;
 const dest=d.inspectAt||d.table||d.crateLocation||(t&&{x:o.x+t.x,y:o.y+t.y,z:o.z+t.z});
 let wait="";
 if(i.devError)wait="§c异常 · 输入 !剧情";
 else if(i.devPause)wait=i.devPause;
 else if(i.needLoan)wait="等待试用品 · 请留空快捷栏";
 else if(s.operation)wait=d.status||"战术无线电";
 else if(s.search==="clinic" && !d.accepted)wait="找陆远交谈";
 else if(d.collected)wait="等待向陆远汇报";
 else if(s.craft)wait=d.crafted?"等待交谈":"等待制作 AK-74";
 else if(s.explore)wait=s.campTalk?"自由休整 · 找陆远出发":"自由搜寻 · 找陆远出发";
 else if(s.search && d.inspectAt)wait="搜查 · 已查 "+(d.found?.length||0)+" 处";
 else if(s.scene==="evacRun")wait="撤离倒计时 "+Math.max(0,time(s.durationTicks)-sec)+" 秒";
 else if(s.scene)wait="镜头 "+(d.cut||1)+"  "+sec+"/"+time(s.durationTicks)+"秒"+(s.messages.length?"  对白 "+(d.line||0)+"/"+s.messages.length:"");
 else if(s.type==="interact")wait=!dest?"§c箱子未生成":d.busy?"等待选择 / 关闭其他菜单":"等待开箱";
 else if(s.type==="disaster")wait=(sec<2?"§b已避雨":sec<3?"§e正在回暖":"§a雨势减弱")+" §f· "+Math.max(0,time(s.durationTicks)-sec)+" 秒";
 else if(s.rescue)wait=d.rescueHint||"靠近伤员 · 保持潜行4秒";
 else if(s.holdTicks && d.holdStart!==undefined)wait="保持 "+time(system.currentTick-d.holdStart)+"/"+time(s.holdTicks)+"秒";
 else if(dest && ["route","checkpoint"].includes(s.type)){
  const a=p.location;
  wait="距目标 "+Math.ceil(Math.hypot(a.x-dest.x,a.y-dest.y,a.z-dest.z))+"格"+(s.holdTicks?" · 需停留":"");
 }else wait=(s.waves?"波次 "+(d.spawnedWaves?.length||0)+"/"+s.waves.length+" ":"")+"剩余 "+(d.devEnemies??"…")+" 名"+(s.type==="defend"?" · "+Math.max(0,time(s.durationTicks)-sec)+"秒":"");
 return {code,label:s.name,wait,key,sec,n,dest:coords(dest),error:i.devError,slot:i.slot.id,at:coords(p.location),cut:d.cut||0,line:d.line||0};
}
function wrap(value){
 const lines=[];
 for(const row of String(value).split("\n")){
  let line="",width=0;
  for(const token of row.match(/§.|./gu)||[]){
   const step=token.startsWith("§")?0:token.charCodeAt(0)<128 ? .55 : 1;
   if(width+step>13 && !"。，、？！」".includes(token)){lines.push(line);line="";width=0;}
   line+=token;width+=step;
  }
  if(line)lines.push(line);
 }
 return lines.slice(0,6).join("\n");
}
function objective(i,s){
 const d=i.stageData||{};
 if(!s)return "正在布置曙光谷，请稍候";
 if(i.devPause)return i.devPause;
 if(d.replyUntil>system.currentTick)return d.reply;
 if(d.dialogue)return d.dialogue;
 if(d.collected)return d.tip||"与陆远交谈，选择「我收集好了」。";
 if(s.explore){
  if(d.noteUntil>system.currentTick)return d.note;
  if(d.ambientUntil>system.currentTick)return d.ambientLine;
  if(d.nearDiary)return "桌上有本红皮日记。\n靠近潜行或互动阅读。";
  if(i.sketchQuest && s.campTalk)return "答应了小满去学校找画册。\n想走时找陆远。";
 }
 if(d.tip)return d.tip;
 if(s.rescue)return "走到"+s.rescue+"身边，保持潜行 4 秒。";
 if(s.scene)return "听听他们在说什么…";
 if(s.type==="boss")return "独自击败守门者，前往撤离区。";
 if(s.gateStand)return [
  "守住外侧供电台 50 秒。通电后立即撤入隧道。",
  "林岚：还有一批往北门来了！别追，守住电源！",
  "陆远：变异体撞坏了闭锁线路。你看着路口，我试试手动开关。",
  "陆远：重型的也来了！再撑几秒，门一开你就往里跑！"
 ][Math.max(0,Math.min(3,(d.spawnedWaves?.length||1)-1))];
 if(s.type==="defend")return "留在防守区，挡住来袭的敌人。";
 if(s.type==="eliminate")return s.chapter===4?"装备刚做好的 AK-74，和陆远一起清理感染者。":s.name+"，别离开战斗区域。";
 if(s.type==="disaster")return "已到避风处，等雷声过去。";
 return s.hint||s.name;
}
function guideDistance(i,p,s){
 if(!s || s.scene || s.chapter>16 || i.guide?.gone || !i.guide?.actor)return "";
 try{
  const a=p.location,b=i.guide.actor.location;
  return "\n§6陆远 §f"+Math.round(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z))+"格";
 }catch{return "";}
}
function brief(v){return v.code+" "+v.label+" · "+v.wait+" · "+v.sec+"秒";}
export const ValleyDebug={
 update(i,p,enter=false){
  if(!p || i.templateId!==VALLEY_ID)return;
  try{
   const now=system.currentTick;
   if(now<(i.rewardUntil||0)){i.devAt=i.rewardUntil;return;}
   if(!enter && now<(i.devAt||0))return;
   i.devAt=now+(i.guide?.actor?10:20);
   const v=snapshot(i,p);
   if(enter && VALLEY_DEV){
    const msg=JSON.stringify(v);p.setDynamicProperty(LAST,msg);
    if(i.devError)console.warn("[Valley][stage] "+msg);
   }
   if(i.stageData?.hideDevUntil>now)return;
   const n=v.n||0, count=VALLEY_STAGES.length;
   const dev=VALLEY_DEV&&!p.hasTag(OFF),s=VALLEY_STAGES[n-1];
   const header=(dev?"§6"+v.code+" ":"§6曙光谷 ")+"§7"+n+"/"+count+"\n§e"+v.label;
   const footer=wrap((dev?"§7"+v.sec+"s  ":"")+"§7"+v.wait+guideDistance(i,p,s));
   const text="【谷测】"+header+"\n§f"+wrap(objective(i,s))+"\n"+footer;
   p.onScreenDisplay.setTitle(text,{subtitle:s?.operation?(i.stageData?.banner||""):"",fadeInDuration:0,stayDuration:32,fadeOutDuration:2});
  }catch{}
 },
 error(i,p,err){
  if(!VALLEY_DEV || i.templateId!==VALLEY_ID)return;
  const msg=String(err).slice(0,150);
  if(i.devError===msg)return;
  i.devError=msg;this.update(i,p,true);
 },
 report(p,i,action){
  if(!VALLEY_DEV)return;
  if(action==="隐藏")p.addTag(OFF);
  if(action==="显示")p.removeTag(OFF);
  if(action){p.sendMessage("§7曙光谷进度显示已"+(p.hasTag(OFF)?"关闭":"开启"));return;}
  const active=i?.templateId===VALLEY_ID;
  const v=active?snapshot(i,p):JSON.parse(p.getDynamicProperty(LAST)||"null");
  if(!v)return p.sendMessage("§7暂无曙光谷进度。");
  const details=brief(v)+"\n"+(v.slot||"-")+" / "+(v.key||"loading")+"  位置 "+(v.at||"-")+" → "+(v.dest||"-")+(v.error?"\n"+v.error:"");
  p.sendMessage("§6["+(active?"当前剧情":"上次记录")+"] §f"+details);
  console.warn("[Valley][report] "+JSON.stringify(v));
 }
};
