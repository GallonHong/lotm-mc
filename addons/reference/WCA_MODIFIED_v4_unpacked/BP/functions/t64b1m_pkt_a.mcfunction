scoreboard objectives add t64b1m_kord_a dummy
scoreboard players add @e[type=addon:t64b1m_turret,c=1,r=2] t64b1m_kord_a 1

execute at @e[type=addon:t64b1m_turret,c=1,r=2,scores={t64b1m_kord_a=2000..10000}] run replaceitem entity @p[hasitem={item=addon:t64b1m_kord_a_fire}] slot.weapon.mainhand 0 air