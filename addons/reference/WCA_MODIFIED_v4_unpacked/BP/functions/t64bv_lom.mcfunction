scoreboard objectives add t64bv_lom dummy
scoreboard players add @e[type=addon:t64bv_turret,c=1,r=2] t64bv_lom 1

execute at @e[type=addon:t64bv_turret,c=1,r=2,scores={t64bv_lom=5..10000}] run replaceitem entity @p[hasitem={item=addon:t64bv_lom_fire}] slot.weapon.mainhand 0 air