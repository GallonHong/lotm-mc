"""Bake the four anomaly missions. Python 3.10+, nbtlib 2, NumPy. No entities or inventory NBT."""
from pathlib import Path
import numpy as np
import nbtlib as n

OUT = Path(__file__).resolve().parents[1]/"daily_events_bp"/"structures"/"daily_dungeon"/"middle"
ids = ["air"]
world = np.zeros((64,16,96),dtype=np.int32)
def fill(x,y,z,X,Y,Z,name):
    assert 0<=x<=X<64 and 0<=y<=Y<16 and 0<=z<=Z<96,(x,y,z,X,Y,Z)
    if name not in ids: ids.append(name)
    world[x:X+1,y:Y+1,z:Z+1]=ids.index(name)

def put(x,y,z,name):
    fill(x,y,z,x,y,z,name)

def block(i):
    name=ids[i]
    props={"liquid_depth":n.Int(0)} if name=="water" else {}
    return n.Compound({"name":n.String("minecraft:"+name),"states":n.Compound(props),"version":n.Int(18168865)})

def bake(name):
    OUT.mkdir(exist_ok=True)
    for i in range(6):
        x,z=i%2*32,i//2*32
        tile=world[x:x+32,:,z:z+32]
        used,indices=np.unique(tile.ravel(),return_inverse=True)
        assert used[0]==0
        palette=n.Compound({"block_palette":n.List[n.Compound]([block(j) for j in used[1:]]),"block_position_data":n.Compound()})
        layers=n.List[n.List]([n.List[n.Int]((indices.ravel()-1).tolist()),n.List[n.Int]([-1]*tile.size)])
        structure=n.Compound({"block_indices":layers,"palette":n.Compound({"default":palette}),"entities":n.List[n.Compound]([])})
        f=n.File({"format_version":n.Int(1),"size":n.List[n.Int](tile.shape),"structure":structure,
                  "structure_world_origin":n.List[n.Int]([0,0,0])},gzipped=False,byteorder="little")
        f.save(OUT/f"{name}_{i:02}.mcstructure")

def shell(wall,trim,ground):
    world.fill(0)
    fill(0,0,0,63,0,95,ground)
    for z in (0,95): fill(0,1,z,63,11,z,wall)
    for x in (0,63): fill(x,1,0,x,11,95,wall)
    for x in (1,62):
        for z in range(2,92,6):
            fill(x,1,z,x,12,z,trim)
            fill(x,6,z+1,x,8,z+4,"gray_stained_glass")
            if z%12==2: put(x,4,z,"sea_lantern")
    for z in (1,94):
        for x in range(2,62,6):
            fill(x,1,z,x,12,z,trim)
            fill(x+1,6,z,x+4,8,z,"gray_stained_glass")

def arch(z,w,c,h=8,half=4):
    fill(1,1,z,62,h,z,w)
    fill(32-half,1,z,32+half,5,z,"air")
    fill(30-half,6,z,34+half,6,z,c)
    for x in (31-half,33+half):
        fill(x,1,z,x,6,z,c)
        put(x,5,z,"sea_lantern")

def cross(x,y,z):
    fill(x-2,y,z,x+2,y,z,"red_concrete")
    fill(x,y-2,z,x,y+2,z,"red_concrete")

def bed(x,z):
    fill(x,1,z,x+1,1,z+2,"light_blue_wool")
    fill(x,1,z,x+1,1,z,"white_wool")
    fill(x-1,1,z,x-1,3,z,"iron_bars")
    put(x-1,4,z,"light_gray_concrete")

def evac(x,z):
    for a in range(-4,5):
        for b in range(-4,5):
            if 12<=a*a+b*b<=19: put(x+a,0,z+b,"yellow_concrete")
            if abs(a)==1 and abs(b)<=2 or a==0 and b==0: put(x+a,0,z+b,"white_concrete")
    for a in (-4,4):
        for b in (-4,4):put(x+a,0,z+b,"sea_lantern")

