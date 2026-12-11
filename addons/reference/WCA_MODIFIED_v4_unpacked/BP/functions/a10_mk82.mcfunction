scoreboard objectives add a10_mk82 dummy
scoreboard players add @e[type=addon:a10,c=1,r=2] a10_mk82 1

execute at @e[type=addon:a10,c=1,r=2,scores={a10_mk82=5..10000}] run replaceitem entity @p[hasitem={item=addon:a10_mk82_fire}] slot.weapon.mainhand 0 air