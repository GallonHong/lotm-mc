scoreboard objectives add leo_lom dummy
scoreboard players add @e[type=addon:leo_turret,c=1,r=2] leo_lom 1

execute at @e[type=addon:leo_turret,c=1,r=2,scores={leo_lom=5..10000}] run replaceitem entity @p[hasitem={item=addon:leo_lom_fire}] slot.weapon.mainhand 0 air