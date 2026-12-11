scoreboard objectives add m777_kord dummy
scoreboard players add @e[type=addon:m777_turret,c=1,r=2] m777_kord 1

execute at @e[type=addon:m777_turret,c=1,r=2,scores={m777_kord=60..10000}] run replaceitem entity @p[hasitem={item=addon:m777_kord_fire}] slot.weapon.mainhand 0 air