def rain():
    shell("stone_bricks","polished_andesite","gray_concrete")
    fill(1,0,1,62,0,28,"smooth_stone")
    fill(1,9,1,62,9,28,"white_concrete")
    for x in (8,24,40,56):
        for z in (5,16,24): fill(x,8,z,x+2,8,z,"sea_lantern")
    for x in (22,42):
        fill(x,1,1,x,8,27,"white_concrete")
        fill(x,2,3,x,4,24,"cyan_stained_glass")
        fill(x,1,14,x,4,19,"air")
    for x in (4,13,46,55):
        for z in (3,9,22):bed(x,z)
    fill(26,1,12,30,1,12,"quartz_block")
    put(27,2,12,"black_concrete")
    arch(28,"white_concrete","cyan_concrete")
    fill(30,1,11,31,2,11,"white_concrete")
    cross(32,6,27)
    cross(32,6,29)
    for x in (23,41):
        fill(x,0,29,x,0,93,"white_concrete")
        for z in (34,46,61,79):
            fill(x,1,z,x,5,z,"iron_bars")
            put(x,6,z,"glowstone")
    for z in range(31,86,6):fill(32,0,z,32,0,z+2,"yellow_terracotta")
    for x in (3,44):
        for z in (32,49,66):
            fill(x,1,z,x+15,8,z+13,"brick_block")
            for y in (2,6):
                fill(x,y,z,x+15,y+1,z+13,"light_gray_stained_glass")
                for i in (0,5,10,15):fill(x+i,y,z,x+i,y+1,z+13,"brick_block")
            fill(x,9,z,x+15,9,z+13,"stone_bricks")
            fill(x+2,10,z+2,x+6,11,z+5,"iron_block")
    # Sheltered triage point and a canopy spanning both sides of the road.
    fill(19,6,43,45,6,54,"cyan_terracotta")
    for x in (20,44):
        for z in (44,53):fill(x,1,z,x,5,z,"polished_andesite")
    for x in (26,38):fill(x,5,46,x,5,51,"sea_lantern")
    evac(32,89)

def fog():
    shell("white_terracotta","gray_concrete","smooth_stone")
    fill(1,11,1,62,11,94,"light_gray_concrete")
    for z in (14,32,46,66):
        arch(z,"white_terracotta","cyan_terracotta",10,3)
    for z in (2,15,33):
        for x in (23,41):
            fill(x,1,z,x,10,z+11,"white_concrete")
            fill(x,2,z+1,x,4,z+10,"gray_stained_glass")
            fill(x,1,z+4,x,4,z+7,"air")
        for x in (8,15,48,55):bed(x,z+2)
    fill(28,1,9,30,2,9,"cyan_terracotta")
    # The two wings mirror one another, except for a strip of yellow wallpaper.
    fill(41,1,15,41,7,31,"yellow_terracotta")
    fill(41,1,19,41,4,24,"air")
    for z in range(16,32,3):fill(44,1,z,60,1,z,"yellow_terracotta")
    for z in range(5,93,6):
        for x in (18,32,46):
            fill(x-1,9,z,x+1,9,z,"sea_lantern")
            fill(x-2,10,z,x+2,10,z,"iron_block")
    for x in (27,37):fill(x,0,1,x,0,93,"cyan_terracotta")
    for z in (49,61,72,84):
        for x in (9,54):
            fill(x,1,z,x+1,10,z+1,"polished_deepslate")
            fill(x,2,z,x+1,3,z+1,"cyan_terracotta")
    for x in (3,57):
        for z in range(68,92,4):
            fill(x,1,z,x+3,4,z+2,"iron_block")
            fill(x+1,2,z,x+2,2,z+2,"black_concrete")
    evac(32,89)

def machine(x,z,h,trim):
    fill(x-3,1,z-3,x+3,h,z+3,"polished_deepslate")
    fill(x-3,2,z-3,x+3,3,z+3,trim)
    fill(x-2,h+1,z-2,x+2,h+1,z+2,"iron_block")
    for a in (-2,2):
        fill(x+a,h+2,z,x+a,h+3,z,"copper_block")
        put(x+a,h+4,z,"glowstone")

