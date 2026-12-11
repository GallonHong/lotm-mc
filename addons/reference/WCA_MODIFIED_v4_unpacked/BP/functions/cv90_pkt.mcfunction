scoreboard objectives add cv90_pkt dummy
scoreboard players add @e[type=addon:cv90_turret,c=1,r=2] cv90_pkt 1

execute at @e[type=addon:cv90_turret,c=1,r=2,scores={cv90_pkt=250..10000}] run replaceitem entity @p[hasitem={item=addon:cv90_pkt_fire}] slot.weapon.mainhand 0 air