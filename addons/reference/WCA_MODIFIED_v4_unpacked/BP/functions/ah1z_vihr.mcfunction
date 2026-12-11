scoreboard objectives add ah1z_vihr dummy
scoreboard players add @e[type=addon:ah_turret,c=1,r=7] ah1z_vihr 1

execute at @e[type=addon:ah_turret,c=1,r=7,scores={ah1z_vihr=12..10000}] run replaceitem entity @p[hasitem={item=addon:ah1z_vihr_fire}] slot.weapon.mainhand 0 air