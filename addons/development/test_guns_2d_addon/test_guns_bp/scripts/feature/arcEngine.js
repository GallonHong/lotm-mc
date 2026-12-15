import { drawTracerSegment, tracerStyle } from './utils/tracerUtils.js';
import { Heavy } from './heavySkills.js';
import { EquipmentWear } from './equipmentWear.js';
import { RecoilManager } from './recoilManager.js';
import { getMuzzle, clipSegment } from './utils/muzzleUtils.js';
import { world, EntityDamageCause } from '@minecraft/server';
import { DamageHandler } from './damageHandler.js';
import { bulletBlockFilter, resolveBlockRaycastHit } from './utils/raycastUtils.js';
import { isProtectedTeammate } from './utils/teamRules.js';
import { canTargetPvpBot, pvpCanAttack, isCombatDowned } from './utils/pvpRules.js';

export class ArcEngine {
 static fireArc(player, gun) {
  if (!player || !player.isValid) return;
  if (!pvpCanAttack(player)) return;

  try {
   const dim = player.dimension;
   const headPos = player.getHeadLocation();
   const viewDir = RecoilManager.getShotDirection(player, gun, player.getViewDirection());
   const maxRange = gun.stats?.maxRange || 25;

   const hx = Number(headPos.x) || 0;
   const hy = Number(headPos.y) || 0;
   const hz = Number(headPos.z) || 0;
   const dx = Number(viewDir.x) || 0;
   const dy = Number(viewDir.y) || 0;
   const dz = Number(viewDir.z) || 0;

   const muzzle = getMuzzle(player, gun);
   const muzzleLoc = muzzle.location;

   try {
    dim.spawnParticle('test_gun:arc_spark', muzzleLoc);
    dim.spawnParticle('minecraft:endrod', muzzleLoc);
   } catch {}

   let primaryTarget = null;
   let primaryHitPos = { x: hx + dx * maxRange, y: hy + dy * maxRange, z: hz + dz * maxRange };
   let blockDist = maxRange, contact;

   try {
    const blockHit = dim.getBlockFromRay(headPos, viewDir, {
     ...bulletBlockFilter, maxDistance: maxRange,
     includePassableBlocks: false,
     includeLiquidBlocks: false
    });
    if (blockHit) {
     const resolved = resolveBlockRaycastHit(blockHit, viewDir);
     if (resolved) {
      primaryHitPos = resolved.visual;
      contact=resolved;
      blockDist = Math.hypot(resolved.surface.x - hx, resolved.surface.y - hy, resolved.surface.z - hz);
     }
    }
   } catch { return; }

   try {
    const entHits = dim.getEntitiesFromRay(headPos, viewDir, {
     maxDistance: blockDist,
     ignoreBlockCollision: true
    });
    if (entHits && entHits.length > 0) {
     for (const eh of entHits) {
      if (eh.distance >= blockDist) continue;
      const ent = eh.entity;
      if (!ent || !ent.isValid || ent.id === player.id) continue;
      if (ent.typeId === 'test_gun:nano_hive_display') continue;
      if (ent.typeId === 'minecraft:item' || ent.typeId === 'minecraft:xp_orb') continue;

      primaryTarget = ent;
      const el = ent.location;
      primaryHitPos = { x: el.x, y: el.y + 0.9, z: el.z };
      break;
     }
    }
   } catch {}

   const barrelPath = muzzle.blocked ? muzzle : clipSegment(dim, muzzleLoc, primaryHitPos, bulletBlockFilter);
   if (barrelPath.blocked) {
    primaryTarget = null;
    primaryHitPos = barrelPath.location;
    contact=barrelPath.contact;
   }
   const beamEnd=primaryTarget ? primaryHitPos : (contact?.effectOrigin ?? primaryHitPos);
   this.drawLightningBeam(dim, muzzleLoc, beamEnd);
   if(!primaryTarget&&contact)try{dim.spawnParticle('test_gun:arc_spark',beamEnd);}catch{}

   const hitSet = new Set([player.id]);
   const baseDamage = gun.stats?.damage || 32;
   const chainRadius = gun.stats?.chainRadius || 8.0;
   const maxChains = gun.stats?.maxChains || 4;
   const decayRate = gun.stats?.decayRate || 0.20;

   let currentSourcePos = primaryHitPos;

   if (primaryTarget && primaryTarget.isValid) {
    hitSet.add(primaryTarget.id);
    this.applyElectricDamage(player, primaryTarget, primaryHitPos, baseDamage, gun);
   }

   let currentDmg = baseDamage;
   for (let chain = 0; chain < maxChains; chain++) {
    currentDmg *= (1.0 - decayRate);
    if (currentDmg < 4) break;

    let nextTarget = null;
    let nextTargetDist = chainRadius + 1;

    try {
     const candidates = dim.getEntities({
      location: currentSourcePos,
      maxDistance: chainRadius
     });

     for (const cand of candidates) {
      if (!cand || !cand.isValid || hitSet.has(cand.id)) continue;
      if (cand.typeId === 'test_gun:nano_hive_display') continue;
      if (cand.typeId === 'minecraft:item' || cand.typeId === 'minecraft:xp_orb') continue;

      const cl = cand.location;
      const d = Math.hypot(cl.x - currentSourcePos.x, cl.y - currentSourcePos.y, cl.z - currentSourcePos.z);
      if (d < nextTargetDist) {
       // A protected or downed participant must not consume a chain jump.
       if (cand.typeId === 'apoc:pvp_bot' ? !canTargetPvpBot(player,cand) :
           isProtectedTeammate(player,cand) || isCombatDowned(cand)) continue;
       nextTargetDist = d;
       nextTarget = cand;
      }
     }
    } catch {}

    if (!nextTarget) break;

    hitSet.add(nextTarget.id);
    const nl = nextTarget.location;
    const targetPos = { x: nl.x, y: nl.y + 0.9, z: nl.z };

    this.drawLightningBeam(dim, currentSourcePos, targetPos);
    this.applyElectricDamage(player, nextTarget, targetPos, currentDmg, gun);

    currentSourcePos = targetPos;
   }
  } catch (e) {
   console.warn('ArcEngine fireArc error:', e);
  }
 }

