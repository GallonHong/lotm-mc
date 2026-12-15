import { MolangVariableMap } from '@minecraft/server';
import { getMuzzle, clipSegment } from './utils/muzzleUtils.js';

// All movement and fading happen on the client. No entities or tick callbacks.
const prop = { id: 'test_gun:dbss', type: 'shotgun' };
function ahead(p, d, t) {
 return { x:p.x+d.x*t, y:p.y+d.y*t, z:p.z+d.z*t };
}
function pactColor(stacks, span=6) {
 const vars=new MolangVariableMap();
 vars.setFloat('variable.db_heat',Math.max(0,Math.min(12,stacks))/12);
 // A confined shot should not fill the player's entire view with additive light.
 vars.setFloat('variable.db_fade',Math.min(1,.14+span*.29));
 return vars;
}

export function dragonBreath(player, stacks, possessed=false) {
 try {
  const dim = player.dimension;
  const {location:origin, blocked} = getMuzzle(player, prop);
  if (blocked) return;
  const dir = player.getViewDirection();
  const end = clipSegment(dim, origin, ahead(origin,dir,6)).location;
  const span = Math.hypot(end.x-origin.x, end.y-origin.y, end.z-origin.z);
  if (span < .18) return;
  const vars = pactColor(stacks,span);
  vars.setVector3('variable.db_dir', dir);
  vars.setFloat('variable.db_span', span);
  dim.spawnParticle(possessed?'test_gun:dbss_hellfire':'test_gun:dbss_breath',origin,vars);
  dim.spawnParticle('test_gun:dbss_sparks',origin,vars);
  if (stacks >= 12 && span > 2.4) {
   const crown=ahead(origin,dir,span*.56);
   dim.spawnParticle('test_gun:dbss_thorns',crown,vars);
   dim.spawnParticle('test_gun:dbss_thorn_glow',crown,vars);
   dim.spawnParticle('test_gun:dbss_feathers',crown,vars);
  }
 } catch {} // An unloaded chunk or missing visual should never interrupt gameplay.
}


// One closure for a single discharge. Never retain entity handles or schedule ticks.
export function pactTrails(level) {
 const marked=new Set(), contacts=[];
 return (dim,start,end,targetId,contact)=>{
  try {
   const ray={x:end.x-start.x,y:end.y-start.y,z:end.z-start.z};
   const distance=Math.hypot(ray.x,ray.y,ray.z);
   const vars=pactColor(level,distance);
   if(distance>.24) {
    vars.setVector3('variable.db_ray',ray);
    dim.spawnParticle('test_gun:dbss_comet',start,vars);
   }
   if(targetId && !marked.has(targetId) && marked.size<3) {
    marked.add(targetId);
    dim.spawnParticle(Math.random()<.5?'test_gun:dbss_black_cross':'test_gun:dbss_red_cross',end,vars);
    dim.spawnParticle('test_gun:dbss_embers',end,vars);
   } else if(contact && contacts.length<2) {
    const point=contact.effectOrigin??end;
    if(contacts.some(v=>Math.hypot(v.x-point.x,v.y-point.y,v.z-point.z)<.85))return;
    contacts.push(point);
    vars.setVector3('variable.db_normal',contact.faceNormal);
    dim.spawnParticle('test_gun:dbss_cinders',point,vars);
    if(distance>.65)dim.spawnParticle('test_gun:dbss_wall',point,vars);
   }
  } catch {} // Lost particles must not cancel later pellets.
 };
}

export function veilAsh(player) {
 try {
  const {x,y,z}=player.location;
  player.dimension.spawnParticle('test_gun:dbss_veil',{x,y:y+.85,z});
 } catch {}
}

export function burnEmbers(target,stacks=0) {
 try {
  const {x,y,z}=target.location;
  target.dimension.spawnParticle('test_gun:dbss_embers',{x,y:y+.58,z},pactColor(stacks));
 } catch {}
}

// A single world-space snapshot, including when the defeated entity is already gone.
export function offeringFx(player,prey,origin) {
 try {
  const eye=player.getHeadLocation(),dir=player.getViewDirection();
  const yaw=(player.getRotation?.().y??0)*Math.PI/180;
  const right={x:-Math.cos(yaw),y:0,z:-Math.sin(yaw)};
  const up={x:-right.z*dir.y,y:right.z*dir.x-right.x*dir.z,z:right.x*dir.y};
  const gem=ahead(ahead(ahead(eye,dir,.68),right,.16),up,-.24);
  let from=ahead(ahead(ahead(eye,dir,.58),right,-.32),up,-.34);
  if(prey) {
   // A distant or stale kill still uses the gold palette but starts close to the prop.
   if(origin && Math.hypot(origin.x-eye.x,origin.y-eye.y,origin.z-eye.z)<=12) {
    from={x:origin.x,y:origin.y+.75,z:origin.z};
   } else from=ahead(gem,dir,1.45);
  }
  const vars=new MolangVariableMap();
  vars.setFloat('variable.db_prey',prey?1:0);
  vars.setVector3('variable.db_flow',{x:gem.x-from.x,y:gem.y-from.y,z:gem.z-from.z});
  player.dimension.spawnParticle('test_gun:dbss_offering',from,vars);
 } catch {}
}

