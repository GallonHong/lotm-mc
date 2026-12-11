scoreboard objectives add t64bv_pkt_a dummy
scoreboard players add @e[type=addon:t64bv_turret,c=1,r=2] t64bv_pkt_a 1

execute at @e[type=addon:t64bv_turret,c=1,r=2,scores={t64bv_pkt_a=2000..10000}] run replaceitem entity @p[hasitem={item=addon:t64bv_pkt_a_fire}] slot.weapon.mainhand 0 air