scoreboard objectives add ter_kor dummy
scoreboard players add @e[type=addon:ter_turret,c=1,r=2] ter_kor 1

execute at @e[type=addon:ter_turret,c=1,r=2,scores={ter_kor=8..10000}] run replaceitem entity @p[hasitem={item=addon:ter_kor_fire}] slot.weapon.mainhand 0 air