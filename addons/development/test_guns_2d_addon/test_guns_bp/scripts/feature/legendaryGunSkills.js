import { system, MolangVariableMap } from '@minecraft/server';
import { DamageHandler } from './damageHandler.js';
import { canTargetPvpBot, isCombatDowned, pvpCanAttack, pvpMatch } from './utils/pvpRules.js';
import { isProtectedTeammate } from './utils/teamRules.js';
import { clipSegment } from './utils/muzzleUtils.js';
import { drawTracerSegment, tracerStyle } from './utils/tracerUtils.js';
import { applyKnockback2D } from './utils/mathUtils.js';

const CREATION = 'test_gun:kc17_creation';
const BLADES = 'test_gun:dualblade_saint';
const CHIP_COUNT = 'test_gun:creation_chips';
const INK = 'test_gun:type19_scroll';
const states = new Map();
const BOOST_KEY='test_gun:saint_speed_lease';
const WORKSHOP = 'test_gun:creation_workshop';
const protectedTypes = new Set([
 'minecraft:armor_stand', 'minecraft:npc', 'test_gun:baizhan_mount',
]);

function context(player) {
 return player.dimension.id + '/' + pvpMatch(player);
}

function syncWorkshop(player, state) {
 const count = state?.guns ?? state?.chips ?? 0;
 try {
  if (player.getProperty(CHIP_COUNT) !== count) player.setProperty(CHIP_COUNT, count);
  const active = (state?.workshopEnd ?? 0) > system.currentTick;
  if (player.getProperty(WORKSHOP) !== active) player.setProperty(WORKSHOP, active);
 } catch {}
}

function stateFor(player) {
 const current = context(player);
 let state = states.get(player.id);
 if (!state || state.context !== current) {
  if(state?.active) stop(player,state);
  state = { owner: player, context: current, chips: 0, hits: 0, ink: 0, cuts: 0, workshopEnd: 0,
   bladeEnd: 0, bladeHits: 0, cooldowns: new Map() };
  states.set(player.id, state);
  syncWorkshop(player, state);
 }
 return state;
}

function hasFamily(target, name) {
 // Use the entity filter even for mobs whose type-family component is unavailable.
 return target.matches({ families: [name] });
}

function tameableComponent(target) {
 return target.hasComponent('minecraft:tameable') ? target.getComponent('minecraft:tameable') : undefined;
}

function isServiceNpc(target) {
 return target.typeId === 'minecraft:npc' || target.typeId.startsWith('daily:lore_npc_') ||
  target.hasTag('sapi_npc') || target.hasTag('vendor') || target.hasTag('daily_managed_npc') ||
  target.hasTag('quest_npc') || target.getTags?.().some(tag=>tag.startsWith('daily_merchant_'));
}

function protectedTarget(player, target) {
 try {
  if (!target?.isValid || target.id === player.id || target.dimension.id !== player.dimension.id ||
      isProtectedTeammate(player, target) || protectedTypes.has(target.typeId) ||
      target.typeId.includes('hud') || isServiceNpc(target)) return true;
  if (target.typeId === 'minecraft:player') return ['creative', 'spectator'].includes(String(target.getGameMode?.()).toLowerCase());
  if (hasFamily(target, 'decoration')) return true;
  const tameable = tameableComponent(target);
  if (!tameable?.isTamed) return false;
  const owner = tameable.tamedToPlayer;
  return tameable.tamedToPlayerId === player.id || (owner && isProtectedTeammate(player, owner));
 } catch { return true; }
}

function validEnemy(player, target) {
 try {
  if (protectedTarget(player, target) || isCombatDowned(target) ||
      !(target.getComponent('minecraft:health')?.currentValue > 0)) return false;
  if (['inanimate', 'vehicle', 'projectile'].some(f => hasFamily(target, f))) return false;
  return !tameableComponent(target)?.isTamed;
 } catch { return false; }
}

