scoreboard objectives add leo_fyg dummy
scoreboard players add @e[type=addon:leo_turret,c=1,r=2] leo_fyg 1

execute at @e[type=addon:leo_turret,c=1,r=2,scores={leo_fyg=33..10000}] run replaceitem entity @p[hasitem={item=addon:leo_fyg_fire}] slot.weapon.mainhand 0 air