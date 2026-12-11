scoreboard objectives add btr3_kord dummy
scoreboard players add @e[type=addon:btr3_turret,c=1,r=2] btr3_kord 1

execute at @e[type=addon:btr3_turret,c=1,r=2,scores={btr3_kord=550..10000}] run replaceitem entity @p[hasitem={item=addon:btr3_kord_fire}] slot.weapon.mainhand 0 air