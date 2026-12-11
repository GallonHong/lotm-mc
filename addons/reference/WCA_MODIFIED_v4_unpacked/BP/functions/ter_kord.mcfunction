scoreboard objectives add ter_kord dummy
scoreboard players add @e[type=addon:ter_turret,c=1,r=2] ter_kord 1

execute at @e[type=addon:ter_turret,c=1,r=2,scores={ter_kord=550..10000}] run replaceitem entity @p[hasitem={item=addon:ter_kord_fire}] slot.weapon.mainhand 0 air