scoreboard objectives add 2s1_kord dummy
scoreboard players add @e[type=addon:gvoz_turret,c=1,r=2] d30_kord 1

execute at @e[type=addon:gvoz_turret,c=1,r=2,scores={2s1_kord=60..10000}] run replaceitem entity @p[hasitem={item=addon:gvoz_kord_fire}] slot.weapon.mainhand 0 air