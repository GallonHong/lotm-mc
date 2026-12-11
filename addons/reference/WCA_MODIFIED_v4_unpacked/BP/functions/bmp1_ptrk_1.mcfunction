scoreboard objectives add bmp1_ptrk_1 dummy
scoreboard players add @e[type=addon:bmp1_turret,c=1,r=2] bmp1_ptrk_1 1

execute at @e[type=addon:bmp1_turret,c=1,r=2,scores={bmp1_ptrk_1=3..10000}] run replaceitem entity @p[hasitem={item=addon:bmp1_ptrk_1_fire}] slot.weapon.mainhand 0 air