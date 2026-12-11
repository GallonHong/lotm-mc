scoreboard objectives add dot_pkt_d dummy
scoreboard players add @e[type=addon:pion_turret,c=1,r=5] dot_pkt_d 1

execute at @e[type=addon:pion_turret,c=1,r=5,scores={dot_pkt_d=5..10000}] run replaceitem entity @p[hasitem={item=addon:dot_pkt_d_fire}] slot.weapon.mainhand 0 air