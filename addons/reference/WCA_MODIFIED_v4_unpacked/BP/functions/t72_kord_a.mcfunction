scoreboard objectives add t72_kord_a dummy
scoreboard players add @e[type=addon:t72_turret,c=1,r=2] t72_kord_a 1

execute at @e[type=addon:t72_turret,c=1,r=2,scores={t72_kord_a=300..10000}] run replaceitem entity @p[hasitem={item=addon:t72_kord_a_fire}] slot.weapon.mainhand 0 air