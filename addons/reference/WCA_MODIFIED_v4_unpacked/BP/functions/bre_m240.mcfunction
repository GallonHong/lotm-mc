scoreboard objectives add bre_m240 dummy
scoreboard players add @e[type=addon:bre_turret,c=1,r=2] bre_m240 1

execute at @e[type=addon:bre_turret,c=1,r=2,scores={bre_m240=350..10000}] run replaceitem entity @p[hasitem={item=addon:bre_m240_fire}] slot.weapon.mainhand 0 air