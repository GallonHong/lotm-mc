scoreboard objectives add bmp2m_ags dummy
scoreboard players add @e[type=addon:bmp2m_turret,c=1,r=2] bmp2m_ags 1

execute at @e[type=addon:bmp2m_turret,c=1,r=2,scores={bmp2m_ags=75..10000}] run replaceitem entity @p[hasitem={item=addon:bmp2m_ags_fire}] slot.weapon.mainhand 0 air