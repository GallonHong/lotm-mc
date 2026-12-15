import {system,world} from "@minecraft/server";
import {ActionFormData,MessageFormData} from "@minecraft/server-ui";
import {Utils} from "../utils.js";
import {allowOrdinaryAction} from "./match_access.js";
import {policies,policyPrice,strength,capacity,priceText} from "./manorRules.js";
import {homes,siteAt,siteById,record,transact,account,safes,space,track,indexPlot} from "./manorStore.js";
import {registerRaids,canJoin,retryReturn,inRaid,affected,currentRaid,recoverRaid,startRaid,defend,leaveRaid} from "./manorRaid.js";

const active=p=>Utils.isValid(p)&&allowOrdinaryAction(p,false)&&!p.hasTag("daily_in_dungeon")&&!p.hasTag("apoc:downed");
const tell=(p,text)=>Utils.tell(p,"§e"+text);
const duration=t=>t>Date.now()?Math.ceil((t-Date.now())/60000)+" 分钟":"无";
const date=t=>new Date(t+28800000).toISOString().slice(5,16).replace("T"," ");
function panel(p,title,body,items,back){
 if(!active(p))return;
 const form=new ActionFormData().title("§6"+title).body(body);
 for(const [label]of items)form.button(label);
 form.button("返回");
 Utils.showForm(p,form,r=>{
  if(r.canceled||!active(p))return;
  const run=items[r.selection]?.[1]||back;
  if(run)system.run(()=>{if(active(p))run();});
 });
}
function confirm(p,title,body,yes,no){
 if(!active(p))return;
 Utils.showForm(p,new MessageFormData().title(title).body(body).button1("取消").button2("确认"),r=>{
  if(!active(p)||r.canceled)return;
  const run=r.selection===1?yes:no;if(run)system.run(()=>{if(active(p))run();});
 });
}
function manage(p,id,back){
 const t=siteById(id);
 if(!t||t.owner!==p.id)return back();
 const r=record(t),lvl=r.level,again=()=>manage(p,id,back);
 const busy=()=>inRaid(p.id);
 const buy=(k,title,detail)=>confirm(p,title,t.label+"\n"+detail,()=>{
  if(busy())return tell(p,"攻防期间不能升级或投保。");
  tell(p,transact(p,t,r.rev,k));again();
 },again);
 const list=[];
 if(currentRaid()?.site.owner===p.id)list.push(["§c立即回防",()=>defend(p)]);
 if(lvl<6)list.push(["升级至 Lv."+(lvl+1)+"\n建筑耐久 "+strength(t,lvl+1)+"%",()=>buy(-1,"确认升级",priceText(lvl))]);
 list.push(["财产保险\n投保与续保",()=>{
  const ban=account(p.id).banUntil;
  if(ban>Date.now())return tell(p,"入侵冷却剩余 "+duration(ban)+"，暂时不能投保。");
  panel(p,"联盟财产保险","保期从现有保护结束时起算。入侵玩家会取消全部保险。",policies.map(([days],i)=>{
   const title=days+" 天 · "+policyPrice(t,i)+" 金币";
   return [title,()=>buy(i,"确认投保",title+"\n退地时剩余保费不退。")];
  }),again);
 }]);
 list.push(["最近入侵记录",()=>panel(p,"防守记录",r.history.map(a=>date(a.time)+"  "+a.text).join("\n")||"暂无入侵记录。",[],again)]);
 panel(p,t.label,"§fLv."+lvl+"  建筑耐久 "+strength(t,lvl)+"%  保险箱 "+Object.keys(safes(t)).length+"/"+capacity(t,lvl)+
  "\n免战保护 "+duration(r.guard)+"  保险截止 "+(r.insured>Date.now()?date(r.insured):"未投保"),list,back);
}
const raidTerms="玩家入侵会取消你所有庄园和营地的保险与免战，24 小时内无法投保。\n可临时拆 60 格、搜 3 箱。普通箱掉落真实库存，紫色及以上、绑定物资和保险箱受保护。";
function request(p,back,practice=false){
 const terms=practice?"一楼四箱，二楼三箱。消耗 1 次，保留保险与免战。":raidTerms+"\n无人可匹配时转入哨所，消耗 1 次，保留保险与免战。";
 const mode=practice?"outpost":"auto";
 const peer=world.getAllPlayers().filter(q=>q.id!==p.id&&canJoin(q)&&Math.hypot(q.location.x-p.location.x,q.location.y-p.location.y,q.location.z-p.location.z)<=12);
 const ask=q=>confirm(p,"确认入侵",(q?"邀请 "+q.name+" 组队":"单人出发")+"\n"+terms,()=>{
  if(!q)return startRaid([p],mode);
  if(!canJoin(q))return tell(p,"对方已离开。");
  const until=Date.now()+30000;
  tell(p,"已邀请 "+q.name+"，30 秒内有效。");
  confirm(q,"入侵邀请",p.name+" 邀请你一起入侵。\n"+terms,()=>{
   if(!canJoin(p)||Date.now()>until||Math.hypot(q.location.x-p.location.x,q.location.y-p.location.y,q.location.z-p.location.z)>12)return tell(q,"邀请已过期或队友已离开。");
   startRaid([p,q],mode);
  },()=>tell(p,"对方拒绝了组队邀请。"));
 },back);
 panel(p,practice?"渡口哨所":"入侵庄园",(practice?"AI 驻守":"需持有庄园或野外营地")+" · 可邀请 12 格内的队友",[["单人入侵",()=>ask()],...peer.map(q=>["邀请 "+q.name,()=>ask(q)])],back);
}
function open(p,back){
 retryReturn(p);
 const again=()=>open(p,back),s=currentRaid(),list=[];
 if(s?.phase==="restore"&&!s.working&&s.repairJob===undefined)list.push(["重试恢复建筑",()=>recoverRaid()]);
 if(s?.phase==="active"&&s.team.some(a=>a.id===p.id&&!a.left))
  list.push([(s.lesson&&s.opened.length?"§a携转运单撤离":"§c结束入侵 · 返回原位")+"\n剩余 "+Math.max(0,Math.ceil((s.end-Date.now())/1000))+" 秒",()=>leaveRaid(p)]);
 if(s?.phase==="active"&&s.site.owner===p.id)list.push(["§c立即回防 · "+s.site.label,()=>defend(p)]);
 if(!s&&p.hasTag("hope_l04_intro")&&!p.hasTag("hope_l04_done"))
  list.push(["§aL04 · 渡口哨所教学\n§7单人 · 免费重试",()=>confirm(p,"渡口哨所","① 用枪射击门板或木墙，打出缺口。\n② 用枪打破一只哨所补给箱。\n③ 拿到转运单后，回到动荡之城，选「携转运单撤离」。",()=>startRaid([p],"lesson"),again)]);
 if(!s)list.push(["§6入侵庄园\n§7匹配玩家营地或庄园",()=>request(p,again)]);
 if(!s)list.push(["§b渡口哨所 · 挑战 AI\n§7L04 · 无需房产",()=>request(p,again,true)]);
 panel(p,"动荡之城","今日剩余 "+Math.max(0,2-account(p.id).count)+" / 2   ·   1–2 人   ·   6 分钟"+(s?"\n§e"+(s.phase==="restore"?"庄园修复中":"行动进行中"):""),list,back);
}
function managementActions(p,back){
 return homes(p.id).map(t=>{
  const r=record(t),until=Math.max(r.insured,r.guard);
  const tag=currentRaid()?.site.id===t.id?"§c正在遭受入侵":until>Date.now()?"§a保护至 "+date(until):"§7未受保护";
  return [(t.estate?t.id+" 庄园":"野外营地")+" · 财产保险与升级\nLv."+r.level+"  "+tag,()=>manage(p,t.id,back)];
 });
}
export const Manors={managementActions,manage,protectSafe:safe=>!!siteAt(safe.dimension.id,safe.location),open,registerRaids,indexPlot,inRaid,affected,track,space};
