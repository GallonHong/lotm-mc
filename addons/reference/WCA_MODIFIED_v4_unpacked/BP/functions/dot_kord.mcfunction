scoreboard objectives add dot_kord dummy
scoreboard players add @e[type=addon:pion_turret,c=1,r=5] dot_kord 1

execute at @e[type=addon:pion_turret,c=1,r=5,scores={dot_kord=5..10000}] run replaceitem entity @p[hasitem={item=addon:dot_kord_fire}] slot.weapon.mainhand 0 air