execute as @e[type=addon:jev_bullet] at @s run tp @s ~ ~ ~ facing entity @e[family=vehicle_immunity,r=80,sort=nearest,limit=1] eyes
execute as @e[type=addon:jev_bullet] at @s run tp @s ^ ^ ^1.6
execute as @e[type=addon:jev_bullet] at @s if entity @e[family=vehicle_immunity,r=2] run damage @e[family=vehicle_immunity,r=4] 120 magic entity @s
execute as @e[type=addon:jev_bullet] at @s if entity @e[family=vehicle_immunity,r=2] run kill @s
