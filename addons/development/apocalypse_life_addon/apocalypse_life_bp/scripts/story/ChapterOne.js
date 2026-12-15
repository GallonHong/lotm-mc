import { chapters, chapterOf, headings, lessons, lessonStops, lessonTarget, makeJourney } from "./Journey.js";
import { fieldStops, fieldRoutes, makeJournal } from "./FieldJournal.js";
import { districtPeople, districtRoute, districtStops, districtTarget, districtGoal, districtNear, districtSite, createDistrict } from "./Development101.js";
import { world, system, EquipmentSlot, BlockPermutation } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { plans, findPlan, trade } from "./Workshop.js";
import { initRoad, roadside, refreshRoad } from "./WestRoad.js";

const KEY="hope:chapter_one", TITLE="§6第一章 · 空着的座位";
const chapterTitle=s=>["",TITLE,"§6第二章 · 未抵达的末班车","§6第三章 · 第十八个人"][chapterOf(s)];
function target(s){
 if(s.owedTickets&&s.step===4||s.step===14||s.step===38||s.step>=46)return lessonTarget(s);
 if(s.step>=23&&s.step<38)return districtTarget(s);
 return route[s.step];
}
const residents={
 ...districtPeople,
 lin:["林岚",2430,17,2015,0], su:["苏医生",2429,17,2010,0],
 archive:["档案线人",2438,17,2027,180],
 forest:["老守林人",3645,21,2281,135], swamp:["黑沼摆渡人",2039,17,2891,-145], jie:["阿杰",2525,17,2004,0],
 man:["小满",2530,17,2012,90], chen:["老陈",2505,17,2020,90],
 chief:["巡逻队长",2348,17,2015,0], guard:["受伤巡逻员",2237,24,2022,0]
};
const route=[
 ["lin","到快乐101西门，在白帐篷前向林岚报到"],
 ["su","进帐篷找苏医生领取急救用品"],
 ["man","经过喷泉向东，在旧时光街机厅找小满"],
 ["jie","和街机厅北侧柜台的阿杰说话"],
 ["game","玩完任一局，输赢都算。六台任选，阿杰请客",2533,17,2008],
 ["chen","去街机厅西南边的武器店找老陈"],
 ["bench","在老陈的工作台制作任意一件白色武器",2502,17,2020],
 ["chief","沿主路向西，去直升机站东侧接警，别踩传送板"],
 ["guard","沿西行公路到检查岗亭，询问受伤的巡逻员"],
 ["fight","在事故车南侧清理逃逸感染者",2224,22,2030],
 ["box","调查车尾救援箱",2227,23,2026],
 ["guard","带急救包回岗亭，给巡逻员包扎"],
 ["manifest","调查后车门上的 101-073 运单",2226,24,2026],
 ["lin","回快乐101西门，向林岚报告第四份样本的去向"],
 ["done","第一章已完成。回西门找林岚，领取第二章的接驳报告。"],
 ["board","查看街机厅北墙的排行榜，记住榜首分数",2530,18,2005],
 ["archive","向西门报刊架的档案线人核对出勤记录"],
 ["yellow","检查街机厅南墙断电的 00 号机",2527,18,2016],
 ["jie","拿着旧票根，问阿杰最后一次维修的时间"],
 ["radio","回岗亭操作电台，用陆远榜首分数的前三位调频",2236,25,2022],
 ["case","在事故车驾驶室南侧搜查掉落的档案匣",2220,22,2028],
 ["su","回西门帐篷，请苏医生辨认交接记录"],
 ["man","回旧时光街机厅，把陆远留下的话带给小满"]
];
// Stable IDs preserve pre-expansion saves and the operator shortcuts.
const order=chapters.flat();
route.push(...districtRoute,...fieldRoutes,...lessons);
const reached=(step,id)=>order.indexOf(step)>=order.indexOf(id);
const pos=([,x,y,z])=>({x:x+.5,y,z:z+.5});
const near=(a,b,n)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2<=n*n;
const valid=p=>p?.isValid && p.dimension.id==="minecraft:overworld" &&
 !p.hasTag("daily_in_dungeon") && !p.hasTag("pvp:participant") && !p.hasTag("weekly:participant");
// Trial runs exist only for this connected operator. Normal progress, materials
// and chapter payouts never pass through the trial journal.
const trials=new Map();
const admin=p=>p?.isValid && (p.hasTag("admin") || Number(p.commandPermissionLevel)>=2 ||
 Number(p.playerPermissionLevel)>=2 || p.isOp?.()===true);
