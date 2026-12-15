import { system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { VALLEY_ID, VALLEY_STAGES } from "./valleyStory.js";
import { recordValleyTalk } from "./valleyRuntime.js";

// Only these replies can update the current checkpoint. Opening, browsing and
// closing a dialogue never count. Sessions die with the stage, without a timer.
const replies = {
 triage:["triage","陆远 · 诊所","先查红十字前的白色柜台，再去东边的白床找电池。靠近金色箭头潜行就能调查。再去路边点一下刷怪笼，等它变成奖励箱，再点一次领物资。","我去找找"],
 collected:["collected","陆远 · 诊所","电池找到了吗？箱里的图纸和三件半成品都带上，咱们去工坊。","我收集好了"],
 street:["radio","陆远 · 废弃街区","这台电台的接头松了，我在工坊修一修。你可以去附近转转，想走了就叫我。","继续出发"],
 camp:["depart","陆远 · 营地","老周、苏禾、阿七和小满都在火边。你想再坐会儿，还是现在就去东区超市？","我们出发吧"],
 cabin:["cabin","陆远 · 木屋","手上的伤？车门刮的。到了快乐101，我带你去吃顿好的。老板还欠我几碗面。","说好了，我可记着呢"],
 warehouse:["warehouse","陆远 · 帝国仓库","认得这串编号吗？失联车队的箱子上也有。进去找转运记录，看看是谁签的字。","我去找记录"],
 zhou: ["garage","老周 · 机械师","河岸车库那辆越野摩托给你留着。上路前记得看油量和耐久。","记下车库的位置"],
 suhe: ["medical","苏禾 · 营地医生","先吃点东西。有人倒地就靠近他，照救援提示扶他起来。","记下救援方法"],
 aqi: ["market","阿七 · 拾荒人","到了东区超市，先找西门的绿灯，站在撤离区等读条走完。","我去找罐头"],
 xiaoman: ["sketch","小满","我的画本落在学校广播室外的长椅上了。里面夹着给陆叔叔的画，能替我找找吗？","我替你找画本"],
 luyuan: ["bridge","陆远 · 搜救队","陆远的手指沿着九五式上那排刻痕，慢慢摸到尽头。","问起那些刻痕"]
};
function valid(e) {
 try { return !!e && (typeof e.isValid==="function" ? e.isValid() : !!e.isValid); }
 catch { return false; }
}
function available(i,p,npc,key) {
 if(i?.templateId!==VALLEY_ID || i.state!=="active" || !i.stageData || !valid(p) || !valid(npc) ||
    i.ownerId!==p.id || !i.participantIds.includes(p.id) || !p.hasTag("daily_in_dungeon") ||
    p.hasTag("daily_valley_camera") || p.hasTag("apoc:downed") || p.hasTag("apoc:downed_pending") ||
    p.hasTag("apoc:true_death") || p.hasTag("pvp:participant") || p.dimension.id!==i.slot.dimension || npc.dimension.id!==i.slot.dimension ||
    !npc.hasTag(i.tag) || npc.typeId!=="daily:valley_"+key) return false;
 const stage=VALLEY_STAGES[i.stageIndex];
 if(!stage || stage.scene || !["checkpoint","interact"].includes(stage.type))return false;
 if(key!=="luyuan" && key!=="father" && !stage.campTalk)return false;
 if(key==="luyuan" ? i.guide?.actor?.id!==npc.id : !i.guide?.extras?.some(e=>valid(e)&&e.id===npc.id))return false;
 const a=p.location,b=npc.location;
 return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=4;
}
function sceneFor(i,key,npc) {
 const stage=VALLEY_STAGES[i.stageIndex];
 if(key==="luyuan") {
  if(stage.guideTalk && i.stageData.talkReady)return "valley_luyuan_"+stage.guideTalk;
  if(stage.search==="clinic")return i.stageData.accepted?"valley_luyuan_check":"valley_luyuan_triage";
  if(stage.checkpoint==="clinic" && stage.type==="interact")return i.stageData.collected?"valley_luyuan_collected":"valley_luyuan_box";
  if(stage.craft)return i.stageData.crafted ? "valley_luyuan_bridge" : "valley_luyuan_workshop";
  if(stage.explore==="street")return "valley_luyuan_street";
  if(stage.campTalk)return "valley_luyuan_camp";
  if(stage.chapter===10 || stage.chapter===11)return "valley_luyuan_echo";
 }
 if(key==="father" && npc.getProperty("daily:injured"))return "valley_father_hurt";
 return "valley_"+key;
}
function replyFor(i,key) {
 const stage=VALLEY_STAGES[i.stageIndex];
 if(key==="luyuan" && stage.search==="clinic" && !i.stageData.accepted)return replies.triage;
 if(key==="luyuan" && stage.checkpoint==="clinic" && stage.type==="interact" && i.stageData.collected)return replies.collected;
 if(key==="luyuan" && stage.explore==="street")return replies.street;
 if(key==="luyuan" && stage.campTalk)return replies.camp;
 if(key==="luyuan" && stage.guideTalk && i.stageData.talkReady && !i.stageData.spoke)return replies[stage.guideTalk];
 if(key==="luyuan")return stage.craft && i.stageData.crafted && !i.stageData.spoke ? replies.luyuan : null;
 return stage.campTalk ? replies[key] : null;
}
async function fallback(i,p,pending,reply) {
 if(!reply)return;
 const [,name,line,answer]=reply;
 try {
  const result=await new ActionFormData().title(name).body(line).button(answer).button("再等等").show(p);
  if(!result.canceled && result.selection===0 && i.stageData?.dialogueSession===pending)
   ValleyDialogue.receive(i,p,pending.message);
 } catch { /* Re-interacting always creates a fresh session. */ }
}
export const ValleyDialogue = {
 open(i,p,npc) {
  const key=/^daily:valley_(luyuan|zhou|suhe|aqi|xiaoman|father)$/.exec(npc?.typeId)?.[1];
  if(!key)return false;
  if(!available(i,p,npc,key))return true;
  const scene=sceneFor(i,key,npc),reply=replyFor(i,key);
  const pending={npc,key,stage:i.stageIndex,openedAt:system.currentTick,message:reply ? key+" "+reply[0] : null};
  i.stageData.dialogueSession=pending;
  // The instance tag and role uniquely identify this NPC. Check successCount
  // too: a failed /dialogue command need not throw on every Bedrock version.
  try {
   const result=p.runCommand(`dialogue open @e[type=${npc.typeId},tag=${i.tag},c=1] @s ${scene}`);
   if(result.successCount>0)return true;
  } catch {}
  fallback(i,p,pending,reply);
  return true;
 },
 receive(i,p,message) {
  const pending=i?.stageData?.dialogueSession;
  if(!pending?.message || pending.stage!==i.stageIndex || pending.message!==message ||
     !available(i,p,pending.npc,pending.key))return false;
  const reply=replyFor(i,pending.key);
  if(!reply || message!==pending.key+" "+reply[0])return false;
  delete i.stageData.dialogueSession;
  return recordValleyTalk(i,p,pending.key,reply[0]);
 }
};
