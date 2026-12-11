scoreboard objectives add kur_pkt dummy
scoreboard players add @e[type=addon:kur_turret,c=1,r=2] kur_pkt 1

execute at @e[type=addon:kur_turret,c=1,r=2,scores={kur_pkt=350..10000}] run replaceitem entity @p[hasitem={item=addon:kur_pkt_fire}] slot.weapon.mainhand 0 air