const stops=[
 ["到达101 · 林岚",2430,17,2017],["医疗帐篷",2429,17,2012],
 ["街机厅 · 小满",2528,17,2012],["街机厅 · 阿杰",2525,17,2007],
 ["街机挑战",2531,17,2008],["材料选择",2503,17,2020],["工作台制作",2503,17,2021],
 ["直升机站接警",2347,17,2015],["检查站 · 伤员",2237,24,2023],
 ["事故车 · 清理逃逸者",2237,24,2023],["搜查救援箱",2228,23,2028],
 ["岗亭包扎",2237,24,2023],["车尾核对运单",2226,22,2028],
 ["回城交付",2430,17,2017],["结局后闲聊",2430,17,2017],
 ["北墙排行榜",2529,17,2006],["西门出勤簿",2438,17,2025],["断电的00号机",2527,17,2015],
 ["阿杰的旧票根",2525,17,2007],["电台调频",2236,24,2023],["驾驶室档案匣",2221,22,2028],
 ["苏医生的笔迹",2429,17,2012],["小满的选择",2528,17,2012]
];
export function isTrial(p){
 if(!p || !trials.has(p.id))return false;
 if(admin(p))return true;
 trials.delete(p.id);try{p.removeTag("hope_trial_active");}catch{}
 return false;
}
stops.push(...districtStops,...fieldStops,...lessonStops);
function trialMove(p,step){
 if(!admin(p) || busy.has(p.id))return;
 if(p.hasTag("pvp:participant") || p.hasTag("weekly:participant") || p.hasTag("pvp:admission") ||
  p.hasTag("weekly:admission") || p.hasTag("daily_in_dungeon")){
  p.sendMessage("§e当前处于副本或比赛中，暂不能试跑。");return;
 }
 const prev=trials.get(p.id);
 if(step==="exit"){
  if(!prev)return p.sendMessage("§7当前没有试跑。");
  trials.delete(p.id);try{p.removeTag("hope_trial_active");}catch{}
  try{p.teleport(prev.home.location,{dimension:prev.home.dim,rotation:prev.home.rotation,checkForBlocks:true});}
  catch{p.sendMessage("§e原位置无法安全返回，已留在当前位置。");}
  p.sendMessage("§a已退出试跑，恢复正式剧情。");guide(p,state(p));return;
 }
 if(step===54)step=55;
 if(!Number.isInteger(step) || !stops[step])return;
 const home=prev?.home??{location:p.location,dim:p.dimension,rotation:p.getRotation()};
 const here=pos(stops[step]);
 const target=residents[route[step][0]];
 const face=target?pos(target):{x:route[step][2]??2430,y:here.y,z:route[step][4]??2015};
 try{
  p.teleport(here,{dimension:world.getDimension("overworld"),facingLocation:{...face,y:here.y+1.5}});
 }catch{p.sendMessage("§c传送失败，未切换剧情节点。");return;}
 const s={step,kills:reached(step,10)?5:0,trial:true};
 try{p.addTag("hope_trial_active");}catch{}
 trials.set(p.id,{s,home});greeted.add(p.id);
 guide(p,s);
 system.runTimeout(()=>{if(p.isValid && isTrial(p))tickChapter([p],true);},12);
}
async function trialMenu(p,arg){
 if(!admin(p))return;
 let choice=arg.trim();
 if(choice==="menu" || !choice){
  const form=new ActionFormData().title("§6主线 · 剧情试跑")
   .body("选择节点直接传送。试跑独立于正式进度。老陈首次发放真实材料，该次制作正常扣料，后续试跑模拟制作。退出返回原位，下线结束试跑。");
  for(const i of order)form.button(String(i).padStart(2,"0")+"  "+stops[i][0]);
  form.button("§c退出试跑 · 返回原位");
  const result=await form.show(p);
  if(result.canceled || !admin(p))return;
  choice=result.selection===stops.length?"exit":String(order[result.selection]);
 }
 if(choice==="exit")return trialMove(p,choice);
 if(!/^(?:0?[0-9]|[1-5][0-9]|60)$/.test(choice))return p.sendMessage("§e用法：/scriptevent hope:trial menu、0 至 60 或 exit");
 if(p.hasTag("daily_in_dungeon")){
  const result=await new ActionFormData().title("离开曙光谷？")
   .body("将按正常退出流程回收副本借用物品，恢复背包，不结算通关奖励。其他副本不受此操作影响。")
   .button("退出教程并试跑").button("留在副本").show(p);
  if(!result.canceled && result.selection===0 && admin(p) && p.hasTag("daily_in_dungeon"))
   p.runCommand("scriptevent daily:hope_trial_exit "+Number(choice));
  return;
 }
 trialMove(p,Number(choice));
}