def forge():
    shell("brick_block","polished_blackstone","stone")
    for z in (18,40,65):
        arch(z,"deepslate_tiles","orange_terracotta",11)
    fill(1,8,1,62,8,17,"brick_block")
    for x in (8,16,48,56):
        for z in (3,8,13):
            fill(x,1,z,x+3,3,z+1,"gray_concrete")
            fill(x,2,z,x+3,2,z,"iron_block")
    for x in (24,40):fill(x,6,4,x,6,14,"sea_lantern")
    for z in (25,35,49,59,74,85):
        for x in (9,54):machine(x,z,7,"red_terracotta")
        fill(5,10,z,58,11,z+1,"copper_block")
        for x in (16,48):
            fill(x,1,z,x+1,10,z,"polished_deepslate")
            put(x,5,z,"glowstone")
    for x in (24,40):
        for z in range(20,92,3):
            fill(x,0,z,x,0,z+1,"yellow_concrete")
    for x in (4,60):fill(x,1,20,x,13,20,"brick_block")
    for z in range(23,40,3):
        put(32+z%2,0,z,"red_terracotta")
    for x in (20,44):
        fill(x,1,71,x+1,1,83,"black_concrete")
        fill(x,1,72,x+1,1,82,"magma")
        fill(x,2,71,x+1,2,83,"orange_stained_glass")
    evac(32,89)

def pump():
    shell("dark_prismarine","polished_deepslate","prismarine")
    fill(1,12,1,62,12,94,"deepslate_tiles")
    for x in (6,57):
        for z in (8,53,79):
            machine(x,z,6,"oxidized_copper")
    for z in range(4,93,8):
        fill(1,10,z,62,10,z,"copper_block")
        for x in (13,31,49):fill(x,9,z,x+1,9,z,"sea_lantern")
    arch(46,"dark_prismarine","oxidized_copper",11)
    arch(68,"prismarine_bricks","oxidized_copper",11)
    fill(27,1,12,29,2,12,"oxidized_copper")
    # Swim tank, wall at y=3. Staircases on both sides let a party climb out even after draining.
    for z in (18,42):
        fill(15,1,z,48,3,z,"prismarine_bricks")
        for i in (1,2):
            for sign in (1,-1):fill(28,1,z+sign*i,36,3-i,z+sign*i,"prismarine_bricks")
    for x in (15,48):
        fill(x,1,18,x,3,42,"prismarine_bricks")
        fill(x,2,20,x,2,40,"cyan_stained_glass")
    for x in (18,26,38,46):
        for z in (21,30,39):put(x,0,z,"sea_lantern")
    for x in (20,44):fill(x,1,28,x,3,32,"iron_block")
    # An impossible half-submerged boat, with a broken mast and holes in its hull.
    for z in range(23,38):
        width=min(3,z-22,38-z)
        fill(24-width,1,z,24+width,1,z,"spruce_planks")
        for sign in (-1,1):put(24+sign*width,2,z,"dark_oak_planks")
    fill(24,2,30,24,7,30,"spruce_planks")
    fill(21,6,30,26,6,30,"spruce_planks")
    fill(22,4,30,23,5,30,"white_wool")
    fill(25,5,30,26,5,30,"white_wool")
    fill(37,1,31,39,1,33,"gold_block")
    put(38,2,32,"sea_lantern")
    # Seal both ends before flooding. The tank spans sector seams, so it fills at runtime.
    for x in (15,48):
        for z in (52,61,75,83):
            fill(x,1,z,x,9,z,"oxidized_copper")
            fill(x,3,z,x,4,z,"sea_lantern")
    evac(32,89)

if __name__=="__main__":
    for build in (rain,fog,forge,pump):
        build()
        bake(build.__name__)
        print(build.__name__,int(np.count_nonzero(world)),"blocks")
