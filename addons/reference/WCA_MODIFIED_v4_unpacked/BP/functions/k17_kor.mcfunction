scoreboard objectives add k16_kor dummy
scoreboard players add @e[type=addon:k17_turret,c=1,r=2] k17_kor 1

execute at @e[type=addon:k17_turret,c=1,r=2,scores={k17_kor=8..10000}] run replaceitem entity @p[hasitem={item=addon:k17_kor_fire}] slot.weapon.mainhand 0 air