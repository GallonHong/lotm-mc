scoreboard objectives add bm_kord dummy
scoreboard players add @e[type=addon:bm_turret,c=1,r=2] bm_kord 1

execute at @e[type=addon:bm_turret,c=1,r=2,scores={bm_kord=40..10000}] run replaceitem entity @p[hasitem={item=addon:bm_kord_fire}] slot.weapon.mainhand 0 air