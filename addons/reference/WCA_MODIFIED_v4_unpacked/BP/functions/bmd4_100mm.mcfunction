scoreboard objectives add bmd4_100mm dummy
scoreboard players add @e[type=addon:bmd4_turret,c=1,r=2] bmd4_100mm 1

execute at @e[type=addon:bmd4_turret,c=1,r=2,scores={bmd4_100mm=22..10000}] run replaceitem entity @p[hasitem={item=addon:bmd4_100mm_fire}] slot.weapon.mainhand 0 air