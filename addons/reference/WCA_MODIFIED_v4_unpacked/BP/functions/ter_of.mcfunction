scoreboard objectives add ter_of dummy
scoreboard players add @e[type=addon:ter_turret,c=1,r=2] ter_of 1

execute at @e[type=addon:ter_turret,c=1,r=2,scores={ter_of=350..10000}] run replaceitem entity @p[hasitem={item=addon:ter_of_fire}] slot.weapon.mainhand 0 air