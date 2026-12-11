scoreboard objectives add leo_mg dummy
scoreboard players add @e[type=addon:leo_turret,c=1,r=2] leo_mg 1

execute at @e[type=addon:leo_turret,c=1,r=2,scores={leo_mg=2000..10000}] run replaceitem entity @p[hasitem={item=addon:leo_mg_fire}] slot.weapon.mainhand 0 air