import { CONFIG } from "./config.js";
import { ZoneRegistry } from "./zones.js";
import { isPvpExcluded } from "./pvpIsolation.js";
import { isArmorHostile } from "./spawnArmor.js";

const IMMUNE = "apoc:regional_knockback_immune";
const NATIVE = "apoc:regional_knockback_native";
const nativeTypes = new Set([
 "apoc:infected_basic",
 "apoc:infected_broodmother",
 "apoc:infected_charger",
 "apoc:infected_heavy",
 "apoc:infected_hunter",
 "apoc:infected_mutant",
 "apoc:infected_runner",
 "apoc:infected_shrieker",
 "apoc:infected_spitter",
 "apoc:infected_tyrant",
 "apoc:raider_rifleman",
]);

export function applyRegionalKnockback(entity, origin, loaded = false, knownZone = null) {
 try {
  if ((origin?.dimensionId ?? entity.dimension.id) !== CONFIG.overworld ||
      entity.hasTag("daily_dungeon_enemy") || isPvpExcluded(entity) ||
      !isArmorHostile(entity)) return;
  if (loaded) {
   // Saved regional mobs retain their original region even if they have walked away.
   if (!entity.hasTag(IMMUNE) && !entity.hasTag("apoc_zone_severe") &&
       !entity.hasTag("apoc:armor_source:severe")) return;
  } else if ((knownZone || ZoneRegistry.resolve(CONFIG.overworld, origin?.location ?? entity.location)).type !== "severe") {
   return;
  }
  if (!entity.hasTag(IMMUNE)) entity.addTag(IMMUNE);
  if (nativeTypes.has(entity.typeId) && !entity.hasTag(NATIVE)) {
   entity.triggerEvent(IMMUNE);
   entity.addTag(NATIVE);
  }
 } catch {}
}

export function suppressRegionalKnockback(entity) {
 // The fallback serves hostile types owned by other packs without the native component group.
 try {
  if (entity.hasTag(IMMUNE) && !entity.hasTag(NATIVE)) entity.clearVelocity();
 } catch {}
}
