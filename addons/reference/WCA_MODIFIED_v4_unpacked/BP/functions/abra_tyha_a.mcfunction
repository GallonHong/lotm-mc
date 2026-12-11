scoreboard objectives add abra_tyha_a dummy
scoreboard players add @e[type=addon:abra_turret,c=1,r=2] abra_tyha_a 1

execute at @e[type=addon:abra_turret,c=1,r=2,scores={abra_tyha_a=5..10000}] run replaceitem entity @p[hasitem={item=addon:abra_tyha_a_fire}] slot.weapon.mainhand 0 air