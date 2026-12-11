scoreboard objectives add bmd4_kord dummy
scoreboard players add @e[type=addon:bmd4_turret,c=1,r=2] bmd4_kord 1

execute at @e[type=addon:bmd4_turret,c=1,r=2,scores={bmd4_kord=350..10000}] run replaceitem entity @p[hasitem={item=addon:bmd4_kord_fire}] slot.weapon.mainhand 0 air