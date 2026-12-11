scoreboard objectives add ka_kord dummy
scoreboard players add @e[type=addon:mi8_turret,c=1,r=2] ka_kord 1

execute at @e[type=addon:mi8_turret,c=1,r=2,scores={ka_kord=40..10000}] run replaceitem entity @p[hasitem={item=addon:ka_kord_fire}] slot.weapon.mainhand 0 air