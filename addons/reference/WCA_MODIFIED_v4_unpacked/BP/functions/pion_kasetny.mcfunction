scoreboard objectives add pion_kord dummy
scoreboard players add @e[type=addon:dot_turret,c=1,r=2] pion_kord 1

execute at @e[type=addon:dot_turret,c=1,r=2,scores={pion_kord=60..10000}] run replaceitem entity @p[hasitem={item=addon:pion_kord_fire}] slot.weapon.mainhand 0 air