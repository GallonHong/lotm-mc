scoreboard objectives add a10_gau dummy
scoreboard players add @e[type=addon:a10,c=1,r=2] a10_gau 1

execute at @e[type=addon:a10,c=1,r=2,scores={a10_gau=250..10000}] run replaceitem entity @p[hasitem={item=addon:a10_gau_fire}] slot.weapon.mainhand 0 air