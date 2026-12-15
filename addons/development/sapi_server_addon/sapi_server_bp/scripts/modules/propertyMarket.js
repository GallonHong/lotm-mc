import {world,system} from "@minecraft/server";
import {ActionFormData} from "@minecraft/server-ui";
import {Utils} from "../utils.js";
import {allowOrdinaryAction} from "./match_access.js";
import {EconomyManager} from "./economy.js";
import {TeleportManager} from "./teleport.js";
import {AuditManager} from "./audit.js";
import {catalog,book,saveBook,owned,authorized,enterable,entrance,propertyAt,touchesExisting} from "./propertyRegistry.js";

let manorService;
const DAY=86400000, city="city", island="island";
const cash=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,",")+" 金币";
const kindName=k=>k===city?"快乐101住宅":"庄园";
const name=p=>p.id+"  "+p.name;
const holdKey=k=>"sapi:estate_wait_"+k;
function canUse(p){
 return Utils.isValid(p)&&allowOrdinaryAction(p)&&!p.hasTag("daily_in_dungeon")&&!p.hasTag("apoc:downed");
}
function say(p,s){Utils.tell(p,s);}
function panel(p,title,body,actions,back){
 if(!canUse(p))return;
 const ui=new ActionFormData().title("§6"+title).body(body);
 for(const [label]of actions)ui.button(label);
 ui.button(back?"§7返回":"§7关闭","textures/ui/undo");
 Utils.showForm(p,ui,r=>{
  if(r.canceled||!canUse(p))return;
  const fn=actions[r.selection]?.[1]??back;
  if(fn)system.run(()=>{try{if(canUse(p))fn()}catch(e){console.warn("[Estate] "+e);say(p,"§e操作未完成，请重新打开房产中心。")}});
 });
}
function state(b){
 if(b.frozen)return "§e待验房";
 if(!b.owner)return "§a可购";
 return "§c已售";
}
function near(player,p){
 if(player.dimension.id!=="minecraft:overworld")return false;
 const a=player.location;
 return [p.point,...p.doors].some(([x,y,z])=>(a.x-x-.5)**2+(a.y-y)**2+(a.z-z-.5)**2<=100);
}
function eligibility(player,p){
 if(p.outpost)return "渡口哨所由守卫驻守，不对外出售。";
 if(player.hasTag("hope_trial_active"))return "请先退出剧情试跑。";
 if(book(p).owner||book(p).frozen)return "房源已售或仍在验房。";
 if(owned(player,p.kind))return "每人限一处"+kindName(p.kind)+"。";
 if(p.kind===city&&!player.hasTag("hope_ch2_paid"))return "需完成正式第二章并领取结算奖励。";
 const wait=(Number(player.getDynamicProperty(holdKey(p.kind)))||0)-Date.now();
 if(wait>0)return "退房冷却中，还需 "+Math.ceil(wait/3600000)+" 小时。";
 if(touchesExisting(p))return "与已有地皮重叠，暂不出售。";
 return "";
}
function log(action,player,p,amount){
 try{AuditManager.log("estate_"+action,player,p.id,p.name+" "+amount);}catch{}
}
export function purchase(player,p,rev){
 if(!canUse(player))return false;
 const b=book(p);
 if(b.rev!==rev||b.owner||b.frozen){say(player,"§e房源状态有变，未扣款。");return false;}
 const denial=eligibility(player,p);
 if(denial||!near(player,p)){say(player,"§e"+(denial||"请到现场看房点或门前签约。"));return false;}
 const funds=EconomyManager.getBalance(player);
 if(funds<p.price){say(player,"§c金币不足。");return false;}
 try{
  if(!EconomyManager.removeBalance(player,p.price))return false;
  if(EconomyManager.getBalance(player)!==funds-p.price)throw Error("charge");
  saveBook(p,b,{owner:player.id,ownerName:player.name,paid:p.price,since:Date.now(),members:[],open:false,frozen:false});
 }catch(err){
  EconomyManager.setBalance(player,funds);console.warn("[Estate] purchase "+err);say(player,"§c购房失败，已撤销扣款。");return false;
 }
 log("buy",player,p,p.price);say(player,"§a已购入 "+name(p)+"，门禁默认仅限本人和共建成员。");return true;
}
export function release(player,p,rev){
 if(manorService?.inRaid(player.id)){say(player,"§e攻防期间暂停退房。");return false;}
 if(!canUse(player)||!near(player,p))return false;
 const b=book(p);
 if(b.rev!==rev||b.owner!==player.id||b.frozen){say(player,"§e产权已变化，请重新查看。");return false;}
 const amount=Math.floor(b.paid*.6),funds=EconomyManager.getBalance(player),key=holdKey(p.kind),previous=player.getDynamicProperty(key);
 try{
  player.setDynamicProperty(key,Date.now()+7*DAY);
  EconomyManager.addBalance(player,amount);
  if(EconomyManager.getBalance(player)!==funds+amount)throw Error("refund");
  // Never give the next buyer unattended access to containers or furnishings.
  saveBook(p,b,{owner:null,ownerName:null,members:[],paid:0,open:false,frozen:true,former:player.name});
 }catch(err){
  EconomyManager.setBalance(player,funds);player.setDynamicProperty(key,previous);console.warn("[Estate] refund "+err);say(player,"§c退房未完成，保留原产权。");return false;
 }
 log("sell",player,p,amount);say(player,"§a退房成功，返还 "+cash(amount)+"。同类房产 7 天后可再购。");return true;
}
function visit(p,unit){
 const [x,y,z]=unit.point;
 TeleportManager.performTeleport(p,{dimension:"minecraft:overworld",x:x+.5,y,z:z+.5},unit.id+" 看房点","estate_visit",unit.id);
}
function members(player,p,b,back){
 const list=b.members||[],again=()=>members(player,p,book(p),back);
 function update(next){
  if(book(p)!==b||b.owner!==player.id)return say(player,"§e成员名单已变更，请重新打开。");
  saveBook(p,b,{members:next});again();
 }
 function choose(){
  if(book(p)!==b||b.owner!==player.id)return back();
  const guests=world.getAllPlayers().filter(g=>g.id!==player.id&&!list.some(m=>m.id===g.id));
  const choices=guests.map(g=>{
   const id=g.id,n=g.name;
   return [n,()=>panel(player,"确认共建","授权 "+n+" 进门、装修和使用容器。",[
    ["确认授权",()=>{
     if(!world.getAllPlayers().some(e=>e.id===id&&e.name===n))return choose();
     update([...list,{id,name:n}]);
    }]
   ],choose)];
  });
  choices.push(["刷新在线列表",choose]);
  panel(player,"添加共建成员",guests.length?"在线玩家 · "+guests.length:"暂无可添加的在线玩家。请等好友上线后刷新。",choices,again);
 }
 const actions=[];
 if(list.length<6)actions.push(["§a添加共建成员",choose]);
 for(const m of list)actions.push(["§c移除共建 · "+m.name,()=>update(list.filter(a=>a.id!==m.id))]);
 panel(player,"共建成员 · "+p.id,list.length+"/6 人 · 可进门、装修和使用容器",actions,back);
}
function details(player,p,back){
 const b=book(p),self=b.owner===player.id,actions=[],here=near(player,p),refresh=()=>details(player,p,back);
 if(p.outpost)return panel(player,name(p),"§6渡口守卫 · 维克多\n一楼两箱，二楼一箱。",[
  ["前往门外查看",()=>visit(player,p)]
 ],back);
 const lines=[state(b)+(b.owner?"  §f业主 "+b.ownerName:""),"§f"+(p.kind===city?"室内 "+p.area+" 格 · "+p.rooms.length+" 层": "占地 "+p.area+" 格 · 耕地 "+p.farm+" 格\n§7X "+p.bounds[0]+" 至 "+p.bounds[2]+"  Z "+p.bounds[1]+" 至 "+p.bounds[3]),
 "§7看房点 "+p.point.join(" / "),p.route||"可建高度 31 格"];
 if(p.kind===city)lines.push("§7楼层 Y "+p.rooms.map(a=>a[1]).join(" / ")+" · 室内可装修");
 lines.push(p.kind===city?"§a永久免战 · 房主室内摆摊免部署费":"§e新购免战 72 小时 · 到期后离线可被入侵");
 if(!here)actions.push(["§b免费前往看房点",()=>visit(player,p)]);
 if(!b.owner&&!b.frozen){
  const denial=eligibility(player,p);lines.push("§6售价 "+cash(p.price)+"  §f余额 "+cash(EconomyManager.getBalance(player)));
  if(denial)lines.push("§e"+denial);
  else if(here)actions.push(["§a购买 · "+cash(p.price),()=>panel(player,"确认签约 · "+p.id,
   name(p)+"\n实付 "+cash(p.price)+"\n退房返还 60%，同类房产 7 天后可再购。",[
   ["确认扣款并登记",()=>{if(purchase(player,p,b.rev))refresh();}]
  ],refresh)]);
  else lines.push("§7到现场后点门牌或重新打开本页签约。");
 }else if(self){
  lines.push("§f共建 "+b.members.length+"/6  门禁 "+(b.open?"可参观":"私人")+"  实付 "+cash(b.paid));
  if(p.kind===island&&manorService)actions.push(["财产保险与升级",()=>manorService.manage(player,p.id,refresh)]);
  actions.push(["共建成员 · 添加或移除",()=>members(player,p,b,refresh)],[(b.open?"关闭":"开放")+"访客进门",()=>{
   if(book(p)!==b)return say(player,"§e请重新打开页面。");
   saveBook(p,b,{open:!b.open});refresh();
  }]);
  if(here)actions.push(["§c申请退房 · 返 "+cash(Math.floor(b.paid*.6)),()=>panel(player,"退房确认 · "+p.id,
   "请先搬空物品和装修。退房后等级、保险清零，7 天后可再购同类房产。",[
   ["§c我已搬空，确认退房",()=>release(player,p,b.rev)]
  ],refresh)]);
 }else if(b.frozen&&Utils.isAdmin(player)&&here){
  actions.push(["§e管理员 · 现场验房",()=>panel(player,"核对空房","原业主 "+b.former+"。先检查存储、家具和通路。有遗留物时请联系原业主，不要重新挂牌。",[
   ["确认已搬空，重新挂牌",()=>{
    if(!Utils.isAdmin(player)||!near(player,p)||book(p)!==b)return;
    saveBook(p,b,{frozen:false,former:null});log("relist",player,p,0);refresh();
   }]
  ],refresh)]);
 }else if(b.owner){
  lines.push(authorized(player,p)?"§a你拥有共建权限":b.open?"§b可参观，不能装修或取用储物":"§7私人门禁");
  actions.push(["按铃拜访",()=>ring(player,p)]);
 }
 panel(player,name(p),lines.join("\n"),actions,back);
}
const bells=new Map();
function ring(player,p){
 if(!near(player,p))return say(player,"§7请先前往看房点。");
 const b=book(p);
 if(!b.owner||b.frozen)return;
 if((bells.get(p.id)||0)>system.currentTick)return say(player,"§7请稍后再按铃。");
 const to=world.getAllPlayers().find(a=>a.id===b.owner);
 if(!to)return say(player,"§7业主暂不在线。");
 bells.set(p.id,system.currentTick+300);
 say(to,"§6"+player.name+" 正在 "+p.id+" 门口拜访。");say(player,"§a已通知房主。");
 try{to.playSound("random.orb",{volume:.55});}catch{}
}
function browse(player,kind,back,camp=false){
 const units=catalog.filter(p=>p.kind===kind&&(p.district==="camp")===camp);
 const list=units.map(p=>[p.id+" · "+p.name+"\n"+(p.outpost?"§6守卫驻地 · 非卖品":state(book(p))+"  §7"+cash(p.price)),()=>details(player,p,()=>browse(player,kind,back,camp))]);
 panel(player,kind===city?kindName(kind):camp?"私人营地庄园":"离岛庄园",kind===city?"第二章结算后可购 · 限 1 套":"私人营地与离岛共限 1 座",list,back);
}
export function showEstates(player,chunkMenu,back,manors=manorService){
 const home=owned(player,city),yard=owned(player,island);
 const again=()=>showEstates(player,chunkMenu,back,manors);
 const here=propertyAt(player.dimension.id,player.location)?.p;
 const portfolio=()=>{
  const list=manors?.managementActions(player,portfolio)??[];
  if(here&&here!==home&&here!==yard)list.push(["当前位置 · "+name(here),()=>details(player,here,portfolio)]);
  for(const p of [home,yard])if(p)list.push([name(p)+"\n§7共建与门禁 · "+(book(p).open?"开放参观":"私人门禁"),()=>details(player,p,portfolio)]);
  if(!home)list.push(["选购住宅",()=>browse(player,city,portfolio)]);
  if(!yard)list.push(["选购离岛庄园",()=>browse(player,island,portfolio)],["选购营地庄园",()=>browse(player,island,portfolio,true)]);
  if(Utils.isAdmin(player))list.push(["退房验收",()=>{
   const flags=catalog.filter(p=>book(p).frozen);
   panel(player,"退房验收",flags.length?"待验收 "+flags.length+" 处":"暂无待验收房产",flags.map(p=>[name(p),()=>details(player,p,portfolio)]),portfolio);
  }]);
  panel(player,"房产管理","住宅 "+(home?.id||"未购")+"  /  庄园 "+(yard?.id||"未购"),list,again);
 };
 const actions=[
  ["快乐101住宅\n市中心 · 16 套",()=>browse(player,city,again)],
  ["离岛庄园\n沿岸 · 13 座",()=>browse(player,island,again)],
  ["私人营地庄园\n林场与麦田 · 26 座",()=>browse(player,island,again,true)],
  ["房产管理\n§7共建 · 保险 · 升级",portfolio],
  ["野外地皮\n§7认领与扩建",()=>chunkMenu(again)]
 ];
 panel(player,"房产与领地","住宅 "+Number(!!home)+"/1   庄园 "+Number(!!yard)+"/1    §6"+cash(EconomyManager.getBalance(player)),actions,back);
}
export function estateEvents(open,manors){
 manorService=manors;
 world.beforeEvents.playerInteractWithBlock.subscribe(e=>{
  const hit=entrance(e.block);
  if(!hit)return;
  const p=e.player,unit=hit.p;
  if(hit.office||hit.plate||p.isSneaking||!enterable(p,unit)){
   e.cancel=true;
   if(e.isFirstEvent!==false)system.run(()=>{
    if(!canUse(p))return;
    if(hit.office)open(p);else details(p,unit,()=>open(p));
   });
   return;
  }
  // Close a private entrance after use. No repeating proximity check.
  if(!book(unit).owner||book(unit).open||e.isFirstEvent===false)return;
  const loc=e.block.location,dim=e.block.dimension;
  const door=unit.doors.find(([x,y,z])=>x===loc.x&&z===loc.z&&loc.y>=y&&loc.y<=y+1);
  system.runTimeout(()=>{
   try{
    const block=dim.getBlock({x:door[0],y:door[1],z:door[2]});
    if(block?.typeId.endsWith("_door")&&block.permutation.getState("open_bit"))
     block.setPermutation(block.permutation.withState("open_bit",false));
   }catch{}
  },45);
 });
}
