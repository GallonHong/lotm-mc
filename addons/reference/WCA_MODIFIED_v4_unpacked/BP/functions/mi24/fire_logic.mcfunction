# 1. Выстрел левой ракетой (s8ko), если нет тега 'mi24_right'
execute as @s[tag=!mi24_right] at @s run summon addon:s8ko ^1.5 ^-0.5 ^3
execute as @s[tag=!mi24_right] run tag @s add mi24_right
execute as @s[tag=mi24_right,tag=!shot_done] run tag @s add shot_done

# 2. Выстрел правой ракетой (s8ko2), если есть тег 'mi24_right'
execute as @s[tag=mi24_right,tag=!shot_done] at @s run summon addon:s8ko2 ^-1.5 ^-0.5 ^3
execute as @s[tag=mi24_right,tag=!shot_done] run tag @s remove mi24_right

# 3. Сброс временного тега и удаление патрона
tag @s remove shot_done
scoreboard players remove @s mi24_ammo 1

# 4. Визуализация и звук
title @s actionbar §6Боезапас: §f%s[mi24_ammo]
playsound random.explode @a[r=30] ~ ~ ~ 0.7 2