scoreboard objectives add dhk_kord dummy
scoreboard players add @e[type=addon:dhk_turret,c=1,r=2] dhk_kord 1

execute at @e[type=addon:dhk_turret,c=1,r=2,scores={dhk_kord=75..10000}] run replaceitem entity @p[hasitem={item=addon:dhk_kord_fire}] slot.weapon.mainhand 0 air