scoreboard objectives add t90a_lom dummy
scoreboard players add @e[type=addon:t90m_turret,c=1,r=2] t90a_lom 1

execute at @e[type=addon:t90m_turret,c=1,r=2,scores={t90a_lom=5..10000}] run replaceitem entity @p[hasitem={item=addon:t90a_lom_fire}] slot.weapon.mainhand 0 air