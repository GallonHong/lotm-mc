scoreboard objectives add bmp3k_kord dummy
scoreboard players add @e[type=addon:bmp3k_turret,c=1,r=2] bmp3k_kord 1

execute at @e[type=addon:bmp3k_turret,c=1,r=2,scores={bmp3k_kord=350..10000}] run replaceitem entity @p[hasitem={item=addon:bmp3k_kord_fire}] slot.weapon.mainhand 0 air