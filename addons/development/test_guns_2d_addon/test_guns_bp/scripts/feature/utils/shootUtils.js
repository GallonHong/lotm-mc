import { LegendaryGunSkills } from '../legendaryGunSkills.js';
import { EpicGunPassives } from '../epicGunPassives.js';
import { EquipmentWear } from '../equipmentWear.js';
import { ReloadManager } from '../reload.js';
import { SkillManager } from '../skillManager.js';
import { RecoilManager } from '../recoilManager.js';
import { tracerStyle, drawTracerSegment } from './tracerUtils.js';
import { MathUtils } from './mathUtils.js';
import { DamageHandler } from '../damageHandler.js';
import { FireMode } from '../../data/types.js';
import { EntityDamageCause, MolangVariableMap } from '@minecraft/server';
import { resolveBlockRaycastHit } from './raycastUtils.js';
import { isProtectedTeammate } from './teamRules.js';
import { pvpCanAttack } from './pvpRules.js';

export { getMuzzleLocation as getSpawnLocation } from './muzzleUtils.js';
import { getMuzzle, clipSegment } from './muzzleUtils.js';

export function spawnMuzzleFlash(dimension, muzzleLoc, gun) {
 if (!dimension || !muzzleLoc) return;
 try {
  const isHeavy = gun.id === 'test_gun:m82' || gun.type === 'sniper' || gun.type === 'shotgun' || gun.ammoTypeId === 'test_gun:ammo_50cal' || gun.id === 'test_gun:deagle';
  if (isHeavy) {
   dimension.spawnParticle('test_gun:muzzle_flash_heavy', muzzleLoc);
  } else {
   dimension.spawnParticle('test_gun:muzzle_flash_circle', muzzleLoc);
  }
 } catch {}
}

const legendaryTrails = new Map([
 ['test_gun:ak47_commander', 'constellation'],
 ['test_gun:kc17_creation', 'creation'],
 ['test_gun:dualblade_saint', 'saint'],
]);

const trailStyles = {
 regular: tracerStyle(1, 0.82, 0.43),
 heavy: tracerStyle(1, 0.55, 0.18, 0.055),
 incendiary: tracerStyle(1, 0.28, 0.07, 0.045),
 pellet: tracerStyle(1, 0.85, 0.56, 0.022),
 light: tracerStyle(1, 0.90, 0.68, 0.028),
 prism: tracerStyle(0.77, 0.55, 1),
 constellation: tracerStyle(0.60, 0.81, 1, 0.040),
 creation: tracerStyle(0.29, 0.88, 1, 0.039),
 saintGold: tracerStyle(1, 0.72, 0.29, 0.028),
 saintRed: tracerStyle(1, 0.20, 0.16, 0.028),
};

function drawLegendaryImpact(dimension, end, theme, entityHit, blockContact) {
 try {
  const variables = new MolangVariableMap();
  variables.setFloat('variable.contact_entity', entityHit ? 1 : 0);
  if (theme === 'constellation' && !entityHit && blockContact) {
   // Pull the flash into the open half-space even when the shot grazes a wall.
   const { surface, faceNormal } = blockContact;
   end = {
    x: surface.x + faceNormal.x * 0.09,
    y: surface.y + faceNormal.y * 0.09,
    z: surface.z + faceNormal.z * 0.09
   };
   variables.setFloat('variable.contact_nx', faceNormal.x);
   variables.setFloat('variable.contact_ny', faceNormal.y);
   variables.setFloat('variable.contact_nz', faceNormal.z);
  }
  dimension.spawnParticle('test_gun:legendary_' + theme + '_impact', end, variables);
 } catch {}
}

export function drawBulletTracer(dimension, start, end, gun) {
 if (!start || !end || !gun) return;
 const theme = legendaryTrails.get(gun.id);
 if (theme === 'saint') {
  // A pair of thin blade trails converge at the same resolved hit.
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  const horizontal = Math.hypot(dx, dz);
  const separation = Math.min(0.06, 0.05 * Math.hypot(dx, end.y - start.y, dz));
  const offsetX = horizontal > 0.001 ? separation * dz / horizontal : separation;
  const offsetZ = horizontal > 0.001 ? -separation * dx / horizontal : 0;
  drawTracerSegment(dimension, { x: start.x + offsetX, y: start.y, z: start.z + offsetZ }, end, trailStyles.saintGold);
  drawTracerSegment(dimension, { x: start.x - offsetX, y: start.y, z: start.z - offsetZ }, end, trailStyles.saintRed);
  return;
 }
 let style = trailStyles.regular;
 if (theme) style = trailStyles[theme];
 else if (gun.id === 'test_gun:vector') style = trailStyles.prism;
 else if (gun.id === 'test_gun:m82' || gun.type === 'sniper' || gun.id === 'test_gun:svd' || gun.ammoTypeId === 'test_gun:ammo_50cal' || gun.id === 'test_gun:deagle') style = trailStyles.heavy;
 else if (gun.isIncendiaryDot || gun.id === 'test_gun:pkm') style = trailStyles.incendiary;
 else if (gun.type === 'shotgun' || gun.mode === FireMode.SHOTGUN) style = trailStyles.pellet;
 else if (gun.type === 'smg' || gun.type === 'pistol') style = trailStyles.light;
 drawTracerSegment(dimension, start, end, style);
}