export function state(p){if(isTrial(p))return trials.get(p.id).s;const saved=JSON.parse(p.getDynamicProperty(KEY)??'{"step":0,"kills":0}');if(saved.step===54)saved.step=55;return saved;}
function write(p,s){
 if(s.trial){if(isTrial(p))trials.get(p.id).s=s;return;}
 p.setDynamicProperty(KEY,JSON.stringify(s));
}
function goalArea(s){
 const [key]=target(s);
 if(key==="forest")return "秋日森林";
 if(key==="swamp")return "茅斯沼泽";
 if(key==="visit")return "私人营地";
 if(key==="field")return "动荡之城";
 if(key==="arena")return "封锁街区";
 if(s.step===60)return "联盟档案馆";
 if(s.step===51||[8,9,10,11,12,19,20].includes(s.step))return "西门公路";
 if((s.step>=23&&s.step<=37)||[39,42,45,53,59].includes(s.step))return "101开发区";
 return "快乐101";
}
export function hint(s){
 const [who,text,...coords]=target(s);
 if(s.step===58)return "进圈占点，打到比赛结算。输赢都算。\n§b指南针 → 战斗玩法 → 废土争夺战";
 if(s.step===56&&(!s.inField||s.foundFile))return text+"\n§b指南针 → 战斗玩法 → 动荡之城";
 if(s.step===6 && s.crafted)return "§e找老陈验收装备\n§7位置  2505 / 17 / 2020";
 const xyz=residents[who]?.slice(1,4)??coords;
 return "§e"+text+(s.step===9?"  "+s.kills+"/5":"")+(xyz.length?"\n§7位置  "+xyz.join(" / "):"");
}
function guide(p,s){
 progress(p,s);
 if(s.trial)p.sendMessage("§d[试跑] "+hint(s));
}
function remind(p,s){guide(p,s);p.sendMessage(journal.required(p,s)||hint(s));}
function advance(p,s,next,gifts=[],cost=[]){
 if(state(p).step!==s.step)return false;
 const blocked=journal.required(p,s);
 if(blocked){p.sendMessage(blocked);return false;}
 const updated={...s,step:next};
 if(!s.trial && (cost.length || gifts.length)){
  if(!trade(p,cost,gifts,()=>write(p,updated)))return false;
 }else write(p,updated);
 journey.sync(p,updated);
 try{journal.checkpoint(p,s,next);}catch(e){warnOnce("checkpoint",e);}
 guide(p,updated);

 return true;
}
function wardrobe(p){
 if(p.hasTag("hope_valley_clear"))return [];
 const eq=p.getComponent("minecraft:equippable"),bag=p.getComponent("minecraft:inventory").container;
 const owned=new Set([EquipmentSlot.Head,EquipmentSlot.Chest,EquipmentSlot.Legs].map(k=>eq?.getEquipment(k)?.typeId));
 for(let i=0;i<bag.size;i++)owned.add(bag.getItem(i)?.typeId);
 return ["beanie_black","flannel_red","jean_blue"].map(k=>"test_gun:cloth_"+k).filter(k=>!owned.has(k)).map(k=>[k,1]);
}
const busy=new Set();
async function panel(p,where,title,body,buttons,choose){
 const id=p.id;
 if(!valid(p) || busy.has(id) || !near(p.location,where,7))return;
 busy.add(id);
 try{
  const s=state(p);
  const ui=new ActionFormData().title("§6"+title).body(body);
  const stock=title.startsWith('老陈 · ')&&title!=='老陈 · 战术投掷物'&&near(where,pos(residents.chen),5);
  for(const b of buttons)ui.button(b);
  if(stock)ui.button('战术投掷物 · 每件 1,000 金币');
  ui.button("离开");
  let result;
  for(let attempt=0;attempt<5;attempt++){
   result=await ui.show(p);
   const reason=String(result.cancelationReason??result.cancellationReason??"").toLowerCase();
   if(!result.canceled || !reason.includes("busy"))break;
   if(attempt===4)return p.sendMessage("§e界面仍在占用，请关闭其他窗口再试。");
   await new Promise(resolve=>system.runTimeout(resolve,4));
   if(!valid(p)||!near(p.location,where,7)||state(p).step!==s.step||state(p).trial!==s.trial)return;
  }
  const {selection,canceled}=result;
  if(stock&&!canceled&&selection===buttons.length&&valid(p)&&near(p.location,where,7)){
   system.run(()=>chenShop(p,where));return;
  }
  if(canceled || !Number.isInteger(selection) || selection<0 || selection>=buttons.length ||
    !valid(p) || !near(p.location,where,7))return;
  const live=state(p);
  if(live.step===s.step && live.trial===s.trial)choose(selection,live);
 }catch(e){if(p.isValid)console.warn("[Hope101] "+e);}
 finally{busy.delete(id);}
}
function make(p,at,s){
 const options=plans.map(q=>q.name+"\n§8"+q.detail);
 if(s.crafted){
  const plan=findPlan(s.crafted);
  return panel(p,at,"老陈 · 验收","这件"+plan.name+"是你亲手做的吧？带上补给再去西门，别空着背包出城。",["备好外勤补给"],(_,v)=>advance(p,v,50));
 }
 const real=s.trial && s.realKit;
 return panel(p,at,"维修台 · 制作",
  (s.trial&&!real?"试跑模拟，不扣材料。":"挑一件顺手的，做完再来备点补给。")+"\n潜行使用工作台可打开普通合成界面。",options,(i,v)=>{
   const q=plans[i],out=[[q.id,1]];
   if(real){
    if(trade(p,q.cost,out,()=>write(p,{...v,step:50,crafted:q.id})))guide(p,state(p));
   }else if(advance(p,{...v,crafted:q.id},50,out,q.cost) && !v.trial)
    system.sendScriptEvent?.("daily:bench_v1",JSON.stringify([p.id,q.id,1]));
  });
}
export function recordHopeCraft(p,id,n=1){
 journal.craft(p,id,n);journey.record(p,id);
 if(!findPlan(id) || !valid(p))return;
 const s=state(p);
 if(s.step===50||reached(s.step,16))return;
 s.crafted=id;
 if(s.step===6){
  advance(p,s,50);
 }else write(p,s);
}
const freeRounds=new WeakMap();
export function freeHopePlay(p,machine){
 return !!(valid(p)&&machine?.isValid&&machine.getDynamicProperty("vol_arcade:hope101")&&
  (state(p).step===4||journey.clawLesson(p,machine)));
}
export function guestPayout(p,machine){
 const r=freeRounds.get(p);
 return isTrial(p)||freeHopePlay(p,machine)||(r?.cab===machine&&r.tick===system.currentTick);
}
export function endHopePlay(p,machine){
 if(!freeHopePlay(p,machine))return;
 freeRounds.set(p,{cab:machine,tick:system.currentTick});
 return journey.finishGame(p,machine);
}
// Scenes are selected per visitor. Never assign a player's objective to the
// shared NPC's default dialogue. Only a reply from the same session can pay out.
const sessions=new Map();
function dialogue(p,k,s){
 if(k==="zhou" && s.step===39 || k==="xu" && s.step===45)return ["handover","handover"];
 if(k==="lin" && s.step===14)return [s.ending==="wait"?"departure_wait":"departure","depart"];
 if(k==="zhou" && s.step===23)return ["step23","step23"];
 if(k==="zhou" && s.step===36)return ["step36","step36"];
 if(k==="xu" && s.step===30)return ["step30","step30"];
 if(k==="xu" && s.step===35)return ["step35","step35"];
 if(k==="zhou" || k==="xu")return [s.step>=37?"after":"idle","hint"];
 if(k==="chen" && (s.step===5 || s.step===6))
  return s.crafted?["check","check"]:(!s.kit?["kit","kit"]:["bench","hint"]);
 if(route[s.step][0]===k){
  if(s.step===0)return [p.hasTag("hope_valley_clear")?"return":"start","register"];
  return ["step"+s.step,"step"+s.step];
 }
 const finished={lin:14,su:12,man:5,jie:5,chen:7,chief:12,guard:12};
 if(k==="man" && s.step>=14 && reached(s.step,14) && s.ending)return [s.ending==="truth"?"remember":"waiting","hint"];
 let tag=reached(s.step,finished[k])?"after":"idle";
 if(k==="man" && s.board && !reached(s.step,5))tag="board";
 if(k==="jie" && s.step===4)tag="play";
 if(k==="guard" && s.step===9)tag="danger";
 return [tag,"hint"];
}
function available(p,k,npc){
 return valid(p) && npc?.isValid && npc.typeId===(loreIds[k]??("daily:hope_"+k)) &&
  npc.dimension.id===p.dimension.id && npc.hasTag("hope_resident") &&
  near(npc.location,pos(residents[k]),2) && near(p.location,npc.location,7);
}
function talk(p,k,npc){
 if(!available(p,k,npc) || busy.has(p.id))return;
 const s=state(p);
 if(journey.talk(p,k,npc,s))return;
 if(k==="archive" && s.step!==16){
  const scene=s.board?"lore_101_record":"lore_101_main";
  p.runCommand("dialogue open @e[type=daily:lore_npc_101,tag=hope_resident,r=7,c=1] @s "+scene);return;
 }
 const [tag,reply]=dialogue(p,k,s);
 if(reply!=="hint" && journal.required(p,s))return remind(p,s);
 const scene="hope_"+k+"_"+tag;
 sessions.set(p.id,{npc,k,reply,step:s.step,trial:trials.get(p.id),time:system.currentTick});
 try{
  const result=p.runCommand("dialogue open @e[type="+npc.typeId+",tag=hope_resident,r=7,c=1] @s "+scene);
  if(result.successCount>0)return;
 }catch(e){warnOnce(scene,e);}
 sessions.delete(p.id);
 p.sendMessage("§e暂时无法打开对话，请靠近后重试。");
}
const chenGoods=[
 ['sapi:pvp_frag','M67 手榴弹','清理感染者，动荡之城可破障'],
 ['sapi:pvp_flash','闪光弹','短暂致盲感染者和敌对守卫'],
 ['sapi:pvp_smoke','烟雾弹','遮挡视线，干扰附近感染者']
];
function chenShop(p,at){
 const balance=()=>world.scoreboard.getObjective('money')?.getScore(p)??0;
 return panel(p,at,'老陈 · 战术投掷物','每件 1,000 金币，点击购买一件。余额 '+balance()+' 金币。\n每格最多 4 件。安全区内禁用，野外共用 5 秒冷却。比赛中另行配发。',
  chenGoods.map(([,name,desc])=>name+' · 1,000 金币\n§7'+desc),i=>{
   const [item,name]=chenGoods[i],due=1000,board=world.scoreboard.getObjective('money');
   if(!board||balance()<due)return p.sendMessage('§e金币不足，每件需要 1,000 金币。');
   if(trade(p,[],[[item,1]],()=>{
    const money=board.getScore(p)??0;
    if(money<due)throw Error('金币不足');
    board.setScore(p,money-due);
   })){
    p.sendMessage('§a已购入 '+name+' ×1 §7· 花费 1,000 金币');
    try{p.playSound('random.orb',{volume:.55});}catch{}
   }
  });
}
function answer(p,reply){
 const saved=sessions.get(p.id);
 if(reply==='chen_store'){
  if(saved?.k!=='chen'||!available(p,'chen',saved.npc)||system.currentTick-saved.time>2400||saved.step!==state(p).step||saved.trial!==trials.get(p.id))return;
  sessions.delete(p.id);return chenShop(p,saved.npc.location);
 }
 if(!saved || (saved.reply!==reply && !(saved.step===22 && reply==="wait")) || !available(p,saved.k,saved.npc))return;
 sessions.delete(p.id);
 const s=state(p);
 if(system.currentTick-saved.time>2400 || saved.step!==s.step ||
   saved.trial!==trials.get(p.id) || dialogue(p,saved.k,s)[1]!==saved.reply)return;
 switch(reply){
  case "depart":return advance(p,s,23);
  case "step23":return advance(p,s,24);
  case "handover":
   if(saved.k==="zhou" && s.step===39)return journal.deliverRebuild(p,s);
   return system.runTimeout(()=>journal.hand(p,pos(residents[saved.k])),4);
  case "step30":return advance(p,s,45,[["ab_ve:bandage",1],["ab_ve:bottle_water",1],["ab_ve:adrenaline",1],["minecraft:white_wool",2],["minecraft:paper",2]]);
  case "step35":return advance(p,s,36);
  case "step36":return advance(p,s,37);
  case "register":return advance(p,s,1,wardrobe(p));
  case "step1":{
   const supplies=[["ab_ve:bottle_water",2],["ab_ve:bandage",2],["ab_ve:canned_beef_stew",1]];
   if(!advance(p,s,2,supplies)||s.trial)return;
   try{system.sendScriptEvent("sapi:reward_toast",JSON.stringify([p.id,supplies.map(([id,n])=>["item",n,id])]));}catch{}
   return;
  }
  case "step2":return advance(p,s,3);
  case "step3":return advance(p,s,4);
  case "kit":return s.trial?trialMaterials(p,s):advance(p,s,49);
  case "check":return advance(p,s,s.step===5?49:50);
  case "step7":return advance(p,s,8);
  case "step8":return advance(p,s,9);
  case "step11":return advance(p,s,12);
  case "step16":return advance(p,s,7);
  case "step18":return advance(p,s,5);
  case "step21":return advance(p,s,13);
  case "step13":return advance(p,s,22);
  case "wait":
  case "step22":{
   const truth=reply==="step22";
   p.sendMessage(truth?"§e小满 §f· 那就别擦掉他的名字了。我想一直记得他。":"§e小满 §f· 那等我破了纪录，你一定要帮我告诉他。");
   return advance(p,{...s,ending:truth?"truth":"wait"},14,[["ab_ve:canned_beef_stew",2],["ab_ve:bandage",3],["ab_ve:bottle_water",2]]);
  }
  case "hint":return remind(p,s);
 }
}

