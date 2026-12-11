scoreboard objectives add abra_kum dummy
scoreboard players add @e[type=addon:abra_turret,c=1,r=2] abra_kum 1

execute at @e[type=addon:abra_turret,c=1,r=2,scores={abra_kum=5..10000}] run replaceitem entity @p[hasitem={item=addon:abra_kum_fire}] slot.weapon.mainhand 0 air