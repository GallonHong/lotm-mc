scoreboard objectives add cougar_m2hb dummy
scoreboard players add @e[type=addon:cougar_turret,c=1,r=2] cougar_m2hb 1

execute at @e[type=addon:cougar_turret,c=1,r=2,scores={cougar_m2hb=200..10000}] run replaceitem entity @p[hasitem={item=addon:cougar_m2hb_fire}] slot.weapon.mainhand 0 air