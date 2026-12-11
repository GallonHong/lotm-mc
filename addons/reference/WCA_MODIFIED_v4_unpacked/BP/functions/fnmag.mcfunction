scoreboard objectives add fnmag dummy
scoreboard players add @s[m=!c] fnmag 1
scoreboard players add @s[m=!c] fnmag_lenta 1

execute at @s[scores={fnmag=51..10000}] run event entity @s gun:empty
