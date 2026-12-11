scoreboard objectives add ter_pkt dummy
scoreboard players add @e[type=addon:ter_turret,c=1,r=2] ter_pkt 1

execute at @e[type=addon:ter_turret,c=1,r=2,scores={ter_pkt=250..10000}] run replaceitem entity @p[hasitem={item=addon:ter_pkt_fire}] slot.weapon.mainhand 0 air