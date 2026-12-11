scoreboard objectives add abra_kord_a dummy
scoreboard players add @e[type=addon:abra_turret,c=1,r=2] abra_kord_a 1

execute at @e[type=addon:abra_turret,c=1,r=2,scores={abra_kord_a=300..10000}] run replaceitem entity @p[hasitem={item=addon:abra_kord_a_fire}] slot.weapon.mainhand 0 air