"""Check the baked workshop street with all three runtime crates in place."""
from collections import deque
from pathlib import Path
import nbtlib
import numpy as np

path = Path(__file__).resolve().parents[1] / "daily_events_bp/structures/daily_dungeon/valley/sector_02.mcstructure"
raw = nbtlib.load(path, byteorder="little")
sector = raw["structure"]
palette = list(sector["palette"]["default"]["block_palette"])
cells = np.array(sector["block_indices"][0]).reshape(raw["size"])
crates = ((82,1,5), (92,1,5), (68,6,5))

def name(x,y,z):
    value = cells[x-64,y,z]
    return str(palette[value]["name"]) if value >= 0 else "air"

for x,y,z in crates:
    assert name(x,y-1,z) != "air"
    assert name(x,y,z) == name(x,y+1,z) == "air"
assert name(68,2,8) == "minecraft:red_carpet"
assert name(68,1,8) == "minecraft:spruce_planks"
for x in (71,80,90):
    assert all(name(x,y,9) == "air" for y in (1,2,3))
for rise in range(5):
    for z in (4,5):
        step = palette[cells[69+rise-64,rise+1,z]]
        assert step["name"] == "minecraft:oak_stairs"
        assert step["states"]["weirdo_direction"] == 0
        assert not step["states"]["upside_down_bit"]
        assert all(name(69+rise,rise+dy,z) == "air" for dy in (2,3))

def free(x,y,z):
    return (x,y,z) not in crates and name(x,y,z) == "air"

def walkable(x,y,z):
    return free(x,y,z) and free(x,y+1,z) and not free(x,y-1,z)

# Walk without jumping or breaking blocks. Changes in elevation are allowed
# only along the two east-facing stair runs and onto their top landing.
start = (80,1,14)
assert walkable(*start)
seen = {start}
queue = deque(seen)
while queue:
    x,y,z = queue.popleft()
    candidates = [(x-1,y,z),(x+1,y,z),(x,y,z-1),(x,y,z+1)]
    if z in (4,5) and 68 <= x <= 73 and y == x-67:
        if x < 73:candidates.append((x+1,y+1,z))
        if x > 68:candidates.append((x-1,y-1,z))
    for pos in candidates:
        if pos in seen or not (65 <= pos[0] <= 94 and 3 <= pos[2] <= 14):
            continue
        if walkable(*pos):
            queue.append(pos)
            seen.add(pos)
for pos in [(68,1,7),(82,1,4),(92,1,6),(68,6,6),(74,6,5)]:
    assert pos in seen, pos
assert not sector["entities"] and not sector["palette"]["default"]["block_position_data"]
print("Workshop street: all three interiors, diary, attic stairs and three crate faces reachable.")