function trialMaterials(p,s){
 if(!s.trial||!isTrial(p))return;
 const issued=p.getDynamicProperty("hope:trial_materials");
 if(!trade(p,[],issued?[]:findPlan("test_gun:glock").cost,()=>{
  if(!issued)p.setDynamicProperty("hope:trial_materials",true);
  write(p,{...s,step:6,kit:true,realKit:!issued});
 }))return;
 guide(p,state(p));
 p.sendMessage(issued?"§e试跑材料已领过，本次模拟制作。":"§a试跑材料 · 铁锭 ×3、铜锭 ×1、木棍 ×2");
}
// Reuse the tutorial's reserved HUD slot, leaving the actionbar to vitals.
// The existing roster callback keeps it alive, no per-player polling loops.
const tracking=new Map(),toastUntil=new Map(),markerTicks=new Map(),reliefTags=new Map();
// Only change a public tag on stage/pin transitions. The spawn director still
// checks the actual location, so carrying a task elsewhere confers no benefit.
function syncRelief(p,s){
 const next=journal.relief(p,s),prev=reliefTags.get(p.id);
 if(prev===next)return;
 if(prev===undefined){
  for(const k of ["road","district","forest","swamp","forest_hunt","swamp_hunt"])
   if(k!==next&&p.hasTag("hope_job_"+k))p.removeTag("hope_job_"+k);
 }else if(prev)p.removeTag("hope_job_"+prev);
 if(next)p.addTag("hope_job_"+next);
 reliefTags.set(p.id,next);
}
const shortGoals=["到快乐101西门找林岚","找苏医生领补给","去街机厅找小满","和阿杰交谈","玩完一局街机",
 "到武器店找老陈","制作一件白色武器","到直升机站接警","询问岗亭伤员","清理逃逸感染者",
 "搜查车尾救援箱","返回岗亭包扎","核对车尾运单","向林岚交付运单","已完成","查看北墙排行榜","核对西门出勤簿","调查 00 号机","找阿杰核对票根","岗亭电台调频","搜查驾驶室档案匣","找苏医生辨认笔迹","回街机厅找小满"];
