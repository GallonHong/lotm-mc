import { manorImpact } from './utils/manorImpact.js';
import { playerById } from './utils/playerFrame.js';
import { Heavy } from './heavySkills.js';
import { EquipmentWear } from './equipmentWear.js';
import { pvpCanAttack, isPvpParticipant } from './utils/pvpRules.js';
import { RecoilManager } from './recoilManager.js';
import { getMuzzle } from './utils/muzzleUtils.js';
import { world, EntityDamageCause, system } from '@minecraft/server';
import { ArmorEngine } from './armorEngine.js';
import { DamageHandler } from './damageHandler.js';
import { isProtectedTeammate } from './utils/teamRules.js';

export class GrenadeEngine {
 static activeGrenades = [];

 static launchGrenade(player, gun) {
  if (!pvpCanAttack(player)) return;
  if (!player || !player.isValid) return;

  try {
   const dim = player.dimension;
   const headLoc = player.getHeadLocation();
   const viewDir = gun.botMatch ? player.getViewDirection() : RecoilManager.getShotDirection(player, gun, player.getViewDirection());
   const pLoc = player.location;

   const hx = Number(headLoc?.x) || Number(pLoc?.x) || 0;
   const hy = Number(headLoc?.y) || (Number(pLoc?.y) + 1.6) || 64;
   const hz = Number(headLoc?.z) || Number(pLoc?.z) || 0;
   const vx = Number(viewDir?.x) || 0;
   const vy = Number(viewDir?.y) || 0;
   const vz = Number.isFinite(viewDir?.z) ? viewDir.z : 1;

   const baseSpeed = (gun && gun.id === 'test_gun:m79') ? 1.45 : 1.55;
   const launchVel = {
    x: vx * baseSpeed,
    y: vy * baseSpeed + 0.12,
    z: vz * baseSpeed
   };

   const muzzle = gun.botMatch ? {location:headLoc} : getMuzzle(player, gun);
   const startPos = muzzle.location;
   if (muzzle.blocked) {
    this.explode(dim, startPos, player.id, gun, null, null);
    return true;
   }

   this.activeGrenades.push({
    shooterId: player.id,
    arenaShot: (gun.id==='test_gun:m79'||gun.id==='test_gun:mgl') && isPvpParticipant(player),
    dim: dim,
    pos: startPos,
    velocity: launchVel,
    gravity: 0.045,
    drag: 0.995,
    age: 0,
    maxAge: 80,
    gun
   });

   try {
    dim.spawnParticle('minecraft:basic_flame_particle', startPos);
    dim.spawnParticle('test_gun:he_tracer', startPos);
   } catch {}
  } catch (e) {
   console.warn('GrenadeEngine launchGrenade error:', e);
   return false;
  }
  return true;
 }

