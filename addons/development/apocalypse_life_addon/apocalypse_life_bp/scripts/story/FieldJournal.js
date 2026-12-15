import { system, EquipmentSlot } from "@minecraft/server";
import { pages, volumes, operations } from "./Records.js";

// One per-player file, no dimension scans or background timers. Lifetime
// counters and daily jobs deliberately have separate reset boundaries.
const FILE="hope:journal_v1";
const day=()=>Math.floor((Date.now()+28800000)/86400000);
const names={forest:"秋日森林",swamp:"茅斯沼泽"};
const localCues={forest:"老守林人",swamp:"黑沼摆渡人"};
const meet={forest:[3645,21,2281],swamp:[2039,17,2891]};
const newGoals=[
 ["zhou","上交重建物资 · 周建国"],
 ["forest","秋日森林 · 找老守林人接洽"],
 ["forest","秋日森林 · 清理林道"],
 ["anvil","使用工作台旁的铁砧修理装备",2347,29,1258],
 ["swamp","茅斯沼泽 · 找黑沼摆渡人接洽"],
 ["swamp","搜查渡口 · 向摆渡人交接"],
 ["xu","交给许念 3 卷绷带"]
];
export const fieldStops=[[2374,29,1266],[3641,22,2278],[3641,22,2278],[2346,29,1258],[2041,17.5,2888],[2041,17.5,2888],[2375,29,1277]].map((a,i)=>[newGoals[i][1],...a]);
export const fieldRoutes=newGoals;
const blueEquipment=new Set(["test_gun:armor_epic_ghillie_suit", "test_gun:armor_gorka_bottom", "test_gun:armor_jpc_2", "test_gun:armor_night_vision", "test_gun:armor_oc_amp", "test_gun:armor_police_vest", "test_gun:armor_wasp_boots", "test_gun:armor_wasp_mask", "test_gun:armor_wasp_pants", "test_gun:armor_wasp_rig", "test_gun:arx", "test_gun:deagle", "test_gun:m1014", "test_gun:m79", "test_gun:p90", "test_gun:rpk", "test_gun:shotgun", "test_gun:svd"]);
const epicChoices=[["机械数据芯片","test_gun:part_mech_chip"],["电子科技资料","test_gun:part_tech_data"],["战术外骨骼伺服核心","test_gun:part_exo_core"]];
const logs=["oak","birch","spruce","jungle","acacia","dark_oak","mangrove","cherry","pale_oak"].map(k=>"minecraft:"+k+"_log").concat("minecraft:log","minecraft:log2");
const rebuild=[["logs",32],["minecraft:cobblestone",24],["minecraft:iron_ingot",8],["test_gun:part_mechanical",3]];
const medicine=[["ab_ve:bandage",3]];
const labels={"logs":"任意原木","minecraft:cobblestone":"圆石","minecraft:iron_ingot":"铁锭","test_gun:part_mechanical":"机械零件","test_gun:part_fabric_rag":"碎布","test_gun:part_nylon":"尼龙布","test_gun:part_plastic":"塑料","test_gun:part_tape":"工业胶带","ab_ve:bandage":"绷带"};
const armors=["goggles_black","goggles_red","bdu_woodland_top","bdu_woodland_bottom","gasmask","analyzer","night_goggles","hazmat_top"].map(n=>"test_gun:armor_"+n);
const bandage=[["minecraft:white_wool",1],["minecraft:paper",1]];
const lenses=colour=>[["minecraft:"+colour+"_stained_glass_pane",2],["minecraft:string",1],["test_gun:part_fabric_rag",1]];
function fieldState(p){
 const v=JSON.parse(p.getDynamicProperty(FILE)||"{}");
 v.pages??=[];v.counts??={};v.marks??={};
 if(v.day!==day()){
  v.day=day();v.claimed=[];v.today={};v.pin=null;
 }
 return v;
}
function persist(p,v){p.setDynamicProperty(FILE,JSON.stringify(v));}
function ready(p,k){
 const q=meet[k],a=p.location;
 return q && (q[0]+.5-a.x)**2+(q[1]-a.y)**2+(q[2]+.5-a.z)**2<=49;
}
function send(p,x){try{p.runCommand("scriptevent sapi:quest "+x);}catch{}}
function mark(p,v,k){
 if(v.marks[k])return;
 v.marks[k]=true;
 send(p,"first|"+k);
}
function addPage(p,v,id){
 if(id<0 || id>=pages.length || v.pages.includes(id))return;
 v.pages.push(id);
 if(id===11||id===17)p.sendMessage("§6新档案 · "+pages[id][0]+" §7在任务中心阅读");
 if(v.pages.length>=5)mark(p,v,"records");
}
function cards(v,area){
 const forest=area==="forest";
 const sets=forest?[
  ["冬季储备",[["logs",64]]],["缝补防寒服",[["test_gun:part_fabric_rag",5],["test_gun:part_nylon",2]]]
 ]:[["修补渡船",[["test_gun:part_plastic",4],["test_gun:part_tape",2]]],["急救库存",[["ab_ve:bandage",3]]]];
 const [name,cost]=sets[v.day%2];
 return [
  {title:name,cost},
  {title:forest?"清理林道":"清理浅滩",kind:"kill",need:forest?12:10},
  {title:forest?"林场寻物":"打捞遗物",kind:"box",need:3}
 ].map((q,i)=>({...q,key:area+i,n:Math.min(q.need||0,v.today[area+q.kind]||0),done:v.claimed.includes(area+i)}));
}
function stock(p,cost){
 const bag=p.getComponent("minecraft:inventory").container,items=new Map(),rows=[],protectedIds=new Set();
 for(let i=0;i<bag.size;i++){
  const x=bag.getItem(i);
  if(!x)continue;
  if(x.lockMode==="slot"||x.nameTag||x.getLore().length){protectedIds.add(x.typeId);continue;}
  items.set(x.typeId,(items.get(x.typeId)||0)+x.amount);
 }
 const amounts=[];
 for(const [id,n] of cost){
  let left=n;
  for(const t of id==="logs"?logs:[id]){
   const take=Math.min(left,items.get(t)||0);
   if(take){rows.push([t,take]);left-=take;}
   if(!left)break;
  }
  const protectedStock=left && (id==="logs"?logs:[id]).some(t=>protectedIds.has(t));
  amounts.push({ok:!left,text:(left?"§e":"§a✓ ")+labels[id]+"  "+(n-left)+"/"+n+
   (left?"  还差 "+left:"")+(protectedStock?"（锁定、改名或带说明的物品未计入）":"")});
 }
 return {rows,ok:amounts.every(a=>a.ok),text:amounts.map(a=>a.text).join("\n")};
}
function worn(p,id){
 const eq=p.getComponent("minecraft:equippable");
 return [EquipmentSlot.Head,EquipmentSlot.Chest,EquipmentSlot.Legs,EquipmentSlot.Feet].some(slot=>eq?.getEquipment(slot)?.typeId===id);
}
function later(fn){system.runTimeout(fn,3);}
export function makeJournal({valid,state,advance,guide,write,panel,trade,isTrial,refresh,arenaLesson,goalArea,hint,chapters,headings,chapterOf}){
 const status=new Map();
 function fold(p,v=fieldState(p)){
  const row=v.pin && cards(v,v.pin.area).find(q=>q.key===v.pin.key&&!q.done);
  const prev=status.get(p.id)??{};
  prev.job=row?"§a◆ "+row.title+(row.cost?" · 待上交":"  "+row.n+"/"+row.need):"";
  if(v.pin?.key==="lost_pack"&&!v.side?.done)
   prev.job="§b◆ 秋日森林 · "+(!v.side?"找老守林人":v.side.elite>=2&&v.side.box>=3?"归还背包":"特殊感染者 "+v.side.elite+"/2  搜箱 "+v.side.box+"/3");
  prev.relief=row?v.pin.area+(row.kind==="kill"?"_hunt":""):"";
  prev.day=v.day;status.set(p.id,prev);
 }
 const needsShop=p=>p.hasTag("hope_shop_intro")&&!p.hasTag("hope_shopped");
 const needsStreet=p=>p.hasTag("hope_ch3_arena")&&p.hasTag("hope_pvp_intro")&&!p.hasTag("hope_pvp_done");
 function required(p,s){
  if(!s||s.trial||s.step<2||s.step>22)return "";
  if(needsShop(p))return "§b第一次采购 · 在全球商店或贩卖机用金币购买一件商品，再继续主线。";
 
  return "";
 }
 function lines(p){
  const a=status.get(p.id)??{};
  if(isTrial(p))return "";

  const today=new Date(Date.now()+28800000).toISOString().slice(0,10);
  const view=[];
  if(needsShop(p))view.push("§b◇ 必做 · 全球商店或贩卖机用金币购物 0/1");
  if(view.length<2 && a.day===day() && a.job)view.push(a.job);
  if(view.length<2 && a.date===today && a.daily)view.push(a.daily);
  return view.length?"\n"+view.join("\n"):"";
 }
 function daily(p,raw){
  const [date,activity,q]=JSON.parse(decodeURIComponent(raw)),st=status.get(p.id)??{};
  st.date=date;
  st.daily=q&&activity<100?"§a◇ "+q[0].replace(/ ×\d+$/,"")+"  "+q[1]+"/"+q[2]+"  §7活跃 "+activity:"";
  status.set(p.id,st);
  if(!isTrial(p))refresh(p,state(p));
 }
 function visit(p,k){
  if(!valid(p)||isTrial(p)||p.hasTag("hope_"+k+"_visit"))return;
  const v=fieldState(p);mark(p,v,k);addPage(p,v,k==="forest"?10:16);
  persist(p,v);p.addTag("hope_"+k+"_visit");
 }
 function purchase(p){
  if(isTrial(p)||p.hasTag("hope_shopped")||!p.hasTag("hope_shop_intro"))return;
  const v=fieldState(p);mark(p,v,"purchase");persist(p,v);
  p.addTag("hope_shopped");p.removeTag("hope_shop_intro");
  refresh(p,state(p));
 }
 function shopping(p,announce){
  if(p.hasTag("hope_shopped")||p.hasTag("hope_shop_intro"))return;
  p.addTag("hope_shop_intro");
  if(announce)p.sendMessage("§6苏医生 §f路过售货机，给自己买瓶水。全球商店也有卖。");
 }
 function checkpoint(p,s,next){
  if(s.trial)return;
  const v=fieldState(p);
  if(next===2)shopping(p,true);
  if(next===1)addPage(p,v,0);
  if(next===17)addPage(p,v,1);
  if(next===18)addPage(p,v,2);
  if(next===19)addPage(p,v,3);
  if(next===21)addPage(p,v,4);
  if(next===25)addPage(p,v,5);
  if(next===14||next===38){for(let i=0;i<(next===14?5:10);i++)if(!v.pages.includes(i))addPage(p,v,i);}
  if(next===38)addPage(p,v,9);
  if(next===14||next===38)mark(p,v,next===14?"chapter1":"chapter2");
  if(next===23 && !p.hasTag("hope_exploring"))p.addTag("hope_exploring");
  if(next===60){mark(p,v,"chapter3");p.sendMessage("§6第三章 · 第十八个人  §a已完成\n§f转运单最后一栏写着「黑雨医院」。");}
  // Major handoffs only. Chapter completions use the battle pass one-shot cue.
  if(next!==s.step&&((s.step===47&&[48,15].includes(next))||
      (s.step===6&&next===50)||(s.step===11&&next===12)||
      (s.step===28&&next===29)||(s.step===34&&next===35)||
      (s.step===52&&[43,53].includes(next))||(s.step===56&&next===57)))send(p,"sound|task");
  persist(p,v);
 }
 function room(p,i){
  if(isTrial(p))return;
  const v=fieldState(p);addPage(p,v,6+i);persist(p,v);
 }
 function restore(p){
  if(!valid(p)||isTrial(p))return;
  const file=fieldState(p);
  const step=state(p).step;
  if(step>=2&&step<=22&&!file.marks.purchase)shopping(p,false);

  fold(p,file);
 }
 function relief(p,s){
  const a=status.get(p.id);
  if(!valid(p)||s.trial||p.hasTag("daily_valley_camera"))return "";
  if(s.step===41 || s.step===44)return s.step===41?"forest_hunt":"swamp_hunt";
  if(s.step===40 || s.step===43)return s.step===40?"forest":"swamp";
  if([8,9,10,11,12,19,20].includes(s.step))return "road";
  if(s.step>=23&&s.step<=37||[39,42,45].includes(s.step))return "district";
  return a?.day===day()?a.relief||"":"";
 }
 const forestDone=s=>(s.forestKills||0)>=8&&(s.forestBoxes||0)>=3;
 const diaryHint="打开任务中心 → 阅读《运输队日记 · 下》 → 点「读完，记入笔记」。";
 function forestGuide(s,v){
  const diary=v.read?.includes(11)?"§a《运输队日记 · 下》已读":v.pages.includes(11)?"§e"+diaryHint:"§e打开秋日森林的第一个物资箱，找到《运输队日记 · 下》，再到任务中心阅读。";
  return "§6秋日森林\n§r击败感染者  "+(s.forestKills||0)+"/8    打开物资箱  "+(s.forestBoxes||0)+"/3\n"+diary;
 }
 function credit(p,raw){
  if(!p?.isValid||isTrial(p))return;
  const [area,kind]=raw.split(" "),v=fieldState(p);
  if(area==="archive"){
   const n=operations.indexOf(kind);if(n>=0){addPage(p,v,22+n);persist(p,v);}return;
  }
  if(!valid(p)||!names[area]||!["kill","elite","box"].includes(kind))return;
  const s=state(p),forest=area==="forest",base=forest?10:16;
  const count=kind==="box"?"box":"kill",a=area+count;
  v.today[a]=Math.min(100,(v.today[a]||0)+1);
  v.counts[a]=Math.min(100,(v.counts[a]||0)+1);
  addPage(p,v,base);
  if(count==="box")addPage(p,v,base+Math.min(3,v.counts[a]));
  if(count==="kill" && v.counts[a]>=8)addPage(p,v,base+4);
  if(forest&&v.side&&!v.side.done){
   if(kind==="elite")v.side.elite=Math.min(2,v.side.elite+1);
   if(kind==="box")v.side.box=Math.min(3,v.side.box+1);
  }
  const active=s.step===(forest?41:44),wasDone=active&&forest&&forestDone(s);
  if(active){
   const key=area+(count==="box"?"Boxes":"Kills");
   s[key]=Math.min(count==="box"?(forest?3:2):(forest?8:10),(s[key]||0)+1);
   write(p,s);
  }
  const job=cards(v,area).find(q=>q.kind===count);
  if(job && v.today[a]===job.need)p.sendMessage("§a区域委托可交付 · "+job.title+" §7找"+localCues[area]);
  persist(p,v);fold(p,v);
  if(active&&forest&&forestDone(s)){
   if(v.read?.includes(11))return advance(p,s,26);
   if(!wasDone)p.sendMessage("§a林道已清理。§e"+diaryHint);
  }
  if(active)refresh(p,s);
 }
 function craft(p,id,n=1){
  if(!valid(p)||isTrial(p))return;
  if(!armors.includes(id)&&!blueEquipment.has(id))return;
  const s=state(p),v=fieldState(p);
  if(armors.includes(id)){
   mark(p,v,"armor");persist(p,v);
   if(s.step===42){s.made=id;write(p,s);guide(p,s);}
  }
  if(blueEquipment.has(id)&&!v.marks.blue){mark(p,v,"blue");persist(p,v);}
 }
 function info(s){
  if(s.step===41&&forestDone(s))return "任务中心 · 阅读《运输队日记 · 下》";
  if(s.step===41)return "林道  击败 "+(s.forestKills||0)+"/8  搜箱 "+(s.forestBoxes||0)+"/3";
  if(s.step===44)return "黑沼  击败 "+(s.swampKills||0)+"/10  搜箱 "+(s.swampBoxes||0)+"/2";
  if(s.step===45)return "交给许念 3 卷绷带";
  if(s.step===42)return "在工作台旁的铁砧修理装备";
  return fieldRoutes[s.step-39]?.[1]||"";
 }
 // The native dialogue already states the exact costs and asks for submission.
 // Complete in the authenticated reply without opening a second form.
 function deliverRebuild(p,s){
  if(s.step!==39 || !valid(p) || state(p).step!==39)return;
  if(s.trial)return advance(p,s,40);
  const live=stock(p,rebuild);
  if(!live.ok)return p.sendMessage("§e物资未备齐，未扣除。\n"+live.text);
  advance(p,s,40,[],live.rows);
 }
 function hand(p,at){
  const s=state(p),step=s.step;
  if(step===42){
   const bag=p.getComponent("minecraft:inventory").container;
   const worn=[];
   for(let i=0;i<bag.size;i++){
    const item=bag.getItem(i),dur=item?.getComponent?.("minecraft:durability");
    if(!item?.typeId.startsWith("test_gun:")||!dur?.damage)continue;
    worn.push({i,id:item.typeId,damage:dur.damage,name:(item.nameTag||item.typeId.split(":")[1])});
   }
   return panel(p,at,"铁砧 · 修理装备","去码头之前，把磨损的装备带来。我替你补 100 点耐久。装备完好也能直接出发。",
    [...worn.map(q=>"修补 "+q.name+" · 已损 "+q.damage),"检查完毕，去配电柜"],(i,v)=>{
     const q=worn[i];
     if(!q||v.trial)return advance(p,v,28);
     const item=bag.getItem(q.i),dur=item?.getComponent?.("minecraft:durability");
     if(item?.typeId!==q.id||dur?.damage!==q.damage)return p.sendMessage("§e装备换过了，再选一次吧。");
     const backup=item.clone();
     dur.damage=Math.max(0,dur.damage-100);
     bag.setItem(q.i,item);
     try{if(advance(p,v,28))return;}catch(err){bag.setItem(q.i,backup);throw err;}
     bag.setItem(q.i,backup);
    });
  }
  if(step===41){
   const v=fieldState(p);
   if(forestDone(s)&&v.read?.includes(11))return advance(p,s,26);
   const opts=s.trial?["跳过调查"]:v.pages.includes(11)&&!v.read?.includes(11)?["阅读《运输队日记 · 下》"]:[];
   return panel(p,at,"老守林人 · 清理林道","§f运输队在林道上丢了本日记。帮我清清路，看看箱子里有没有线索。\n\n"+forestGuide(s,v),opts,(_,f)=>{
    if(f.trial)return advance(p,f,26);
    later(()=>readPage(p,at,11,()=>{}));
   });
  }
  if(step!==45)return;
  const list=medicine,snapshot=stock(p,list);
  const ready=s.trial||snapshot.ok;
  const body="§f交给许念 3 卷绷带，背包里的可以直接用。\n\n"+snapshot.text+"\n§7再留 1 卷绷带和 1 瓶水给伤员。";
  const craft="制作两卷绷带 · 白羊毛和纸各 1";
  return panel(p,at,"许念 · 伤员急救",body,ready?["交给许念 3 卷绷带",craft]:[craft],(i,f)=>{
   if(f.trial)return advance(p,f,31);
   if(!ready||i===1){
    if(trade(p,bandage,[["ab_ve:bandage",2]],()=>{})){
     guide(p,state(p));
     later(()=>{if(valid(p)&&state(p).step===45)hand(p,at);});
    }
    return;
   }
   const live=stock(p,list);
   if(!live.ok)return p.sendMessage("§e物资未备齐，未扣除。\n"+live.text);
   advance(p,f,31,[],live.rows);
  });
 }
 function board(p,area){
  if(!valid(p)||!names[area]||!ready(p,area))return;
  const at=p.location,s=state(p),v=fieldState(p);
  const forest=area==="forest",start=s.step===(forest?40:43),finish=s.step===(forest?41:44);
  const opts=[],actions=[];
  const add=(label,cb)=>{opts.push(label);actions.push(cb);};
  if(start)add("◆ 领取主线调查",()=>advance(p,s,forest?41:44));
  if(finish)add("◆ 查看主线进度",()=>{
   if(forest)return later(()=>hand(p,at));
   if(!s.trial&&((s.swampKills||0)<10||(s.swampBoxes||0)<2||!v.read?.includes(17)))
    return p.sendMessage("§e清理 10 名感染者、搜查两箱并阅读《泡水的运输记录》。");
   advance(p,s,53);
  });
  for(const q of cards(v,area)){
   const tail=q.done?"已领取":q.cost?stock(p,q.cost).text.replaceAll("\n","  "):q.n+"/"+q.need;
   add(q.title+"\n§7"+tail,()=>{
    if(isTrial(p))return p.sendMessage("§7试跑中不结算区域奖励。");
    const file=fieldState(p),job=cards(file,area).find(r=>r.key===q.key);
    if(file.day!==v.day || job.done || file.claimed.length>=3)return p.sendMessage("§e本项已结算、已过期或今日三次奖励已领完。");
    const amounts=job.cost?stock(p,job.cost):null;
    if(amounts?!amounts.ok:job.n<job.need){
     file.pin={area,key:q.key};persist(p,file);fold(p,file);refresh(p,state(p));
     return p.sendMessage("§7已追踪 · "+q.title);
    }
    file.claimed.push(q.key);if(file.pin?.key===q.key)file.pin=null;
    if(trade(p,amounts?.rows??[],[[forest?"test_gun:part_nylon":"test_gun:part_tape",2],["vol_arcade:core_ticket",3]],()=>persist(p,file))){
     addPage(p,file,forest?15:21);mark(p,file,"area");persist(p,file);fold(p,file);
     refresh(p,state(p));send(p,"field|area_clear");send(p,"sound|region");p.sendMessage("§a委托完成 · "+q.title+"　§f半成品 +2、游戏券 +3");
    }
   });
  }
  if(forest&&!v.side?.done)add("支线 · 林间的不速之客"+(v.side?"\n特殊感染者 "+v.side.elite+"/2　搜索 "+v.side.box+"/3":""),()=>{
   if(isTrial(p))return;
   const file=fieldState(p);
   if(!file.side){file.side={box:0,elite:0};persist(p,file);fold(p,file);refresh(p,state(p));return p.sendMessage("§b老守林人 §f林道上丢了背包，清理两名特殊感染者，再搜三箱找回它。");}
   if(file.side.done||file.side.elite<2||file.side.box<3)return p.sendMessage("§7清理两名特殊感染者，搜查三箱。");
   file.side.done=true;
   if(trade(p,[],[["ab_ve:bandage",3],["test_gun:part_nylon",2]],()=>persist(p,file))){
    fold(p,file);refresh(p,state(p));send(p,"bonus|side");send(p,"sound|region");p.sendMessage("§a已归还背包 · 尼龙布 +2、绷带 +3");
   }
  });
  add("联盟档案馆",()=>later(()=>library(p)));
  const intro=forest?"伐木场留下了一只邮袋。去找司机日记，弄清后车从哪儿来的。":"船沉得太深了。帮我找回泡水的运输记录，带去给许念。";
  return panel(p,at,names[area]+" · "+localCues[area],intro+"\n\n每天三项自动接取，两地合计可交付三次。进度不足时点击可追踪。\n已领奖 "+v.claimed.length+"/3",opts,i=>{if(ready(p,area))actions[i]();});
 }
 function readPage(p,at,id,back){
  if(!valid(p)||!fieldState(p).pages.includes(id))return;
  const [title,from,text]=pages[id],label=volumes.find(([,start,end])=>id>=start&&id<end)[0];
  return panel(p,at,title,"§6"+label+" · "+from+"\n\n§r"+text,["读完，记入笔记"],()=>{
   if(!isTrial(p)){const file=fieldState(p);file.read??=[];if(!file.read.includes(id))file.read.push(id);persist(p,file);
    const s=state(p);
    if(id===11&&s.step===41&&forestDone(s))return advance(p,s,26);
   }
   later(back);
  });
 }
 function library(p,section=-1){
  const v=fieldState(p),at=p.location;
  if(section<0){
   const buttons=volumes.map(([label,a,b])=>label+"  "+v.pages.filter(id=>id>=a&&id<b).length+"/"+(b-a));
   return panel(p,at,"联盟档案馆 · "+v.pages.length+"/30","阅读标有 ◆ 的新档案。记录永久保存。\n5 份 · 战令经验 500　10 份 · 游戏券 30\n20 份 · 史诗半成品自选　30 份 · 废土记录者",buttons.concat("领取收藏奖励"),i=>{
    if(i<volumes.length)return later(()=>library(p,i));
    if(isTrial(p))return;
    const f=fieldState(p);
    if(f.pages.length>=10){send(p,"bonus|pages");}
    if(f.pages.length>=30){send(p,"bonus|title");}
    if(f.pages.length>=20&&!f.epic)return later(()=>panel(p,at,"档案馆 · 史诗半成品","选择一份，永久限领一次。",epicChoices.map(t=>t[0]),k=>{
     const file=fieldState(p);if(file.epic||file.pages.length<20||isTrial(p))return;
     file.epic=true;
     if(trade(p,[],[[epicChoices[k][1],1]],()=>persist(p,file)))p.sendMessage("§a已领取 "+epicChoices[k][0]);
    }));
    p.sendMessage("§7已核对收藏进度，5 份奖励自动结算。");
   });
  }
  const [label,start,end]=volumes[section],ids=Array.from({length:end-start},(_,i)=>start+i);
  const help=section<=1?"调查主线实物解锁。":section===4?"完成对应的联盟副本且贡献达标后收录。":"到访、开启三个当地物资箱、累计击败八名感染者、交付一次区域委托均可收录。";
  panel(p,at,label+" · 档案",help,ids.map(id=>v.pages.includes(id)?(v.read?.includes(id)?"":"§6◆ ")+pages[id][0]:"§8尚未找到").concat("返回目录"),i=>{
   if(i===ids.length)return later(()=>library(p));
   const id=ids[i];if(!v.pages.includes(id))return later(()=>library(p,section));
   later(()=>readPage(p,at,id,()=>library(p,section)));
  });
 }
 function region(p,area){
    const file=fieldState(p);
    if(ready(p,area))return board(p,area);
    const jobs=cards(file,area);
    return panel(p,p.location,names[area]+" · 今日委托","到 "+localCues[area]+" 处交付  "+meet[area].join(" / ")+"\n"+(area==="forest"&&file.side&&!file.side.done?"支线 · 特殊感染者 "+file.side.elite+"/2  搜索 "+file.side.box+"/3":"")+"\n点选追踪，今日两地已领取 "+file.claimed.length+"/3",jobs.map(q=>q.title+"\n"+(q.done?"已领取":q.cost?stock(p,q.cost).text.replaceAll("\n","  "):q.n+"/"+q.need)),n=>{
     const now=fieldState(p);if(now.day!==file.day||isTrial(p)||jobs[n].done)return;
     now.pin={area,key:jobs[n].key};persist(p,now);fold(p,now);refresh(p,state(p));
    });
   }

 // Reveal each entry only after the associated milestone.
 const memories=[
  [[1,"林岚在快乐101西门替我登记。苏医生给我包扎时，我还在想，陆远要是也赶上了那班车就好了。"],
   [17,"小满带我去了旧时光街机厅。排行榜第一名还是陆远，南墙那台机器却早已断了电。"],
   [7,"老陈教我备好出城的装备。西门传来消息，一辆运输车在岗亭外出了事。"],
   [19,"受伤的巡逻员指了指后车门。运单上写着发出四份，现场只回收了三份。"],
   [14,"循着陆远留下的数字，我接通了检查站的电台。两张交接单上的第四栏，写的竟然不是同一件东西。"]],
  [[24,"带着接驳报告，我来到101开发区。周建国的重建名单上，还有人住在漏雨的屋子里。"],
   [26,"秋日森林的物资箱里藏着一本日记。司机写道，后视镜里还有一辆和他们一模一样的车。"],
   [30,"配电柜重新亮了起来。我们守住了医疗站，许念却还在等路边的伤员。"],
   [34,"中继站恢复了信号。顺着灰港频道，我们在客运站找到了那一夜的行动记录。"],
   [38,"灰港的登车记录上只有十七个人。医院的签收单上，却多出了一个。"]],
  [[43,"老陈备好了新的装备。线索指向茅斯沼泽，摆渡人守着一份泡过水的记录。"],
   [55,"许念认出了挂号单上渡口哨所的印章。她让我带着单子，回快乐101西门找林岚。"],
   [57,"从渡口哨所带回的转运单，补上了档案里缺失的一页。"],
   [60,"许念把十七个人的名字逐一核对完。第十八个人是在半路上车的，最后一栏写着黑雨医院。"]]
 ];
 function book(p,tab=0){
  if(!valid(p))return;
  const s=state(p),v=fieldState(p),ch=chapterOf(s),steps=chapters[ch-1],n=Math.max(0,steps.indexOf(s.step));
  const chapter=i=>"第"+["","一","二","三"][i]+"章 · "+headings[i];
  const tabs=["当前主线","支线任务","往事回顾","联盟档案馆"];
  const buttons=tabs.map((t,i)=>i===tab?"§6§l"+t:"§7"+t),actions=tabs.map((_,i)=>()=>book(p,i));
  const add=(label,fn)=>{buttons.push(label);actions.push(fn);};
  const event=id=>()=>p.runCommand("scriptevent "+id);
  const back=()=>book(p,tab);
  const detail=(title,text)=>panel(p,p.location,title,text,["返回手记"],()=>later(back));
  const unread=v.pages.filter(id=>!v.read?.includes(id));
  const at=p.location;
  let body;
  if(tab===0){
   const finished=s.step===60,bar=Math.floor(12*n/(steps.length-1));
   const task=required(p,s)||hint(s);
   const id=s.step===41?11:s.step===44?17:-1;
   const extra=id>=0?info(s)+"\n"+(v.read?.includes(id)?"§a已读":v.pages.includes(id)?"§e待读":"§7开当地物资箱解锁")+"《"+pages[id][0]+"》":s.step===45?stock(p,medicine).text:s.step===49?"回收 "+(s.recycled||0)+"/500 金币 · 半成品 "+(s.parts?.length||0)+"/2":"";
   body="§6§l"+chapter(ch)+"§r\n§6"+"━".repeat(bar)+"§8"+"━".repeat(12-bar)+"  §f"+n+"/"+(steps.length-1)+"\n\n§b"+goalArea(s)+"\n"+(finished?"§f转运单已归档。已完成全部主线。":task)+(extra?"\n§r"+extra:"");
   if(finished)add("回顾旅程",()=>book(p,2));
   else if(id>=0&&unread.includes(id))add("阅读《"+pages[id][0]+"》",()=>readPage(p,p.location,id,back));
   else if(required(p,s))add("打开全球商店",event("sapi:shop all"));
   else if(s.step===56&&(!s.inField||s.foundFile))add(s.foundFile?"打开撤离菜单":"进入动荡之城",event("sapi:raid_lesson open"));
   else if(s.step===58)add("打开废土争夺战",event("sapi:arena open"));
   else if(s.step===47)add("打开游戏券商城",event("sapi:tickets open"));
   else if(s.step===39)add("核对重建物资",()=>detail("重建清单",stock(p,rebuild).text+"\n备齐后交给周建国。"));
   else add("追踪当前目标",()=>guide(p,state(p)));
   if(finished)add("查看收藏奖励",()=>library(p));
   else if(s.step===58)add("占点规则与教学",()=>arenaLesson(p));
   else add("任务详情",event("hope:journal"));
   add("查看支线",()=>book(p,1));
   add("打开任务中心",()=>hub(p));
  }else if(tab===1){
   const side=v.side;
   const label=side?.done?"已完成":!side?"未接取":side.elite>=2&&side.box>=3?"可交付":"进行中";
   const purchase=needsShop(p)?"待购买":p.hasTag("hope_shopped")?"已完成":"未解锁";
   const street=needsStreet(p)?"待参赛":p.hasTag("hope_pvp_done")?"已完成":"未解锁";
   body="§6主线必做\n§f第一次采购 · "+purchase+"\n第四个位置 · "+street+"\n\n§b林间的不速之客 · "+label+"\n§f"+(!side?"到秋日森林找老守林人。":side.done?"背包已经送还老守林人。":"特殊感染者 "+side.elite+"/2　搜箱 "+side.box+"/3")+"\n\n§7区域委托今日已交 "+v.claimed.length+"/3";
   add("林间的不速之客",()=>{
    const near=ready(p,"forest");
    panel(p,p.location,"林间的不速之客","秋日森林 · 老守林人\n"+meet.forest.join(" / ")+"\n\n"+(side?.done?"背包已归还。":"击败 2 名特殊感染者，搜查 3 个物资箱，再把背包送回去。\n报酬  绷带 ×3、尼龙布 ×2"),side?.done?["返回手记"]:[near?"和老守林人交谈":"追踪支线","返回手记"],i=>{
     if(i||side?.done)return later(back);
     if(near)return later(()=>board(p,"forest"));
     if(isTrial(p))return;
     const live=fieldState(p);live.pin={area:"forest",key:"lost_pack"};persist(p,live);fold(p,live);refresh(p,state(p));
    });
   });
   for(const area of ["forest","swamp"])add(names[area]+" · 区域委托",()=>region(p,area));
   if(needsShop(p))add("第一次采购 · 去商店",event("sapi:shop all"));
   else if(needsStreet(p))add("第四个位置 · 占点教学",()=>arenaLesson(p));
   else add("查看每日委托",event("daily:menu"));
  }else if(tab===2){
   body="§6一路走来\n\n§f"+chapter(ch)+"\n"+(memories[ch-1].filter(([step])=>steps.indexOf(step)<=n).at(-1)?.[1]||"这一页，等下一段旅程来写。");
   add("序章 · 曙光谷",()=>detail("序章 · 曙光谷",p.hasTag("hope_valley_clear")?"陆远陪我走过了诊所、学校和北桥。天亮的时候，我带着他的旧墨镜，独自抵达了快乐101。":"完成曙光谷后解锁。"));
   for(let i=1;i<=3;i++){
    const lines=memories[i-1].filter(([step])=>i<ch||i===ch&&steps.indexOf(step)<=n).map(([,text])=>text);
    add(i>ch?"§8第"+["","一","二","三"][i]+"章 · 未解锁":chapter(i),()=>detail(i>ch?"未解锁":chapter(i),lines.join("\n\n")||"继续推进主线，解锁这段回忆。"));
   }
  }else{
   body="§6收录 "+v.pages.length+"/"+pages.length+"   §f未读 "+unread.length+"\n\n"+volumes.map(([label,a,b])=>label+"   "+v.pages.filter(id=>id>=a&&id<b).length+"/"+(b-a)).join("\n");
   add("全部档案与收藏奖励",()=>library(p));
   if(unread.length)add("阅读下一份新档案",()=>readPage(p,p.location,unread[0],back));
   else add("快乐101",()=>library(p,0));
   add("秋日森林",()=>library(p,2));
   add("茅斯沼泽",()=>library(p,3));
  }
  return panel(p,at,"幸存者手记",body,buttons,(index)=>later(()=>{if(valid(p)&&state(p).step===s.step)actions[index]?.();}));
 }
 function hub(p){
  const v=fieldState(p),s=state(p);
  const list=["查看主线与当前目标","联盟档案馆  "+v.pages.length+"/30","秋日森林 · 区域委托","茅斯沼泽 · 区域委托","战令与成长奖励","返回今日委托"];
  const diary=s.step===41&&!s.trial&&v.pages.includes(11)&&!v.read?.includes(11);
  if(diary)list[0]="阅读《运输队日记 · 下》";
  const streetIndex=!isTrial(p)&&needsStreet(p)?list.push("必做 · 第四个位置　+200 战令经验")-1:-1;
  const fieldIndex=s.step===56?list.push("动荡之城 · 教学行动")-1:-1;
  const ticketIndex=s.step===47?list.push("游戏券商城 · 常驻兑换")-1:-1;
  if(!isTrial(p)&&p.hasTag("hope_shop_intro")&&!p.hasTag("hope_shopped"))list.push("必做 · 第一次采购　+100 战令经验");
  const summary=s.step===56?"指南针 → 战斗玩法 → 动荡之城 → L04 · 渡口哨所教学。用枪打破门板或木墙，再打破补给箱，携转运单撤离。":s.step===58?"封锁街区 · 4v4 动态占点，每 90 秒换点。完成一局，胜负都算。":s.step===41?forestGuide(s,v):s.step===44?"沼泽 · 10 名感染者、2 只箱。读取《泡水的运输记录》，回渡口交接。":"采集委托只计新增物资。上交可用已有库存或交易所得。";
  panel(p,p.location,"任务中心",summary+"\n\n"+lines(p),list,i=>later(()=>{
   if(i===0&&diary)return readPage(p,p.location,11,()=>{});
   if(i===fieldIndex)return p.runCommand("scriptevent sapi:raid_lesson open");
   if(i===ticketIndex)return p.runCommand("scriptevent sapi:tickets open");
   if(i===streetIndex)return arenaLesson(p);
   if(i>=6)return panel(p,p.location,"苏医生 · 第一次采购","打开指南针 → 全球商店 → 医疗与生存用品，选瓶装水，数量选 1，确认花费 18 金币。也可以在自动贩卖机或玩家贩卖机用金币购买任意商品。只需一次，物品归你。游戏券、回收和寄卖不计入。",["打开全球商店"],()=>later(()=>p.runCommand("scriptevent sapi:shop all")));
   if(i===1)return library(p);
   if(i===2||i===3)return region(p,i===2?"forest":"swamp");
   p.runCommand("scriptevent "+(i===0?"hope:journal":i===4?"sapi:bp tasks":"daily:menu"));
  }));
 }
 return {required,purchase,daily,lines,credit,visit,info,deliverRebuild,hand,book,hub,craft,checkpoint,room,board,restore,relief,forget:id=>status.delete(id)};
}
