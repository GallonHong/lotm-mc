scoreboard objectives add akmst dummy
scoreboard players add @s[m=!c] akmst 1

execute at @s[scores={akmst=31..10000}] run event entity @s gun:empty