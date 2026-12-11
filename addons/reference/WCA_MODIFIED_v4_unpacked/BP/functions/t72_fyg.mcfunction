scoreboard objectives add t72_fyg dummy
scoreboard players add @e[type=addon:t72_turret,c=1,r=2] t72_fyg 1

execute at @e[type=addon:t72_turret,c=1,r=2,scores={t72_fyg=33..10000}] run replaceitem entity @p[hasitem={item=addon:t72_fyg_fire}] slot.weapon.mainhand 0 air