// Manual impacts use health and protection checks, not the automatic seeker's monster filter.
function areaTarget(player, target, allowOpponents = false) {
 if (!target?.isValid) return false;
 if (target.typeId === 'apoc:pvp_bot') return canTargetPvpBot(player,target);
 if (target.typeId === 'minecraft:player' && !(allowOpponents && pvpMatch(player))) return false;
 return validEnemy(player,target);
}

function hostileSplash(player, target) {
 if (!target?.isValid) return false;
 if (target.typeId === 'apoc:pvp_bot') return canTargetPvpBot(player, target);
 if (!validEnemy(player, target)) return false;
 if (target.typeId === 'minecraft:player') return false;
 return ['monster','infected','apoc_hostile','undead','boss','apoc_boss','illager','hostile'].some(f => hasFamily(target, f)) ||
  target.target?.id === player.id;
}

function spawn(dim, particle, position) {
 try { dim.spawnParticle('test_gun:' + particle, position); } catch {}
}

const MALORIAN = 'test_gun:malorian_3516';
const supported = new Set([CREATION,BLADES,INK,MALORIAN]);
const cyan = tracerStyle(.1,.86,1,.035);

const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const offset = (o,v,d) => ({x:o.x+v.x*d,y:o.y+v.y*d,z:o.z+v.z*d});
function sideOf(p) {
 const v=p.getViewDirection(), len=Math.hypot(v.x,v.z)||1;
 return {x:-v.z/len,y:0,z:v.x/len};
}
function flag(p,key,value) {
 try { if(p.getProperty(key)!==value) p.setProperty(key,value); } catch {}
}
function enemies(p,origin,radius,limit,forward,preferred,workshop=false) {
 // One bounded broad phase per pulse, no persistent seeker entities.
 const pool=p.dimension.getEntities({location:origin,maxDistance:radius,closest:24,
  excludeTypes:['minecraft:item','minecraft:xp_orb','minecraft:player']});
 if(preferred) pool.unshift(preferred);
 const out=[], seen=new Set();
 for(const e of pool) {
  if(seen.has(e.id) || !(workshop ? hostileSplash(p,e) : areaTarget(p,e))) continue;
  seen.add(e.id);
  // Both Siren Head definitions have a 19-block hitbox. Check visible points
  // inside that volume instead of spending the entire range on head height.
  if(workshop && e.typeId==='apoc_boss:siren_head'){
   const base=e.location;
   const y=Math.max(1,Math.min(18,origin.y-base.y));
   for(const height of [6,y,12,18]){
    const pos={x:base.x,y:base.y+height,z:base.z};
    if(dist(origin,pos)>radius || clipSegment(p.dimension,origin,pos).blocked)continue;
    out.push({e,pos});
    break;
   }
   if(out.length===limit)break;
   continue;
  }
  const pos=e.getHeadLocation(), d=dist(origin,pos);
  if(d>radius) continue;
  if(forward && (pos.x-origin.x)*forward.x+(pos.y-origin.y)*forward.y+(pos.z-origin.z)*forward.z < d*.42) continue;
  if(clipSegment(p.dimension,origin,pos).blocked) continue;
  out.push({e,pos});
  if(out.length===limit) break;
 }
 return out;
}
function damage(p,e,gun,amount,pos) {
 return DamageHandler.handleHit(null,p,e,{...gun,skillDamage:true,disableHeadshot:true,skipScriptKnockback:true,
  stats:{...gun.stats,damage:amount,damageDropOff:0}},pos)===true;
}
function cue(p,key,where,volume=.65,pitch=1) {
 try {p.dimension.playSound('test_gun.fx_'+key,where,{volume,pitch});}catch{}
}
function volley(p,gun,s) {
 const head=p.getHeadLocation(), side=sideOf(p);
 const targets=enemies(p,head,20,s.guns,null,s.focusUntil>system.currentTick?s.focus:null,true);
 if(!targets.length) return;
 cue(p,'volley',head,.47,.93+.04*s.guns);
 // Combine beams aimed at the same target into one armor/health settlement.
 const aim=s.focusUntil>system.currentTick && targets[0].e===s.focus ? 1 : targets.length;
 for(let i=0;i<s.guns;i++) {
  const origin=offset(head,side,(i%2?1:-1)*(i<2?.66:1.08));
  origin.y+=i<2?.55:.22;
  drawTracerSegment(p.dimension,origin,targets[i%aim].pos,cyan);
 }
 for(let i=0;i<aim;i++) {
  const {e,pos}=targets[i];
  damage(p,e,gun,16*Math.ceil((s.guns-i)/aim),pos);
 }
}
function bladeReward(p,s,e) {
 if(s.bladeEnd<=system.currentTick || !p.isValid) return;
 try { if(e.isValid && e.getComponent('minecraft:health').currentValue>0) return; } catch {}
 const hp=p.getComponent('minecraft:health');
 if(hp?.currentValue>0 && hp.currentValue<hp.effectiveMax) hp.setCurrentValue(Math.min(hp.effectiveMax,hp.currentValue+1));
 s.bladeEnd=Math.min(s.bladeLimit,s.bladeEnd+10);
}
function bladeStrike(p,gun,s,e,pos,head,amount,reward) {
 if(!damage(p,e,gun,amount,pos)) return;
 if(reward) bladeReward(p,s,e);
 try {
  const dx=pos.x-head.x,dz=pos.z-head.z,len=Math.hypot(dx,dz)||1;
  if(e.isValid && !e.hasTag('apoc_zone_severe')) applyKnockback2D(e,dx/len,dz/len,.23,.035);
 } catch {}
}

