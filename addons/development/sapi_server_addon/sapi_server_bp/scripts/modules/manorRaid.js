import {SURVIVAL_MELEE} from "../data/survivalMelee.js";
import {clearLabels} from './coverLabels.js';
import {outpost,prepareKeeper,leashKeeper,clearKeeper,defendOutpost} from "./manorOutpost.js";
import {world,system} from "@minecraft/server";
import {Utils} from "../utils.js";
import {SocialStore} from "../data/socialStore.js";
import {allowOrdinaryAction} from "./match_access.js";
import {chunkColumns,waitForColumns} from "./pvp/chunk_loading.js";
import {DAY,OVER,inside,hitPower,keyOf} from "./manorRules.js";
import {indexPlots,get,put,record,commit,stateKey,account,accountKey,homes,targets,siteById} from "./manorStore.js";
import {breach,restoreBlocks} from "./manorBreach.js";

const JOURNAL="sapi:raid_live_v1",AREA="sapi_manor_raid",RETURN="sapi:raid_return";
let active=null;
const dim=()=>world.getDimension("overworld");
const player=id=>{try{return world.getEntity(id);}catch{return undefined;}};
const say=(p,msg)=>{try{p?.sendMessage("§6[动荡之城] §r"+msg);}catch{}};
const stamp=()=>Date.now();
const studying=p=>p.hasTag("hope_l04_intro")&&!p.hasTag("hope_l04_done");
function lessonEvent(p,event){
 try{p.runCommand("scriptevent hope:lesson "+event);}catch{}
}
function save(s){
 const {site,team,changes,opened,stashes,end,phase,level,token,lesson,brokeIn}=s;
 put(JOURNAL,{site,team,changes,opened,stashes,end,phase,level,token,lesson,brokeIn});
}
export function inRaid(owner){return !!active&&(active.site.owner===owner||active.team.some(q=>q.id===owner));}
export function affected(d,p){return d===OVER&&!!active&&inside(active.site,p);}
export function currentRaid(){return active;}
function member(s,p){return s.team.find(a=>a.id===p.id&&!a.left);}
function nearby(s,p){
 return p.dimension.id===OVER&&s.site.boxes.some(([x,,z,X,,Z])=>p.location.x>=x-14&&p.location.x<=X+15&&p.location.z>=z-14&&p.location.z<=Z+15);
}
export function canJoin(p){
 if(!Utils.isValid(p)||!allowOrdinaryAction(p,false)||p.dimension.id!==OVER||
    ["apoc:downed","apoc:downed_pending","daily_in_dungeon","hope_trial_active","test_gun:air_view"].some(t=>p.hasTag(t)))return false;
 if(["spectator","creative"].includes(String(p.getGameMode?.()??"survival").toLowerCase()))return false;
 return (p.getComponent("minecraft:health")?.currentValue??0)>0;
}
function reason(p,training=false,lesson=false){
 if(!canJoin(p))return "请在主世界生存或冒险模式下参加，先退出其他活动。";
 if(p.getDynamicProperty(RETURN))return "上次行动仍在返程中。";
 if(lesson)return studying(p)?undefined:"这项教学已结束。";
 if(!training&&!homes(p.id).length)return "参加前请先拥有野外营地或正式庄园。";
 if(account(p.id).count>=2)return "今日已参加两场，次日零点恢复。";
}
function allowed(s,party,now){
 const r=record(s);
 if(r.insured>now||r.guard>now||s.city)return false;
 if(party.some(q=>q.id===s.owner||s.name===q.name||s.members.includes(q.name)||
    q.friends.includes(s.name)||(q.history[s.owner]||0)>now))return false;
 if(!party.some(q=>q.guild))return true;
 const guild=SocialStore.getProfile(s.name,false,{})?.guildId;
 return !guild||party.every(q=>q.guild!==guild);
}
function profiles(players){
 return players.map(p=>({id:p.id,name:p.name,guild:SocialStore.guildForPlayer(p.name)?.id,
  friends:homes(p.id).flatMap(h=>h.members),history:account(p.id).history||{}}));
}
function selectSite(players){
 const party=profiles(players),now=stamp(),pool=Array.from(targets());
 // Sample without replacement. Normally only one or two owners need a storage read.
 while(pool.length){
  const i=Math.floor(Math.random()*pool.length),t=pool[i];
  pool[i]=pool[pool.length-1];pool.pop();
  if(allowed(t,party,now))return t;
 }
}
function removeArea(){
 try{dim().runCommand("tickingarea remove "+AREA);}catch{}
}
async function loadSite(site){
 const a=site.boxes;
 const x=Math.min(...a.map(b=>b[0]))-3,z=Math.min(...a.map(b=>b[2]))-3;
 const X=Math.max(...a.map(b=>b[3]))+3,Z=Math.max(...a.map(b=>b[5]))+3;
 const d=dim(),cols=chunkColumns({x,y:64,z},{x:X-x+1,y:1,z:Z-z+1},d);
 removeArea();
 const cmd=d.runCommand("tickingarea add "+[x,64,z,X,64,Z,AREA,"true"].join(" "));
 if(!cmd?.successCount)throw Error("临时区块名额不足");
 await waitForColumns(d,cols,{label:"庄园",timeoutTicks:200});
}
function landing(site){
 const d=dim(),candidates=[];
 const clear=b=>b&&(b.isAir||/^minecraft:(short_grass|tall_grass|tallgrass|double_plant|large_fern|fern|wheat)$/.test(b.typeId));
 if(site.gate){
  // Diagonal plots include spare land outside the fence. Use the actual
  // gate normal for the approach, never the middle of the bounding box.
  const [gx,y,gz,dx,dz]=site.gate;
  for(const side of [0,-1,1,-2,2])for(const step of [2,3]){
   candidates.push([gx+step*dx+side*dz,y,gz+step*dz-side*dx]);
  }
 }else for(const [x,,z,X,,Z]of site.boxes){
  const m=(x+X)>>1,n=(z+Z)>>1;
  candidates.push([x-2,null,n],[X+2,null,n],[m,null,z-2],[m,null,Z+2]);
 }
 for(const [x,h,z] of candidates)try{
  if(!site.gate&&site.boxes.some(([l,,t,r,,b])=>x>=l&&x<=r&&z>=t&&z<=b))continue;
  const y=h??d.getTopmostBlock({x,z}).location.y+1;
  const floor=d.getBlock({x,y:y-1,z});
  if(!floor||floor.isAir||floor.isLiquid||/water|lava|cactus|fire|magma|leaves|powder_snow|fence|wall|pointed_dripstone/.test(floor.typeId))continue;
  if(clear(d.getBlock({x,y,z}))&&clear(d.getBlock({x,y:y+1,z})))return {x:x+.5,y,z:z+.5};
 }catch{}
 throw Error("找不到安全落点");
}
function gateDoor(site,b){
 if(!site.gate||!b.typeId.endsWith("_door"))return false;
 const [x,y,z]=site.gate,p=b.location;
 return p.x===x&&p.z===z&&(p.y===y||p.y===y+1);
}
function bringBack(p){
 if(!Utils.isValid(p))return;
 if(p.hasTag("sapi_manor_raider"))p.removeTag("sapi_manor_raider");
 const raw=p.getDynamicProperty(RETURN);
 if(!raw)return;
 const saved=JSON.parse(raw);
 if(!canJoin(p)){
  p.setDynamicProperty(RETURN,undefined);
  return;
 }
 try{
  p.teleport(saved.point,{dimension:dim(),rotation:saved.rotation});
  if(saved.document&&studying(p)){
   p.addTag("hope_l04_done");
   lessonEvent(p,"return");
  }
  p.setDynamicProperty(RETURN,undefined);
 }catch{say(p,"返程区块暂不可用，请重新进入游戏或打开领地菜单重试。");}
}
export function retryReturn(p){if(!active||!member(active,p))bringBack(p);}
function logResult(s){
 if(s.site.npc)return;
 const t=siteById(s.site.id);
 if(!t||t.since!==s.site.since||t.owner!==s.site.owner)return;
 const r=record(t);
 if(r.history.some(entry=>entry.token===s.token))return;
 const info=s.team.map(a=>a.name).join("、")+" · 拆除 "+s.changes.length+" 格 · 搜刮 "+s.opened.length+" 箱";
 r.history=[{time:stamp(),token:s.token,text:info},...r.history].slice(0,6);
 r.guard=stamp()+DAY;
 commit(t,r);
 say(player(t.owner),"防守记录 · "+info+"。已获得 24 小时保护。");
}
function restore(s){
 if(active!==s||s.repairJob!==undefined)return;
 clearLabels("raid");
 if(!s.repair)clearKeeper(s,dim());
 const remaining=restoreBlocks(dim(),s);
 if(!remaining){
  removeArea();put(JOURNAL,undefined);active=null;return;
 }
 save(s);
 if(s.repair||!s.retried){
  const delay=s.repair?1:5;
  if(!s.repair)s.retried=true;
  s.repairJob=system.runTimeout(()=>{
   s.repairJob=undefined;
   restore(s);
  },delay);
  return;
 }
 removeArea();
 console.warn("[Manor] Restoration pending "+s.site.id+" "+remaining);
}
function close(s,message){
 if(active!==s||s.phase==="restore")return;
 const running=s.phase==="active";
 s.phase="restore";
 if(s.timer!==undefined)system.clearRun(s.timer);
 if(running)try{logResult(s);}catch(e){console.warn("[Manor] log "+e);}
 save(s);
 for(const a of s.team){
  if(a.left)continue;
  const p=player(a.id);
  say(p,message);bringBack(p);
  if(s.lesson&&p)lessonEvent(p,"aborted");
 }
 restore(s);
}
export async function recoverRaid(){
 if(active&&(active.phase!=="restore"||active.working||active.repairJob!==undefined))return;
 const s=active||get(JOURNAL,null);
 if(!s)return;
 active=s;s.working=true;s.retried=false;
 try{
  if(s.phase==="active")logResult(s);
  s.phase="restore";save(s);
  if(s.changes.length||s.stashes?.length||s.site.npc)await loadSite(s.site);
  restore(s);
 }catch(e){
  removeArea();s.phase="restore";console.warn("[Manor] 恢复等待重试 "+e);
 }finally{s.working=false;}
}
function tick(s){
 if(active!==s||s.phase!=="active")return;
 const defenders=s.site.npc?[]:null;
 if(defenders)leashKeeper(s);
 if(stamp()>=s.end)return close(s,"行动时间结束，已返程。");
 for(const a of s.team){
  if(a.left)continue;
  const p=player(a.id);
  if(!canJoin(p)||!nearby(s,p))depart(s,a,p,"离开行动范围或状态发生变化。");
  else defenders?.push(p);
 }
 if(active===s&&defenders?.length)defendOutpost(s,defenders,system.currentTick);
 if(active===s&&s.phase==="active")s.timer=system.runTimeout(()=>tick(s),20);
}
function depart(s,a,p,text){
 a.left=true;
 if(p){say(p,text);bringBack(p);if(s.lesson&&!a.extracted)lessonEvent(p,"aborted");}
 if(s.team.every(q=>q.left))close(s,"行动结束。");
}
export function leaveRaid(p){
 if(active?.phase==="active"){
  const a=member(active,p);
  if(!a)return;
  if(active.lesson&&active.brokeIn&&active.opened.length&&stamp()<active.end&&canJoin(p)&&nearby(active,p)&&studying(p)){
   const saved=p.getDynamicProperty(RETURN);
   if(saved){
    p.setDynamicProperty(RETURN,JSON.stringify({...JSON.parse(saved),document:true}));
    a.extracted=true;
   }
  }
  depart(active,a,p,a.extracted?"转运单已收好，回去找林岚。":"已结束本次行动。");
 }
}

