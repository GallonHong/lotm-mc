scoreboard objectives add abra_fyg dummy
scoreboard players add @e[type=addon:abra_turret,c=1,r=2] abra_fyg 1

execute at @e[type=addon:abra_turret,c=1,r=2,scores={abra_fyg=33..10000}] run replaceitem entity @p[hasitem={item=addon:abra_fyg_fire}] slot.weapon.mainhand 0 air