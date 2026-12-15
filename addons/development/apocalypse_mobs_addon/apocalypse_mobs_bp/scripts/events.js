import { isPvpPlayer, isPvpArea, isPvpExcluded } from "./pvpIsolation.js";
import { isWeeklyExcluded } from "./weeklyIsolation.js";
import { world, system } from "@minecraft/server";
import { CONFIG } from "./config.js";
import { ZoneRegistry } from "./zones.js";
import { SpawnDirector } from "./spawnDirector.js";
import { LootManager } from "./loot.js";
import { tickPlayers } from "./actorIndex.js";

export class WorldEventDirector {
 static active = null;
 static lastEventTick = -CONFIG.eventCooldownTicks;

 static trigger(player, forced = false) {
  if (!player || player.hasTag("daily_in_dungeon") || isPvpExcluded(player) || isWeeklyExcluded(player)) return false;
  if (this.active || !player || ZoneRegistry.isSafe(player.dimension.id, player.location)) return false;
  if (!forced && system.currentTick - this.lastEventTick < CONFIG.eventCooldownTicks) return false;
  const eventId = `ambush_${Date.now().toString(36)}`;
  const tag = `apoc_event_${eventId}`;
  const ids = [];
  const wave = ["basic", "basic", "runner", "runner", "spitter", Math.random() < 0.4 ? "mutant" : "basic"];
  for (let index = 0; index < wave.length; index++) {
   const entity = SpawnDirector.spawnNearPlayer(player, wave[index], [tag], 10, 18);
   if (entity) ids.push(entity.id);
  }
  if (ids.length === 0) return false;
  this.active = {
   id: eventId,
   tag,
   entityIds: new Set(ids),
   dimension: player.dimension.id,
   center: { ...player.location },
   startedAt: system.currentTick,
   participants: new Set([player.id])
  };
  this.lastEventTick = system.currentTick;
  this.timer = system.runInterval(() => {
   try { this.tick(); } catch (error) { console.warn(`[Apocalypse][Event] tick error: ${error}`); }
   finally {
    if (!this.active) { system.clearRun(this.timer); this.timer = undefined; }
   }
  }, 40);
  for (const nearby of player.dimension.getPlayers({ location: player.location, maxDistance: 80 })) {
   if (nearby.hasTag("daily_in_dungeon") || isPvpExcluded(nearby) || isWeeklyExcluded(nearby)) continue;
   nearby.sendMessage("§4[动态事件] 废弃补给点惊动了感染者！清理伏击可获得奖励。");
   try { nearby.onScreenDisplay.setTitle("§4感染者伏击", { subtitle: "§e清理区域内的敌人", fadeInDuration: 5, stayDuration: 45, fadeOutDuration: 10 }); } catch {}
  }
  return true;
 }

 static recordDeath(id) {
  // Chunk unload or a cleanup command cannot substitute for a confirmed kill.
  this.active?.entityIds.delete(id);
 }

 static tick() {
  const event = this.active;
  if (!event) return;
  const completed = !event.entityIds.size;
  const finished = completed || system.currentTick - event.startedAt >= 3600;
  if (finished) this.active = null;
  for (const player of tickPlayers()) {
   try {
    if (player.dimension.id === event.dimension && !player.hasTag("daily_in_dungeon") &&
        !isPvpExcluded(player) && !isWeeklyExcluded(player)) {
     const p = player.location, c = event.center;
     if ((p.x-c.x)**2 + (p.y-c.y)**2 + (p.z-c.z)**2 <= 64**2) event.participants.add(player.id);
    }
    if (!finished || !event.participants.has(player.id)) continue;
    if (completed) {
     LootManager.rewardCurrency(player, 100);
     player.sendMessage("§a[动态事件] 感染者伏击已清理。");
    } else player.sendMessage("§7[动态事件] 伏击超时，感染者已经散去。");
   } catch (error) { console.warn(`[Apocalypse][Event] participant: ${error}`); }
  }
 }

 static maybeTrigger() {
  try {
   const heartbeat = Number(world.getDynamicProperty(CONFIG.dailyEventsHeartbeatKey) || 0);
   if (heartbeat > 0 && Date.now() - heartbeat < 30000) return;
  } catch {}
  if (this.active || Math.random() > CONFIG.eventChance) return;
  const candidates = tickPlayers().filter(player => !player.hasTag("daily_in_dungeon") && !isPvpExcluded(player) && !isWeeklyExcluded(player) && player.dimension.id === CONFIG.overworld && !ZoneRegistry.isSafe(player.dimension.id, player.location));
  if (candidates.length) this.trigger(candidates[Math.floor(Math.random() * candidates.length)]);
 }
}
