scoreboard objectives add btr3_kor dummy
scoreboard players add @e[type=addon:btr3_turret,c=1,r=2] btr3_kor 1

execute at @e[type=addon:btr3_turret,c=1,r=2,scores={btr3_kor=8..10000}] run replaceitem entity @p[hasitem={item=addon:btr3_kor_fire}] slot.weapon.mainhand 0 air