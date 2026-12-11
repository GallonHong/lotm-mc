scoreboard objectives add bmp2m_kor dummy
scoreboard players add @e[type=addon:bmp2m_turret,c=1,r=2] bmp2m_kor 1

execute at @e[type=addon:bmp2m_turret,c=1,r=2,scores={bmp2m_kor=8..10000}] run replaceitem entity @p[hasitem={item=addon:bmp2m_kor_fire}] slot.weapon.mainhand 0 air