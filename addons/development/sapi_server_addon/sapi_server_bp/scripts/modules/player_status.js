import { EquipmentSlot } from "@minecraft/server";
import { profiles, readLoadout } from "./status_rules.generated.js";

const percent = x => Number((x * 100).toFixed(2)) + "%";
const plus = x => "+" + percent(x);
const row = (name, value) => "§f" + name + "  §e" + value;

// Called only for an explicit status request. Read five slots, not the whole inventory.
export function statusSnapshot(player, preferredId) {
 const gear = player.getComponent("minecraft:equippable");
 const worn = new Map();
 for (const slot of [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet, EquipmentSlot.Offhand]) {
  worn.set(slot, gear?.getEquipment(slot));
 }
 const held = gear?.getEquipment(EquipmentSlot.Mainhand)?.typeId;
 const inventory = player.getComponent("minecraft:inventory")?.container;
 const ids = new Set();
 if (profiles[held]) ids.add(held);
 for (let i=0; i<Math.min(9, inventory?.size || 0); i++) {
  const id = inventory.getItem(i)?.typeId;
  if (profiles[id]) ids.add(id);
 }
 const choices = [...ids];
 const index = Math.max(0, choices.indexOf(preferredId));
 const gun = profiles[choices[index]] || {id:"",name:"通用面板"};
 const stats = readLoadout(player,{getEquipment:slot=>worn.get(slot)},gun,EquipmentSlot);
 const hp = player.getComponent("minecraft:health");
 const {gene, droneBuff} = stats;
 const rows = [
  row("生命",hp ? Math.ceil(hp.currentValue)+" / "+Math.round(hp.effectiveMax) : "—"),
  row("护甲值",gear ? stats.armor : "—"),
  row("潜能免伤",percent(Math.min(.5,gene.damageReduction))),
  row("潜能生命","+"+gene.maxHp),
  row("脱战回复",stats.regen+"% / 秒"),
  row("无人机增伤",plus(droneBuff.damage)),
  row("暴击总加成",plus(stats.bonus)),
  row("最终暴击率",gun.disableCritical?"禁用":percent(stats.rate)),
  row("暴击倍率",gun.disableCritical?"—":Number(stats.critMultiplier.toFixed(2))+" 倍"),
  row("装备暴击",plus(stats.equipmentCrit)),
  row("潜能暴击",plus(gene.critRate)),
  row("无人机暴击",plus(droneBuff.critRate))
 ];
 return {rows, name:gun.name, id:gun.id, next:choices.length>1?choices[(index+1)%choices.length]:null};
}
