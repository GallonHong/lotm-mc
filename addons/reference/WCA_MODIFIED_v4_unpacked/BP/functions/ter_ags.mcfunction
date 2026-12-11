scoreboard objectives add ter_ags dummy
scoreboard players add @e[type=addon:ter_turret,c=1,r=2] ter_ags 1

execute at @e[type=addon:ter_turret,c=1,r=2,scores={ter_ags=75..10000}] run replaceitem entity @p[hasitem={item=addon:ter_ags_fire}] slot.weapon.mainhand 0 air