import { GameMode, system } from '@minecraft/server';
const POSE_CONTROLLER='sapi_pvp_downed_pose';
const DOWN='pvp:downed';
const health=p=>p.getComponent('minecraft:health');
const note=(p,s)=>{try{p.sendMessage(`§e[废土争夺战] ${s}`);}catch{}};
export const RESCUE_RULES=Object.freeze({bleedTicks:400,rescueTicks:80,radius:2.8});
export class PvpRescue {
 static hooks=null;
 static poseTokens=new Map();
 static beginPose(p){const token={};this.poseTokens.set(p.id,token);return token;}
 static resetPose(p){
  const id=p.id,token=this.beginPose(p);
  const reset=()=>{
   if(this.poseTokens.get(id)!==token)return;
   try{
    const current=this.hooks?.byId?.(id);
    if(!current||current.isValid?.()===false||!(health(current)?.currentValue>0)||current.hasTag(DOWN)||this.record(id))return;
    current.playAnimation('animation.sapi_pvp.downed_reset',{controller:POSE_CONTROLLER,blendOutTime:0,stopExpression:'query.all_animations_finished'});
   }catch{}
  };
  reset();for(const delay of [1,4,10,20,40])system.runTimeout(reset,delay);
 }
 static configure(h){this.hooks=h;}
 static record(id){return this.hooks.getMatch()?.downed?.[id];}
 static enemyId(source,victim){
  const m=this.hooks.getMatch();if(!m||!source)return null;
  let id=source.id;
  if(source.hasTag?.('pvp:drone')){
   if(!source.hasTag(`pvp:match:${m.id}`))return null;
   id=source.getTags().find(t=>t.startsWith('pvp:owner:'))?.slice(10);
  }
  if(source.hasTag?.('pvp:bot')){
   if(!source.hasTag('pvp:match:'+m.id))return null;
   id=source.getTags().find(t=>t.startsWith('pvp:seat:'))?.slice(9);
  }
  const killer=m.stats[id]||m.botStats?.[id],dead=m.stats[victim.id]||m.botStats?.[victim.id];
  return id&&killer&&dead&&killer.team!==dead.team?id:null;
 }
 static nativeDeath(p,source){
  const h=this.hooks,m=h.getMatch();if(!m||m.phase!=='ACTIVE'||!m.players.includes(p.id)||p.hasTag('pvp:dead'))return;
  const old=this.record(p.id);if(old){if(old.stage==='DOWNED')this.finalize(p,this.enemyId(source,p)||old.attacker,true);return;}
  if(h.canDownAt&&!h.canDownAt(p)){const id=this.enemyId(source,p);h.formalDeath(p,id?{id}:null);return;}
  this.beginPose(p);
  m.downed||={};m.downed[p.id]={stage:'WAITING',matchId:m.id,location:{...p.location},rotation:p.getRotation(),attacker:this.enemyId(source,p),bleedTicks:RESCUE_RULES.bleedTicks,rescueTicks:0,reviver:null,waitTicks:0};
  // Persist before any subsequent spawn callback; native keepInventory preserves actual match items.
  h.save(m);p.addTag(DOWN);p.addTag('pvp:downed_waiting');p.removeTag('pvp:protected');
  h.signal(p,'pvp:downed',m.id);
  note(p,'已倒地，等待同队救援。倒地不计阵亡，无人机继续自动作战。');
 }
 static spawn(p){
  const h=this.hooks,m=h.getMatch(),r=this.record(p.id);if(!r||r.matchId!==m?.id||m.phase!=='ACTIVE')return false;
  if(r.stage!=='WAITING')return false;
  p.setGameMode(GameMode.adventure);p.teleport(r.location,{dimension:h.dimension(),rotation:r.rotation});
  const hp=health(p);if(!hp)throw new Error('倒地玩家生命组件不可用');
  hp.setCurrentValue(Math.min(hp.effectiveMax??20,4));
  p.addTag(DOWN);p.removeTag('pvp:downed_waiting');p.removeTag('pvp:protected');p.inputPermissions.movementEnabled=true;
  for(const e of ['resistance','regeneration','absorption'])try{p.removeEffect(e);}catch{}
  r.stage='DOWNED';r.poseTicks=0;r.rescueTicks=0;r.surrenderTicks=0;r.jumpReleased=false;
  this.beginPose(p);
  try{p.playAnimation('animation.sapi_pvp.downed_fall',{controller:POSE_CONTROLLER,blendOutTime:0,stopExpression:'!query.is_alive || query.all_animations_finished'});}catch{}
  h.save(m);note(p,'队友在2.8格内潜行4秒可救援；20秒后正式阵亡。长按跳跃3秒放弃救援，松开取消。');return true;
 }
 static clear(p){
  const m=this.hooks?.getMatch?.();if(m?.downed)delete m.downed[p.id];
  try{p.removeTag(DOWN);p.removeTag('pvp:downed_waiting');p.removeEffect('weakness');p.removeEffect('slowness');}catch{}
  this.resetPose(p);
 }
 static finalize(p,attacker=null,nativeDead=false){
  const h=this.hooks,m=h.getMatch(),r=this.record(p.id);if(!r||m?.phase!=='ACTIVE'||p.hasTag('pvp:dead'))return false;
  r.stage='FINAL';this.clear(p);
  h.formalDeath(p,attacker?h.byId(attacker)||{id:attacker}:null);
  if(!nativeDead)h.respawn(p);
  return true;
 }
 static revive(p){
  const h=this.hooks,m=h.getMatch(),r=this.record(p.id);if(!r||r.stage!=='DOWNED')return;
  h.onRevive?.(p.id);
  this.clear(p);const hp=health(p);if(hp)hp.setCurrentValue(Math.max(1,Math.min(hp.effectiveMax??20,8)));
  p.inputPermissions.movementEnabled=true;
  this.beginPose(p); // Do not let the prior clear retries interrupt getting up.
  try{p.playAnimation('animation.humanoid.revive',{controller:POSE_CONTROLLER,blendOutTime:0,stopExpression:'!query.is_alive || query.all_animations_finished'});}catch{}
  h.save(m);h.signal(p,'pvp:revived',m.id);note(p,'已被队友救起，继续使用当前本局装备。');
 }
 static clearLine(a,b){
  try{const from={x:a.location.x,y:a.location.y+1,z:a.location.z},to={x:b.location.x,y:b.location.y+0.5,z:b.location.z};const v={x:to.x-from.x,y:to.y-from.y,z:to.z-from.z},n=Math.hypot(v.x,v.y,v.z);return n<0.01||!a.dimension.getBlockFromRay(from,{x:v.x/n,y:v.y/n,z:v.z/n},{maxDistance:Math.max(0,n-0.2),includeLiquidBlocks:false,includePassableBlocks:false});}catch{return false;}
 }
 static hurt(p){const r=this.record(p.id);if(r){r.rescueTicks=0;r.reviver=null;}const m=this.hooks.getMatch();for(const v of Object.values(m?.downed||{}))if(v.reviver===p.id){v.rescueTicks=0;v.reviver=null;}}
 static tick(online){
  const h=this.hooks,m=h.getMatch();if(!m||m.phase!=='ACTIVE')return;
  const downed=Object.entries(m.downed||{});if(!downed.length)return;
  const byId=online?new Map(online.map(p=>[p.id,p])):null;
  const players=m.players.map(id=>byId?byId.get(id):h.byId(id)).filter(p=>p&&h.valid(p));
  for(const [id,r]of downed){
   const p=players.find(q=>q.id===id);if(!p)continue;
   if(r.stage==='WAITING'){r.waitTicks+=5;if(r.waitTicks>200){this.finalize(p,r.attacker,true);note(p,'未完成原生复活，已按正式阵亡处理；复活后返回出生点。');}continue;}
   if(r.stage!=='DOWNED')continue;
   r.poseTicks=(r.poseTicks||0)+5;
   if(r.poseTicks>=20&&r.poseTicks%10===0){
    try{p.playAnimation('animation.sapi_pvp.downed_hold',{controller:POSE_CONTROLLER,blendOutTime:0,stopExpression:'!query.is_alive || query.all_animations_finished'});}catch{}
   }
   // Keep the player at the downed point; FPV recovery or knockback must not release movement.
   // Life pins position while preserving keyboard and touch Jump input.
   if(p.dimension.id!==h.dimension().id||Math.hypot(p.location.x-r.location.x,p.location.y-r.location.y,p.location.z-r.location.z)>0.2)p.teleport(r.location,{dimension:h.dimension()});
   try{p.addEffect('weakness',20,{amplifier:255,showParticles:false});}catch{}
   r.bleedTicks-=5;
   if(r.bleedTicks<=0){this.finalize(p,r.attacker);continue;}
   const helpers=players.filter(q=>q.id!==id&&q.isSneaking&&m.stats[q.id]?.team===m.stats[id]?.team&&q.hasTag('pvp:active')&&!q.hasTag(DOWN)&&!q.hasTag('pvp:dead')&&!q.hasTag('pvp:protected')&&q.dimension.id===p.dimension.id&&!q.hasTag('tg_flash_stunned')&&!q.hasTag('tg:rail_stunned')&&Math.hypot(q.location.x-p.location.x,q.location.y-p.location.y,q.location.z-p.location.z)<=RESCUE_RULES.radius&&this.clearLine(q,p));
   const helper=helpers.find(q=>q.id===r.reviver)||helpers[0];
   if(!helper){r.rescueTicks=0;r.reviver=null;}else{if(r.reviver!==helper.id){r.rescueTicks=0;note(helper,`保持潜行4秒救援${p.name}，离开或受伤会中断。`);}r.reviver=helper.id;r.rescueTicks+=5;if(r.rescueTicks>=RESCUE_RULES.rescueTicks){this.revive(p);m.stats[helper.id].rescues=(m.stats[helper.id].rescues||0)+1;continue;}}
   if(r.bleedTicks%100===0)note(p,`倒地剩余${Math.ceil(r.bleedTicks/20)}秒${helper?`；${helper.name}救援${Math.round(r.rescueTicks/RESCUE_RULES.rescueTicks*100)}%`:r.botHelper?`；${r.botHelper}救援${Math.round(r.botTicks/RESCUE_RULES.rescueTicks*100)}%`: '；等待同队潜行救援'}`);
  }
 }
}