 static onTick() {
  if (this.activeGrenades.length === 0) return;

  const remaining = [];

  for (const g of this.activeGrenades) {
   try {
    const dim = g.dim;
    if (!dim) continue;

    g.age++;
    if (g.age > g.maxAge) {
     this.explode(dim, g.pos, g.shooterId, g.gun, null, null);
     continue;
    }

    const curPos = g.pos;
    const nextPos = {
     x: curPos.x + g.velocity.x,
     y: curPos.y + g.velocity.y,
     z: curPos.z + g.velocity.z
    };

    const moveVec = {
     x: nextPos.x - curPos.x,
     y: nextPos.y - curPos.y,
     z: nextPos.z - curPos.z
    };
    const moveDist = Math.hypot(moveVec.x, moveVec.y, moveVec.z);

    if (moveDist < 0.01) {
     g.pos = nextPos;
     remaining.push(g);
     continue;
    }

    const normDir = {
     x: moveVec.x / moveDist,
     y: moveVec.y / moveDist,
     z: moveVec.z / moveDist
    };

    const arenaRound = g.gun.botMatch || g.arenaShot;
    let hasCollided = false;
    let impactLoc = null;
    let directHitEntity = null, manorCell;

    // 1. 实体碰撞检测
    try {
     const entityHits = dim.getEntitiesFromRay(curPos, normDir, {
      maxDistance: moveDist + 0.35,
      ignoreBlockCollision: false
     });

     if (entityHits && entityHits.length > 0) {
      for (const hit of entityHits) {
       const ent = hit.entity;
       if (!ent || !ent.isValid || ent.id === g.shooterId) continue;
       if (ent.typeId === 'test_gun:nano_hive_display'||ent.typeId==='sapi:cover_label') continue;
       if (ent.typeId === 'minecraft:item' || ent.typeId === 'minecraft:xp_orb') continue;

       hasCollided = true;
       directHitEntity = ent;
       const el = ent.location;
       impactLoc = { x: el.x, y: el.y + 0.8, z: el.z };
       break;
      }
     }
    } catch {}

    // 2. 方块射线碰撞检测
    if (!hasCollided) {
     try {
      const blockHit = dim.getBlockFromRay(curPos, normDir, {
       maxDistance: moveDist + 0.35,
       includePassableBlocks: false,
       includeLiquidBlocks: true,
       ...(arenaRound?{excludeTypes:['sapi:front_grate']}:{})
      });

      if (blockHit && blockHit.block) {
       manorCell=blockHit.block.location;
       hasCollided = true;
       if(g.gun.nanoImpact){
        impactLoc=curPos;
       }else impactLoc = {
        x: curPos.x + normDir.x * (moveDist * 0.8),
        y: curPos.y + normDir.y * (moveDist * 0.8) + 0.25,
        z: curPos.z + normDir.z * (moveDist * 0.8)
       };
      }
     } catch {
      // 仅在方块射线不可用时，用终点的实心方块或液体兜底。
      try {
       const block = dim.getBlock(nextPos);
       if ((block?.isSolid === true || block?.isLiquid === true) && !(arenaRound && block?.typeId==='sapi:front_grate')) {
        manorCell=block.location;
        hasCollided = true;
        impactLoc = { x: curPos.x, y: curPos.y + 0.25, z: curPos.z };
       }
      } catch {}
     }
    }

    if (hasCollided && impactLoc) {
     this.explode(dim, impactLoc, g.shooterId, g.gun, directHitEntity, normDir, undefined, manorCell);
     continue;
    }

    // 飞行尾迹渲染
    try {
     dim.spawnParticle(g.gun.nanoImpact?'test_gun:nano_bug':'test_gun:he_tracer', nextPos);
     dim.spawnParticle('minecraft:basic_flame_particle', nextPos);
    } catch {}

    g.pos = nextPos;
    g.velocity.y -= g.gravity;
    g.velocity.x *= g.drag;
    g.velocity.z *= g.drag;

    remaining.push(g);
   } catch (err) {
    console.warn('GrenadeEngine tick error:', err);
   }
  }

  this.activeGrenades = remaining;
 }

