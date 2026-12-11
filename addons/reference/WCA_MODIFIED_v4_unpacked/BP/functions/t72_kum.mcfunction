scoreboard objectives add t72_kum dummy
scoreboard players add @e[type=addon:t72_turret,c=1,r=2] t72_kum 1

execute at @e[type=addon:t72_turret,c=1,r=2,scores={t72_kum=5..10000}] run replaceitem entity @p[hasitem={item=addon:t72_kum_fire}] slot.weapon.mainhand 0 air