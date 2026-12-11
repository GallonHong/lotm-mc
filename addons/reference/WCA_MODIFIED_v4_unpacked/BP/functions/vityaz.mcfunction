scoreboard objectives add vityaz dummy
scoreboard players add @s[m=!c] vityaz 1

execute at @s[scores={vityaz=31..10000}] run event entity @s gun:empty