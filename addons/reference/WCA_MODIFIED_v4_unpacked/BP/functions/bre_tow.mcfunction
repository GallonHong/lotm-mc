scoreboard objectives add bre_tow dummy
scoreboard players add @e[type=addon:bre_turret,c=1,r=2] bre_tow 1

execute at @e[type=addon:bre_turret,c=1,r=2,scores={bre_tow=8..10000}] run replaceitem entity @p[hasitem={item=addon:bre_tow_fire}] slot.weapon.mainhand 0 air