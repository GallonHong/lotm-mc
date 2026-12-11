scoreboard objectives add t90a_kord_a dummy
scoreboard players add @e[type=addon:t90a_turret,c=1,r=2] t90a_kord_a 1

execute at @e[type=addon:t90a_turret,c=1,r=2,scores={t90a_kord_a=300..10000}] run replaceitem entity @p[hasitem={item=addon:t90a_kord_a_fire}] slot.weapon.mainhand 0 air