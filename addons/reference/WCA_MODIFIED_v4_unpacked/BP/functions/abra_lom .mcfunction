scoreboard objectives add abra_lom dummy
scoreboard players add @e[type=addon:abra_turret,c=1,r=2] abra_lom 1

execute at @e[type=addon:abra_turret,c=1,r=2,scores={abra_lom=5..10000}] run replaceitem entity @p[hasitem={item=addon:abra_lom_fire}] slot.weapon.mainhand 0 air