// A slash is one swept volume even on the third, crossed strike. Four blocks per
// two ticks; one small query per segment. No projectile entities or timers.
const WAVE_STEP=4, WAVE_LIMIT=20;
function planBlade(p,w) {
 const a=offset(w.head,w.v,w.travel);
 const ray=clipSegment(p.dimension,a,offset(a,w.v,WAVE_STEP));
 if(ray.reason==='unavailable')return false;
 w.end=ray.location;
 w.blocked=ray.blocked;
 w.next=system.currentTick+2;
 const length=dist(a,w.end);
 // Avoid filling the first-person camera with a near-plane billboard.
 const near=w.travel===0?Math.min(1.7,length):0;
 if(length>near+.01) {
  const start=offset(a,w.v,near);
  try {
   const vars=new MolangVariableMap();
   vars.setVector3('variable.saint_dir',w.v);
   vars.setFloat('variable.saint_speed',(length-near)*10);
   for(const name of w.sprites)p.dimension.spawnParticle('test_gun:'+name,start,vars);
  } catch {}
 }
 return true;
}
function advanceBlade(p,s,w) {
 if(system.currentTick<w.next)return true;
 const a=offset(w.head,w.v,w.travel);
 const length=dist(a,w.end);
 if(w.hit.size<8 && length>.01) {
  const pool=p.dimension.getEntities({location:offset(a,w.v,length*.5),maxDistance:4.5,closest:24,
   excludeTypes:['minecraft:item','minecraft:xp_orb','minecraft:player']});
  for(const e of pool) {
   if(!e?.isValid || w.hit.has(e.id) || !areaTarget(p,e))continue;
   const pos=e.getHeadLocation();
   const along=(pos.x-a.x)*w.v.x+(pos.y-a.y)*w.v.y+(pos.z-a.z)*w.v.z;
   if(along<0||along>length)continue;
   const closest=offset(a,w.v,along);
   if(dist(pos,closest)>1.95 || clipSegment(p.dimension,w.head,pos).blocked)continue;
   w.hit.add(e.id);
   bladeStrike(p,w.gun,s,e,pos,w.head,w.amount,w.reward && hostileSplash(p,e));
   if(w.hit.size===8)break;
  }
 }
 w.travel+=length;
 if(w.blocked||w.travel>=WAVE_LIMIT-.001) {
  spawn(p.dimension,'saint_cinders',w.end);
  return false;
 }
 return planBlade(p,w);
}
function slash(p,gun,s,ring=false) {
 const head=p.getHeadLocation();
 if(ring) {
  cue(p,'cross',head,.68,.72);
  spawn(p.dimension,'saint_ring',{...p.location,y:p.location.y+.35});
  for(const {e,pos} of enemies(p,head,8,8))bladeStrike(p,gun,s,e,pos,head,35,false);
  return;
 }
 const cross=++s.cuts%3===0;
 const reward=s.bladeEnd>system.currentTick;
 const w={gun,head,v:p.getViewDirection(),travel:0,hit:new Set(),reward,amount:reward?45:26,
  sprites:cross?['saint_slash','saint_reverse']:[s.cuts%2?'saint_slash':'saint_reverse']};
 if(!s.waves)s.waves=[];
 if(s.waves.length<3 && planBlade(p,w)){
  s.waves.push(w);
  cue(p,cross?'cross':'cut',head,.6,s.cuts%2?1.07:.96);
 }
}

