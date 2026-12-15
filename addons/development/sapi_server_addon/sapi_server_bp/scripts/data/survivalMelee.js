// Shared attack timings in ticks.
export const SURVIVAL_MELEE = Object.freeze({
  'test_gun:tactical_shovel': {"name":"暴徒·碎骨棍","tier":0,"sound":"random.anvil_land","range":3,"halfAngle":42,"maxTargets":2,"damage":[9,11,14],"windup":4,"recovery":8,"penetration":0.1,"knockback":{"x":0.45,"y":0.06},"durability":800,"block":25,"heavy":{"damage":20,"windup":8,"recovery":10,"range":3.3,"halfAngle":70,"maxTargets":3,"penetration":0.2,"cooldown":100,"slow":24,"bleed":false}},
  'test_gun:salvage_cleaver': {"name":"锯齿·拾荒砍刀","tier":1,"sound":"test_gun.melee_slash","range":3.2,"halfAngle":60,"maxTargets":3,"damage":[11,12,16],"windup":4,"recovery":7,"penetration":0.2,"knockback":{"x":0.35,"y":0.06},"durability":1100,"block":30,"heavy":{"damage":24,"windup":13,"recovery":14,"range":3.5,"halfAngle":85,"maxTargets":4,"penetration":0.3,"cooldown":120,"slow":0,"bleed":true}},
  'test_gun:combat_knife': {"name":"猎犬·双持短刃","tier":2,"sound":"test_gun.melee_slash","range":2.6,"halfAngle":36,"maxTargets":1,"damage":[8,9,10,15],"windup":2,"recovery":4,"penetration":0.25,"knockback":{"x":0.12,"y":0.06},"durability":1300,"block":12,"heavy":{"damage":26,"windup":6,"recovery":8,"range":3,"halfAngle":55,"maxTargets":2,"penetration":0.35,"cooldown":140,"slow":0,"bleed":false}},
  'test_gun:kukri_machete': {"name":"尼泊尔·库克锐弯刀","tier":2,"sound":"test_gun.melee_slash","range":3.2,"halfAngle":55,"maxTargets":3,"damage":[13,15,19],"windup":3,"recovery":7,"penetration":0.25,"knockback":{"x":0.3,"y":0.06},"durability":1400,"block":28,"heavy":{"damage":30,"windup":8,"recovery":12,"range":4,"halfAngle":180,"maxTargets":5,"penetration":0.35,"cooldown":200,"slow":0,"bleed":true}},
  'test_gun:pulse_spear': {"name":"流电·战术长矛","tier":2,"sound":"test_gun.katana_slash","range":4.5,"halfAngle":16,"maxTargets":1,"damage":[12,14,18],"windup":3,"recovery":8,"penetration":0.35,"knockback":{"x":0.3,"y":0.06},"durability":1350,"block":20,"heavy":{"damage":32,"windup":11,"recovery":14,"range":4.8,"halfAngle":22,"maxTargets":2,"penetration":0.45,"cooldown":160,"slow":45,"bleed":false}},
  'test_gun:tactical_axe': {"name":"堡垒·战术盾斧","tier":3,"sound":"test_gun.melee_slash","range":3,"halfAngle":48,"maxTargets":2,"damage":[16,18,20,26],"windup":5,"recovery":8,"penetration":0.4,"knockback":{"x":0.45,"y":0.06},"durability":1800,"block":75,"heavy":{"damage":38,"windup":5,"recovery":10,"range":3.4,"halfAngle":60,"maxTargets":3,"penetration":0.5,"cooldown":200,"slow":25,"bleed":false}},
  'test_gun:katana': {"name":"冷钢·黑刃武士刀","tier":3,"sound":"test_gun.katana_slash","range":3.4,"halfAngle":55,"maxTargets":2,"damage":[16,19,25],"windup":3,"recovery":6,"penetration":0.35,"knockback":{"x":0.25,"y":0.06},"durability":1600,"block":35,"heavy":{"damage":45,"windup":7,"recovery":9,"range":4.5,"halfAngle":90,"maxTargets":4,"penetration":0.5,"cooldown":240,"slow":0,"bleed":false}},
  'test_gun:breach_hammer': {"name":"破城·液压重锤","tier":3,"sound":"random.anvil_land","range":2.8,"halfAngle":42,"maxTargets":2,"damage":[26,36],"windup":8,"recovery":12,"penetration":0.6,"knockback":{"x":0.75,"y":0.06},"durability":2100,"block":180,"heavy":{"damage":58,"windup":17,"recovery":21,"range":3.2,"halfAngle":68,"maxTargets":4,"penetration":0.65,"cooldown":200,"slow":35,"bleed":false}},
  'test_gun:chainsaw': {"name":"屠夫·动力链锯","tier":4,"sound":"test_gun.saw_loop","range":2.8,"halfAngle":30,"maxTargets":2,"damage":[22],"windup":1,"recovery":3,"penetration":0.45,"knockback":{"x":0.06,"y":0.06},"durability":2800,"block":42,"heavy":{"damage":32,"windup":1,"recovery":3,"range":2.8,"halfAngle":30,"maxTargets":2,"penetration":0.45,"cooldown":600,"slow":0,"bleed":false}}
});

export function meleeDamageProfile(typeId, spec, damage, penetration = spec.penetration, dot = false) {
  return {
    id: typeId, category: 'melee', disableHeadshot: true, disableCritical: dot, damageOverTime: dot,
    fixedArmorPenetration: penetration,
    stats: { damage, damageDropOff: 0, headshotMultiplier: 1, armorPenetration: penetration,
      maxRange: spec.range, knockback: dot ? undefined : spec.knockback }
  };
}
