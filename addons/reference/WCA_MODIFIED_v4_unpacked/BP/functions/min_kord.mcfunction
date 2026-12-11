scoreboard objectives add min_kord dummy
scoreboard players add @e[type=addon:min_turret,c=1,r=2] min_kord 1

execute at @e[type=addon:min_turret,c=1,r=2,scores={min_kord=10..10000}] run replaceitem entity @p[hasitem={item=addon:min_kord_fire}] slot.weapon.mainhand 0 air