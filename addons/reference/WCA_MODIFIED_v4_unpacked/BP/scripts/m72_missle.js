import { system, world } from "@minecraft/server";

system.runInterval(() => {
  const dim = world.getDimension("overworld");

  const cmds = [
    "gamerule sendcommandfeedback false",

    /* ===================== ПУЛИ ===================== */

    // jev bullet
    "execute as @e[type=addon:jev_bullet] at @s rotated as @s run tp @s ~ ~ ~ facing @e[c=1,r=64,family=vehicle_immunity]",
    "execute as @e[type=addon:jev_bullet] at @s rotated as @s run tp @s ^ ^ ^1",
    "execute as @e[family=vehicle_immunity] at @s run event entity @e[type=addon:jev_bullet,c=1,r=1] minecraft:explode",

    // ugla bullet
    "execute as @e[type=addon:ugla_bullet] at @s rotated as @s run tp @s ~ ~ ~ facing @e[c=1,r=64,family=air]",
    "execute as @e[type=addon:ugla_bullet] at @s rotated as @s run tp @s ^ ^ ^2",
    "execute as @e[family=air] at @s run event entity @e[type=addon:ugla_bullet,c=1,r=1] minecraft:explode",

    // aim bullet
    "execute as @e[type=addon:aim_bullet] at @s rotated as @s run tp @s ~ ~ ~ facing @e[c=1,r=64,type=!addon:ah_turret,type=!addon:a10,type=!addon:f16]",
    "execute as @e[type=addon:aim_bullet] at @s rotated as @s run tp @s ^ ^ ^4",

    // r60 bullet
    "execute as @e[type=addon:r60_bullet] at @s rotated as @s run tp @s ~ ~ ~ facing @e[c=1,r=64,family=air,type=!addon:su25,type=!addon:su34]",
    "execute as @e[type=addon:r60_bullet] at @s rotated as @s run tp @s ^ ^ ^4",

    // vihr bullet
    "execute as @e[type=addon:vihr_bullet] at @s rotated as @s run tp @s ~ ~ ~ facing @e[c=1,r=64,family=vehicle_immunity,type=!addon:ka52_turret]",
    "execute as @e[type=addon:vihr_bullet] at @s rotated as @s run tp @s ^ ^ ^2",

    // stre bullet
    "execute as @e[type=addon:stre_bullet] at @s run tp @s ^ ^ ^1",
    "execute as @e[type=addon:stre_bullet] at @s run tp @s ~ ~ ~ facing @e[c=1,r=80,family=air]",

    // ptyr bullet
    "execute as @e[type=addon:cum] at @s run tp @s ^ ^ ^1",

    /* ===================== ПРОЧЕЕ ===================== */

    "playanimation @e[tag=tanker] animation.riding_bmp2d_navodchik",
    "tag @e[tag=!riding] remove mehvod",
    "execute at @e[type=addon:reb] run effect @e[tag=droner,r=40] blindness 2 2",

    // nearby device sounds
    "execute as @e[type=addon:tm72] at @s as @a[r=1,hasitem={item=addon:imp2,location=slot.weapon.mainhand}] run playsound addon.imp @s",
    "execute as @e[type=addon:tm57] at @s as @a[r=1,hasitem={item=addon:imp2,location=slot.weapon.mainhand}] run playsound addon.imp @s",
    "execute as @e[type=addon:claymore] at @s as @a[r=1,hasitem={item=addon:imp2,location=slot.weapon.mainhand}] run playsound addon.imp @s",
    "execute as @e[type=addon:pmn2] at @s as @a[r=1,hasitem={item=addon:imp2,location=slot.weapon.mainhand}] run playsound addon.imp @s",
    "execute as @e[type=addon:lepestok] at @s as @a[r=1,hasitem={item=addon:lepestok,location=slot.weapon.mainhand}] run playsound addon.imp @s",

    // fill dirt around vehicles
    "execute at @e[type=addon:bmp2] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:bmp2] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:bmp2m] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:bmp2m] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:bre] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:bre] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:t90a] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:t90a] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:leo] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:leo] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:btr4e] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:btr4e] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:bmp3k] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:bmp3k] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:bmp1] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:bmp1] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:bm] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:bm] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:mt] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:mt] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:t90m] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:t90m] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:stre] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:stre] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:abr] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:abr] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:cv90] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:cv90] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:ter] run fill ^-1 ^-1 ^0 ^-1 ^0 ^0 dirt replace grass",
    "execute at @e[type=addon:ter] run fill ^2 ^-1 ^0 ^2 ^0 ^0 dirt replace grass",

    // ignitions / animations
    "playanimation @e[type=addon:pg7vl] animation.zapal2",
    "playanimation @e[type=addon:ptyr_bullet] animation.zapal2",
    "playanimation @e[type=addon:rhgs] animation.zapal2",
    "playanimation @e[type=addon:rpoa_vistrel] animation.zapal2",
    "playanimation @e[type=addon:m72_missle] animation.zapal2",
    "playanimation @e[type=addon:122mm] animation.zapal2",
    "playanimation @e[type=addon:s8ko] animation.zapal2",
    "playanimation @e[type=addon:s8ko2] animation.zapal2",
    "playanimation @e[type=addon:ltc2] animation.zapal2",
    "playanimation @e[type=addon:ltc] animation.zapal2",
    "playanimation @e[type=addon:jev_bullet] animation.zapal2",
    "playanimation @e[type=addon:ugla_bullet] animation.zapal2",
    "playanimation @e[type=addon:vihr_bullet] animation.zapal2",
    "playanimation @e[type=addon:r60_bullet] animation.zapal2",
    "playanimation @e[type=addon:aim_bullet] animation.zapal2",
    "playanimation @e[type=addon:stre_bullet] animation.zapal2",
    "playanimation @e[type=addon:s130] animation.zapal2",
    "playanimation @e[type=addon:s1302] animation.zapal2",
    "playanimation @e[type=addon:narnato2] animation.zapal2",
    "playanimation @e[type=addon:narnato] animation.zapal2",

    // camera
    "execute as @a[hasitem={item=addon:ka52_2a42_fire,location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 2 -3.5 6",
    "execute as @a[hasitem={item=addon:ah_kord_fire,location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 0 -3 12"
  ];

  for (const c of cmds) {
    dim.runCommandAsync(c);
  }
}, 1);
