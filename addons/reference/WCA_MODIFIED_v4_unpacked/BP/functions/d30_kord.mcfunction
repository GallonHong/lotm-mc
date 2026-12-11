scoreboard objectives add d30_kord dummy
scoreboard players add @e[type=addon:d30_turret,c=1,r=2] d30_kord 1

execute at @e[type=addon:d30_turret,c=1,r=2,scores={d30_kord=60..10000}] run replaceitem entity @p[hasitem={item=addon:d30_kord_fire}] slot.weapon.mainhand 0 air