function fieldPulse(p,gun,s) {
 const o=s.field;
 spawn(p.dimension,'ink_ring',{...o,y:o.y-.92});
 spawn(p.dimension,'ink_landscape',o);
 spawn(p.dimension,'ink_flock',o);
 for(const {e,pos} of enemies(p,o,7,8)) {
  const boss=e.typeId.startsWith('apoc_boss:') || e.hasTag('weekly:boss') || hasFamily(e,'boss');
  try { if(!e.hasTag('weekly:boss') && !e.getProperty?.('apoc_boss:weekly_instance')) e.addEffect('slowness',24,{amplifier:boss?0:2,showParticles:false}); } catch {}
  if(damage(p,e,gun,14+s.inkPower*2,pos) && !boss && !validEnemy(p,e)) spawn(p.dimension,'ink_splash',pos);
 }
}
// A disconnect can invalidate the player before playerLeave. Recover only our own modifier.
function releaseSpeed(p,boost) {
 try {
  const lease=boost ?? JSON.parse(p.getDynamicProperty?.(BOOST_KEY) || 'null');
  if(!lease) return;
  const movement=p.getComponent('minecraft:movement');
  if(Math.abs(movement.currentValue-lease.value)<.00001) movement.setCurrentValue(lease.base);
  p.setDynamicProperty?.(BOOST_KEY,undefined);
 } catch {}
}
function endBlades(p,s) {
 s.bladeEnd=0;
 flag(p,'test_gun:saint_active',false);
 releaseSpeed(p,s.boost);
 s.boost=null;
}
function stop(p,s) {
 if(s.active===MALORIAN) {
  try { if(p.getProperty('test_gun:cyber_light')===6) p.setProperty('test_gun:cyber_light',0); } catch {}
 }
 if(s.bladeEnd) endBlades(p,s);
 if(s.workshopEnd) {
  s.workshopEnd=0; s.guns=null; s.focus=null;
  syncWorkshop(p,s);
 }
 s.field=null;
 s.active=null;
}

// Players count as hostile only in an opposing match team. Preserve the
// existing NPC, pet, weekly room, downed and friendly-fire exclusions.
function hostileOpponent(p,e) {
 return e.typeId==='minecraft:player' ? !!pvpMatch(p) && validEnemy(p,e) : hostileSplash(p,e);
}

function trackingRay(e,origin,dir,range) {
 const head=e.getHeadLocation(), pos={...head,y:head.y-(head.y-e.location.y)*.25};
 const x=pos.x-origin.x,y=pos.y-origin.y,z=pos.z-origin.z,d=dist(origin,pos);
 if(d<.01 || d>range || x*dir.x+y*dir.y+z*dir.z<.94*d) return;
 return {pos,direction:{x:x/d,y:y/d,z:z/d}};
}

