scoreboard objectives add bmp2m_pkt dummy
scoreboard players add @e[type=addon:bmp2m_turret,c=1,r=2] bmp2m_pkt 1

execute at @e[type=addon:bmp2m_turret,c=1,r=2,scores={bmp2m_pkt=250..10000}] run replaceitem entity @p[hasitem={item=addon:bmp2m_pkt_fire}] slot.weapon.mainhand 0 air