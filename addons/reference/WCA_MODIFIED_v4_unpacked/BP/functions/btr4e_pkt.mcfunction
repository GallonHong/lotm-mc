scoreboard objectives add btr4e_pkt dummy
scoreboard players add @e[type=addon:btr4e_turret,c=1,r=2] btr4e_pkt 1

execute at @e[type=addon:btr4e_turret,c=1,r=2,scores={btr4e_pkt=250..10000}] run replaceitem entity @p[hasitem={item=addon:btr4e_pkt_fire}] slot.weapon.mainhand 0 air