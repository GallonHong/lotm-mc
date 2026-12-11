scoreboard objectives add t90a_kum dummy
scoreboard players add @e[type=addon:t90m_turret,c=1,r=2] t90a_kum 1

execute at @e[type=addon:t90m_turret,c=1,r=2,scores={t90a_kum=5..10000}] run replaceitem entity @p[hasitem={item=addon:t90a_kum_fire}] slot.weapon.mainhand 0 air