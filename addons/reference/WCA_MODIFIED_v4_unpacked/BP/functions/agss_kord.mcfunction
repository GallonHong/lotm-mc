scoreboard objectives add agss_kord dummy
scoreboard players add @e[type=addon:agss_turret,c=1,r=2] agss_kord 1

execute at @e[type=addon:agss_turret,c=1,r=2,scores={agss_kord=75..10000}] run replaceitem entity @p[hasitem={item=addon:agss_kord_fire}] slot.weapon.mainhand 0 air