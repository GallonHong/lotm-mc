scoreboard objectives add k17_pkt dummy
scoreboard players add @e[type=addon:k17_turret,c=1,r=2] k17_pkt 1

execute at @e[type=addon:k17_turret,c=1,r=2,scores={k17_pkt=350..10000}] run replaceitem entity @p[hasitem={item=addon:k17_pkt_fire}] slot.weapon.mainhand 0 air