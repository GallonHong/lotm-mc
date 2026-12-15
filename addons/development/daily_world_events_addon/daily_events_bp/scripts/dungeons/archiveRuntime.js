import {holdRewardCards} from "../rewards/toast.js";
import { system, BlockPermutation, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { earlyTick } from "./allianceEarly.js";
import { middleTick } from "./allianceMiddle.js";
import { finaleTick } from "./allianceFinale.js";

const hooks={outpost_defense:earlyTick,abandoned_clinic:earlyTick,convoy_escort:earlyTick,
 storm_rescue:middleTick,fogbound_hospital:middleTick,redhorn_industrial:middleTick,drowned_pumpstation:middleTick,
 siren_blackout:finaleTick,mutation_gauntlet:finaleTick};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function quiet(fn){try{return fn();}catch{}}
function command(p,c){return quiet(()=>p.runCommand(c));}
function cameraOff(p){
 if(!p.hasTag("archive_shot"))return;
 command(p,"camera @s clear");
 command(p,"inputpermission set @s movement enabled");
 p.removeTag("archive_shot");
}
export function leaveArchive(p){
 quiet(()=>returnCase(p));
 if(!p.hasTag("daily_archive"))return;
 cameraOff(p);
 command(p,"fog @s remove archive_mist");
 command(p,"scriptevent daily:school_point off");
 if(p.hasTag("archive_music")){quiet(()=>p.stopMusic());p.removeTag("archive_music");}
 p.removeTag("daily_valley_rain");
 p.removeTag("daily_archive");
 quiet(()=>p.onScreenDisplay.setTitle("",{fadeInDuration:0,stayDuration:1,fadeOutDuration:0}));
}
function wrap(s){
 const out=[];
 for(const line of String(s).split("\n")){
  let row="",w=0;
  for(const token of line.match(/§.|./gu)||[]){
   const width=token.startsWith("§")?0:token.charCodeAt(0)<128?.54:1;
   if(w+width>13 && !"，。！？、」".includes(token)){out.push(row);row="";w=0;}
   row+=token;w+=width;
  }
  if(row)out.push(row);
 }
 return out.slice(0,6).join("\n");
}
function marker(i,t,id){
 const cp=t.checkpoints.find(c=>c.id===id);
 if(!cp)return;
 const a=i.slot.origin,b=cp.offset;
 return {x:a.x+Math.floor(b.x)+.5,y:a.y+b.y,z:a.z+Math.floor(b.z)+.5};
}
function prop(i,dim,s,pos,key){
 const item={pos,s,key};
 if(!pos)return item;
 if(s.speaker){
  const role=/陆远/.test(s.speaker)?"luyuan":/护士|医生|林岚/.test(s.speaker)?"suhe":/女孩|小满$/.test(s.speaker)?"xiaoman":/研究员|教授|程洵/.test(s.speaker)?"father":"zhou";
  if(!s.useActor)quiet(()=>{
   const actor=dim.spawnEntity("daily:valley_"+role,pos);
   item.actor=actor;
   for(const tag of [i.tag,"daily_dungeon_entity","archive_actor",key])actor.addTag(tag);
   actor.nameTag="§e"+s.speaker+" §f· 交谈";
  });
  return item;
 }
 quiet(()=>placeArchiveBlock(dim,item,i));
 return item;
}
function removeProp(item){
 if(item?.actor)quiet(()=>item.actor.remove());
 if(item?.block)quiet(()=>item.block.setPermutation(item.original));
}
export function clearArchiveStage(i,players){
 for(const item of i.stageData?.records||[]){
  if(item.block && item.done && !item.optional && i.state==="active"){
   (i.caseHistory??=[]).push(item);
  }else removeProp(item);
 }
 if(i.state!=="active"){
  for(const item of i.caseHistory||[])removeProp(item);
  i.caseHistory=[];
 }
 for(const p of players)quiet(()=>cameraOff(p));
}
export function archiveTarget(i,b){
 if(!i || i.state!=="active" || !b || i.slot.dimension!==b.dimension.id)return;
 return i.stageData?.records?.find(r=>r.pos&&!r.done&&distance(b.location,r.pos)<1)
  || i.caseHistory?.find(r=>distance(b.location,r.pos)<1);
}
function acknowledge(i,p,item){
 if(!item || item.done || i.state!=="active" || !i.stageData?.records?.includes(item) ||
 !i.participantIds.includes(p.id)||p.dimension.id!==i.slot.dimension||distance(p.location,item.pos)>5)return;
 const row=evidence[i.templateId];
 if(!item.optional && row){
  if(item.s.checkpoint===row[1])i.evidence=row[0];
  if(item.s.checkpoint===row[2]){
   if(i.evidence!==row[0])return;
   i.evidence=null;
   quiet(()=>p.playSound("random.levelup",{volume:.35,pitch:.75}));
  }
 }
 item.done=true;
 i.participantScores[p.id]=(i.participantScores[p.id]||0)+2;
 if(item.optional){
  i.archiveSecrets=(i.archiveSecrets||0)+1;
  removeProp(item);
 }else i.stageData.read=true;
 i.archiveClue={text:item.s.text,until:system.currentTick+70,reader:p.id};
 quiet(()=>p.playSound("random.orb",{volume:.45}));
}
export function readArchive(i,p,source,reply){
 if(!i||i.state!=="active"||!p.hasTag("daily_archive")||p.dimension.id!==i.slot.dimension)return false;
 const d=i.stageData;
 const item=reply?d.records?.find(r=>r.key===reply && r.opened?.has(p.id)):
  source?.location && source?.typeId?.startsWith("daily:valley_") ? d.records?.find(r=>r.actor?.id===source.id || (r.s.useActor && source.hasTag(i.tag) && distance(source.location,r.pos)<3)):
  source?archiveTarget(i,source):d.records?.find(r=>!r.done&&distance(p.location,r.pos)<3);
 if(!item || distance(p.location,item.pos)>5)return false;
 if(item.done && i.caseHistory?.includes(item)){
  const last=item.opened?.get(p.id)??-100;
  if(system.currentTick-last>=18){
   (item.opened??=new Map()).set(p.id,system.currentTick);
   new ActionFormData().title(item.s.name||"档案").body(item.s.text||item.s.hint).button("合上").show(p).catch(()=>{});
  }
  return true;
 }
 if(item.done)return false;
 if(reply){acknowledge(i,p,item);return true;}
 const opens=item.opened??=new Map();
 if(system.currentTick-(opens.get(p.id)??-100)<18)return true;
 opens.set(p.id,system.currentTick);
 const s=item.s;
 if(item.actor && command(p,"dialogue open @e[tag="+i.tag+",tag="+item.key+",c=1] @s "+item.key)?.successCount)return true;
 const row=evidence[i.templateId];
 const action=!item.optional && row && (s.checkpoint===row[1]?"拿取"+row[3]:s.checkpoint===row[2]?row[5]:"");
 const form=new ActionFormData().title(s.speaker||s.name||"遗留档案").body(s.text||s.hint||"已完成调查。").button(action||s.reply||"记下线索");
 form.show(p).then(r=>{if(!r.canceled && r.selection===0)acknowledge(i,p,item);}).catch(()=>opens.delete(p.id));
 return true;
}
function beginPlayer(p,i,s){
 p.addTag("daily_archive");
 if(s.effect==="cold")p.addTag("daily_valley_rain");else p.removeTag("daily_valley_rain");
 command(p,"fog @s remove archive_mist");
 if(s.effect==="fog")command(p,"fog @s push daily:valley_mist archive_mist");
 const music=s.type==="boss"?"ambience_1":s.effect==="fog"||s.effect==="dark"?"residential_night":i.stageIndex===0?"camp_wild":"";
 if(music)quiet(()=>{p.playMusic("music.daily.valley."+music,{volume:.29,loop:false,fade:1});p.addTag("archive_music");});
 const sound=s.sound || ({boss:"ambient.weather.thunder",defend:"mob.zombie.say",inspect:"random.click",route:"random.door_open"})[s.type];
 if(sound)quiet(()=>p.playSound(sound,{volume:.65,pitch:.88}));
}
function scene(p,s,state,elapsed,point){
 const shots=s.shots||[],lines=s.messages||[],fraction=Math.min(.999,elapsed/Math.max(20,s.durationTicks||20));
 const idx=Math.floor(fraction*shots.length),shot=shots[idx];
 if(shot && state.shot!==idx){
  state.shot=idx;
  const a=point(...shot.slice(0,3)),b=point(...shot.slice(3,6));
  if(command(p,`camera @s set minecraft:free pos ${a.x} ${a.y} ${a.z} facing ${b.x} ${b.y} ${b.z}`)?.successCount){
   p.addTag("archive_shot");
   command(p,"inputpermission set @s movement disabled");
  }
 }
 return lines[Math.floor(fraction*lines.length)];
}
export function archiveTick(ctx,t){
 const {instance:i,stage:s,players,dimension:dim,elapsed,point,enemies}=ctx,d=i.stageData;
 if(!players.length){
  d.startedTick+=10;
  return true;
 }
 const id=s.type==="route"?s.route?.[d.routeIndex]:s.checkpoint;
 let target=marker(i,t,id);
 if(!d.records){
  i.archiveViewer=players[0].location;
  d.records=[];d.members=new Map();
  const key="case_"+i.templateId+"_"+i.stageIndex;
  if(s.type==="inspect")d.records.push(prop(i,dim,s,target,key));
  if(s.optional){
   const opt=prop(i,dim,s.optional,marker(i,t,s.optional.checkpoint),key+"_side");
   opt.optional=true;d.records.push(opt);
  }
  if(s.chapter && i.archiveChapter!==s.chapter){
   i.archiveChapter=s.chapter;
   const a=players[0].location,b=i.slot.origin;
   i.respawnOffset={x:a.x-b.x,y:a.y-b.y,z:a.z-b.z};
  }
 }
 if(s.type==="inspect"&&d.records[0]?.pos)target=d.records[0].pos;
 for(const p of players)if(i.evidence || p.hasTag("archive_case"))quiet(()=>syncCase(i,p));
 if(d.read){ctx.next();return true;}
 for(const r of d.records)if(r.actor && !r.done)quiet(()=>r.actor.teleport(r.pos,{facingLocation:players[0].location}));
 const combat=["eliminate","boss","defend"].includes(s.type);
 const mobs=combat?enemies():[];
 for(const loc of [target,...d.records.filter(r=>r.optional&&!r.done).map(r=>r.pos)])if(loc){
  const exit=/撤离|撤退|出口/.test(s.name);
  quiet(()=>dim.spawnParticle(exit?"apoc_extract:extraction_marker":"daily_events:objective_beacon",{...loc,y:loc.y+1.3}));
 }
 for(const p of players){
  if(!d.members.has(p.id)){
   d.members.set(p.id,{});
   beginPlayer(p,i,s);
  }
  const st=d.members.get(p.id);
  if(st.id!==(id||"off")){
   st.id=id||"off";
   command(p,"scriptevent daily:school_point "+(target?[target.x,target.y,target.z].join(" "):"off"));
  }
  if(s.effect==="dark" && (st.darkUntil||0)<=elapsed){
   quiet(()=>p.addEffect("darkness",65,{amplifier:0,showParticles:false}));st.darkUntil=elapsed+50;
  }
  const near=d.records.find(r=>!r.done&&distance(r.pos,p.location)<3);
  if(near && p.isSneaking){
   if(!st.hold)st.hold=system.currentTick;
   if(system.currentTick-st.hold>=20&&!st.held){st.held=true;readArchive(i,p);}
  }else {st.hold=0;st.held=false;}
  let message=scene(p,s,st,elapsed,point)||s.hint||s.name;
  if(i.archiveClue?.until>system.currentTick && i.archiveClue.reader!==p.id && !s.shots?.length)
   message=i.archiveClue.text||message;
  const task=evidence[i.templateId];
  if(task && i.evidence && id===task[2])message=task[5]+"。"+message;
  const hint=near?"右键或潜行 1 秒":target?Math.ceil(distance(p.location,target))+" 格"+(s.type==="inspect"?" · 调查":""):combat?"剩余 "+mobs.length+" 名":"";
  const sec=s.durationTicks?Math.max(0,Math.ceil((s.durationTicks-elapsed)/20)):0;
  const sideItem=d.records.find(r=>r.optional&&!r.done);
  const side=sideItem?"\n§b可选 · "+(s.optional.name||t.checkpoints.find(c=>c.id===s.optional.checkpoint)?.name||"线索")+" "+Math.round(distance(sideItem.pos,p.location))+"格":"";
  const text="【谷测】§6A"+String(Object.keys(hooks).indexOf(i.templateId)+1).padStart(2,"0")+"-"+String(i.stageIndex+1).padStart(2,"0")+" §7"+(i.stageIndex+1)+"/"+t.stages.length+"\n§e"+s.name+"\n§f"+wrap(message)+side+"\n§a"+hint+(sec?" §7"+sec+"秒":"");
  quiet(()=>p.onScreenDisplay.setTitle(text,{fadeInDuration:0,stayDuration:30,fadeOutDuration:2}));
 }
 hooks[i.templateId](ctx);
 return i.stageData!==d||i.state!=="active"||s.type==="inspect"||s.type==="custom";
}
export function archiveReport(i,p,t,score,receipt){
 const stats=i.archiveStats?.[p.id]||{},sec=Math.floor((system.currentTick-i.startTick)/20);
 const clues=t.stages.filter(s=>s.optional).length, found=i.archiveSecrets||0;
 const deaths=i.deaths[p.id]||0;
 const rank=deaths>=2?"C":deaths?"B":found>=clues?"S":"A";
 const fmt=n=>String(n).padStart(2,"0");
 const fields=[rank,receipt.firstClear?"首次通关":"再次通关",fmt(Math.floor(sec/60))+":"+fmt(sec%60),
  stats.kills||0,deaths,Math.round(stats.damage||0),Number(score.toFixed(1)),clues?found+" / "+clues:"—",
  "+"+receipt.coins+" 金币   "+(receipt.items+(i.convoySurvivors>0?1:0))+" 类物资","确认归档"];
 const finish=holdRewardCards(p);
 system.runTimeout(async()=>{
  try{
   if(p.hasTag("daily_in_dungeon"))return;
   const form=new ActionFormData().title("联盟行动报告").body(t.name);
   for(const field of fields)form.button(String(field));
   await form.show(p);
  }catch{}finally{finish();}
 },24);
}

const evidence={
 outpost_defense:["roster","roster","child","灰港住户名单","东楼三层最后一行被铅笔擦掉了。斜着看，还能认出一个「林」字。","把名单递给女孩"],
 abandoned_clinic:["key","key","power","B1 黄铜钥匙","挂环上有股机油味。钥匙背面刻着一台货梯，旁边还有个小闪电。","打开货梯配电箱"],
 storm_rescue:["sample","pharmacy","consult","低温样本管","管壁上结着霜。标签写着周岚，采集时间却是明天。","把样本交给周医生"],
 convoy_escort:["fuse","pump","depot","备用保险管","加油机里还有一支备用管，和车载冷藏机的接口相同。","接通维修库冷却泵"],
 fogbound_hospital:["log","log","drawer","夜班记录簿","第七页右下角写着「零号」。合上本子，又有人翻了一页。","对照夜班簿核验病历"],
 redhorn_industrial:["badge","locker","stop","十三号工牌","照片被刮花了。工种一栏还能看清「停线检修」。","刷卡停线"],
 siren_blackout:["tape","city_p7","city_p13","七秒录音带","第七秒有两下敲击。再倒带，第二下提前了半拍。","把录音带接入监听台"],
 drowned_pumpstation:["gauge","valve","engine","泵站压力表","指针每隔三秒摆动一次。绿线旁刻着二号机组的校准标记。","接表校准机组"],
 mutation_gauntlet:["chip","lab_p34","lab_p36","零号存储片","金手指上有一道烧痕。读写灯闪了七次，屏幕弹出一个名字。陆远。","插入存储片并上传"]
};
const loan="§8异常档案 · 临时证物";
function returnCase(p){
 if(!p.hasTag("archive_case"))return;
 const bag=p.getComponent("minecraft:inventory")?.container;
 if(!bag)return;
 for(let n=0;n<bag.size;n++){
  const stack=bag.getItem(n);
  if(stack?.typeId.startsWith("daily:case_") && stack.getLore().includes(loan))bag.setItem(n,undefined);
 }
 p.removeTag("archive_case");
}
function syncCase(i,p){
 const row=evidence[i.templateId];
 if(!row)return;
 if(!i.evidence)return returnCase(p);
 if(p.hasTag("archive_case"))return;
 const bag=p.getComponent("minecraft:inventory")?.container;
 if(!bag)return;
 for(let n=0;n<bag.size;n++)if(!bag.getItem(n)){
  const item=new ItemStack("daily:case_"+row[0],1);
  item.keepOnDeath=true;item.lockMode="inventory";
  item.setLore([loan,"§7使用查看线索，靠近目标可提交"]);
  p.addTag("archive_case");
  bag.setItem(n,item);
  p.onScreenDisplay.setActionBar("§e取得 "+row[3]+" §7· 使用查看");
  return;
 }
 if(!i.stageData.bagHint){
  p.onScreenDisplay.setActionBar("§e背包已满，证物已放入小队档案，照常调查即可。");
  i.stageData.bagHint=true;
 }
}
export function useCase(i,p,stack){
 if(!i?.evidence || i.state!=="active" || !i.participantIds.includes(p.id) || !p.hasTag("daily_archive"))return;
 const row=evidence[i.templateId];
 if(stack?.typeId!=="daily:case_"+row[0] || !stack.getLore().includes(loan))return;
 const r=i.stageData.records?.find(e=>!e.done&&!e.optional&&e.s.checkpoint===row[2]);
 if(r && distance(p.location,r.pos)<=3)return readArchive(i,p,r.actor||r.block);
 quiet(()=>p.playSound(row[0]==="tape"?"random.fizz":"item.book.page_turn",{volume:.6}));
 new ActionFormData().title(row[3]).body(row[4]+"\n\n§6接下来 · "+row[5]).button("收好").show(p).catch(()=>{});
}
function placeArchiveBlock(dim,item,i){
 const s=item.s,pos=item.pos;
 for(const past of i.caseHistory||[])if(distance(pos,past.pos)<1){
  removeProp(past);
  i.caseHistory=i.caseHistory.filter(x=>x!==past);
 }
 let kind=s.prop||"file";
 const name=(s.name||"")+" "+(s.checkpoint||"");
 if(/录音|电台|广播|收听|守备频道|对讲机|监听|扬声器|记录器/.test(name))kind="radio";
 else if(/阀|排水|校准|油泵|加油机/.test(name))kind="valve";
 else if(/样本管|取样本|冷藏|冷柜|pharmacy/.test(name))kind="cooler";
 if(!["notice","radio","cooler","valve","console","file"].includes(kind))kind="file";
 const delta=[[0,1],[1,0],[0,-1],[-1,0]];
 let at=pos,face=0;
 const viewer=i.archiveViewer;
 if(viewer){
  const dx=viewer.x-pos.x,dz=viewer.z-pos.z;
  face=Math.abs(dx)>Math.abs(dz)?(dx>0?3:1):(dz>0?2:0);
 }
 if(kind==="notice"){
  search:for(let radius=1;radius<=3;radius++)for(const n of [face,(face+1)%4,(face+3)%4,(face+2)%4]){
   const [dx,dz]=delta[n];
   const b={x:pos.x+dx*radius,y:pos.y+1,z:pos.z+dz*radius};
   const wall=dim.getBlock(b);
   if(!wall || wall.isAir || wall.isLiquid || wall.isSolid===false)continue;
   const slot={x:b.x-dx,y:b.y,z:b.z-dz};
   if(!dim.getBlock(slot)?.isAir)continue;
   at=slot;face=n;kind="wall_notice";break search;
  }
 }
 const block=dim.getBlock(at);
 if(!block?.isAir)return;
 i.remember?.(block);
 item.original=block.permutation;
 block.setPermutation(BlockPermutation.resolve("daily:archive_"+kind,{"daily:facing":face}));
 item.block=block;item.pos=at;
}
