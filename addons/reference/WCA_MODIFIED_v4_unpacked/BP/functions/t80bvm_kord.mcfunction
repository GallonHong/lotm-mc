scoreboard objectives add t80b_kord dummy
scoreboard players add @e[type=addon:t80b_turret,c=1,r=2] t80b_kord 1

execute at @e[type=addon:t80b_turret,c=1,r=2,scores={t80b_kord=300..10000}] run replaceitem entity @p[hasitem={item=addon:t80b_kord_fire}] slot.weapon.mainhand 0 air