scoreboard objectives add ka_ukb dummy
scoreboard players add @e[type=addon:ka_turret,c=1,r=2] ka_ukb 1

execute at @e[type=addon:ka_turret,c=1,r=2,scores={ka_ukb=250..10000}] run replaceitem entity @p[hasitem={item=addon:ka_ukb_fire}] slot.weapon.mainhand 0 air