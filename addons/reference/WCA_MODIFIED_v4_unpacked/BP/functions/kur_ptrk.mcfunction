scoreboard objectives add kur_ptrk dummy
scoreboard players add @e[type=addon:kur_turret,c=1,r=2] kur_ptrk 1

execute at @e[type=addon:kur_turret,c=1,r=2,scores={kur_ptrk=8..10000}] run replaceitem entity @p[hasitem={item=addon:kur_ptrk_fire}] slot.weapon.mainhand 0 air