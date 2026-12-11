scoreboard objectives add t72_tyha_a dummy
scoreboard players add @e[type=addon:t72_turret,c=1,r=2] t72_tyha_a 1

execute at @e[type=addon:t72_turret,c=1,r=2,scores={t72_tyha_a=5..10000}] run replaceitem entity @p[hasitem={item=addon:t72_tyha_a_fire}] slot.weapon.mainhand 0 air