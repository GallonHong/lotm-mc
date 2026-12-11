scoreboard objectives add btr4e_ptrk dummy
scoreboard players add @e[type=addon:btr4e_turret,c=1,r=2] btr4e_ptrk 1

execute at @e[type=addon:btr4e_turret,c=1,r=2,scores={btr4e_ptrk=4..10000}] run replaceitem entity @p[hasitem={item=addon:btr4e_ptrk_fire}] slot.weapon.mainhand 0 air