 static applyElectricDamage(attacker, target, hitLoc, damage, gun) {
  if (!target || !target.isValid) return;
  if (isProtectedTeammate(attacker, target)) return;

  try {
   const dim = target.dimension;
   dim.spawnParticle('test_gun:arc_spark', hitLoc);
   dim.spawnParticle('minecraft:endrod', hitLoc);
  } catch {}

  const armor = Heavy.armor(target)*DamageHandler.estimateArmorPoints(target);
  const finalDmg = DamageHandler.calculateArmorReduction(damage, armor, gun.stats?.armorPenetration || 0.40);

  try {
   const applied=EquipmentWear.apply(target, finalDmg, {
    cause: EntityDamageCause.override,
    damagingEntity: (attacker && attacker.isValid) ? attacker : undefined
   });
   if(applied) Heavy.electric(attacker,gun,target,hitLoc);
  } catch {
   // Do not retry a failed hit without its source/protection metadata.
  }

  try { target.setOnFire(2, true); } catch {}
  DamageHandler.triggerMobAggro(target, attacker);
 }

 static drawLightningBeam(dimension, startPos, endPos) {
  if (!dimension || !startPos || !endPos) return;

  const sx = Number(startPos.x);
  const sy = Number(startPos.y);
  const sz = Number(startPos.z);
  const ex = Number(endPos.x);
  const ey = Number(endPos.y);
  const ez = Number(endPos.z);

  if (!Number.isFinite(sx) || !Number.isFinite(sy) || !Number.isFinite(sz) ||
    !Number.isFinite(ex) || !Number.isFinite(ey) || !Number.isFinite(ez)) return;

  const dx = ex - sx;
  const dy = ey - sy;
  const dz = ez - sz;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.2) return;

  // Continuous angular core with short forks. Both endpoints stay on the resolved hit path.
  const count=Math.min(12,Math.max(2,Math.ceil(dist/1.35)));
  const core=tracerStyle(.937, .996, 1, .032);
  const glow=tracerStyle(.16,.72,1,.065);
  const fork=tracerStyle(.5,.9,1,.018);
  const jitter=Math.min(.42,dist*.058);
  const noise=()=>jitter*(Math.random()*2-1);
  let from=startPos;
  for(let i=1;i<=count;i++){
   const t=i/count;
   const to=i===count?endPos:{x:sx+dx*t+noise(),y:sy+dy*t+noise(),z:sz+dz*t+noise()};
   drawTracerSegment(dimension,from,to,glow);
   drawTracerSegment(dimension,from,to,core);
   if(i<count && i%4===2){
    const tip={x:to.x+noise()*2,y:to.y+noise()*2,z:to.z+noise()*2};
    drawTracerSegment(dimension,to,tip,fork);
   }
   from=to;
  }
 }
}
