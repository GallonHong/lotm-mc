scoreboard objectives add kozak2_m2hb dummy
scoreboard players add @e[type=addon:kozak2_turret,c=1,r=2] kozak2_m2hb 1

execute at @e[type=addon:kozak2_turret,c=1,r=2,scores={kozak2_m2hb=200..10000}] run replaceitem entity @p[hasitem={item=addon:kozak2_m2hb_fire}] slot.weapon.mainhand 0 air