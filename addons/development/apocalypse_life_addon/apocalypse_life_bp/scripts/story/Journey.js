import {BlockPermutation,system} from "@minecraft/server";
import {findPlan,trade} from "./Workshop.js";

// Append only. 0–45 are the original world journal and operator shortcuts.
export const lessons=[
 ["ticket","手持游戏券长按右键或使用键存入",2525,17,2007],
 ["redeem","用游戏券换件物资 · 找阿杰打开商城",2525,17,2007],
 ["claw","体验一次抓娃娃机 · 阿杰请客",2530,17,2016],
 ["bench","靠自己的双手",2502,17,2020],
 ["bench","备好外勤物资",2502,17,2020],
 ["roadbox","搜查岗亭与事故车旁的补给箱",2231,24,2021],
 ["bench","制作或核验一把精良枪械",2502,17,2020],
 ["xu","把渡口的挂号单带给许念"],
 ["lin","回快乐101西门找林岚"],
 ["lin","向林岚打听渡口哨所"],
 ["field","进入 L04 · 渡口哨所教学"],
 ["lin","交回档案 · 了解保险箱和财产保险"],
 ["arena","进圈占点，打到比赛结算"],
 ["xu","找许念核对第十八个人的去向"],
 ["end","第三章已完成 · 黑雨医院的转运单已归档"]
];
export const lessonStops=[
 [2525,17,2007],[2525,17,2007],[2529,17,2014],[2503,17,2021],[2503,17,2021],[2237,24,2023],
 [2503,17,2021],[2375,29,1277],[2430,17,2017],[2430,17,2017],[2430,17,2017],
 [2430,17,2017],[2430,17,2017],[2375,29,1277],[2375,29,1277]
].map((q,i)=>[lessons[i][1],...q]);
export const chapters=[
 [0,1,2,3,4,46,47,48,15,17,18,5,49,6,50,16,7,8,9,51,10,11,12,19,20,21,13,22,14],
 [23,24,25,39,40,41,26,27,42,28,29,30,45,31,32,33,34,35,36,37,38],
 [52,43,44,53,55,56,57,58,59,60]
];
export const chapterOf=s=>chapters[0].includes(s.step)?1:chapters[1].includes(s.step)?2:3;
export const headings=["","空着的座位","未抵达的末班车","第十八个人"];
export const teachingTag="hope_orientation";
const station=[2502,17,2020],claw="vol_arcade:claw_main";
const supplyId="daily:archive_cooler";
const supplies=[
 [2501,17,2022,"老陈的备料箱",[["minecraft:iron_ingot",2],["minecraft:copper_ingot",1],["minecraft:redstone",1]]],
 [2498,17,2017,"街口的旧货箱",[["minecraft:copper_block",6]]],
 [2461,17,2015,"广场西侧的工具箱",[["minecraft:oak_planks",2],["minecraft:coal",1],["minecraft:iron_nugget",2]]],
 [2231,24,2021,"岗亭的巡逻箱",[["ab_ve:bandage",1]]],
 [2225,22,2028,"运输车的行李箱",[["ab_ve:bottle_water",1]]]
];
const lessonMaterials=[
 ["机械零件","mechanical",[["iron_ingot",2],["copper_ingot",1],["redstone",1]],"铁锭 2、铜锭 1、红石粉 1"],
 ["木制枪托","stock",[["oak_planks",2],["coal",1],["iron_nugget",2]],"橡木木板 2、煤炭 1、铁粒 2"]
];
const green=[
 ["AK-47","ak47","mechanical","机械零件","ammo_rifle",30],
 ["AK-74","ak74u","electronics","电子元件","ammo_rifle",30],
 ["TMP","bizon","drum_mag","弹鼓","ammo_45acp",50],
 ["M1897","m1897","tape","工业胶带","ammo_shotgun",12]
];
const part=k=>"test_gun:part_"+k;
const baseParts=["receiver","stock","barrel"].map(k=>[part(k),1]);
const owned=(p,ids)=>{
 const bag=p.getComponent("minecraft:inventory").container;
 for(let i=0;i<bag.size;i++){const x=bag.getItem(i);if(x&&ids.includes(x.typeId))return x.typeId;}
};
const supplyCount=s=>[1,2,4].filter(n=>s.caches&n).length;
const remainingBox=s=>s.step===51?((s.caches&8)?4:3):[0,1,2].find(i=>!(s.caches&(1<<i)));
export function lessonTarget(s){
 if(s.step===38)return ["chen","带接驳回执找老陈，领取精良装备材料"];
 if(s.step===14)return ["lin","回西门找林岚，领取接驳报告"];
 if(s.step===4&&s.owedTickets)return ["jie","腾出一格，找阿杰领 20 张游戏券"];
 if(s.step===49||s.step===51){
  const i=remainingBox(s);
  if(i!==undefined){
   const [x,y,z,title]=supplies[i];
   return ["cache",title+"  "+(s.step===51?((s.caches&8)?1:0)+"/2":supplyCount(s)+"/3"),x,y,z];
  }
  return ["bench",s.recycled>=500?"制作两种半成品  "+(s.parts?.length??0)+"/2":"回收原版物资  "+(s.recycled||0)+"/500 金币",...station];
 }
 if(s.step===50)return ["bench",!s.packed?"备好外勤补给 · 工作台":!s.stored?"存放重要物资 · 工作台保险箱":"领取外勤装备",...station];
 if(s.step===56&&s.inField)return ["field",s.foundFile?"选择「携转运单撤离」":s.openedWall?"用枪射击哨所补给箱，取回转运单":"用枪射击门板或木墙，打出缺口",1681,23,924];
 if(s.step===56||s.step===58)return [lessons[s.step-46][0],lessons[s.step-46][1],2430,17,2015];
 return lessons[s.step-46];
}
export function makeJourney({state,write,valid,isTrial,advance,guide,panel,near}){
 const installed=new Set();
 function arenaLesson(p){
  if(!valid(p)||state(p).step!==58)return;
  const rules=[
   "§6怎么参加",
   "§f指南针 → 战斗玩法 → 废土争夺战 → 开始匹配。4 对 4，空位由人机补齐。",
   "§6怎么占点",
   "§f跟着据点标记进圈。单人 6 秒，两人 4 秒，三人以上 3 秒。双方同在圈内时暂停占领和得分。",
   "§f每 90 秒换点。占领后每秒得 1 分，先得 300 分获胜。10 分钟到时比分高的一队获胜，同分为平局。",
   "§6怎么交任务",
   "§f占点、救援、助攻、击败，任选一项留下记录，再打到结算。输赢都算。"
  ].join("\n");
  return panel(p,p.location,"林岚 · 封锁街区",rules,[isTrial(p)?"模拟完赛":"打开废土争夺战","对讲机与掩体"],(i,v)=>{
   if(i===1)return system.runTimeout(()=>{
    if(!valid(p)||state(p).step!==58)return;
    panel(p,p.location,"小队协作","用对讲机下令「争夺据点」或「坚守据点」。队友倒地时，在他身边潜行 4 秒施救。\n\n每人有 4 块木料。点击地面搭掩体，点击钢架修补楼板。木墙和玻璃可破坏，楼板破损后留下的钢架能站人，也能被子弹穿过。",["返回占点教学"],()=>system.runTimeout(()=>arenaLesson(p),3));
   },3);
   if(v.trial)return advance(p,v,59);
   system.runTimeout(()=>{if(valid(p)&&state(p).step===58)p.runCommand("scriptevent sapi:arena open");},4);
  });
 }
 function sync(p,s){
  if(s.trial)return;
  const tag=(id,on)=>{if(on!==p.hasTag(id))on?p.addTag(id):p.removeTag(id);};
  // Share only the chapter counter across pack boundaries. The journal owns the save.
  const ch=chapterOf(s),steps=chapters[ch-1];
  const preview="hope_book_"+ch+"_"+Math.max(0,steps.indexOf(s.step))+"_"+(steps.length-1);
  if(!p.hasTag(preview)){
   for(const old of p.getTags?.()||[])if(old.startsWith("hope_book_"))p.removeTag(old);
   p.addTag(preview);
  }
  tag(teachingTag,chapterOf(s)===1&&s.step!==14&&s.step!==0);
  tag("hope_harbor_intro",s.step===34);
  tag("hope_l04_intro",s.step===56);
  const arena=s.step===58&&!p.hasTag("hope_pvp_done");
  tag("hope_ch3_arena",arena);tag("hope_pvp_intro",arena);
 }
 function resume(p){
  if(!valid(p)||isTrial(p))return;
  const s=state(p);sync(p,s);
  if(s.step===56&&p.hasTag("hope_l04_done"))return advance(p,s,57);
  if(s.step===58&&p.hasTag("hope_pvp_done"))return advance(p,s,59);
  if(s.step===56&&s.inField&&!p.hasTag("sapi_manor_raider"))update(p,{...s,inField:false,openedWall:false,foundFile:false});
 }
 function update(p,v){write(p,v);guide(p,v);}
 function install(p,s){
  if(s.step!==49&&s.step!==51)return;
  for(let i=s.step===49?0:3;i<(s.step===49?3:5);i++){
   if(installed.has(i))continue;
   const [x,y,z]=supplies[i];
   if(!near(p.location,{x,y,z},24))continue;
   try{
    const b=p.dimension.getBlock({x,y,z});
    if(b?.isAir)b.setPermutation(BlockPermutation.resolve(supplyId,{"daily:facing":2}));
    if(b?.typeId===supplyId)installed.add(i);
   }catch{} // Another visit retries unloaded cells.
  }
 }
 function boxIndex(block){
  if(block.typeId!==supplyId)return -1;
  const q=block.location;
  return supplies.findIndex(([x,y,z])=>x===q.x&&y===q.y&&z===q.z);
 }
 function openBox(p,at,i){
  const s=state(p),bit=1<<i;
  if(s.step!==(i>=3?51:49)||!valid(p))return;
  if(s.caches&bit)return guide(p,s);
  const [,,,title,gifts]=supplies[i];
  const hints=["老陈在箱盖上画了一枚齿轮。铁锭、铜锭和红石粉正好够做一个机械零件。",
   "六块旧铜块还值些钱。打开全球商店，回收这批铜块，别把老陈的材料也卖了。",
   "这里有木板、煤炭和铁粒。带回工作台试试手艺。","绷带上印着西郊检查站的编号。","行李牌写着 101-073，底下压着一瓶水。"];
  return panel(p,at,title,hints[i],["收下物资"],(_,v)=>{
   if(v.caches&bit)return;
   const next={...v,caches:(v.caches||0)|bit};
   if(i>=3&&(next.caches&24)===24)return advance(p,next,10,gifts);
   if(v.trial)return update(p,next);
   if(trade(p,[],gifts,()=>write(p,next)))guide(p,next);
  });
 }
 function lesson(p,raw){
  if(!p?.isValid||isTrial(p))return;
  const s=state(p);
  if(raw==="pvp"&&s.step===58&&p.hasTag("hope_pvp_done"))return advance(p,s,59);
  if(!valid(p))return;
  if(s.step===56){
   if(raw==="return"&&p.hasTag("hope_l04_done"))return advance(p,s,57);
   if(raw==="aborted")return update(p,{...s,inField:false,openedWall:false,foundFile:false});
   if(!p.hasTag("sapi_manor_raider"))return;
   if(raw==="entry")return update(p,{...s,inField:true,openedWall:false,foundFile:false});
   if(raw==="wall")return update(p,{...s,openedWall:true});
   if(raw==="file")return update(p,{...s,openedWall:true,foundFile:true});
  }
  if(!p.hasTag(teachingTag))return;
  if(raw==="deposit"&&s.step===46)return advance(p,s,47);
  if(raw==="redeem"&&s.step===47)return advance(p,s,s.triedClaw?15:48);
  if(raw==="safe"&&!s.stored)return update(p,{...s,stored:true});
  if(/^recycle [1-9]\d{0,8}$/.test(raw)&&!(s.recycled>=500)){
   return update(p,{...s,recycled:Math.min(500,(s.recycled||0)+Number(raw.slice(8)))});
  }
 }
 function record(p,id){
  if(!valid(p)||isTrial(p)||!p.hasTag(teachingTag))return;
  const s=state(p);
  if(id.startsWith("test_gun:part_")&&!s.parts?.includes(id)&&(s.parts?.length??0)<2)
   update(p,{...s,parts:[...(s.parts||[]),id]});
  else if(s.step===50&&!s.packed&&findPlan(s.crafted)?.supply[0][0]===id)update(p,{...s,packed:true});
 }
 function clawLesson(p,cab){
  return valid(p)&&cab?.isValid&&cab.typeId===claw&&cab.getDynamicProperty("vol_arcade:hope101")&&state(p).step===48;
 }
 function finishGame(p,cab){
  const s=state(p);
  if(clawLesson(p,cab))return advance(p,s,15);
  if(s.step!==4)return;
  const triedClaw=cab.typeId===claw;
  if(!advance(p,{...s,triedClaw},46,[["vol_arcade:core_ticket",20]])){
   if(state(p).step===4)update(p,{...s,triedClaw,owedTickets:true});
   return;
  }
  p.sendMessage("§6阿杰 §f这 20 张券归你。长按右键或手机使用键存一组，潜行长按全存。");
  return true;
 }

 function craftEvent(p,id,n){
  try{system.sendScriptEvent("daily:bench_v1",JSON.stringify([p.id,id,n]));}catch{}
 }
 function workshop(p,at,s){
  const open=(title,text,buttons,choose)=>panel(p,at,title,text,buttons,choose);
  if(s.step===49){
   const parts=s.parts||[],cash=s.recycled||0,found=supplyCount(s);
   const names=lessonMaterials.map(([name,id])=>parts.includes(part(id))?"✓ "+name:"制作"+name);
   return open("老陈 · 靠自己的双手",
    "铺子里、街口和广场各有一箱旧货。铜块拿去全球商店回收，剩下的留着练手。做过的半成品也算。\n\n"+
    "搜箱 "+found+"/3   回收 "+cash+"/500 金币   半成品 "+parts.length+"/2\n"+
    lessonMaterials.map(([name,,,detail])=>name+" · "+detail).join("\n"),
    ["交给老陈验收",...names,"打开全球商店"],(i,v)=>{
     if(i===3)return p.runCommand("scriptevent sapi:shop all");
     if(i===0){
      if(!v.trial&&(supplyCount(v)!==3||!(v.recycled>=500)||!(v.parts?.length>=2)))return guide(p,v);
      return advance(p,{...v,kit:true},6,v.crafted?[]:findPlan("test_gun:glock").cost);
     }
     const [,key,inputs]=lessonMaterials[i-1],id=part(key);
     if(v.parts?.includes(id))return guide(p,v);
     const next={...v,parts:[...(v.parts||[]),id].slice(0,2)};
     if(v.trial)return update(p,next);
     if(trade(p,inputs.map(([k,n])=>["minecraft:"+k,n]),[[id,1]],()=>write(p,next))){
      guide(p,next);craftEvent(p,id,1);
     }
    });
  }
  if(s.step===50){
   const out=findPlan(s.crafted)?.supply[0]??["ab_ve:bandage",2];
   const melee=out[0]==="ab_ve:bandage";
   const label=melee?"包扎用品":"配套弹药";
   const actions=[],buttons=[];
   const add=(text,action)=>{buttons.push(text);actions.push(action);};
   if(!s.packed)add("用老陈的备料制作"+label,live=>{
    const next={...live,packed:true};
    if(live.packed)return;
    if(live.trial)return update(p,next);
    if(trade(p,[],[out],()=>write(p,next))){craftEvent(p,...out);guide(p,next);}
   });
   if(!s.stored)add("把出勤证副本存入练习保险箱",live=>update(p,{...live,stored:true}));
   if(s.stored&&s.packed)add("取回出勤证 · 领走普通护甲",live=>{
    if(live.stored&&live.packed)return advance(p,live,16,[["test_gun:armor_vest_light",1]]);
   });
   return open("老陈 · 出门前",
    "吃点东西，喝口水。出了西门，再找补给可就难了。\n\n"+
    (s.packed?"✓ ":"◇ ")+label+"\n"+(s.stored?"✓ ":"◇ ")+"保险箱寄存\n\n练习箱只收任务证件。自己的保险箱能存放整组物资，入侵者拿不走里面的东西。",
    buttons,(i,v)=>actions[i](v));
  }
  if(s.step===52){
   const present=()=>owned(p,green.map(q=>"test_gun:"+q[1]));
   const finish=(v,id,cost=[],gifts=[])=>{
    if(advance(p,{...v,green:id},43,gifts,cost)&&!v.trial&&cost.length)craftEvent(p,id,1);
   };
   return open("老陈 · 换件趁手的",
    "这趟灰港没白跑。机匣、枪托和枪管我替你备齐了，最后那件料你来挑。\n\n已有精良枪械？带在背包里，验过就能出发。",
    ["核验背包里的精良枪械",...green.map(([name,,,last])=>name+" · "+last+" ×1")],(i,v)=>{
     if(!i){
      const id=present();
      if(!id&&!v.trial)return p.sendMessage("§e背包里没找到精良枪械。");
      return finish(v,id);
     }
     const [,name,last,,ammo,n]=green[i-1],id="test_gun:"+name;
     return finish(v,id,[...baseParts,[part(last),1]],[[id,1],["test_gun:"+ammo,n]]);
    });
  }
 }
 function talk(p,k,npc,s){
  const open=(title,text,buttons,choose)=>panel(p,npc.location,title,text,buttons,choose);
  if(k==="jie"&&s.step===4&&s.owedTickets){
   open("阿杰","那 20 张券我替你留着，背包腾好地方了吗？",["收下游戏券"],(_,v)=>advance(p,{...v,owedTickets:false},46,[["vol_arcade:core_ticket",20]]));
   return true;
  }
  if(k==="jie"&&[46,47,48].includes(s.step)){
   const deposit=s.step===46,grab=s.step===48;
   open("阿杰 · 老街的彩头",grab?"南墙那台抓娃娃机给你留了一局，没抓到也没关系。":deposit?
    "拿着游戏券长按右键，手机长按使用键。潜行时能一次存完。用掉了也别急，随便再玩一局能赢券。":
    "常驻兑换里有瓶装水和绷带。挑样路上用得着的，给自己留点余钱。",
    s.trial?["试跑下一步"]:[deposit||grab?"我去试试":"打开游戏券商城"],(_,v)=>{
     if(v.trial)return advance(p,v,v.step===48?15:v.step+1);
     if(v.step===47)system.runTimeout(()=>p.runCommand("scriptevent sapi:tickets open"),4);
    });
   return true;
  }
  if(k==="chen"&&s.step===38){
   open("老陈 · 回来的路","你带回来的那张回执，许念看了好几遍。她说船夫认得背面的章。\n\n这套料拿去，先到工作台换件趁手的家伙。",
    ["领取三件半成品"],(_,v)=>advance(p,v,52,baseParts));
   return true;
  }
  if(k==="chen"&&[49,50,52].includes(s.step)){workshop(p,npc.location,s);return true;}
  if(k==="xu"&&s.step===53){
   open("许念 · 第十八个人","挂号单上没留名字，只盖了渡口哨所的章。林岚经手过那批档案。\n\n去快乐101西门找她，带上这张单子。",
    ["去找林岚"],(_,v)=>advance(p,v,55));
   return true;
  }
  if(k==="lin"&&s.step===55){
   open("林岚 · 动荡之城","这枚章我认得。渡口哨所还有一份转运单。打开指南针，在「战斗玩法」里进入「动荡之城」，选「L04 · 渡口哨所教学」。\n\n带上枪和弹药。先射击门板或木墙，再打破补给箱。拿到单子后，回到动荡之城菜单，选「携转运单撤离」。",
    ["接下哨所调查"],(_,v)=>advance(p,v,56));
   return true;
  }
  if(k==="lin"&&s.step===56){
   open("林岚 · 渡口哨所","打开指南针 → 战斗玩法 → 动荡之城 → L04 · 渡口哨所教学。用枪打破门板或木墙和补给箱，拿到转运单后撤离。\n\n教学可重试，不占每日次数。",
    [s.trial?"模拟撤离":"打开动荡之城"],(_,v)=>v.trial?advance(p,v,57):system.runTimeout(()=>p.runCommand("scriptevent sapi:raid_lesson open"),4));
   return true;
  }
  if(k==="lin"&&s.step===57){
   open("林岚 · 守住家当","普通箱子里的物资可能被带走。贵重物品放进保险箱，房产管理里还能买保险。\n\n想让整座庄园在保期内免遭入侵，应该怎么做？",
    ["只把贵重物品锁进保险箱","在房产管理里投保"],(i,v)=>{
     if(i!==1)return p.sendMessage("§e保险箱只能保护箱里的东西。");
     if(advance(p,v,58)&&!v.trial)system.runTimeout(()=>arenaLesson(p),5);
    });
   return true;
  }
  if(k==="lin"&&s.step===58){arenaLesson(p);return true;}
  if(k==="xu"&&s.step===59){
   open("许念 · 一张空白挂号单","十七个人都对上了。第十八个人是半路上车的。\n\n转运单最后一栏写着「黑雨医院」。我得去找那晚值班的医生。",
    ["收好转运单"],(_,v)=>advance(p,v,60,[["ab_ve:bandage",3],["test_gun:part_mechanical",2]]));
   return true;
  }
  return false;
 }
 return {arenaLesson,sync,resume,install,boxIndex,openBox,lesson,record,clawLesson,finishGame,workshop,talk};
}

