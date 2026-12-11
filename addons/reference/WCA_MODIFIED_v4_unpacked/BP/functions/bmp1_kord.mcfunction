scoreboard objectives add bmp1_kord dummy
scoreboard players add @e[type=addon:bmp1_turret,c=1,r=2] bmp1_kord 1

execute at @e[type=addon:bmp1_turret,c=1,r=2,scores={bmp1_kord=40..10000}] run replaceitem entity @p[hasitem={item=addon:bmp1_kord_fire}] slot.weapon.mainhand 0 air