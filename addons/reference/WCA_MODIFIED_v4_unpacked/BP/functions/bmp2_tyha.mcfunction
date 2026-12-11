scoreboard objectives add bmp2_tyha dummy
scoreboard players add @e[type=addon:bmp2_turret,c=1,r=2] bmp2_tyha 1

execute at @e[type=addon:bmp2_turret,c=1,r=2,scores={bmp2_tyha=5..10000}] run replaceitem entity @p[hasitem={item=addon:bmp2_tyha_fire}] slot.weapon.mainhand 0 air