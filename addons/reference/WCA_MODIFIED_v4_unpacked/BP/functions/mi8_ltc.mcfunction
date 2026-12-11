scoreboard objectives add ka_ltc dummy
scoreboard players add @e[type=addon:mi8_turret,c=1,r=2] ka_ltc 1

execute at @e[type=addon:mi8_turret,c=1,r=2,scores={ka_ltc=5..10000}] run replaceitem entity @p[hasitem={item=addon:ka_ltc_fire}] slot.weapon.mainhand 0 air