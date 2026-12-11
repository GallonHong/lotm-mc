scoreboard objectives add ms_kaset dummy
scoreboard players add @e[type=addon:ms_turret,c=1,r=2] ms_kaset 1

execute at @e[type=addon:ms_turret,c=1,r=2,scores={ms_kaset=30..10000}] run replaceitem entity @p[hasitem={item=addon:kas_kord_fire}] slot.weapon.mainhand 0 air