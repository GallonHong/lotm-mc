scoreboard objectives add cv90_kord dummy
scoreboard players add @e[type=addon:cv90_turret,c=1,r=2] cv90_kord 1

execute at @e[type=addon:cv90_turret,c=1,r=2,scores={cv90_kord=650..10000}] run replaceitem entity @p[hasitem={item=addon:cv90_kord_fire}] slot.weapon.mainhand 0 air