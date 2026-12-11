scoreboard objectives add bmd2_tyha dummy
scoreboard players add @e[type=addon:bmd2_turret,c=1,r=2] bmd2_tyha 1

execute at @e[type=addon:bmd2_turret,c=1,r=2,scores={bmp2m_tyha=5..10000}] run replaceitem entity @p[hasitem={item=addon:bmd2_tyha_fire}] slot.weapon.mainhand 0 air