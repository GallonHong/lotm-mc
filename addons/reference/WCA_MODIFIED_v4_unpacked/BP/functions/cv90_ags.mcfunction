scoreboard objectives add cv90_ags dummy
scoreboard players add @e[type=addon:cv90_turret,c=1,r=2] cv90_ags 1

execute at @e[type=addon:cv90_turret,c=1,r=2,scores={cv90_ags=75..10000}] run replaceitem entity @p[hasitem={item=addon:cv90_ags_fire}] slot.weapon.mainhand 0 air