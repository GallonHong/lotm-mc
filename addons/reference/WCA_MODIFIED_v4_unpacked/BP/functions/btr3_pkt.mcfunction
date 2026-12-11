scoreboard objectives add btr3_pkt dummy
scoreboard players add @e[type=addon:btr3_turret,c=1,r=2] btr3_pkt 1

execute at @e[type=addon:btr3_turret,c=1,r=2,scores={btr3_pkt=250..10000}] run replaceitem entity @p[hasitem={item=addon:btr3_pkt_fire}] slot.weapon.mainhand 0 air