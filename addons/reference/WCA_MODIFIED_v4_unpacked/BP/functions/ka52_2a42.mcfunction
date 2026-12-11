scoreboard objectives add ka52_2a42 dummy
scoreboard players add @e[type=addon:ka52_turret,c=1,r=7] ka52_2a42 1

execute at @e[type=addon:ka52_turret,c=1,r=7,scores={ka52_2a42=460..10000}] run replaceitem entity @p[hasitem={item=addon:ka52_2a42_fire}] slot.weapon.mainhand 0 air