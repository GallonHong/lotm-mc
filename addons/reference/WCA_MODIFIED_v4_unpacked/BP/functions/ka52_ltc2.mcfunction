scoreboard objectives add ka52_ltc2 dummy
scoreboard players add @e[type=addon:ka52_turret,c=1,r=7] ka52_ltc2 1

execute at @e[type=addon:ka52_turret,c=1,r=7,scores={ka52_ltc2=10..10000}] run replaceitem entity @p[hasitem={item=addon:ka52_ltc2_fire}] slot.weapon.mainhand 0 air