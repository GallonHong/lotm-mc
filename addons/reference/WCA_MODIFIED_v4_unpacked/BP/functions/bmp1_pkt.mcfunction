scoreboard objectives add bmp1_pkt_1 dummy
scoreboard players add @e[type=addon:bmp1_turret,c=1,r=2] bmp1_pkt_1 1

execute at @e[type=addon:bmp1_turret,c=1,r=2,scores={bmp1_pkt_1=250..10000}] run replaceitem entity @p[hasitem={item=addon:bmp1_pkt_1_fire}] slot.weapon.mainhand 0 air