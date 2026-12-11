scoreboard objectives add t72b3_kord dummy
scoreboard players add @e[type=addon:t72b3_turret,c=1,r=2] t72b3_kord 1

execute at @e[type=addon:t72b3_turret,c=1,r=2,scores={t72b3_kord=300..10000}] run replaceitem entity @p[hasitem={item=addon:t72b3_kord_fire}] slot.weapon.mainhand 0 air