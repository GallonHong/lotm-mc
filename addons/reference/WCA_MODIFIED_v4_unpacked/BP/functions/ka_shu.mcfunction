scoreboard objectives add ka_shu dummy
scoreboard players add @e[type=addon:ka_turret,c=1,r=2] ka_shu 1

execute at @e[type=addon:ka_turret,c=1,r=2,scores={ka_shu=4..10000}] run replaceitem entity @p[hasitem={item=addon:ka_shu_fire}] slot.weapon.mainhand 0 air