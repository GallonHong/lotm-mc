scoreboard objectives add t90m_kord_m dummy
scoreboard players add @e[type=addon:t90m_turret,c=1,r=2] t90m_kord_m 1

execute at @e[type=addon:t90m_turret,c=1,r=2,scores={t90m_kord_m=300..10000}] run replaceitem entity @p[hasitem={item=addon:t90m_kord_m_fire}] slot.weapon.mainhand 0 air