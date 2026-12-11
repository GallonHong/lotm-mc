scoreboard objectives add bmd2_pkt dummy
scoreboard players add @e[type=addon:bmd2_turret,c=1,r=2] bmd2_pkt 1

execute at @e[type=addon:bmp2m_turret,c=1,r=2,scores={bmd2_pkt=250..10000}] run replaceitem entity @p[hasitem={item=addon:bmd2_pkt_fire}] slot.weapon.mainhand 0 air