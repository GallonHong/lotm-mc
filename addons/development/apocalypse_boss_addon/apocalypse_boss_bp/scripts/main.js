import { isCombatExcluded } from "./downedTarget.js";
import "./bossArmor.js";
import "./raidBosses.js";
import { isPvpPlayer, isPvpArea } from "./pvpIsolation.js";
import { world, system } from '@minecraft/server';

/**
 * Apocalypse Boss AI & Combat Skills Engine
 */
class BossSkillEngine {
 static bossCooldowns = new Map(); // entityId -> { lastSkillTick, phase }

 static tick() {
  const currentTick = system.currentTick;
  
  // 寻找大世界中的活跃 Boss
  for (const player of world.getAllPlayers()) {
   if (isCombatExcluded(player)) continue;
   if (!player || !player.isValid()) continue;
   const dim = player.dimension;
   
   const bosses = dim.getEntities({
    families: ['apoc_boss'],
    location: player.location,
    maxDistance: 48
   });

   for (const boss of bosses) {
    if (!boss || !boss.isValid()) continue;
    
    const bId = boss.id;
    const bType = boss.typeId;
    const info = this.bossCooldowns.get(bId) || { lastSkillTick: 0, skillIndex: 0 };
    
    // 每 6 秒 (120 ticks) 判定释放一次战斗技能
    if (currentTick - info.lastSkillTick < 120) continue;
    
    // 获取附近目标
    const targets = dim.getEntities({
     location: boss.location,
     maxDistance: 24,
     families: ['player']
    }).filter(player => !isCombatExcluded(player));
    
    if (targets.length === 0) continue;
    const target = targets[0]; // 锁定最近玩家
    
    info.lastSkillTick = currentTick;
    this.bossCooldowns.set(bId, info);

    this.executeBossSkill(boss, bType, target, dim);
   }
  }
 }

