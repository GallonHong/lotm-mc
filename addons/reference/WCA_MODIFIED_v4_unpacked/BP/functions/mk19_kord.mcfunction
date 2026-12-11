scoreboard objectives add mk19_kord dummy
scoreboard players add @e[type=addon:mk19_turret,c=1,r=2] mk19_kord 1

execute at @e[type=addon:mk19_turret,c=1,r=2,scores={mk19_kord=75..10000}] run replaceitem entity @p[hasitem={item=addon:mk19_kord_fire}] slot.weapon.mainhand 0 air