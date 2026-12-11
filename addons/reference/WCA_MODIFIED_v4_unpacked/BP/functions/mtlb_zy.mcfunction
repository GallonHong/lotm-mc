scoreboard objectives add mtlb_zy dummy
scoreboard players add @e[type=addon:mtlb_z_turret,c=1,r=2] mtlb_zy 1

execute at @e[type=addon:mtlb_z_turret,c=1,r=2,scores={mtlb_zy=375..10000}] run replaceitem entity @p[hasitem={item=addon:pion_kord_fire}] slot.weapon.mainhand 0 air