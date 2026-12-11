scoreboard objectives add bmp1_kord_mag_kord dummy
scoreboard players add @e[type=addon:spg,c=1,r=2] spg_kord 1

execute at @e[type=addon:spg_turret,c=1,r=2,scores={spg_kord=3..10000}] run replaceitem entity @p[hasitem={item=addon:spg_kord_fire}] slot.weapon.mainhand 0 air