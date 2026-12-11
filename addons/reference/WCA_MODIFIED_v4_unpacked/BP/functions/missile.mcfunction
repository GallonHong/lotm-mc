execute as @e[type=addon:jev_bullet] at @s rotated as @s run tp @s ~ ~ ~ facing @e[c=1,r=64,family=vehicle_immunity]
execute as @e[type=addon:jev_bullet] at @s rotated as @s run tp @s ^ ^ ^1
execute as @e[family=vehicle_immunity] at @s run event entity @e[type=addon:jev_bullet,c=1,r=1] minecraft:explode
execute as @a[hasitem={item=addon:ka52_2a42_fire , location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 2 -3.5 7.5
execute as @a[hasitem={item=addon:ah_kord_fire , location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 0 -3 12
execute as @a[hasitem={item=addon:ka52_vihr_fire , location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 2 -3.5 7.5
execute as @a[hasitem={item=addon:ka52_kord_fire , location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 0 3 -13
execute as @a[hasitem={item=addon:su34_fabm3000_fire , location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 0 5 -20
execute as @a[hasitem={item=addon:f16_kord_fire , location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 0 5 -20
execute as @a[hasitem={item=addon:su34_kord_fire , location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 0 -3 -2
execute as @a[hasitem={item=addon:su_fabm_fire , location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 0 5 -20
execute as @a[hasitem={item=addon:su_kord_fire , location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 0 5 -20
execute as @a[hasitem={item=addon:a10_kord_fire , location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 0 5 -20
execute as @a[hasitem={item=addon:a10_mk82_fire , location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 0 5 -20
execute as @a[hasitem={item=addon:ka_shu_fire , location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 2 -3.5 6
execute as @a[hasitem={item=addon:ka_kord_fire , location=slot.weapon.mainhand}] run camera @s clear
execute as @a[hasitem={item=addon:ka_kord_fire , location=slot.weapon.mainhand}] run title @a title hud.bres clear
execute as @a[hasitem={item=addon:ka_ltc_fire , location=slot.weapon.mainhand}] run title @a title hud.bres clear
execute as @a[hasitem={item=addon:ka_ltc_fire , location=slot.weapon.mainhand}] run camera @s clear
execute as @a[hasitem={item=addon:ka_ukb_fire , location=slot.weapon.mainhand}] run camera @s set minecraft:follow_orbit entity_offset 2 -3.5 6
execute as @a[hasitem={item=addon:a10_aim_fire , location=slot.weapon.mainhand}] run camera @s clear
execute as @a[hasitem={item=addon:a10_ltc10_fire , location=slot.weapon.mainhand}] run camera @s clear
execute as @a[hasitem={item=addon:a10_gau_fire , location=slot.weapon.mainhand}] run camera @s clear
execute as @a[hasitem={item=addon:su_r60_fire , location=slot.weapon.mainhand}] run camera @s clear
execute as @a[hasitem={item=addon:su_ltcs_fire , location=slot.weapon.mainhand}] run camera @s clear
execute as @a[hasitem={item=addon:su_gh_fire , location=slot.weapon.mainhand}] run camera @s clear
playanimation @e[tag=tanker] animation.riding_bmp2d_navodchik
tag @e[tag=!riding] remove mehvod
execute at @e[type=addon:reb] run effect @e[tag=droner,r=40] blindness 2 2
playanimation @e[type=addon:pg7vl] animation.zapal2
playanimation @e[type=addon:ptyr_bullet] animation.zapal2
playanimation @e[type=addon:rhgs] animation.zapal2
playanimation @e[type=addon:rpoa_vistrel] animation.zapal2
playanimation @e[type=addon:m72_missle] animation.zapal2
playanimation @e[type=addon:122mm] animation.zapal2
playanimation @e[type=addon:s8ko] animation.zapal2
playanimation @e[type=addon:s8ko2] animation.zapal2
playanimation @e[type=addon:ltc2] animation.zapal2
playanimation @e[type=addon:ltc] animation.zapal2
playanimation @e[type=addon:jev_bullet] animation.zapal2
