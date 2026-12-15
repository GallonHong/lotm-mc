const arenaCover=new Set(['sapi:front_panel','sapi:front_barricade','minecraft:light_blue_stained_glass','minecraft:spruce_planks']);
import { recordImpact, flushImpacts } from './manorImpact.js';
import { Guts } from '../guts.js';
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
import { bulletFilterFor, resolveBlockRaycastHit } from './raycastUtils.js';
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
 ['test_gun:type19_scroll', 'scroll'],
 ['test_gun:ak47_commander', 'constellation'],
 ['test_gun:kc17_creation', 'creation'],
 ['test_gun:dualblade_saint', 'saint'],
]);

const trailStyles = {
 molten: tracerStyle(1,.34,.075,.068),
 hot: tracerStyle(1,.87,.52,.023),
 ice: tracerStyle(.36,.77,1,.076),
 frost: tracerStyle(.94,1,1,.021),
 guide: tracerStyle(.64,.36,1,.028),
 scroll: tracerStyle(0.61, 1, 0.91, 0.036),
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
  if ((theme === 'constellation' || theme === 'scroll') && !entityHit && blockContact) {
   // Pull the flash into the open half-space even when the shot grazes a wall.
   const { faceNormal } = blockContact;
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
 if (gun.id === 'test_gun:malorian_3516' && gun.finale) {
  drawTracerSegment(dimension,start,end,trailStyles.molten);
  drawTracerSegment(dimension,start,end,trailStyles.hot);
  return;
 }
 if (gun.id === 'test_gun:overwatch' && gun.chargeProgress === 1) {
  drawTracerSegment(dimension,start,end,trailStyles.ice);
  drawTracerSegment(dimension,start,end,trailStyles.frost);
  return;
 }
 // The impact is resolved first. Only bend the light trail of a successful lock.
 if (gun.guided && gun.id === 'test_gun:yinglong') {
  const dx=end.x-start.x, dy=end.y-start.y, dz=end.z-start.z;
  const length=Math.hypot(dx,dy,dz);
  if (length > 3) {
   const lift=Math.min(.62,length*.045);
   const a={x:start.x+dx*.3,y:start.y+dy*.3+lift,z:start.z+dz*.3};
   const b={x:start.x+dx*.65,y:start.y+dy*.65+lift*.78,z:start.z+dz*.65};
   drawTracerSegment(dimension,start,a,trailStyles.guide);
   drawTracerSegment(dimension,a,b,trailStyles.creation);
   drawTracerSegment(dimension,b,end,trailStyles.guide);
   return;
  }
 }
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
 if (gun.id === 'test_gun:malorian_3516') style = trailStyles.incendiary;
 else if (gun.id === 'test_gun:yinglong' || gun.chargeProgress === 1) style = trailStyles.creation;
 else if (theme) style = trailStyles[theme];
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

function processBulletRay(player, gun, dir, muzzle, maxRange, directShot = null, allowAssist = true, showTrail = true, volley = null) {
 const bulletBlockFilter = bulletFilterFor(gun,player);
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
 let blockContact = null, manorCell, material;

 try {
  const blockHit = dimension.getBlockFromRay(headPos, dir, {
   ...bulletBlockFilter, maxDistance: maxRange,
   includePassableBlocks: false,
   includeLiquidBlocks: false
  });

  if (blockHit) {
   const resolved = resolveBlockRaycastHit(blockHit, dir);
   if (resolved) {
    blockContact = resolved;
    manorCell=blockHit.block?.location;material=blockHit.block?.typeId;
    impactLoc = resolved.visual;
    blockDist = Math.hypot(resolved.surface.x - hx, resolved.surface.y - hy, resolved.surface.z - hz);
   }
  }
 } catch { return; }

 try {
  const entityHits = dimension.getEntitiesFromRay(headPos, dir, {
   maxDistance: blockDist,
   ignoreBlockCollision: true
  });

  if (entityHits && entityHits.length > 0) {
   for (const hit of entityHits) {
    if (hit.distance >= blockDist) continue;
    const ent = hit.entity;
    if (!ent || !ent.isValid || ent.id === player.id) continue;
    if (ent.typeId === 'minecraft:item' || ent.typeId === 'minecraft:xp_orb' || ent.typeId === 'sapi:cover_label' || ent.typeId === 'test_gun:nano_hive_display') continue;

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

 // Retry only misses. The corrected ray still resolves all collisions and effects once.
 if (!hitEntity && allowAssist && !muzzle.blocked && gun.id === 'test_gun:kc17_creation') {
  const assisted = LegendaryGunSkills.assistDirection(player, headPos, dir, Math.min(32, blockDist));
  if (assisted) return processBulletRay(player, gun, assisted, muzzle, maxRange, directShot, false, showTrail);
 }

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
 const barrelPath = muzzleBlocked ? muzzle : clipSegment(dimension, spawnLoc, impactLoc, bulletBlockFilter);
 if (barrelPath.blocked) {
  impactLoc = barrelPath.location;
  hitEntity = null;
  blockContact = barrelPath.reason === 'collision' ? barrelPath.contact : null;
 }
 if(!hitEntity&&blockContact&&(player.hasTag?.('sapi_manor_raider')||player.hasTag?.('pvp:active'))){
  const at=barrelPath.blocked?barrelPath.blockCell:manorCell;
  if(at && (!player.hasTag?.('pvp:active') || arenaCover.has(barrelPath.blocked?dimension.getBlock(at)?.typeId:material)))
   recordImpact(player,at,gun.stats,Math.hypot(impactLoc.x-hx,impactLoc.y-hy,impactLoc.z-hz),volley);
 }
 // Resolve gameplay first. Cosmetics reuse its final, obstruction-clipped endpoint.
 const prism = gun.id === 'test_gun:vector';
 const theme = legendaryTrails.get(gun.id);
 const pactTarget = gun.pact && hitEntity?.id;
 let accepted = false;
 try {
  if (gun.id === 'test_gun:malorian_3516' && (hitEntity || blockContact)) {
   if (hitEntity) LegendaryGunSkills.directShot(player, gun, hitEntity, spawnLoc, impactLoc, directShot);
   LegendaryGunSkills.malorianImpact(player, gun, blockContact && !hitEntity ? blockContact.effectOrigin : impactLoc);
  } else if (LegendaryGunSkills.supports(gun)) {
   LegendaryGunSkills.directShot(player, gun, hitEntity, spawnLoc, impactLoc, directShot);
  } else if (hitEntity) {
   if (gun.id === 'test_gun:overwatch' && gun.chargeProgress > 0) {
    const pvp = hitEntity.typeId === 'minecraft:player' || hitEntity.typeId === 'apoc:pvp_bot';
    const bonus = (pvp ? .35 : (gun.chargeMultiplier || 5) - 1) * gun.chargeProgress ** 2;
    gun = {...gun, stats:{...gun.stats, damage:gun.stats.damage * (1 + bonus)}};
   }
   if(gun.gutsHit)accepted=gun.gutsHit(hitEntity,()=>DamageHandler.handleHit(null,player,hitEntity,gun,impactLoc,directShot));
   else accepted = DamageHandler.handleHit(null, player, hitEntity, gun, impactLoc, directShot);
  }
 } finally {
  if (gun.dualAuto && barrelPath.reason !== 'unavailable') spawnMuzzleFlash(dimension, spawnLoc, gun);
  // Scroll has no animated flash locator. Share the clipped tracer origin in both poses.
  if (theme === 'scroll' && barrelPath.reason !== 'unavailable') {
   spawnMuzzleFlash(dimension, spawnLoc, gun);
   try { dimension.spawnParticle('test_gun:scroll_ink_flash', spawnLoc); } catch {}
  }
  if (gun.pact) {
   if (barrelPath.reason !== 'unavailable') gun.pact.trace(dimension,spawnLoc,impactLoc,
    accepted ? pactTarget : null,hitEntity ? null : blockContact);
  } else if (showTrail) {
   // The ADS sight line and the animated flash use different origins. Keep the
   // physical obstruction check above, including walls closer than the model.
   let trailStart=spawnLoc;
   if(gun.id==='test_gun:m4a1_holo' && player.isSneaking && !barrelPath.blocked && !muzzleBlocked){
    const depth=Math.max(0,Math.min(muzzleDepth,impactDepth-.04));
    trailStart={x:hx+dx*depth,y:hy+dy*depth,z:hz+dz*depth};
   }
   drawBulletTracer(dimension,trailStart,impactLoc,gun);
  }
  const effectPos = hitEntity ? impactLoc : (blockContact?.effectOrigin ?? impactLoc);
  if (gun.guided && hitEntity) {
   try { dimension.spawnParticle('test_gun:cyber_ion',effectPos); } catch {}
  }
  if (gun.chargeProgress === 1 && (hitEntity || blockContact)) {
   try { dimension.spawnParticle('test_gun:cyber_frost',effectPos); } catch {}
   try { dimension.spawnParticle('test_gun:cyber_charge_impact', effectPos); } catch {}
  }
  if (theme && (hitEntity || blockContact)) drawLegendaryImpact(dimension, effectPos, theme, !!hitEntity, blockContact);
  if (prism && (hitEntity || blockContact)) {
   drawPrismImpact(dimension, effectPos, SkillManager.isOverdriveActive(player), hitEntity ? 'entity' : 'block');
  }
 }

 if (showTrail && !gun.pact && !prism && !theme && !hitEntity && blockContact && gun.id !== 'test_gun:malorian_3516' && !gun.guided && gun.chargeProgress !== 1) {
  try {
   const { faceNormal } = blockContact;
   const origin = blockContact.effectOrigin ?? impactLoc;
   const vars = new MolangVariableMap();
   vars.setFloat('variable.contact_nx', faceNormal.x);
   vars.setFloat('variable.contact_ny', faceNormal.y);
   vars.setFloat('variable.contact_nz', faceNormal.z);
   dimension.spawnParticle('test_gun:bullet_hit_spark', origin, vars);
   dimension.spawnParticle('test_gun:bullet_hit_smoke', origin, vars);
   if (gun.ammoTypeId === 'test_gun:ammo_50cal' || gun.type === 'sniper' || gun.id === 'test_gun:deagle') {
    dimension.spawnParticle('test_gun:bullet_hit_heavy_flash', origin, vars);
   }
  } catch {}
 }

 // 巴雷特 M82 .50 高爆穿甲弹头被动 (20% 概率触发)
 if (gun.id === 'test_gun:m82' && Math.random() < (gun.explosiveChance || 0.20)) {
  try {
   const blastLoc = impactLoc;
   const flashPos = hitEntity ? impactLoc : (blockContact?.effectOrigin ?? impactLoc);
   dimension.spawnParticle('minecraft:huge_explosion_emitter', flashPos);
   dimension.spawnParticle('minecraft:basic_flame_particle', flashPos);
   dimension.spawnParticle('minecraft:sonic_explosion', flashPos);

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
 if(gun.guts&&!hitEntity&&dir.y<0&&blockContact?.faceNormal?.y===1)return blockContact.surface;
}

export function fireBullet(player, gun) {
 if (!pvpCanAttack(player)) return;
 if (gun.apRoundChance && Math.random() < gun.apRoundChance) {
  gun = { ...gun, fixedArmorPenetration: gun.apRoundPenetration };
 }
 const muzzle = getMuzzle(player, gun);
 const viewDir = player.getViewDirection();
 const maxRange = (gun.stats && gun.stats.maxRange) ? gun.stats.maxRange : 60;

 // Other models emit muzzle flashes from their animated locators.

 if (gun.mode === FireMode.SHOTGUN || gun.type === 'shotgun') {
  const PELLETS = (gun.stats && gun.stats.pelletCount) ? gun.stats.pelletCount : 8;
  const profile = RecoilManager.beginShot(player, gun);
  // Use the floor contact closest to the aim direction. Never splash per pellet.
  const volley=player.hasTag?.('sapi_manor_raider')||player.hasTag?.('pvp:active')?new Map():null;
  let ground,best=-Infinity;
  for (let i = 0; i < PELLETS; i++) {
   const spreadDir = RecoilManager.getShotDirection(player, gun, viewDir, profile, true);
   // Keep every hit and floor contact, but render only alternate Guts pellets.
   const contact=processBulletRay(player, gun, spreadDir, muzzle, maxRange, null, true, !gun.guts || i%2===0, volley);
   if(gun.guts&&viewDir.y<0&&contact){
    const alignment=spreadDir.x*viewDir.x+spreadDir.y*viewDir.y+spreadDir.z*viewDir.z;
    if(alignment>best){ground=contact;best=alignment;}
   }
  }
  if(volley)flushImpacts(player,volley);
  if(ground)Guts.ground(player,gun,DamageHandler,ground);
 } else {
  let finalDir = viewDir;
  if (!SkillManager.isOverdriveActive(player)) {
   if(gun.id==='test_gun:m4a1_holo' && player.isSneaking){
    RecoilManager.beginShot(player,gun); // Preserve burst state when returning to hip fire.
   } else finalDir = RecoilManager.getShotDirection(player, gun, viewDir);
  }

  if (gun.id === 'test_gun:malorian_3516') gun = LegendaryGunSkills.malorianShot(player, gun);
  if (gun.id === 'test_gun:yinglong' && player.isSneaking && !muzzle.blocked) {
   try {
    const locked = LegendaryGunSkills.guidedDirection(player, player.getHeadLocation(), viewDir, Math.min(36, maxRange));
    if (locked) { finalDir = locked; gun = {...gun, guided:true}; }
   } catch {} // A despawn during acquisition still permits the ordinary shot.
  }
  const directShot = EpicGunPassives.beginShot(player, gun);
  try { processBulletRay(player, gun, finalDir, muzzle, maxRange, directShot); }
  finally { EpicGunPassives.endShot(directShot); }
 }
}
