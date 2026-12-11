scoreboard objectives add btr4e_kord dummy
scoreboard players add @e[type=addon:btr4e_turret,c=1,r=2] btr4e_kord 1

execute at @e[type=addon:btr4e_turret,c=1,r=2,scores={btr4e_kord=350..10000}] run replaceitem entity @p[hasitem={item=addon:btr4e_kord_fire}] slot.weapon.mainhand 0 air