scoreboard objectives add cv90_kor dummy
scoreboard players add @e[type=addon:cv90_turret,c=1,r=2] cv90_kor 1

execute at @e[type=addon:cv90_turret,c=1,r=2,scores={cv90_kor=8..10000}] run replaceitem entity @p[hasitem={item=addon:cv90_kor_fire}] slot.weapon.mainhand 0 air