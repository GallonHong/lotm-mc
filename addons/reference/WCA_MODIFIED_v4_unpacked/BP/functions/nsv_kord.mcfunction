scoreboard objectives add nsv_kord dummy
scoreboard players add @e[type=addon:nsv_turret,c=1,r=2] nsv_kord 1

execute at @e[type=addon:nsv_turret,c=1,r=2,scores={nsv_kord=75..10000}] run replaceitem entity @p[hasitem={item=addon:nsv_kord_fire}] slot.weapon.mainhand 0 air