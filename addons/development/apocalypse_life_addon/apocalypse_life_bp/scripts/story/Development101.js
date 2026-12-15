import {world,system,BlockPermutation} from "@minecraft/server";

export const districtPeople={
 zhou:["周建国",2374,29,1269,180],
 xu:["许念",2375,29,1279,180]
};
// Stable IDs 23..38. Each stop is a walkable square distinct from the prop.
export const districtRoute=[
 ["zhou","公共传送到101开发区，向接待站周建国报到"],
 ["plan","查看接待站的安置规划",2378,30,1268],
 ["rooms","核查未入住的三间安置房",2343,30,1277],
 ["store","搜查二号物资库的两只补给箱",2342,30,1259],
 ["work","在库内工作台制作机械零件",2347,29,1259],
 ["power","修好临时配电柜",2347,30,1262],
 ["clear","清理安置房前的感染者",2349,29,1269],
 ["xu","在医疗帐篷找许念"],
 ["patient","查看路边伤员，按顺序救助",2363,31,1267],
 ["relay","修复中继站，找回灰港频道",2358,30,1275],
 ["terminal","在客运站查阅联盟行动档案",2365,30,1239],
 ["harbor","在客运站进入灰港或核验既有通关",2365,30,1239],
 ["xu","带着登车记录回医疗帐篷"],
 ["zhou","请周建国打开接驳记录柜"],
 ["ledger","回客运站打开记录柜，核对人数",2367,30,1239],
 ["done","第二章已完成。灰港出发十七人，医院却签收了十八人。"]
];
const positions=[[2374,1266],[2377,1268],[2343,1276],[2343,1259],[2346,1259],[2346,1262],
 [2356,1270],[2375,1277],[2363,1266],[2357,1275],[2365,1241],[2365,1241],[2375,1277],[2374,1266],[2367,1241],[2367,1241]];
