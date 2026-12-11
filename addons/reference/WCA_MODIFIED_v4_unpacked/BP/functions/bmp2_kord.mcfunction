scoreboard objectives add bmp2_kord dummy
scoreboard players add @e[type=addon:bmp2_turret,c=1,r=2] bmp2_kord 1

execute at @e[type=addon:bmp2_turret,c=1,r=2,scores={bmp2_kord=550..10000}] run replaceitem entity @p[hasitem={item=addon:bmp2_kord_fire}] slot.weapon.mainhand 0 air