function progress(p,s){
 const id=p.id,was=tracking.get(id);
 syncRelief(p,s);
 const extra=journal.lines(p);
 if(journal.required(p,s) || !s || s.step===60 || (s.step===0 && !s.trial && !s.accepted)){
  if(extra && valid(p) && !p.hasTag("apoc:downed") && (toastUntil.get(id)??0)<=system.currentTick){
   tracking.set(id,s);
   try{p.onScreenDisplay.setTitle("【追踪】§6联盟委托"+extra,{subtitle:"",fadeInDuration:0,stayDuration:90,fadeOutDuration:2});}catch{}
   return;
  }
  if(was && (toastUntil.get(id)??0)<=system.currentTick)try{
   p.onScreenDisplay.setTitle("【追踪】",{subtitle:"",fadeInDuration:0,stayDuration:1,fadeOutDuration:0});
  }catch{}
  tracking.delete(id);return;
 }
 tracking.set(id,s);
 if(!valid(p) || p.hasTag("apoc:downed") || p.hasTag("test_gun:air_view") ||
    p.hasTag("daily_valley_camera") || (toastUntil.get(id)??0)>system.currentTick)return;
 const [k,title,...xyz]=target(s),check=s.step===6 && !!s.crafted;
 const dest=check?residents.chen:residents[k]??[k,...xyz];
 const a=p.location,b=pos(dest);
 const distance=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z));
 const action=s.owedTickets&&s.step===4||s.step===14||s.step===38||s.step>=46?title:s.step>=39?journal.info(s):s.step>=23?districtGoal(s):check?"找老陈验收":shortGoals[s.step];
 const search=s.step===41||s.step===44;
 const bearing=Math.atan2(b.x-a.x,-(b.z-a.z));
 const compass=["北","东北","东","东南","南","西南","西","西北"][(Math.round(bearing*4/Math.PI)+8)%8];
 const active=goalArea(s);
 const last=markerTicks.get(id);
 if(distance<26 && typeof p.spawnParticle==="function" && (!last||last.step!==s.step||system.currentTick-last.tick>=75)){
  markerTicks.set(id,{tick:system.currentTick,step:s.step});
  const npc=!!residents[k] || check;
  const icon=s.step===9||s.step===29?"risk":s.step===39||s.step===45||search?"turnin":npc?"talk":"inspect";
  const lift=npc?(k==="man"?1.94:2.29):1.32;
  try{p.spawnParticle("daily_events:quest_"+icon,{x:b.x,y:b.y+lift,z:b.z});}catch{}
 }
 const chapter=chapterOf(s),steps=chapters[chapter-1];
 const count=Math.max(0,steps.indexOf(s.step));
 const noArrow=(s.step===56&&!s.inField)||s.step===58||s.step===46||s.step===47;
 const place=s.step===56&&(!s.inField||s.foundFile)?"\n§b指南针 → 战斗玩法 → 动荡之城":s.step===58?"\n§b指南针 → 战斗玩法 → 废土争夺战":noArrow?"":"\n§b"+active+" "+(distance<4?"已到达":compass+" "+distance+" 格")+"  §7"+dest.slice(1,4).join(" / ");
 const text="【追踪】"+(s.trial?"§d试跑  ":"")+"§6第"+["","一","二","三"][chapter]+"章 §f"+headings[chapter]+" §7"+count+"/"+(steps.length-1)+"\n§e"+action+
  (s.step===9?"  §f"+s.kills+"/5":"")+place+extra;
 try{p.onScreenDisplay.setTitle(text,{subtitle:"",fadeInDuration:0,stayDuration:90,fadeOutDuration:2});}catch{}
}
// Step zero is the playable check-in. Keep Lin's dialogue and its one-time rewards.
function acceptArrival(p,s){
 if(s.step!==0 || s.accepted || s.trial || isTrial(p) || !valid(p) || !p.hasTag("hope_valley_clear"))return false;
 const accepted={...s,accepted:true};
 write(p,accepted);
 greeted.add(p.id);
 guide(p,accepted);
 return true;
}
function restoreProgress(p){
 if(p?.isValid&&!isTrial(p))try{p.removeTag("hope_trial_active");}catch{}
 if(!p?.isValid)return;
 journal.restore(p);journey.resume(p);
 const s=state(p);
 if(!acceptArrival(p,s))progress(p,s);
}
function nameResident(npc,key){
 const label=residents[key][0];
 const initial=loreIds[key]?"lore_"+(key==="archive"?"101":key)+"_main":"hope_"+key+"_idle";
 // Bedrock can restore the generic NPC name after a spawn or chunk load.
 try{
  const data=npc.getComponent("minecraft:npc");
  if(data && data.name!==label)data.name=label;
 }catch{}
 try{if(npc.nameTag!==label)npc.nameTag=label;}catch{}
 try{
  if(!npc.hasTag("hope_named_v2")){
   const r=npc.runCommand("dialogue change @s "+initial);
   if(r.successCount>0)npc.addTag("hope_named_v2");
  }
 }catch{}
}
// The exported map stores legacy block palettes. Resolve add-on states after
// the packs load, replacing only the marked rescue props on this truck.
let truckReady=false;
function installTruck(dim){
 const hatch=dim.getBlock({x:2225,y:24,z:2026});
 const base=dim.getBlock({x:2227,y:22,z:2026});
 if(hatch?.typeId!=="minecraft:iron_block" || !base || !/:(?:planks|dark_oak_planks)$/.test(base.typeId))return;
 const desk=dim.getBlock({x:2236,y:24,z:2022});
 const radio=dim.getBlock({x:2236,y:25,z:2022});
 const files=dim.getBlock({x:2220,y:22,z:2028});
 if(!desk || !radio || !files)return;
 if(desk.isAir && radio.isAir)desk.setType("minecraft:dark_oak_planks");
 if(desk.typeId==="minecraft:dark_oak_planks" && radio.isAir)
  radio.setPermutation(BlockPermutation.resolve("daily:archive_radio",{"daily:facing":2}));
 if(files.isAir)files.setPermutation(BlockPermutation.resolve("daily:archive_file",{"daily:facing":2}));
 const cargo=dim.getBlock({x:2227,y:23,z:2026});
 const label=dim.getBlock({x:2227,y:23,z:2027});
 const note=dim.getBlock({x:2226,y:24,z:2026});
 if(!cargo||!note||!label)return;
 const sign=b=>/^minecraft:(?:[a-z_]+_)?wall_sign$/.test(b.typeId);
 const cooler=BlockPermutation.resolve("daily:archive_cooler",{"daily:facing":2});
 const paper=BlockPermutation.resolve("daily:archive_wall_notice",{"daily:facing":3});
 if(cargo.typeId==="minecraft:hay_block" && (sign(label)||label.isAir)){
  if(sign(label))label.setType("minecraft:air");
  cargo.setPermutation(cooler);
 }
 if(sign(note))note.setPermutation(paper);
 truckReady=radio.typeId==="daily:archive_radio" && files.typeId==="daily:archive_file" && cargo.typeId==="daily:archive_cooler" && note.typeId==="daily:archive_wall_notice";
}
function truckTarget(block){
 const {x,y,z}=block.location;
 if(x===2236 && y===25 && z===2022 && block.typeId==="daily:archive_radio")return "radio";
 if(x===2220 && y===22 && z===2028 && block.typeId==="daily:archive_file")return "case";
 if(z!==2026)return;
 if(x===2227 && y===23 && block.typeId==="daily:archive_cooler")return "box";
 if(x===2226 && y===24 && block.typeId==="daily:archive_wall_notice")return "manifest";
}
function site({x,y,z}){
 if(x===2502 && y===17 && z===2020)return "bench";

 if(z===2005 && y===18 && x>=2529 && x<=2531)return "board";
 if((z===2016 || z===2017) && x>=2527 && x<=2528 && y>=17 && y<=19)return "yellow";
}
function inspect(p,where,key){
 if(!valid(p) || !near(p.location,where,7))return;
 const s=state(p);
 if(key==="bench"){if(s.step===6)make(p,where,s);else journey.workshop(p,where,s);return;}
 if(key==="yellow" && s.step===17){
  try{p.playSound("ambient.cave",{volume:.28});}catch{}
  return panel(p,where,"00 号机 · 退币槽","电源线已经剪断。退币槽里压着一张旧车票，折痕沾着白胶布。背面铅笔写着：「电台坏了就看榜首，前三位，末位是小数。」",["取出票根交给阿杰"],(_,v)=>advance(p,v,18));
 }
 if(key==="yellow"){
  p.sendMessage("§e00 号机 §7· 电线断了。把耳朵贴近柜门，能听到另一头有人踩过潮湿地毯的声音。");
  try{p.playSound("ambient.cave",{volume:.28});}catch{}return;
 }
 if(key==="board"){
  if(s.step===15)return panel(p,where,"旧时光 · 历史纪录","01  陆远    98500\n02  林岚    76200\n03  小满    12500\n\n木牌背面有一行小字。「东西留在南墙那台永远不开机的机器里。」",["记下榜首分数"],(_,v)=>{
   if(!v.trial)p.addTag("hope_scoreboard");
   advance(p,{...v,board:true},17);
  });
  if(!s.board)write(p,{...s,board:true});
  if(!s.trial)p.addTag("hope_scoreboard");
  p.sendMessage("§6旧时光 · 历史纪录\n§f01  陆远   98500\n02  林岚   76200\n03  小满   12500\n§7背面写着「末班车的事，问西门报刊架的线人。」");return;
 }
 if(route[s.step][0]!==key)return guide(p,s);
 if(key==="radio")return panel(p,where,"检查站电台 · 末班车","沙沙声里夹着两声短哨。旧票根上写着：「看榜首，前三位，末位是小数。」\n\n陆远 98500　林岚 76200　小满 12500",["76.2 MHz","98.5 MHz","12.5 MHz","查看旧票根"],(i,v)=>{
  if(i===3)return p.sendMessage("§6票根背面 §f榜首陆远 98500 分。取前三位，末位是小数。");
  if(i!==1){p.sendMessage("§7只有一阵杂音。再翻翻那张旧票根吧。");return;}
  try{p.playSound("random.click");}catch{}
  p.sendMessage("§6旧录音 · 陆远 §f「车上只有三个。副驾底下那份留给小满。告诉她，输了也别拔电源，分数还没存呢。」");
  advance(p,v,20);
 });
 if(key==="case")return panel(p,where,"副驾档案匣 · 两张交接单","白联上，第四栏写着「样本」。蓝色复写联上却是「乘客 · 儿童一名」。两张纸盖着同一个章。\n\n右下角有一行很小的字：换票人，陆远。",["带走两张交接单"],(_,v)=>advance(p,v,21));
 if(key==="box")return panel(p,where,"救援物资","封条破了。箱底还压着一只没拆封的急救包。",["取出急救包 · 任务物品"],(_,v)=>advance(p,v,11));
 panel(p,where,"运单 101-073","转运样本  04  /  现场回收  03\n第四舱  已签收\n签收地  北桥候车亭\n\n签收栏的墨水已经干透。车门内侧却还挂着一把没用过的锁。",["抄下编号，去岗亭核对电台"],(_,v)=>advance(p,v,19));
}
const cached=new Map(), greeted=new Set();
let installGames;
export function bindArcade(fn){installGames=fn;}
function ensureResident(dim,key){
 const [name,,,,yaw]=residents[key],here=pos(residents[key]);
 const current=cached.get(key);
 if(current?.isValid){
  if(current.nameTag!==name)nameResident(current,key);
  if(!near(current.location,here,.4))current.teleport(here,{rotation:{x:0,y:yaw}});
  return;
 }
 if(!dim.getBlock(here)?.isAir)return;
 const type=loreIds[key]??("daily:hope_"+key);
 const found=dim.getEntities({type,location:here,maxDistance:3});
 const npc=found.shift()??dim.spawnEntity(type,here,{initialRotation:yaw});
 for(const duplicate of found)if(duplicate.hasTag("hope_resident"))duplicate.remove();
 npc.addTag("hope_resident");npc.addTag("sapi_npc");
 nameResident(npc,key);
 system.run(()=>{if(npc.isValid)nameResident(npc,key);});
 cached.set(key,npc);
}
const loreIds={archive:"daily:lore_npc_101",forest:"daily:lore_npc_forest",swamp:"daily:lore_npc_swamp"};
const journey=makeJourney({state,write,valid,isTrial,advance,guide,panel,near});
const journal=makeJournal({valid,state,advance,guide,write,panel,trade,isTrial,refresh:progress,arenaLesson:p=>journey.arenaLesson(p),goalArea,hint,chapters,headings,chapterOf});
const district=createDistrict({state,advance,write,guide,panel,valid,trade,isTrial,room:journal.room});
const offices=Object.keys(residents).filter(k=>!districtPeople[k] && k!=="forest" && k!=="swamp");
// Called by the existing 4-second environmental scheduler. Only one lookup
// per untracked site, shared across everyone in town. No forced chunk loads.
export function tickChapter(roster,arrivalOnly=false){
 const wanted=new Set();
 let dim,arcade=false,needed=0,truck=false,districtNeed=0;
 const visited=new Set();
 for(const p of roster){
  if(!p?.isValid)continue;
  if(!arrivalOnly && tracking.has(p.id)){
   const tracked=tracking.get(p.id);
   if(tracked.trial && !isTrial(p))progress(p,state(p));
   else progress(p,tracked);
  }
  const loc=p.location;
  const live=tracking.get(p.id);
  if(live&&[49,51].includes(live.step)&&valid(p))journey.install(p,live);
  if(districtNear(loc) && valid(p)){
   dim=p.dimension;
   for(const k of ["zhou","xu"])if(near(loc,pos(residents[k]),28))wanted.add(k);
   const cell=Math.floor(loc.x/12)+","+Math.floor(loc.z/12);
   if(!visited.has(cell)){visited.add(cell);district.install(dim,loc);}
   const s=state(p);
   districtNeed=Math.max(districtNeed,district.needed(p,s));
   if(!greeted.has(p.id)){
    greeted.add(p.id);
    if(s.step===14)guide(p,s);
    else if(s.step>=23 && s.step!==38)guide(p,s);
   }
   continue;
  }
  if(Math.abs(loc.x-3645)<26 && Math.abs(loc.z-2281)<26 && valid(p)){
   dim=p.dimension;wanted.add("forest");journal.visit(p,"forest");continue;
  }
  if(Math.abs(loc.x-2039)<26 && Math.abs(loc.z-2891)<26 && valid(p)){
   dim=p.dimension;wanted.add("swamp");journal.visit(p,"swamp");continue;
  }
  if(loc.x<2186 || loc.x>2560 || loc.z<1976 || loc.z>2064 || loc.y<0 || loc.y>55 || !valid(p))continue;
  dim=p.dimension;
  for(const key of offices)if(!wanted.has(key) && near(loc,pos(residents[key]),26))wanted.add(key);
  if(!arcade && near(loc,{x:2530,y:17,z:2010},20))arcade=true;
  if(roadside(p)){
   truck=true;
   const s=state(p);
   if(s.step===9&&!journal.required(p,s))needed=Math.max(needed,5-s.kills);
  }
  if(!greeted.has(p.id) && (near(loc,pos(residents.lin),23) || roadside(p) || near(loc,{x:2530,y:17,z:2010},20))){
   greeted.add(p.id);
   const s=state(p);
   guide(p,s);
  }
 }
 if(truck && !truckReady)try{installTruck(dim);}catch(e){warnOnce("truck",e);}
 if(!arrivalOnly){refreshRoad(dim,needed);district.sync(dim,districtNeed);}
 for(const key of wanted){
  try{ensureResident(dim,key);}catch(e){warnOnce(key,e);}
 }
 if(arcade && installGames)try{installGames(dim);}catch(e){warnOnce("arcade",e);}
}
const warned=new Set();
function warnOnce(key,e){if(!warned.has(key)){warned.add(key);console.warn("[Hope101] "+key+" "+e);}}
export function initChapter(){
 district.init();
 world.afterEvents.playerSpawn?.subscribe(({player})=>restoreProgress(player));
 system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!=="sapi:reward_toast" || !tracking.size)return;
  try{
   const [id,rows]=JSON.parse(e.message);
   if(tracking.has(id))toastUntil.set(id,system.currentTick+(rows==="hold"?2440:rows==="resume"?10:Math.min(200,32*(rows.length||1))));
  }catch{}
 },{namespaces:["sapi"]});
 initRoad(p=>valid(p) && state(p).step===9 && !journal.required(p,state(p)),p=>{
  const s=state(p);
  if(s.step!==9)return;
  s.kills++;
  if(s.kills>=5)advance(p,s,51);
  else{write(p,s);progress(p,s);}
 });
 world.afterEvents.playerLeave.subscribe(({playerId})=>{journal.forget(playerId);markerTicks.delete(playerId);reliefTags.delete(playerId);greeted.delete(playerId);busy.delete(playerId);trials.delete(playerId);tracking.delete(playerId);sessions.delete(playerId);toastUntil.delete(playerId);});
 world.beforeEvents.playerInteractWithEntity.subscribe(e=>{
  const id=e.target.typeId;
  const clerk=id==="daily:lore_npc_101" && e.target.hasTag("hope_resident");
  if(!clerk && !id.startsWith("daily:hope_"))return;
  const key=clerk?"archive":id.slice(11),p=e.player,npc=e.target;
  if(!residents[key])return;
  e.cancel=true;
  system.run(()=>talk(p,key,npc));
 });
 world.beforeEvents.playerInteractWithBlock.subscribe(e=>{
  const where=e.block.location,point=districtSite(e.block);
  const crate=journey.boxIndex(e.block);
  if(crate>=0&&valid(e.player)){
   const p=e.player;
   e.cancel=true;
   if(e.isFirstEvent!==false)system.run(()=>journey.openBox(p,where,crate));
   return;
  }
  if(point && valid(e.player)){
   const p=e.player;
   if(point==="anvil"){
    if(p.isSneaking||state(p).step!==42)return;
    e.cancel=true;
    if(e.isFirstEvent!==false)system.run(()=>{if(valid(p)&&state(p).step===42)journal.hand(p,where);});
    return;
   }
   if(point==="work" && (p.isSneaking || state(p).step!==27))return;
   e.cancel=true;
   if(e.isFirstEvent!==false)system.run(()=>district.interact(p,where,point));
   return;
  }
  const key=truckTarget(e.block)??site(where);
  if(!key || !valid(e.player))return;
  const p=e.player;
  if(key==="bench" && (p.isSneaking || ![6,49,50,52].includes(state(p).step)))return;
  e.cancel=true;
  if(e.isFirstEvent!==false)system.run(()=>inspect(p,where,key));
 });
 system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.sourceEntity?.typeId==="minecraft:player"){
   const p=e.sourceEntity;
   if(e.id==="hope:lesson"){journey.lesson(p,e.message);return;}
   if(e.id==="hope:arrival" && e.message==="valley"){
    if(p.isValid)acceptArrival(p,state(p));
    return;
   }
   if(e.id==="daily:vending_buy" || (e.id==="hope:purchase" && e.message==="paid")){journal.purchase(p);return;}
   if(e.id==="hope:daily"){try{journal.daily(p,e.message);}catch(err){warnOnce("daily",err);}return;}
   if(e.id==="hope:field"){journal.credit(p,e.message);return;}
   if(e.id==="hope:board"){
    const k=e.message.trim();
    if(k!=="forest" && k!=="swamp")return;
    try{
     if(!valid(p))return p.sendMessage("§e请先离开当前活动，再来接取委托。");
     if(!near(p.location,pos(residents[k]),7))return p.sendMessage("§e请靠近"+residents[k][0]+"再交谈。");
     const s=state(p),start=k==="forest"?40:43;
     if(s.step===start){
      if(!advance(p,s,start+1))return;
      if(k==="forest"){
       // Let the native NPC dialogue close before showing the accepted objective.
       const at=pos(residents[k]);
       system.runTimeout(()=>{
        if(!valid(p)||!near(p.location,at,7))return;
        const live=state(p);
        if(live.step===41&&live.trial===s.trial)journal.hand(p,at);
       },4);
      }else p.sendMessage("§a已接取沼泽调查。清理 10 名感染者、搜查 2 个物资箱，阅读《泡水的运输记录》。");
      return;
     }
     if(!reached(s.step,start))p.sendMessage("§7此处主线尚未解锁。当前目标\n"+hint(s));
     system.runTimeout(()=>{
      if(valid(p) && near(p.location,pos(residents[k]),7) && state(p).step===s.step)journal.board(p,k);
     },4);
    }catch(err){warnOnce("board",err);p.sendMessage("§e委托未打开，请重新与我交谈。");}
    return;
   }
   if(e.id==="hope:book"){
    system.runTimeout(()=>{if(valid(p)){journal.restore(p);journey.resume(p);journal.book(p);}},4);
    return;
   }
   if(e.id==="hope:hub"){system.runTimeout(()=>{journal.restore(p);journey.resume(p);journal.hub(p);},4);return;}
   if(e.id==="hope:crafted"){
    const [id,n]=e.message.split(" ");journey.record(p,id);journal.craft(p,id,Math.max(1,Math.min(64,Number(n)||1)));return;
   }
  }
  if(e.id==="hope:district" && e.sourceEntity?.typeId==="minecraft:player"){
   district.signal(e.sourceEntity,e.message);return;
  }
  if(e.id==="hope:talk" && e.sourceEntity?.typeId==="minecraft:player"){
   const p=e.sourceEntity,reply=e.message;
   try{answer(p,reply);}catch(err){warnOnce("answer",err);p.sendMessage("§e未完成交接，请重新交谈。");}
   return;
  }
  if(e.id==="hope:trial" && e.sourceEntity?.typeId==="minecraft:player"){
   const actor=e.sourceEntity,arg=e.message??"";
   system.run(()=>trialMenu(actor,arg).catch(e=>warnOnce("trial",e)));return;
  }
  if(e.id!=="hope:journal" || e.sourceEntity?.typeId!=="minecraft:player")return;
  const p=e.sourceEntity;
  system.run(()=>{
   if(!p.isValid)return;
   const s=state(p);guide(p,s);
   const info=[s.step===49?"回收 "+(s.recycled||0)+"/500 金币 · 半成品 "+(s.parts?.length||0)+"/2\n铜块交给全球商店，材料带回老陈的工作台。":"",
    s.step===56?"指南针 → 战斗玩法 → 动荡之城 → L04 · 渡口哨所教学。用枪射击门板或木墙，再打破补给箱，选择「携转运单撤离」。":"",
    s.step===58?"占点、助攻、救援、击败任选一种，正常完赛。输赢都算。":"",
    s.board?"旧时光排行榜 · 陆远的纪录尚未被打破":"",reached(s.step,15)?"已陪小满玩过街机":"",
    reached(s.step,16)?"已完成装备制作":"",s.step===11?"携带中 · 急救包":"",reached(s.step,19)?"运单副本 · 101-073":""].filter(Boolean);
   new ActionFormData().title(chapterTitle(s)).body((journal.required(p,s)||hint(s))+"\n\n§f"+info.join("\n")).button("返回任务中心").show(p)
    .then(r=>{if(!r.canceled && p.isValid)p.runCommand("scriptevent hope:hub");}).catch(()=>{});
  });
 },{namespaces:["hope","daily"]});
}
