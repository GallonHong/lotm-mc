scoreboard objectives add mi24_ammo dummy
execute as @s[scores={mi24_ammo=1..}] run function mi24/fire_cycle
execute as @s[scores={mi24_ammo=..0}] run title @s actionbar §cНЕТ БОЕПРИПАСОВ