function drawPrismImpact(dimension, end, overdrive, contact) {
 try {
  const vars = new MolangVariableMap();
  vars.setFloat('variable.prism_overdrive', overdrive ? 1 : 0);
  vars.setFloat('variable.prism_entity_hit', contact === 'entity' ? 1 : 0);
  dimension.spawnParticle('test_gun:prism_m7_impact', end, vars);
 } catch {}
}

function processBulletRay(player, gun, dir, muzzle, maxRange, directShot = null) {
 const dimension = player.dimension;
 let spawnLoc = muzzle.location;
 const headPos = player.getHeadLocation();

 const hx = Number(headPos.x) || 0;
 const hy = Number(headPos.y) || 0;
 const hz = Number(headPos.z) || 0;

 const dx = Number(dir.x) || 0;
 const dy = Number(dir.y) || 0;
 const dz = Number(dir.z) || 0;

 let impactLoc = {
  x: hx + dx * maxRange,
  y: hy + dy * maxRange,
  z: hz + dz * maxRange
 };
 let blockDist = maxRange;
 let hitEntity = null;
 let hitBlock = false;
 let blockContact = null;

 try {
  const blockHit = dimension.getBlockFromRay(headPos, dir, {
   maxDistance: maxRange,
   includePassableBlocks: false,
   includeLiquidBlocks: false
  });

  if (blockHit) {
   hitBlock = true;
   const resolved = resolveBlockRaycastHit(blockHit, dir);
   if (resolved) {
    blockContact = resolved;
    impactLoc = resolved.visual;
    blockDist = Math.hypot(resolved.surface.x - hx, resolved.surface.y - hy, resolved.surface.z - hz);
   }
  }
 } catch {}

 try {
  const entityHits = dimension.getEntitiesFromRay(headPos, dir, {
   maxDistance: blockDist,
   ignoreBlockCollision: false
  });

  if (entityHits && entityHits.length > 0) {
   for (const hit of entityHits) {
    const ent = hit.entity;
    if (!ent || !ent.isValid || ent.id === player.id) continue;
    if (ent.typeId === 'minecraft:item' || ent.typeId === 'minecraft:xp_orb') continue;

    hitEntity = ent;
    const eDist = (typeof hit.distance === 'number' && Number.isFinite(hit.distance))
     ? hit.distance
     : Math.hypot(ent.location.x - hx, ent.location.y - hy, ent.location.z - hz);

    impactLoc = {
     x: hx + dx * eDist,
     y: hy + dy * eDist,
     z: hz + dz * eDist
    };
    break;
   }
  }
 } catch {}

 // Preserve crosshair aim and spread, but the barrel must also have a clear
 // path to the selected impact. Covers eye-visible targets behind low cover.
 let muzzleBlocked = muzzle.blocked;
 // A point-blank target can be closer to the eye than the model's muzzle.
 // Retract the origin along the already-cleared hand segment to avoid a
 // backwards tracer or a muzzle obstruction beyond the selected target.
 const muzzleDepth = (spawnLoc.x-hx)*dx + (spawnLoc.y-hy)*dy + (spawnLoc.z-hz)*dz;
 const impactDepth = (impactLoc.x-hx)*dx + (impactLoc.y-hy)*dy + (impactLoc.z-hz)*dz;
 if (muzzleDepth > 0 && impactDepth < muzzleDepth) {
  const t = Math.max(0, impactDepth - 0.04) / muzzleDepth;
  spawnLoc = {x:hx+(spawnLoc.x-hx)*t, y:hy+(spawnLoc.y-hy)*t, z:hz+(spawnLoc.z-hz)*t};
  muzzleBlocked = false;
 }
 const barrelPath = muzzleBlocked ? muzzle : clipSegment(dimension, spawnLoc, impactLoc);
 if (barrelPath.blocked) {
  impactLoc = barrelPath.location;
  hitEntity = null;
  hitBlock = true;
  blockContact = barrelPath.reason === 'collision' ? barrelPath.contact : null;
 }
 // Resolve gameplay first. Cosmetics reuse its final, obstruction-clipped endpoint.
 const prism = gun.id === 'test_gun:vector';
 const theme = legendaryTrails.get(gun.id);
 try {
  if (LegendaryGunSkills.supports(gun)) {
   LegendaryGunSkills.directShot(player, gun, hitEntity, spawnLoc, impactLoc, directShot);
  } else if (hitEntity) {
   DamageHandler.handleHit(null, player, hitEntity, gun, impactLoc, directShot);
  }
 } finally {
  drawBulletTracer(dimension, spawnLoc, impactLoc, gun);
  if (theme && (hitEntity || blockContact)) drawLegendaryImpact(dimension, impactLoc, theme, !!hitEntity, blockContact);
  if (prism && (hitEntity || blockContact)) {
   drawPrismImpact(dimension, impactLoc, SkillManager.isOverdriveActive(player), hitEntity ? 'entity' : 'block');
  }
 }

 if (!prism && !theme && !hitEntity && hitBlock) {
  try {
   dimension.spawnParticle('test_gun:bullet_hit_spark', impactLoc);
   dimension.spawnParticle('test_gun:bullet_hit_smoke', impactLoc);
   if (gun.ammoTypeId === 'test_gun:ammo_50cal' || gun.type === 'sniper' || gun.id === 'test_gun:deagle') {
    dimension.spawnParticle('test_gun:bullet_hit_heavy_flash', impactLoc);
   }
  } catch {}
 }

 // 巴雷特 M82 .50 高爆穿甲弹头被动 (20% 概率触发)
 if (gun.id === 'test_gun:m82' && Math.random() < (gun.explosiveChance || 0.20)) {
  try {
   const blastLoc = impactLoc;
   dimension.spawnParticle('minecraft:huge_explosion_emitter', blastLoc);
   dimension.spawnParticle('minecraft:basic_flame_particle', blastLoc);
   dimension.spawnParticle('minecraft:sonic_explosion', blastLoc);

   dimension.playSound('random.explode', blastLoc, { volume: 2.5, pitch: 1.1 });
   dimension.playSound('ambient.weather.thunder', blastLoc, { volume: 1.8, pitch: 1.8 });

   if (player && player.isValid) {
    try { player.onScreenDisplay?.setActionBar?.('§e【GM6 Lynx·高爆穿甲弹触发!】§r'); } catch {}
   }

   const victims = dimension.getEntities({
    location: blastLoc,
    maxDistance: 4.5
   });
   for (const vic of victims) {
    if (!vic || !vic.isValid || (player && vic.id === player.id)) continue;
    if (vic.typeId === 'minecraft:item' || vic.typeId === 'minecraft:xp_orb') continue;
    if (hitEntity && vic.id === hitEntity.id) continue;
    if (isProtectedTeammate(player, vic)) continue;

    const vl = vic.location;
    const d = Math.hypot(vl.x - blastLoc.x, vl.y - blastLoc.y, vl.z - blastLoc.z);
    const factor = Math.max(0.3, 1.0 - (d / 4.5));
    const splashDmg = Math.round(25.0 * factor);

    try {
     EquipmentWear.apply(vic, splashDmg, {
      cause: EntityDamageCause.override,
      damagingEntity: (player && player.isValid) ? player : undefined
     });
     vic.setOnFire(3, true);
    } catch {}
   }
  } catch (e) {
   console.warn('GM6 Lynx blast error:', e);
  }
 }
}

