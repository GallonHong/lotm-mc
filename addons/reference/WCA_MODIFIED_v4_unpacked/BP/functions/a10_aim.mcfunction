scoreboard objectives add a10_aim dummy
scoreboard players add @e[type=addon:a10,c=1,r=7] a10_aim 1

execute at @e[type=addon:a10,c=1,r=7,scores={a10_aim=12..10000}] run replaceitem entity @p[hasitem={item=addon:a10_aim_fire}] slot.weapon.mainhand 0 air