export const districtStops=positions.map(([x,z],i)=>[districtRoute[i][1],x,29,z]);
const props=[
 ["plan",2378,30,1268,"notice",0],
 ["room0",2343,30,1277,"file",0],["room1",2347,30,1277,"file",0],["room2",2350,30,1277,"file",0],
 ["store0",2342,30,1259,"cooler",3],["store1",2342,30,1261,"cooler",3],
 ["power",2347,30,1262,"console",1],["patient",2363,31,1267,"cooler",0],
 ["relay",2358,30,1275,"radio",0],["terminal",2365,30,1239,"console",2],["ledger",2367,30,1239,"file",2]
];
const rooms=[
 ["301 · 修表匠","窗边有一只没上发条的钟。箱子里码着十七张餐券，收件人一栏只写了「灰港末班车」。"],
 ["302 · 姐妹俩","两张床一大一小。枕边有许念写的便条。\n「妹妹，到了就拉亮床头灯，我从帐篷就能看见。」"],
 ["303 · 值夜人","门上的工牌被雨水泡开。背面写着「值班室要留一个人。交班前，别关码头第三盏灯。」"]
];
const parts=[["minecraft:iron_ingot",2],["minecraft:copper_ingot",1],["minecraft:redstone",1]];
const component="test_gun:part_mechanical";
const tally=n=>((n&1)>0)+((n&2)>0)+((n&4)>0);
export function districtTarget(s){
 if(s.step===25 || s.step===26){
  const group=s.step===25?"room":"store",mask=s.step===25?s.rooms:s.boxes;
  const row=props.find(a=>a[0].startsWith(group) && !(mask&(1<<Number(a[0].slice(-1)))));
  if(row)return [group,districtRoute[s.step-23][1],...row.slice(1,4)];
 }
 return districtRoute[s.step-23];
}
export function districtGoal(s){
 if(s.step===25)return "核查安置房  "+tally(s.rooms)+"/3";
 if(s.step===26)return "搜查物资库  "+tally(s.boxes)+"/2";
 if(s.step===29)return "清理工地感染者  "+(s.siteKills||0)+"/3";
 if(s.step===34)return "灰港防线 · 最后一夜";
 if(s.step===23)return "101开发区 · 找周建国";
 if(s.step===31 && s.firstAid)return "给伤员补水并核实身份";
 return districtRoute[s.step-23][1];
}
export function districtSite(block){
 const {x,y,z}=block.location;
 if(x<2339 || x>2381 || z<1237 || z>1282)return;
 if(x===2347 && y===29 && z===1258 && block.typeId==="minecraft:anvil")return "anvil";
 if(x===2347 && y===29 && z===1259 && block.typeId==="minecraft:crafting_table")return "work";
 return props.find(a=>a[1]===x && a[2]===y && a[3]===z && block.typeId==="daily:archive_"+a[4])?.[0];
}
export function districtNear(a){
 return a.x>2315 && a.x<2408 && a.z>1210 && a.z<1306 && a.y>8 && a.y<59;
}
const installed=new Set();
const threats=new Map();
const assists=new Map();
const spawnPlaces=[[2345,1267],[2349,1269],[2351,1266]];
let nextWave=0;
function local(e){
 if(e?.dimension?.id!=="minecraft:overworld")return false;
 const a=e.location;return (a.x-2349)**2+(a.y-29)**2+(a.z-1269)**2<25**2;
}
export function createDistrict({state,advance,write,guide,panel,valid,trade,isTrial,room}){
 function install(dim,loc){
  if(installed.size===props.length)return;
  for(const [key,x,y,z,type,direction] of props){
   if(installed.has(key) || (x-loc.x)**2+(z-loc.z)**2>28**2)continue;
   try{
    const block=dim.getBlock({x,y,z}),floor=dim.getBlock({x,y:y-1,z});
    if(!block || !floor || floor.isAir)continue;
    const id="daily:archive_"+type;
    if(block.isAir)block.setPermutation(BlockPermutation.resolve(id,{"daily:facing":direction}));
    if(block.typeId===id)installed.add(key);
   }catch{} // Leave unresolved sites for the next visit.
  }
 }
 const choices=[["林地作训上衣","armor_bdu_woodland_top"],["林地作训长裤","armor_bdu_woodland_bottom"],["防毒面具","armor_gasmask"]];
 const receipt="§6联盟行动档案 001 · 灰港接驳回执";
 function settle(p,s,i){
  if(!valid(p)||s.step!==37||!choices[i]||!!s.trial!==isTrial(p))return;
  if(!s.trial&&!p.hasTag("hope_harbor_clear"))return p.sendMessage("§e请先核验灰港通关记录。");
  const flag=s.trial?"hope_ch2_trial_paid":"hope_ch2_paid";
  if(p.hasTag(flag)){
   p.sendMessage("§7本次结算已领取，不重复发奖。");
   return advance(p,s,38);
  }
  const [name,id]=choices[i];
  const gifts=[["test_gun:"+id,1],["test_gun:part_mechanical",4],["test_gun:part_plastic",5],["ab_ve:bandage",3],["minecraft:paper",1,receipt]];
  try{
   const ok=trade(p,[],gifts,()=>{
    const changes=[];
    try{
     for(const [key,label,amount] of [["money","金币",1500],["arcade_tickets","游戏券",20]]){
      const board=world.scoreboard.getObjective(key)??world.scoreboard.addObjective(key,label);
      const previous=board.getScore(p)??0;
      board.setScore(p,previous+amount);
      changes.push([board,previous]);
      if(board.getScore(p)!==previous+amount)throw Error("score mismatch: "+key);
     }
     p.addTag(flag);
     if(!p.hasTag(flag))throw Error("missing receipt");
    }catch(error){
     for(const [board,previous] of changes.reverse())board.setScore(p,previous);
     throw error;
    }
   });
   if(!ok)return;
  }catch(error){
   console.warn("[Hope101] settlement "+error);
   p.sendMessage("§e结算未完成，请重新打开接驳记录柜领取。");return;
  }
  p.sendMessage("§6第二章完成 §f带上回执，回快乐101找老陈。");
  try{system.sendScriptEvent("sapi:reward_toast",JSON.stringify([p.id,[["coin",1500],...gifts.map(([key,n,title])=>["item",n,key,title||(key==="test_gun:"+id?name:""),"",false])]]));}catch{}
  advance(p,s,38);
 }
 function remember(p,s){write(p,s);guide(p,s);}
 function interact(p,at,k){
  const s=state(p);
  if(!valid(p) || s.step<23 || s.step>37)return;
  const open=(title,text,opts,onPick)=>panel(p,at,title,text,opts,onPick);
  if(k==="plan" && s.step===24)return open("安置规划 · 第三栋","已建成的三间样板房都预留给灰港。三十天前，最后一批建设队撤走了。\n\n301 修表匠　302 许家姐妹　303 值夜人\n逐户查看房内档案匣，顺序不限。",["抄下安置名单"],(_,v)=>advance(p,v,25));
  if(k.startsWith("room") && s.step===25){
   const i=Number(k.at(-1)),bit=1<<i;
   return open(...rooms[i],[(s.rooms&bit)?"已核查":"记录这户的线索"],(_,v)=>{
    const rooms=(v.rooms||0)|bit;
    room?.(p,i);
    if(rooms===7)advance(p,{...v,rooms},39);else remember(p,{...v,rooms});
   });
  }
  if(k.startsWith("store") && s.step===26){
   const i=Number(k.at(-1)),bit=1<<i;
   return open("二号库 · "+(i?"电料箱":"回收箱"),i?"最后一批铜锭已运走。配电柜工单上写着：两个铁锭、一个铜锭、一份红石粉，做成一枚机械零件。":"碎布和线可做护目镜系带。棚顶剩下的玻璃板已经搬空了，可以自己制作，也可以向其他幸存者购买。",[(s.boxes&bit)?"已查阅":"抄下维修工单"],(_,v)=>{
    if(v.boxes&bit)return guide(p,v);
    const boxes=(v.boxes||0)|bit;
    advance(p,{...v,boxes},boxes===3?27:26);
   });
  }
  if(k==="work" && s.step===27)return open("工作台 · 制作机械零件","铁锭 ×2、铜锭 ×1、红石粉 ×1。可自行收集、购买或用已有零件。做好后，去旁边的铁砧检查装备。",["制作机械零件","使用背包里已有的零件"],(i,v)=>{
   if(i && !v.trial){
    const bag=p.getComponent("minecraft:inventory").container;
    if(!Array.from({length:bag.size},(_,n)=>n).some(n=>bag.getItem(n)?.typeId===component))return p.sendMessage("§e背包里还没有机械零件。");
   }
   if(advance(p,v,42,i?[]:[[component,1]],i?[]:parts) && !i && !v.trial)
    system.sendScriptEvent("daily:bench_v1",JSON.stringify([p.id,component,1]));
  });
  if(k==="power" && s.step===28)return open("临时配电柜","维修日志的最后一行写着「请先恢复医疗站供电」。远处有东西正在撞门。",["安装机械零件并合闸"],(_,v)=>{
   if(advance(p,{...v,siteKills:0},29,[],[[component,1]]))p.playSound("random.click");
  });
  if(k==="patient" && s.step===31){
   if(!s.firstAid)return open("路边的担架","伤员有呼吸，臂上的绷带已浸透。医疗卡上写着「先止血，清醒后再补水」。",["换上干净绷带","立即喂水"],(i,v)=>{
    if(i)return p.sendMessage("§e伤员尚未清醒。先按医疗卡处理伤口。");
    advance(p,{...v,firstAid:true},31,[],[["ab_ve:bandage",1]]);
   });
   return open("醒来的接驳员","「别让那辆车进来……我在北桥看见它，驾驶座上没有人。」\n他递出一张车票，号码是 101-073。背面记着守备队的频道。",["递水，收好车票"],(_,v)=>advance(p,v,32,[],[["ab_ve:bottle_water",1]]));
  }
  if(k==="relay" && s.step===32)return open("中继站 03 · 调频","接上备用电源，耳机里只有短促的杂音。\n票根上标着「灰港 23:46，第三盏灯亮时呼叫」。",["01 · 施工调度","02 · 医疗转接","03 · 灰港守备队"],(i,v)=>{
   if(i!==2)return p.sendMessage("§7频道静默。再看看车票上的灯号。");
   p.playSound("random.click");
   p.sendMessage("§6灰港 23:46  §7· 87 天前的循环录音\n§f「码头照明失效，还有两户居民没有撤离。末班车还有十七个空座……请求支援。」");
   advance(p,v,33);
  });
  if(k==="terminal" && s.step===33)return open("联盟行动档案 001","灰港防线 · 最后一夜\n\n依据守备队录音、监控和证词还原当晚行动。请确认 302 的女孩有没有登车。若有余力，别忘了西侧值班室。",["载入档案"],(_,v)=>{if(advance(p,v,34))system.run(()=>interact(p,at,k));});
  if(k==="terminal" && s.step===34)return open("灰港防线 · 最后一夜","剧情 · 1–4 人 · 个人贡献至少 6\n在码头和决战前自动保存。失败可续关，也可核验普通档案的通关记录。",["单人剧情","组队剧情","核验灰港通关记录"],(i,v)=>{
   if(i===1)return p.runCommand("scriptevent sapi:harbor_team");
   if(i===2 && v.trial)return advance(p,v,35);
   p.runCommand("scriptevent daily:harbor "+(i===2?"history":"solo"));
  });
  if(k==="ledger" && s.step===37){
   const claimed=p.hasTag(s.trial?"hope_ch2_trial_paid":"hope_ch2_paid");
   const note=claimed?"本次奖励已领取。":(s.trial?"管理员试跑奖励，每人一次，独立于正式剧情。":"选择一件防具。带回执找老陈，学习精良枪械制作。")+"\n另有 1500 金币、20 游戏券、机械零件 ×4、塑料 ×5、绷带 ×3 和接驳回执。请预留五格。";
   return open("接驳档案 · 101-073","原定终点　101开发区\n实际终点　██医院\n出发登记　17 人\n接收登记　18 人\n\n第十八行只有一张废弃诊所的挂号单。名字一栏空着。\n\n"+note,claimed?["查看结局"]:choices.map(a=>a[0]),(i,v)=>settle(p,v,i));
  }
  guide(p,s);
 }
 function signal(p,message){
  if(!p?.isValid)return;
  const s=state(p);
  if(s.step===34 && message==="cleared" && p.hasTag("hope_harbor_clear"))advance(p,s,35);
 }
 function sync(dim,needed){
  for(const [id,e] of threats){
   if(!needed || !e.isValid || !local(e)){
    threats.delete(id);assists.delete(id);if(e.isValid)try{e.remove();}catch{}
   }
  }
  if(!needed || threats.size || system.currentTick<nextWave)return;
  nextWave=system.currentTick+120;
  for(const [x,z] of spawnPlaces.slice(0,needed)){
   try{
    if(!dim.getBlock({x,y:29,z})?.isAir || !dim.getBlock({x,y:30,z})?.isAir)continue;
    const e=dim.spawnEntity("apoc:infected_basic",{x:x+.5,y:29,z:z+.5});
    threats.set(e.id,e);e.addTag("hope_site_enemy");e.addTag("daily_event_entity");e.nameTag="§c工地感染者";
   }catch{}
  }
 }
 function init(){
  world.afterEvents.entityLoad?.subscribe(({entity:e})=>{
   if(e.typeId==="apoc:infected_basic" && e.hasTag("hope_site_enemy") && !threats.has(e.id))e.remove();
  });
  function attacker(d){
   if(d?.damagingEntity?.typeId==="minecraft:player")return d.damagingEntity;
   try{return d?.damagingProjectile?.getComponent("minecraft:projectile")?.owner;}catch{}
  }
  world.afterEvents.entityHurt.subscribe(({hurtEntity:e,damageSource:d})=>{
   if(!threats.size || !threats.has(e.id))return;
   const p=attacker(d);
   if(p?.typeId!=="minecraft:player" || !valid(p) || !local(p) || state(p).step!==29)return;
   if(!assists.has(e.id))assists.set(e.id,new Map());
   assists.get(e.id).set(p,system.currentTick);
  });
  world.afterEvents.entityDie.subscribe(({deadEntity:e,damageSource:d})=>{
   if(!threats.size || !threats.delete(e.id))return;
   const killer=attacker(d),hits=assists.get(e.id)??new Map();
   assists.delete(e.id);
   if(killer?.typeId==="minecraft:player")hits.set(killer,system.currentTick);
   else if(!Array.from(hits.values()).includes(system.currentTick))return;
   for(const [p,at] of hits){
    if(system.currentTick-at>200 || !valid(p) || !local(p))continue;
    const s=state(p);if(s.step!==29)continue;
    const siteKills=(s.siteKills||0)+1;
    advance(p,{...s,siteKills},siteKills>=3?30:29);
   }
  });
 }
 return {init,install,interact,signal,sync,needed:(p,s)=>s.step===29 && local(p)?3-(s.siteKills||0):0};
}