 static executeBossSkill(boss, typeId, target, dim) {
  if (isCombatExcluded(target) || isPvpArea(boss.dimension.id, boss.location)) return;
  const bLoc = boss.location;
  const tLoc = target.location;
  const dx = tLoc.x - bLoc.x;
  const dz = tLoc.z - bLoc.z;
  const dist = Math.hypot(dx, dz);

  // 1. 暴食者 (原 Mutant Drowned) -> 深渊吞噬拉拽
  if (typeId === 'apoc_boss:mutant_drowned') {
   try {
    dim.playSound('mob.drowned.say', bLoc, { volume: 2.0, pitch: 0.6 });
    dim.spawnParticle('minecraft:water_splash_particle', { x: bLoc.x, y: bLoc.y + 1, z: bLoc.z });

    for (const p of dim.getEntities({ location: bLoc, maxDistance: 16, families: ['player'] })) {
     if (isCombatExcluded(p)) continue;
     const pLoc = p.location;
     const pullX = (bLoc.x - pLoc.x) * 0.15;
     const pullZ = (bLoc.z - pLoc.z) * 0.15;
     p.applyImpulse({ x: pullX, y: 0.2, z: pullZ });
     p.onScreenDisplay?.setActionBar?.('§b暴食者 发动了【深渊吞噬】强行拉拽!§r');
    }

    system.runTimeout(() => {
     if (!boss.isValid() || isCombatExcluded(target)) return;
     dim.playSound('item.trident.thunder', bLoc, { volume: 2.5, pitch: 0.9 });
     dim.spawnParticle('minecraft:critical_hit_emitter', { x: bLoc.x, y: bLoc.y + 1.5, z: bLoc.z });

     for (const p of dim.getEntities({ location: bLoc, maxDistance: 10, families: ['player'] })) {
     if (isCombatExcluded(p)) continue;
      p.applyDamage(8, { cause: 'magic', damagingEntity: boss });
      p.applyKnockback((tLoc.x - bLoc.x) * 0.3, (tLoc.z - bLoc.z) * 0.3, 1.2, 0.4);
     }
    }, 20);
   } catch (e) {}
  }

  // 2. 血肉缝合体 (原 Mutant Zombie) -> 大地裂地重震
  else if (typeId === 'apoc_boss:mutant_zombie') {
   try {
    dim.playSound('mob.zombie.say', bLoc, { volume: 2.5, pitch: 0.5 });
    dim.playSound('random.anvil_land', bLoc, { volume: 2.0, pitch: 0.7 });
    dim.spawnParticle('minecraft:huge_explosion_emitter', bLoc);

    for (const p of dim.getEntities({ location: bLoc, maxDistance: 12, families: ['player'] })) {
     if (isCombatExcluded(p)) continue;
     p.applyDamage(10, { cause: 'entityAttack', damagingEntity: boss });
     p.applyKnockback(0, 0, 0.2, 1.1);
     p.addEffect('slowness', 60, { amplifier: 2, showParticles: true });
     p.onScreenDisplay?.setActionBar?.('§c血肉缝合体 发动【裂地重震】! 行动力受损!§r');
    }
   } catch (e) {}
  }

  // 3. 僵尸博士 (原 Mutant Skeleton) -> 生化弹幕压制
  else if (typeId === 'apoc_boss:mutant_skeleton') {
   try {
    dim.playSound('mob.skeleton.say', bLoc, { volume: 2.0, pitch: 0.7 });
    dim.playSound('random.bow', bLoc, { volume: 1.8, pitch: 0.8 });

    for (let i = -2; i <= 2; i++) {
     const angle = Math.atan2(dz, dx) + (i * 0.2);
     const spdX = Math.cos(angle) * 1.5;
     const spdZ = Math.sin(angle) * 1.5;

     const arrow = dim.spawnEntity('minecraft:arrow', { x: bLoc.x, y: bLoc.y + 2.0, z: bLoc.z });
     const proj = arrow.getComponent('minecraft:projectile');
     if (proj) {
      proj.owner = boss;
      proj.shoot({ x: spdX, y: 0.1, z: spdZ });
     }
    }
    target.onScreenDisplay?.setActionBar?.('§7僵尸博士 发动了【生化针剂齐射】!§r');
   } catch (e) {}
  }

  // 4. 爆破拆迁者 (原 Mutant Lobber) -> 爆破冲击波
  else if (typeId === 'apoc_boss:mutant_lobber') {
   try {
    dim.playSound('random.bow', bLoc, { volume: 1.5, pitch: 0.6 });
    dim.playSound('random.fizz', tLoc, { volume: 2.0, pitch: 0.8 });

    dim.spawnParticle('minecraft:dragon_breath_fire', tLoc);
    for (const p of dim.getEntities({ location: tLoc, maxDistance: 5, families: ['player'] })) {
     if (isCombatExcluded(p)) continue;
     p.addEffect('poison', 100, { amplifier: 1, showParticles: true });
     p.addEffect('weakness', 100, { amplifier: 1, showParticles: true });
     p.applyDamage(6, { cause: 'magic', damagingEntity: boss });
     p.onScreenDisplay?.setActionBar?.('§2受到 爆破拆迁者 爆破震荡波冲击!§r');
    }
   } catch (e) {}
  }

  // 5. 死亡天使 (原 Mutant Enderman) -> 瞬步追猎背刺
  else if (typeId === 'apoc_boss:mutant_enderman') {
   try {
    dim.playSound('mob.endermen.portal', bLoc, { volume: 2.0, pitch: 0.8 });
    dim.spawnParticle('minecraft:portal_reverse_particle', bLoc);

    const behindPos = {
     x: tLoc.x - (dx / Math.max(0.1, dist)) * 2.0,
     y: tLoc.y,
     z: tLoc.z - (dz / Math.max(0.1, dist)) * 2.0
    };
    boss.teleport(behindPos);

    dim.playSound('mob.endermen.hit', behindPos, { volume: 2.0, pitch: 1.0 });
    dim.spawnParticle('minecraft:camera_shoot_explosion', behindPos);

    target.applyDamage(12, { cause: 'entityAttack', damagingEntity: boss });
    target.applyKnockback(dx * 0.2, dz * 0.2, 0.8, 0.3);
    target.onScreenDisplay?.setActionBar?.('§5死亡天使 发动了【高速追猎突袭】!§r');
   } catch (e) {}
  }

  // 6. 死亡天使女王 (原 Mutant Iron Golem) -> 震地咆哮突刺
  else if (typeId === 'apoc_boss:mutant_iron_golem') {
   try {
    dim.playSound('mob.irongolem.hit', bLoc, { volume: 2.5, pitch: 0.6 });
    dim.playSound('random.anvil_land', bLoc, { volume: 2.5, pitch: 0.5 });
    dim.spawnParticle('minecraft:huge_explosion_emitter', bLoc);

    for (const p of dim.getEntities({ location: bLoc, maxDistance: 10, families: ['player'] })) {
     if (isCombatExcluded(p)) continue;
     p.applyDamage(14, { cause: 'contact', damagingEntity: boss });
     p.applyKnockback(0, 0, 0, 1.3);
     p.onScreenDisplay?.setActionBar?.('§6死亡天使女王 发动【女王震地裂击】!§r');
    }
   } catch (e) {}
  }

  // 7. 警笛头 (Siren Head) -> 防空警报音爆冲击 + 精神震慑耳鸣 (已移除失明与黑暗)
  else if (typeId === 'apoc_boss:siren_head') {
   try {
    dim.playSound('sirenhead.siren', bLoc, { volume: 4.0, pitch: 1.0 });
    dim.playSound('sirenhead.screech', bLoc, { volume: 3.5, pitch: 0.9 });
    dim.spawnParticle('minecraft:sonic_explosion', { x: bLoc.x, y: bLoc.y + 7.5, z: bLoc.z });

    for (const p of dim.getEntities({ location: bLoc, maxDistance: 32, families: ['player'] })) {
     if (isCombatExcluded(p)) continue;
     p.addEffect('slowness', 80, { amplifier: 1, showParticles: true });
     p.applyDamage(8, { cause: 'sonicBoom', damagingEntity: boss });
     try { p.runCommandAsync('camerashake add @s 0.25 0.40 rotational'); } catch {}
     p.onScreenDisplay?.setActionBar?.('§4警笛头 释放了【致命防空音爆】! 受到强力音波震慑!§r');
    }
   } catch (e) {}
  }
 }
}

// 每 10 刻运行一次 Boss AI 技能轮询
system.runInterval(() => {
 try {
  BossSkillEngine.tick();
 } catch (e) {}
}, 10);

if (world.afterEvents?.entitySpawn?.subscribe) world.afterEvents.entitySpawn.subscribe(({ entity }) => {
 try { if (entity.typeId.startsWith("apoc_boss:") && isPvpArea(entity.dimension.id, entity.location)) entity.remove(); } catch {}
});
