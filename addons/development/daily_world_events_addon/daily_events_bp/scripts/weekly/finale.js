import {holdRewardCards} from "../rewards/toast.js";
import {system} from "@minecraft/server";
import {ActionFormData} from "@minecraft/server-ui";
import {WEEKLY_BOSSES,WEEKLY_TIERS} from "./config.js";
import {WeeklyRewards} from "./rewards.js";

const marker="weekly:finale_camera";
const optional=fn=>{try{return fn();}catch{}};
export function clearFinale(p){
 if(!optional(()=>p.hasTag(marker)))return;
 try{p.camera.clear();}catch{optional(()=>p.runCommand("camera @s clear"));}
 optional(()=>p.removeTag(marker));
}
// All participants share the same three shot timings. No ongoing camera loop.
export function playFinale(room,focus,players,done){
 const worm=room.bossId==="sirok";
 const viewers=players.filter(p=>optional(()=>p.hasTag("weekly:participant")&&
  !p.hasTag("apoc:downed")&&p.dimension.id==="minecraft:overworld"&&
  Math.hypot(p.location.x-focus.x,p.location.z-focus.z)<160));
 if(!viewers.length)return false;
 const aiming=new Set(viewers.filter(p=>p.isSneaking));
 const target={...focus,y:focus.y+(worm?2:1.6)};
 const shot=(p,x,y,z,seconds)=>{
  const opts={location:{x:focus.x+x,y:focus.y+y,z:focus.z+z},facingLocation:target};
  if(seconds)opts.easeOptions={easeTime:seconds,easeType:"linear"};
  p.camera.setCamera("minecraft:free",opts);
 };
 const dim=viewers[0].dimension;
 // One shared impact cue at the original death position, independent of party size.
 system.runTimeout(()=>optional(()=>dim.spawnParticle(worm?"bf_bossesrise:weekly_sand_rock":"bf_br:abomination_circle",focus)),10);
 const close=()=>{for(const p of viewers)clearFinale(p);done();};
 system.runTimeout(close,58);
 for(const p of viewers)optional(()=>{
  p.addTag(marker);
  shot(p,worm?-6:6,worm?6:4,8,0);
  optional(()=>p.playSound(worm?"mob.enderdragon.growl":"random.anvil_land",{pitch:.68,volume:.48}));
  p.onScreenDisplay.setTitle("§6"+WEEKLY_BOSSES[room.bossId].name+" §f已击败",
   {subtitle:worm?"§e沙暴平息":"§b隔离区已肃清",fadeInDuration:5,stayDuration:33,fadeOutDuration:9});
 });
 system.runTimeout(()=>{
  for(const p of viewers)optional(()=>{
   if(!p.hasTag(marker))return;
   if(!p.hasTag("weekly:participant")||(p.isSneaking&&!aiming.has(p))||p.dimension.id!=="minecraft:overworld"){clearFinale(p);return;}
   shot(p,worm?4:-4,worm?13:9,worm?15:12,1.65);
  });
 },6);
 system.runTimeout(()=>{
  for(const p of viewers)optional(()=>{
   if(!p.hasTag(marker))return;
   p.camera.fade({fadeColor:worm?{red:.26,green:.14,blue:.05}:{red:.03,green:.06,blue:.09},
    fadeTime:{fadeInTime:.35,holdTime:.25,fadeOutTime:.4}});
  });
 },49);
 return true;
}


export function reportRows(r,award,pending){
 const boss=WEEKLY_BOSSES[r.bossId],tier=WEEKLY_TIERS[r.tier];
 const names=new Map([...boss.materials,...boss.blueprints].map(x=>[x.id,x.name]));
 const seconds=Math.max(0,Math.floor((r.endedAt-r.startedAt)/1000));
 const group=r.members.filter(m=>m.status!=="left");
 const lines=(award.items||[]).slice(0,5).map(x=>(names.get(x.id)||x.id)+" ×"+x.amount);
 const label=award.awarded?(award.reason==="tier_upgrade"?"难度补差":"本次奖励"):award.reason==="expired_week"?"周次已结束":"本周已结算";
 return [boss.name+" · "+tier.name,Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0"),
  group.length+" 人",label,"金币 +"+(award.gold||0),
  ...Array.from({length:5},(_,i)=>lines[i]||(!i?"本次无新增物品":" ")),
  pending?.needsReview?"部分奖励待核查":pending?.pending?"待领取 "+pending.pending+" 项 · 周本菜单补领":pending?"奖励已结算":"请在周本菜单核对奖励","关闭"];
}
export function showFinale(p,r,award){
 if(!award)return;
 const progress=optional(()=>WeeklyRewards.getProgress(p,r.bossId,r.week));
 const rows=reportRows(r,award,progress);
 const finish=holdRewardCards(p);
 async function show(retry){
  let deferred=false;
  try{
   if(!(typeof p.isValid==="function"?p.isValid():p.isValid===true)||p.hasTag("weekly:participant")||p.hasTag("pvp:participant")||p.hasTag("weekly:admission"))return;
   const form=new ActionFormData().title("周本围剿结算");
   for(const line of rows)form.button(line);
   const reply=await form.show(p);
   if(retry&&reply.cancelationReason==="UserBusy"){
    system.runTimeout(()=>show(false),18);deferred=true;
   }
  }catch{}finally{if(!deferred)finish();}
 }
 system.runTimeout(()=>show(true),12);
}
