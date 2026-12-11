scoreboard objectives add vss dummy
scoreboard players add @s[m=!c] vss 1

execute at @s[scores={vss=11..10000}] run event entity @s gun:empty