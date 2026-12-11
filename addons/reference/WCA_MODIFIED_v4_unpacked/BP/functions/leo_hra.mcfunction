scoreboard objectives add leo_hra dummy
scoreboard players add @e[type=addon:leo_turret,c=1,r=2] leo_hra 1

execute at @e[type=addon:leo_turret,c=1,r=2,scores={leo_hra=5..10000}] run replaceitem entity @p[hasitem={item=addon:leo_hra_fire}] slot.weapon.mainhand 0 air