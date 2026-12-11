scoreboard objectives add t72_lom dummy
scoreboard players add @e[type=addon:t72_turret,c=1,r=2] t72_lom 1

execute at @e[type=addon:t72_turret,c=1,r=2,scores={t72_lom=5..10000}] run replaceitem entity @p[hasitem={item=addon:t72_lom_fire}] slot.weapon.mainhand 0 air