// Charge only after loading, landing checks and teleport succeed. All world
// writes in this transaction happen in one script turn.
function charge(s,players,now){
 const undo=new Map();
 const update=(k,v)=>{undo.set(k,world.getDynamicProperty(k));put(k,v);};
 try{
  for(const p of players){
   if(s.lesson)continue;
   const acct=account(p.id,now);
   acct.count++;
   if(s.site.npc){update(accountKey(p.id),acct);continue;}
   acct.banUntil=now+DAY;
   const history=Object.entries(acct.history||{}).filter(([,until])=>until>now);
   acct.history=Object.fromEntries([...history,[s.site.owner,now+3*DAY]]);
   update(accountKey(p.id),acct);
   for(const t of homes(p.id)){
    const r=record(t);r.insured=0;r.guard=0;r.rev++;
    update(stateKey(t),r);
   }
  }
  s.end=now+360000;s.phase="active";save(s);
 }catch(e){
  for(const [k,value]of undo)world.setDynamicProperty(k,value);
  s.phase="loading";throw e;
 }
}
export async function startRaid(players,mode="players"){
 if(!players.length||players.length>2||new Set(players.map(p=>p.id)).size!==players.length)return;
 const notify=text=>players.forEach(p=>say(p,text));
 if(active)return notify("已有行动或建筑待恢复，请稍后再试。");
 const lesson=mode==="lesson";
 if(lesson&&players.length!==1)return notify("教学行动限单人参加。");
 for(const p of players){const err=reason(p,mode==="outpost",lesson);if(err)return notify(p.name+" · "+err);}
 const site=lesson||mode==="outpost"?outpost():(selectSite(players)??(mode==="auto"?outpost():undefined));
 if(lesson&&(!site?.npc||site.id!=="L04"))return notify("渡口哨所暂时关闭，请稍后再来。");
 if(!site)return notify("暂无可入侵的庄园。保护期内、自己、共建成员及同公会的房产均不参与匹配，未扣次数。");
 const s={site,team:players.map(p=>({id:p.id,name:p.name})),token:stamp().toString(36),phase:"loading",
  lesson,level:lesson?1:site.npc?2:record(site).level,opened:[],changes:[],hp:new Map(),end:0};
 active=s;
 try{
  save(s);notify("正在加载目标庄园，请留在原地。");
  await loadSite(site);
  const fresh=site.npc?outpost():siteById(site.id);
  if(!fresh||fresh.owner!==site.owner||fresh.since!==site.since||players.some(p=>reason(p,site.npc,lesson))||
    (!site.npc&&!allowed(fresh,profiles(players),stamp())))throw Error("参战者状态或目标产权已变化");
  const point=landing(site);
  if(site.npc)prepareKeeper(s,dim());
  for(const p of players){
   p.setDynamicProperty(RETURN,JSON.stringify({point:p.location,rotation:p.getRotation()}));
   const [gx,gy,gz]=site.gate||[];
   const opts={dimension:dim()};
   if(site.gate)opts.facingLocation={x:gx+.5,y:gy+1.5,z:gz+.5};
   p.teleport(point,opts);
   if(!p.addTag("sapi_manor_raider")&&!p.hasTag("sapi_manor_raider"))throw Error("入场失败");
  }
  charge(s,players,stamp());
 }catch(e){
  console.warn("[Manor] load cancelled "+e);
  for(const p of players)if(Utils.isValid(p))bringBack(p);
  if(s.keeper)clearKeeper(s,dim());
  removeArea();active=null;put(JOURNAL,undefined);
  return notify("目标加载失败或状态已变，未扣次数，已取消行动。");
 }
 if(lesson){lessonEvent(players[0],"entry");notify("先开院门，拆开屋门的木板，再搜一只补给箱。");}
 else if(site.npc)notify("渡口哨所 · 右键开院门，6 分钟内击破屋门木板。楼下四箱，楼上三箱。小心守卫维克多。");
 else notify("入侵 "+site.name+" 的"+site.label+"，限时 6 分钟。用镐或斧点按、挖掘可拆建筑，最多 60 格、3 个箱子。远离地皮会离场。");
 if(!site.npc)say(player(site.owner),"你的"+site.label+"正在遭到入侵，可从领地菜单回防。");
 s.timer=system.runTimeout(()=>tick(s),20);
}
export function defend(p){
 const s=active;
 if(!s||s.phase!=="active"||s.site.owner!==p.id||!canJoin(p))return;
 try{p.teleport(landing(s.site),{dimension:dim()});}catch{say(p,"门口暂时无法到达。");}
}
// One authoritative block per swing. Damage and reach come from the server catalog.
function meleeImpact(s,p,message){
 const [xs,ys,zs,id,hot,...rest]=message.trim().split(/\s+/);
 const spec=SURVIVAL_MELEE[id],a=member(s,p),now=system.currentTick;
 if(!spec||rest.length||!a||now<(a.next||0)||!["0","1"].includes(hot))return;
 const x=Number(xs),y=Number(ys),z=Number(zs);
 if(![x,y,z].every(Number.isSafeInteger)||!inside(s.site,{x,y,z}))return;
 const held=p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex);
 if(held?.typeId!==id)return;
 const target=p.getBlockFromViewDirection({maxDistance:Math.min(spec.range,4.5),includeLiquidBlocks:false,includePassableBlocks:false})?.block;
 if(!target||target.location.x!==x||target.location.y!==y||target.location.z!==z)return;
 const type=target.typeId.replace("minecraft:","");
 const wood=/(?:planks|log2?|wood|fence|fence_gate|door|trapdoor|wooden_slab|wooden_stairs|(?:oak|birch|spruce|acacia|jungle|mangrove|cherry|bamboo|warped|crimson)_(?:stairs|slab))$/.test(type)&&!/iron|copper/.test(type);
 const metal=/^(iron_|.*copper|gold_block|netherite_block)/.test(type);
 const stone=/(stone|concrete|terracotta|bricks?|deepslate|obsidian|quartz|cobble|andesite|granite|diorite)/.test(type);
 const box=["chest","trapped_chest","barrel"].includes(type);
 const saw=id==="test_gun:chainsaw";
 let factor=metal ? .6:stone ? .8:1;
 if(saw)factor=box?1.2:wood?2:metal ? .6:stone ? .7:1;
 if(id==="test_gun:breach_hammer")factor=metal||stone?1.5:1;
 if(id==="test_gun:tactical_axe")factor=wood?1.5:metal ? .8:1;
 if(saw&&hot==="1")factor*=1.5;
 strike(s,p,[[x,y,z,spec.block*factor]],"melee");
 a.next=now+spec.windup+spec.recovery;
}
function strike(s,p,rows,kind="tool",adjacent=0){
 if(active!==s||s.phase!=="active"||stamp()>=s.end||!canJoin(p)||!member(s,p)||!nearby(s,p))return;
 const a=member(s,p),now=system.currentTick;
 if(kind==="tool"&&now<(a.next||0))return;
 const d=dim(),blast=kind==="burst"||kind==="siege";
 let hits=0,feedback,board=false;
 const [x,y,z]=rows[0];
 if(blast&&adjacent>0)for(const [i,j,k]of [[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]]){
  rows.push([x+i,y+j,z+k,adjacent]);
 }
 // Siege splashes across the face of a wall, including the four diagonal cells.
 if(kind==="siege" && adjacent>0){
  for(const i of [-1,1])for(const j of [-1,1]){
   const power=adjacent*.8;
   rows.push([x+i,y+j,z,power],[x+i,y,z+j,power],[x,y+i,z+j,power]);
  }
 }
 for(const [x,y,z,power] of rows){
  const pos={x,y,z};
  if(!inside(s.site,pos))continue;
  const block=d.getBlock(pos);
  if(!block||block.isAir)continue;
  const walls=s.lesson?s.changes.length:0,boxes=s.lesson?s.opened.length:0;
  const text=breach(s,d,block,power,()=>save(s),kind==="siege",p,!blast||hits===0);
  if(s.lesson){
   if(!s.brokeIn&&s.changes.length>walls&&s.changes.slice(walls).some(([,id])=>/planks|_wood$|_log$/.test(id))){
    s.brokeIn=true;
    lessonEvent(p,"wall");
   }
   if(s.opened.length>boxes)lessonEvent(p,"file");
  }
  if(!text)continue;
  if(text.includes("门板")){
   board=true;feedback=text;
   if(blast)break;
  }else if(!board&&(!feedback||text.includes("拆除 ")||text.includes("攻破")))feedback=text;
  if(blast&&++hits>=(kind==="siege"?9:3))break;
 }
 if(feedback){
  if(kind==="tool")a.next=now+4;
  if(/^(门板耐久|建筑|储物箱)\s+\d+\s*\//.test(feedback))return;
  if(board&&(!s.panelReported||s.panelHp===0)){say(p,feedback);s.panelReported=true;}
  Utils.actionbar(p,"§6[入侵] §f"+feedback);
 }
}
function manual(e,breaking){
 const s=active,b=e.block,p=e.player;
 if(!s||!b||!affected(b.dimension.id,b.location))return;
 // Let the regular property door permissions handle clicks. Breaking stays disabled.
 if(!breaking&&gateDoor(s.site,b))return;
 const who=member(s,p);
 if(breaking||who||s.changes.some(c=>c[0]===keyOf(b.location)))e.cancel=true;
 if(!who||e.isFirstEvent===false)return;
 const power=hitPower(e.itemStack?.typeId??p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex)?.typeId);
 if(!power)return;
 const pos={...b.location},type=b.typeId;
 system.run(()=>{
  if(active!==s||!Utils.isValid(p))return;
  try{
   const h=p.getHeadLocation();
   if(Math.hypot(h.x-pos.x-.5,h.y-pos.y-.5,h.z-pos.z-.5)>6||dim().getBlock(pos)?.typeId!==type)return;
   strike(s,p,[[pos.x,pos.y,pos.z,power]]);
  }catch(err){console.warn("[Manor] interaction "+err);}
 });
}
export function registerRaids(){
 indexPlots();
 recoverRaid().catch(e=>console.warn("[Manor] recovery "+e));
 for(const p of world.getAllPlayers())retryReturn(p);
 world.afterEvents.playerSpawn.subscribe(({player:p})=>system.run(()=>retryReturn(p)));
 world.afterEvents.playerLeave.subscribe(({playerId})=>{
  const s=active;if(s?.phase!=="active")return;
  const a=s.team.find(t=>t.id===playerId&&!t.left);
  if(a)depart(s,a,null,"");
 });
 world.afterEvents.entityDie?.subscribe(({deadEntity:p})=>{
  if(!active)return;
  if(active.keeper&&p?.id===active.keeper.id){active.keeper=undefined;return;}
  if(p?.typeId!=="minecraft:player")return;
  const a=member(active,p);
  if(a){try{p.setDynamicProperty(RETURN,undefined);p.removeTag("sapi_manor_raider");}catch{}depart(active,a,null,"");}
 });
 world.beforeEvents.playerBreakBlock.subscribe(e=>manual(e,true));
 world.beforeEvents.playerInteractWithBlock.subscribe(e=>manual(e,false));
 // LandManager blocks construction, with rollback on older API versions.
 world.beforeEvents.itemUseOn?.subscribe(e=>{
  if(!active||e.block?.dimension.id!==OVER)return;
  if(gateDoor(active.site,e.block))return;
  const pos=e.block.location;
  if(inside(active.site,pos)||active.changes.some(([k])=>{
   const [x,y,z]=k.split(",").map(Number);return Math.abs(x-pos.x)+Math.abs(y-pos.y)+Math.abs(z-pos.z)===1;
  }))e.cancel=true;
 });
 system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(!active||active.phase!=="active"||!["sapi:manor_hit","sapi:manor_melee"].includes(e.id))return;
  const p=e.sourceEntity;
  if(p?.typeId!=="minecraft:player"||!member(active,p))return;
  try{
   if(e.id==="sapi:manor_melee")return meleeImpact(active,p,e.message);
   const [kind,...args]=e.message.trim().split(/\s+/);
   const blast=kind==="burst"||kind==="siege";
   if(!blast&&kind!=="round")return;
   if(blast?args.length!==5:!args.length||args.length%4||args.length>64)return;
   const values=args.map(Number),adjacent=blast?values.pop():0;
   if(!Number.isFinite(adjacent)||adjacent<0||adjacent>10000)return;
   const q=p.location,rows=[];
   for(let i=0;i<values.length;i+=4){
    const [x,y,z,damage]=values.slice(i,i+4);
    if(![x,y,z].every(Number.isSafeInteger)||!(damage>0&&damage<=10000)||Math.hypot(x-q.x,y-q.y,z-q.z)>80)return;
    rows.push([x,y,z,damage]);
   }
   strike(active,p,rows,kind,adjacent);
  }catch(err){console.warn("[Manor] impact "+err);}
 },{namespaces:["sapi"]});
}
