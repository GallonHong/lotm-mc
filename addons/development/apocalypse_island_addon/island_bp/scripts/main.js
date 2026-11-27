import { world, system, EquipmentSlot } from "@minecraft/server";

function isValid(entity) {
 try { return !!entity && (typeof entity.isValid === "function" ? entity.isValid() : entity.isValid !== false); }
 catch { return false; }
}

// Epic Diving Suit passives: worldwide water breathing, underwater night vision & full-set swim speed
system.runInterval(() => {
 for (const player of world.getAllPlayers()) {
  if (!isValid(player)) continue;
  try {
   const eq = player.getComponent("minecraft:equippable");
   const h = eq?.getEquipment(EquipmentSlot.Head)?.typeId === "apoc_island:diving_helmet";
   const c = eq?.getEquipment(EquipmentSlot.Chest)?.typeId === "apoc_island:diving_chestplate";
   const l = eq?.getEquipment(EquipmentSlot.Legs)?.typeId === "apoc_island:diving_leggings";
   const b = eq?.getEquipment(EquipmentSlot.Feet)?.typeId === "apoc_island:diving_boots";
   if (h) {
    player.addEffect("water_breathing", 120, { amplifier: 0, showParticles: false });
    if (player.isInWater) player.addEffect("night_vision", 240, { amplifier: 0, showParticles: false });
   }
   if (h && c && l && b && player.isInWater) {
    player.addEffect("speed", 60, { amplifier: 0, showParticles: false });
   }
  } catch {}
 }
}, 40);

console.warn("[DivingArmor] v0.1.0 initialized.");
