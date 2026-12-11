scoreboard objectives add ah1z_kord dummy
scoreboard players add @e[type=addon:ah_turret,c=1,r=2] ah1z_kord 1

execute at @e[type=addon:ah_turret,c=1,r=2,scores={ah1z_kord=40..10000}] run replaceitem entity @p[hasitem={item=addon:ah1z_kord_fire}] slot.weapon.mainhand 0 air