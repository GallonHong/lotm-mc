scoreboard objectives add bmd2_ptrk dummy
scoreboard players add @e[type=addon:bmd2_turret,c=1,r=2] bmd2_ptrk 1

execute at @e[type=addon:bmd2_turret,c=1,r=2,scores={bmd2_ptrk=8..10000}] run replaceitem entity @p[hasitem={item=addon:bmd2_ptrk_fire}] slot.weapon.mainhand 0 air