export function fireBullet(player, gun) {
 if (!pvpCanAttack(player)) return;
 if (gun.apRoundChance && Math.random() < gun.apRoundChance) {
  gun = { ...gun, fixedArmorPenetration: gun.apRoundPenetration };
 }
 const muzzle = getMuzzle(player, gun);
 const viewDir = player.getViewDirection();
 const maxRange = (gun.stats && gun.stats.maxRange) ? gun.stats.maxRange : 60;

 // Muzzle flash is emitted by the animated attachable locator in both views.

 if (gun.mode === FireMode.SHOTGUN || gun.type === 'shotgun') {
  const PELLETS = (gun.stats && gun.stats.pelletCount) ? gun.stats.pelletCount : 8;
  const profile = RecoilManager.beginShot(player, gun);
  for (let i = 0; i < PELLETS; i++) {
   const spreadDir = RecoilManager.getShotDirection(player, gun, viewDir, profile, true);
   processBulletRay(player, gun, spreadDir, muzzle, maxRange);
  }
 } else {
  let finalDir = viewDir;
  if (!SkillManager.isOverdriveActive(player)) {
   finalDir = RecoilManager.getShotDirection(player, gun, viewDir);
  }

  const directShot = EpicGunPassives.beginShot(player, gun);
  try { processBulletRay(player, gun, finalDir, muzzle, maxRange, directShot); }
  finally { EpicGunPassives.endShot(directShot); }
 }
}
