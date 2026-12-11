scoreboard objectives add ka52_vihr dummy
scoreboard players add @e[type=addon:ka52_turret,c=1,r=7] ka52_vihr 1

execute at @e[type=addon:ka52_turret,c=1,r=7,scores={ka52_vihr=12..10000}] run replaceitem entity @p[hasitem={item=addon:ka52_vihr_fire}] slot.weapon.mainhand 0 air