function silverSound(actor,name,volume,pitch=1) {
 try { actor.playSound('test_gun.silver_'+name,{volume,pitch}); } catch {}
}
function flare(p,gun,point,second=false) {
 const dim=p.dimension, radius=gun.finale ? 4 : 2.5;
 spawn(dim,'cyber_core',point);
 try { dim.playSound('random.explode',point,{volume:second ? .85 : .45,pitch:second ? .95 : 1.6}); } catch {}
 spawn(dim,'cyber_embers',point);
 spawn(dim,'cyber_cinders',point);
 if(gun.finale) spawn(dim,second?'cyber_finale':'cyber_blast',point);
 if(second) {
  spawn(dim,'cyber_ash',point);
  if(!gun.roundFX?.executed) spawn(dim,'silver_encore',point);
 } else if(gun.finale) {
  spawn(dim,gun.verse<=2?'silver_kindle':'silver_blaze',point);
 }
 const victims=dim.getEntities({location:point,maxDistance:radius+1,closest:16,
  excludeTypes:['minecraft:item','minecraft:xp_orb']});
 for(const e of victims) {
  if(!areaTarget(p,e,true)) continue;
  const head=e.getHeadLocation(), pos={...head,y:(head.y+e.location.y)/2};
  const d=dist(point,pos);
  if(d>radius || clipSegment(dim,point,pos).blocked) continue;
  const amount=(second?24:gun.finale?16:7)*(1-.55*d/radius);
  if(damage(p,e,gun,amount,pos) && gun.finale && e.typeId!=='minecraft:player' && e.typeId!=='apoc:pvp_bot') {
   try { e.setOnFire(3,true); } catch {}
  }
 }
 if(second && !gun.roundFX?.executed) {
  try { dim.playSound('test_gun.silver_encore',point,{volume:1.1,pitch:1}); } catch {}
 }
}

