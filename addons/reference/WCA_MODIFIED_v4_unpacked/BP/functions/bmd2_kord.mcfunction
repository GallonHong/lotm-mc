scoreboard objectives add bmd2_kord dummy
scoreboard players add @e[type=addon:bmd2_turret,c=1,r=2] bmd2_kord 1

execute at @e[type=addon:bmd2_turret,c=1,r=2,scores={bmd2_kord=550..10000}] run replaceitem entity @p[hasitem={item=addon:bmd2_kord_fire}] slot.weapon.mainhand 0 air