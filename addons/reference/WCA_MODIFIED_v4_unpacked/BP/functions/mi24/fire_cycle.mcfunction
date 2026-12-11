# 1. Выстрел левой ракетой (s8ko)
execute as @s[tag=!mi24_right] at @s anchored eyes run summon addon:s8ko ^1.2 ^-0.5 ^3
# Мы добавляем 'anchored eyes', чтобы ракета летела точно туда, куда смотрит пилот
execute as @s[tag=!mi24_right] run tag @s add mi24_right
execute as @s[tag=mi24_right,tag=!shot_done] run tag @s add shot_done

# 2. Выстрел правой ракетой (s8ko2)
execute as @s[tag=mi24_right,tag=!shot_done] at @s anchored eyes run summon addon:s8ko2 ^-1.2 ^-0.5 ^3
execute as @s[tag=mi24_right,tag=!shot_done] run tag @s remove mi24_right

# 3. Сброс тегов и патронов
tag @s remove shot_done
scoreboard players remove @s mi24_ammo 1

# Визуал
title @s actionbar §6С-8: §f%s[mi24_ammo] §7| СНАЙПЕРСКИЙ РЕЖИМ
playsound random.explode @a[r=30] ~ ~ ~ 1.2 2