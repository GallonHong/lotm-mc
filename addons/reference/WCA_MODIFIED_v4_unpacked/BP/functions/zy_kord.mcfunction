scoreboard objectives add zy_kord dummy
scoreboard players add @e[type=addon:zy_turret,c=1,r=2] zy_kord 1

execute at @e[type=addon:zy_turret,c=1,r=2,scores={zy_kord=375..10000}] run replaceitem entity @p[hasitem={item=addon:zy_kord_fire}] slot.weapon.mainhand 0 air