let pulseWarned=false;
const distanceToContact=(point,ray)=>ray.location?dist(point,ray.location):Infinity;
export const LegendaryGunSkills = {
 clusterTarget(p,e){
  return !!e && !e.typeId.startsWith('test_gun:loiter_') && areaTarget(p,e,true);
 },
 loiterPulse(p,gun,point,radius,amount,seen) {
  if(!pvpCanAttack(p)) return;
  const victims=p.dimension.getEntities({location:point,maxDistance:radius,closest:32,
   excludeTypes:['minecraft:item','minecraft:xp_orb','test_gun:loiter_body','test_gun:loiter_shard']});
  for(const e of victims) {
   if(seen?.has(e.id)) continue;
   try {
    if(!areaTarget(p,e,true)) continue;
    const foot=e.location,head=e.getHeadLocation?.()??{...foot,y:foot.y+1};
    const body={...foot,y:Math.max(foot.y+.1,Math.min(point.y,head.y))};
    const positions=seen?[body,{...foot,y:(foot.y+head.y)/2},head]:[body,head];
    for(const pos of positions) {
     const d=dist(point,pos);
     if(d>radius)continue;
     const ray=clipSegment(p.dimension,point,pos);
     if(ray.blocked){
      // A ground seam can report the starting face on the outward ray.
      // Confirm from the body back to the same point, never through a wall.
      if(!seen||ray.reason!=='collision'||ray.contact?.faceNormal?.y!==1||pos.y<point.y||distanceToContact(point,ray)>.06)continue;
      const reverse=clipSegment(p.dimension,pos,point);
      if(reverse.blocked&&(reverse.reason!=='collision'||distanceToContact(point,reverse)>.06))continue;
     }
     if(damage(p,e,gun,amount*(1-.65*d/radius),pos))seen?.add(e.id);
     break;
    }
   } catch(error) {
    if(e?.isValid && !pulseWarned){pulseWarned=true;console.warn('[Loiter] impact skipped: '+error);}
   }
  }
 },
 malorianShot(p,gun) {
  const s=states.get(p.id);
  if(s?.active!==MALORIAN || s.fieldEnd<=system.currentTick || s.context!==context(p)) return gun;
  const encore=--s.rounds===0;
  if(encore) stop(p,s);
  const verse=6-s.rounds;
  silverSound(p,'chord',.33+.042*verse,[.75,.842,.944,1,1.123,1.498][verse-1]);
  return {...gun,finale:true,encore,verse,roundFX:{executed:false}};
 },
 malorianImpact(p,gun,point) {
  if(!pvpCanAttack(p)) return;
  flare(p,gun,point);
  if(!gun.encore) return;
  const source=states.get(p.id);
  system.runTimeout(()=>{
   if(p.isValid && source && states.get(p.id)===source && pvpCanAttack(p) && context(p)===source.context && p.getComponent('minecraft:health')?.currentValue>0)
    flare(p,gun,point,true);
  },6);
 },
 // Scan only while aiming, through the existing HUD/shot calls. Cache at
 // most three visible opponents, then recheck the selected ray every shot.
 guidedLocks(p,origin,dir,range) {
  const s=stateFor(p), now=system.currentTick;
  if(s.locks && now<s.refreshLocks) return s;
  s.locks=[];
  s.refreshLocks=now+6;
  const pool=p.dimension.getEntities({location:offset(origin,dir,range/2),maxDistance:range/2+2,
   closest:24,excludeTypes:['minecraft:item','minecraft:xp_orb']});
  let checks=0;
  for(const e of pool) {
   if(!e.isValid || e.id===p.id) continue;
   const ray=trackingRay(e,origin,dir,range);
   if(!ray || !hostileOpponent(p,e)) continue;
   if(++checks>8) break;
   if(clipSegment(p.dimension,origin,ray.pos).blocked) continue;
   s.locks.push(e);
   try { p.spawnParticle('test_gun:cyber_lock',ray.pos); } catch {}
   if(s.locks.length===3) break;
  }
  return s;
 },
 lockCount(p) {
  try {
   if(pvpCanAttack(p)) return this.guidedLocks(p,p.getHeadLocation(),p.getViewDirection(),36).locks.length;
  } catch {}
  return 0;
 },
 guidedDirection(p,origin,dir,range) {
  const s=this.guidedLocks(p,origin,dir,range), list=s.locks;
  const start=list.findIndex(e=>e.isValid && e.id===s.lastLock)+1;
  for(let i=0;i<list.length;i++) {
   const e=list[(start+i)%list.length];
   if(!e.isValid || !hostileOpponent(p,e)) continue;
   const ray=trackingRay(e,origin,dir,range);
   if(!ray || clipSegment(p.dimension,origin,ray.pos).blocked) continue;
   s.lastLock=e.id;
   return ray.direction;
  }
 },
 assistDirection(p, origin, dir, range) {
  if (range < 1 || !pvpCanAttack(p)) return;
  let best, bestAngle = 0.00487; // sin²(4°)
  try {
   const pool = p.dimension.getEntities({location:offset(origin,dir,range/2), maxDistance:range/2+2,
    closest:24, excludeTypes:['minecraft:item','minecraft:xp_orb']});
   for (const e of pool) {
    if (!e?.isValid || e.id === p.id) continue;
    const head = e.getHeadLocation();
    const pos = {...head, y:head.y - Math.min(.4, (head.y-e.location.y)*.25)};
    const x=pos.x-origin.x, y=pos.y-origin.y, z=pos.z-origin.z;
    const depth=x*dir.x+y*dir.y+z*dir.z, d2=x*x+y*y+z*z;
    if (depth <= 0 || d2 > range*range) continue;
    const miss2=d2-depth*depth, angle=miss2/d2;
    if (miss2 > .8*.8 || angle >= bestAngle) continue;
    if (e.typeId === 'minecraft:player' ? !(pvpMatch(p) && validEnemy(p,e)) : !hostileSplash(p,e)) continue;
    if (clipSegment(p.dimension,origin,pos).blocked) continue;
    const d=Math.sqrt(d2);
    best={x:x/d,y:y/d,z:z/d};
    bestAngle=angle;
   }
  } catch { return; }
  return best;
 },
 supports(gun) { return supported.has(gun?.id); },
 getRemainingCooldown(player,gun) {
  return Math.max(0,Math.ceil(((states.get(player.id)?.cooldowns.get(gun?.id) ?? 0)-system.currentTick)/20));
 },
 activate(p,gun) {
  if(!this.supports(gun) || !pvpCanAttack(p) || isCombatDowned(p)) return false;
  const s=stateFor(p), now=system.currentTick;
  if(this.getRemainingCooldown(p,gun)>0) return false;
  if(s.active) stop(p,s);
  const end=now+gun.skillDurationSec*20;
  if(gun.id===MALORIAN) {
   s.fieldEnd=end; s.rounds=6;
   flag(p,'test_gun:cyber_light',6);
   silverSound(p,'ignite',.86);
   spawn(p.dimension,'silver_ignite',offset(p.location,{x:0,y:1,z:0},.12));
  } else if(gun.id===CREATION) {
   s.workshopEnd=end; s.guns=1+s.chips; s.chips=0; s.hits=0; s.next=now;
   syncWorkshop(p,s);
   cue(p,'deploy',p.getHeadLocation());
   spawn(p.dimension,'creation_chip',p.getHeadLocation());
  } else if(gun.id===BLADES) {
   s.bladeEnd=end; s.bladeLimit=now+280; s.cuts=0;
   cue(p,'forge',p.getHeadLocation(),.52,1.28);
   flag(p,'test_gun:saint_active',true);
   try {
    const m=p.getComponent('minecraft:movement'), base=m.currentValue;
    m.setCurrentValue(base*1.25);
    s.boost={base,value:m.currentValue};
    p.setDynamicProperty?.(BOOST_KEY,JSON.stringify(s.boost));
   } catch {}
  } else {
   const head=p.getHeadLocation(),v=p.getViewDirection();
   // Selection is optional. A despawned target must not cancel an empty-ground cast.
   let aim=offset(head,v,16);
   try {
    const hit=p.getEntitiesFromViewDirection({maxDistance:24}).find(h=>areaTarget(p,h.entity));
    if(hit) aim=hit.entity.getHeadLocation();
   } catch {}
   let ray=clipSegment(p.dimension,head,aim);
   if(ray.reason==='unavailable') ray=clipSegment(p.dimension,head,offset(head,v,5));
   const point=ray.reason==='unavailable' || dist(head,ray.location)<.4 ? head : offset(ray.location,v,-.35);
   const ground=clipSegment(p.dimension,point,{...point,y:point.y-8});
   s.field=ground.reason==='collision' ? {...ground.location,y:ground.location.y+1} :
    ground.reason==='unavailable' || Math.abs(point.y-head.y)>4 ? {...p.location,y:p.location.y+1} : point;
   s.fieldEnd=end; s.next=now+20; s.inkPower=s.ink; s.ink=0;
   cue(p,'ink',head);
   spawn(p.dimension,'legendary_scroll_impact',s.field);

  }
  s.active=gun.id;
  s.cooldowns.set(gun.id,now+gun.skillCooldownSec*20);
  if(gun.id===INK) fieldPulse(p,gun,s);
  return true;
 },
 directShot(p,gun,target,muzzle,impact,token) {
  if(!target?.isValid || !pvpCanAttack(p) || isServiceNpc(target)) return;
  // Capture eligibility before a lethal hit invalidates the entity. Optional
  // skill queries must never prevent the ordinary direct hit.
  let s;
  try { if(hostileSplash(p,target)) s=stateFor(p); } catch {}
  const applied=DamageHandler.handleHit(null,p,target,gun,impact,token);
  if(!s || applied!==true || states.get(p.id)!==s || !pvpCanAttack(p)) return;
  if(gun.id===MALORIAN) return;
  if(gun.id===CREATION) {
   s.focus=target; s.focusUntil=system.currentTick+40;
   if(!s.workshopEnd && s.chips<3 && ++s.hits>=5) {
    s.hits=0; s.chips++; syncWorkshop(p,s); spawn(p.dimension,'creation_chip',muzzle);
   }
  } else if(gun.id===BLADES) {
   bladeReward(p,s,target);
   if(++s.bladeHits >= (s.bladeEnd>system.currentTick?3:6)) {
    s.bladeHits=0; slash(p,gun,s);
   }
  } else {
   s.ink=Math.min(5,s.ink+1);
   if(!validEnemy(p,target)) spawn(p.dimension,'ink_splash',impact);
  }
 },
 tick(p,gun) {
  const s=states.get(p.id);
  if(s?.locks && (gun?.id!=='test_gun:yinglong' || !p.isSneaking)) {
   s.locks=null; s.lastLock=null;
  }
  if(!s || (!s.active && !s.waves?.length && !this.supports(gun))) return;
  const now=system.currentTick;
  if(s.context!==context(p) || isCombatDowned(p)) { this.clearEntity(p.id); return; }
  if(s.waves?.length) {
   if(!pvpCanAttack(p))s.waves=[];
   else s.waves=s.waves.filter(w=>advanceBlade(p,s,w));
  }
  if(!s.active) return;
  if(gun?.id!==s.active || !pvpCanAttack(p)) { stop(p,s); return; }
  if(s.active===BLADES) {
   if(now>=s.bladeEnd) { stop(p,s); slash(p,gun,s,true); }
   return;
  }
  const workshop=s.active===CREATION;
  if(now>=(workshop?s.workshopEnd:s.fieldEnd)) { stop(p,s); return; }
  if(s.active===MALORIAN || now<s.next) return;
  s.next=now+(workshop?16:20);
  if(workshop) volley(p,gun,s);
  else if(dist(p.location,s.field)<=36) fieldPulse(p,gun,s);
 },
 status(p,gun) {
  const s=states.get(p.id),now=system.currentTick;
  if(s?.active===gun.id) {
   const end=gun.id===CREATION?s.workshopEnd:gun.id===BLADES?s.bladeEnd:s.fieldEnd;
   if(gun.id===MALORIAN) {
    const title=s.rounds===1?'§c终幕 · 烈火重燃':s.rounds<=4?'§6燃尽 · 火翼展开':'§e以我残躯化烈火';
    return title+' §6'+'◆'.repeat(s.rounds)+'§8'+'◇'.repeat(6-s.rounds)+' §f'+Math.ceil((end-now)/20)+'s§r';
   }
   return '§b'+gun.skillName+(s.guns?' ×'+s.guns:'')+' '+Math.max(0,Math.ceil((end-now)/20))+'s§r';
  }
  const cd=this.getRemainingCooldown(p,gun);
  if(gun.id===MALORIAN) return '§6'+gun.skillName+(cd?' §7冷却 '+cd+'s':' §a潜行左键释放')+'§r';
  const text=gun.id===CREATION?'晶体 '+(s?.chips??0)+'/3':gun.id===BLADES?'剑气 '+(s?.bladeHits??0)+'/6':'墨韵 '+(s?.ink??0)+'/5';
  return '§b'+text+(cd?' §7冷却 '+cd+'s':' §a潜行左键释放')+'§r';
 },
 clearEntity(entityOrId) {
  const id=typeof entityOrId==='string'?entityOrId:entityOrId?.id;
  const s=states.get(id);
  if(s) stop(s.owner,s);
  const p=typeof entityOrId==='string'?s?.owner:entityOrId;
  if(p) { releaseSpeed(p); syncWorkshop(p); flag(p,'test_gun:saint_active',false); }
  states.delete(id);
 }
};
