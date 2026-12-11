scoreboard objectives add ms_kord dummy
scoreboard players add @e[type=addon:ms_turret,c=1,r=2] ms_kord 1

execute at @e[type=addon:ms_turret,c=1,r=2,scores={ms_kord=60..10000}] run replaceitem entity @p[hasitem={item=addon:ms_kord_fire}] slot.weapon.mainhand 0 air