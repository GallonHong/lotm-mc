scoreboard objectives add bmd4_pkt_k dummy
scoreboard players add @e[type=addon:bmd4_turret,c=1,r=2] bmd4_pkt_k 1

execute at @e[type=addon:bmd4_turret,c=1,r=2,scores={bmd4_pkt_k=350..10000}] run replaceitem entity @p[hasitem={item=addon:bmd4_pkt_k_fire}] slot.weapon.mainhand 0 air