 static explode(dim, loc, shooterId, gun, directHitEntity, hitDir, vehicleImpact, manorCell) {
  if (!dim || !loc) return;
  if (!Number.isFinite(loc.x) || !Number.isFinite(loc.y) || !Number.isFinite(loc.z)) return;

  if(gun?.nanoImpact){gun.nanoImpact(loc);return;}
  let shooter = vehicleImpact?.owner ?? null;
  if(gun?.botMatch){
   try{shooter=world.getEntity(shooterId);}catch{return;}
   if(!shooter?.isValid||shooter.typeId!=='apoc:pvp_bot'||!shooter.hasTag(gun.botMatch)||!pvpCanAttack(shooter)||shooter.dimension.id!==dim.id)return;
  }
  if (!shooter) try {
   shooter = playerById(shooterId) || null;
  } catch {}

  const validLoc = {
   x: loc.x,
   y: loc.y + 0.25,
   z: loc.z
  };

  const isM79 = (gun && gun.id === 'test_gun:m79');
  if(!vehicleImpact&&(isM79||gun?.id==='test_gun:mgl')&&shooter?.hasTag?.('pvp:active')&&
     shooter.dimension.id===dim.id&&pvpCanAttack(shooter)){
   // One compact event. The match owner checks each coordinate, material and
   // participant before recording a reversible change to the arena.
   const q=manorCell??loc,x=Math.floor(q.x),y=Math.floor(q.y),z=Math.floor(q.z);
   const splash=gun.stats.heSplashDamage,values=[x,y,z,splash+(manorCell?gun.stats.damage:0)];
   for(const sign of [-1,1]){
    values.push(x+sign,y,z,splash*.8,x,y+sign,z,splash*.8,x,y,z+sign,splash*.8);
   }
   try{shooter.runCommand('scriptevent sapi:arena_hit '+values.join(' '));}catch{}
  }
  const stats = gun?.stats || { damage: 28, heSplashDamage: 30, heRadius: 4.5 };
  if(shooter?.hasTag?.('sapi_manor_raider')&&(!vehicleImpact||vehicleImpact.pveOnly))manorImpact(shooter,manorCell??loc,'burst',stats,!!manorCell);

  if (directHitEntity && directHitEntity.isValid) {
   if(DamageHandler.handleHit(null, shooter, directHitEntity, gun, validLoc) && gun.id==='test_gun:mgl' && shooter) Heavy.mark(shooter,directHitEntity);
  }

  // 爆炸视觉与音效 (确保无论命中实体还是地面方块均 100% 触发火球、黑烟与溅射伤害)
  if (isM79) {
   try {
    dim.spawnParticle('minecraft:huge_explosion_emitter', validLoc);
    dim.spawnParticle('minecraft:basic_flame_particle', validLoc);
    dim.spawnParticle('minecraft:basic_smoke_particle', validLoc);
   } catch {}

   try {
    dim.playSound('random.explode', validLoc, { volume: 2.0, pitch: 1.2 });
   } catch {}
  } else {
   // 传说级 MGL 专属多层冲击波与声波爆轰
   try {
    dim.spawnParticle('test_gun:mgl_explosion', validLoc);
    dim.spawnParticle('test_gun:mgl_shockwave', validLoc);
    dim.spawnParticle('minecraft:huge_explosion_emitter', validLoc);
    dim.spawnParticle('minecraft:sonic_explosion', validLoc);
    dim.spawnParticle('minecraft:basic_flame_particle', validLoc);
    dim.spawnParticle('minecraft:lava_particle', validLoc);
   } catch {}

   try {
    dim.playSound('random.explode', validLoc, { volume: 2.5, pitch: 0.95 });
    dim.playSound('mob.ghast.fireball', validLoc, { volume: 2.0, pitch: 0.85 });
   } catch {}
  }

  // AOE 范围溅射伤害
  const radius = stats.heRadius || (isM79 ? 4.5 : 6.0);
  const maxSplash = stats.heSplashDamage || (isM79 ? 30.0 : 45.0);

  try {
   const nearby = vehicleImpact?.targets ?? dim.getEntities({
    location: validLoc,
    maxDistance: radius
   });

   for (const ent of nearby) {
    if (!ent || !ent.isValid) continue;
    if (vehicleImpact?.pveOnly && (ent.typeId === 'minecraft:player' || ent.typeId === 'test_gun:zu23_mount' ||
        ent.typeId === 'test_gun:m777_mount' || !ent.getComponent('health'))) continue;
    if (shooter && ent.id === shooter.id) continue;
    if (directHitEntity && ent.id === directHitEntity.id) continue;
    if (ent.typeId === 'minecraft:item' || ent.typeId === 'minecraft:xp_orb') continue;
    if (isProtectedTeammate(shooter, ent)) continue;

    const el = ent.location;
    const dist = Math.hypot(el.x - validLoc.x, el.y - validLoc.y, el.z - validLoc.z);
    if (dist > radius) continue;

    const falloff = Math.max(0.4, 1.0 - (dist / (radius + 1)) * 0.5);
    const rawDamage = maxSplash * falloff;

    // 爆炸规则：50% 真实伤害 (冲击波无视常规护甲)，50% 破片伤害 (常规护甲减免)
    // 专门的防爆装甲 (Blast Reduction) 可减免全额爆炸伤害 (含真实伤害)
    const trueDamage = rawDamage * 0.50;
    const reducibleDamage = rawDamage * 0.50;

    const armorPoints = Heavy.armor(ent)*DamageHandler.estimateArmorPoints(ent);
    const reducedNormalDamage = DamageHandler.calculateArmorReduction(reducibleDamage, armorPoints, stats.armorPenetration || 0.35, 0.40);
    const subtotalDamage = trueDamage + reducedNormalDamage;

    const blastRed = ArmorEngine.getBlastReduction(ent);
    const finalDmg = Math.max(1.0, Math.round(subtotalDamage * (1.0 - blastRed) * 10) / 10);

    try {
     const applied=EquipmentWear.apply(ent, finalDmg, {
      cause: EntityDamageCause.override,
      damagingEntity: (shooter && shooter.isValid) ? shooter : undefined
     });
     if(applied && gun?.id==='test_gun:mgl' && shooter) Heavy.mark(shooter,ent);
    } catch {
     // Do not retry a failed hit without its source/protection metadata.
    }

    try { ent.setOnFire(3, true); } catch {}

    try {
     const kbRes = ArmorEngine.getKnockbackResistance(ent);
     if (kbRes >= 1.0) {
      ent.clearVelocity();
      system.run(() => {
       if (ent.isValid) ent.clearVelocity();
      });
     } else {
      const remainingFactor = Math.max(0, 1.0 - kbRes);
      const kx = (el.x - validLoc.x) / (dist + 0.1);
      const kz = (el.z - validLoc.z) / (dist + 0.1);
      const kl = Math.hypot(kx, kz);
      if (kl > 1e-6) ent.applyKnockback({ x: (kx / kl) * 0.7 * remainingFactor, z: (kz / kl) * 0.7 * remainingFactor }, 0.35 * remainingFactor);
     }
    } catch {}

    DamageHandler.triggerMobAggro(ent, shooter);
   }
  } catch (err) {
   console.warn('Grenade splash error:', err);
  }
 }
}
