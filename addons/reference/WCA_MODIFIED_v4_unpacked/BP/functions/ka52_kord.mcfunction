scoreboard objectives add ka52_kord dummy
scoreboard players add @e[type=addon:ka52_turret,c=1,r=7] ka52_kord 1

execute at @e[type=addon:ka52_turret,c=1,r=7,scores={ka52_kord=20..10000}] run replaceitem entity @p[hasitem={item=addon:ka52_kord_fire}] slot.weapon.mainhand 0 air