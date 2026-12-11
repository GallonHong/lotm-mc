scoreboard objectives add btr80a_m2hb dummy
scoreboard players add @e[type=addon:btr80a_turret,c=1,r=2] btr80a_m2hb 1

execute at @e[type=addon:btr80a_turret,c=1,r=2,scores={btr80a_m2hb=200..10000}] run replaceitem entity @p[hasitem={item=addon:btr80a_m2hb_fire}] slot.weapon.mainhand 0 air