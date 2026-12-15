"""Bake Dawn Valley's sixteen little-endian Bedrock tiles. Run with Python 3.10+, nbtlib 2 and numpy."""
from pathlib import Path
from random import Random
from math import hypot, sin, cos
import numpy as np
import nbtlib as n

ROOT=Path(__file__).resolve().parents[1]/"daily_events_bp"/"structures"/"daily_dungeon"
OUT=ROOT/"valley"
rng=Random(101)
palette=[]
lookup={}
def index(state):
    key=state.snbt()
    if key not in lookup:
        lookup[key]=len(palette)
        palette.append(state)
    return lookup[key]

def state(name,**props):
    return n.Compound({"name":n.String("minecraft:"+name),"states":n.Compound(props),"version":n.Int(18168865)})

blocks={}
def block(name):
    if name not in blocks: blocks[name]=index(state(name))
    return blocks[name]

world=np.full((128,28,128),block("air"),dtype=np.int32)
blocks["leaves"]=index(state("oak_leaves",persistent_bit=n.Byte(1),update_bit=n.Byte(0)))
blocks["log"]=index(state("oak_log",pillar_axis=n.String("y")))
def fill(x,y,z,X,Y,Z,name):
    world[max(0,x):X+1,max(0,y):Y+1,max(0,z):Z+1]=block(name)
def put(x,y,z,name):
    if 0<=x<128 and 0<=z<128: world[x,y,z]=block(name)
def paste(asset,x,z,y=0):
    raw=n.load(ROOT/"imports"/(asset+".mcstructure"),byteorder="little")
    data=raw["structure"]
    ids=np.array(data["block_indices"][0]).reshape(raw["size"])
    vals=np.array([index(s) if str(s["name"])!="minecraft:air" else 0
                   for s in data["palette"]["default"]["block_palette"]]+[0])[ids]
    sx,sy,sz=ids.shape
    if y==0: fill(x,0,z,x+sx-1,0,z+sz-1,"andesite")
    fill(x,max(1,y),z,x+sx-1,27,z+sz-1,"air")
    dest=world[x:x+sx,y:y+sy,z:z+sz]
    dest[vals>0]=vals[vals>0]

# Snow-capped perimeter, forested interior ridges and two natural cut-throughs.
def pine(x,y,z,h):
    for level in range(2,h+1):
        r=max(0,min(3,(h-level+1)//2-(level%2)))
        for dx in range(-r,r+1):
            for dz in range(-r,r+1):
                if abs(dx)+abs(dz)<=r+1:put(x+dx,y+level,z+dz,"leaves")
    fill(x,y+1,z,x,y+h-2,z,"log")

for x in range(128):
    for z in range(128):
        d=min(x,z,127-x,127-z)
        edge=max(0,7-d)*(1.6+.5*sin(.18*x+.11*z)+.42*cos(.12*x-.23*z))
        ridge=max(0,1-abs(z-60)/13)*(10+2*sin(x*.4)) if x<34 else 0
        ridge=max(ridge,max(0,1-abs(z-96)/10)*(13+4*sin(x*.18)) if x>87 else 0)
        if 5<x<29 and 22<z<35:ridge=4+sin(x*.4)+cos(z*.5)
        if 5<x<43 and 84<z<103:ridge=7+3*cos(x*.25)+sin(z*.5)
        h=max(0,round(max(edge,ridge)+rng.uniform(-.8,.8)))
        if d==0:h=max(h,10)
        if h:fill(x,0,z,x,h-1,z,rng.choice(["stone","stone","andesite","tuff","cobblestone"]))
        put(x,h,z,"snow" if h>13 else rng.choice(["grass_block"]*6+["dirt","packed_mud"]))
        if h<10 and rng.random()<.075:put(x,h+1,z,"short_grass")
for x in range(4,125,4):
    for z in range(4,125,4):
        if rng.random()<.53 and (min(x,z,127-x,127-z)<9 or 22<z<35 or 51<z<68 or 87<z<102):
            h=int(np.flatnonzero(world[x,:,z])[-1])
            if h<=13:pine(x,h,z,rng.randint(5,9))
# Submerged old canal under the girder bridge. The glass keeps the channel inert.
for z in range(51,104):
    x=37+round(2*sin(.17*z))
    fill(x-4,0,z,x+4,0,z,"cyan_terracotta")
    fill(x-4,1,z,x+4,3,z,"air")
    for dx in (-5,5):
        put(x+dx,1,z,"cobbled_deepslate")
    for dx in range(-3,4):put(x+dx,0,z,rng.choice(["blue_stained_glass","cyan_stained_glass","light_blue_stained_glass"]))

def road(a,b,c,vertical=False):
    for i in range(a,b+1):
        for j in range(-5,6):
            x,z=(c+j,i) if vertical else (i,c+j)
            fill(x,1,z,x,5,z,"air")
            name=rng.choice(["gray_concrete"]*11+["stone","andesite","polished_deepslate"])
            if abs(j)==5:name=rng.choice(["smooth_stone","stone_bricks","andesite"])
            elif abs(j)==4:name="light_gray_concrete"
            elif j==0 and i%7<4:name="yellow_terracotta"
            put(x,0,z,name)
for a,b,z in [(7,116,14),(9,119,43),(9,117,78),(7,120,111)]:road(a,b,z)
for a,b,x in [(14,43,110),(43,78,14),(78,111,109)]:road(a,b,x,True)

# Settlement shells use the pack's cleaned imports. No extra world entities or inventory data.
for name,x,z in [("rands/house2",26,20),("deadzone/clinic",47,20),
                 ("deadzone/garage_0",70,20),("deadzone/werehouse_0",48,51),
                 ("deadzone/radio_tower",100,59),("deadzone/construction_0",46,86),
                 ("rands/house10",72,54),("rands/house5",25,89)]:
    paste(name,x,z)
for name,x,z in [("cars1",19,8),("cars2",36,18),("cars4",8,18),("cars1",80,37),
                 ("cars4",53,116),("cars2",91,103),("cars1",87,117)]:
    paste("rands/"+name,x,z,1)
for x in (56,80,61,109):
    z={56:20,80:23,61:69,109:69}[x]
    fill(x-1,1,min(z,19) if z<30 else z-3,x+1,3,z+3 if z<30 else 73,"air")
# The clinic cross and the workshop's amber rolling-door trim.
fill(54,6,20,58,6,20,"red_concrete")
fill(56,4,20,56,8,20,"red_concrete")
fill(73,5,23,87,5,23,"yellow_terracotta")
for x in (75,80,85):put(x,4,23,"sea_lantern")
for x in (54,71,90):
    for z in (10,17):
        put(x,0,z,"white_concrete")


def level(x,z,X,Z,mat):
    fill(x,0,z,X,0,Z,mat)
    fill(x,1,z,X,27,Z,"air")
def lamp(x,z):
    fill(x,1,z,x,4,z,"iron_bars")
    put(x,5,z,"glowstone")
    put(x,6,z,"polished_deepslate")
def shed(x,z,X,Z,wall,trim,height=6):
    level(x,z,X,Z,"smooth_stone")
    for xi in (x,X):
        fill(xi,1,z,xi,height,Z,wall)
        fill(xi,2,z+2,xi,3,Z-2,"gray_stained_glass")
        fill(xi,1,41,xi,4,45,"air")
    for zi in (z,Z):
        fill(x,1,zi,X,height,zi,wall)
        fill(x+1,2,zi,X-1,3,zi,"light_gray_stained_glass")
        for xi in range(x,X+1,4):fill(xi,1,zi,xi,height,zi,wall)
        fill(x,height-1,zi,X,height-1,zi,trim)
    fill(x-1,height,z-1,X+1,height,Z+1,trim)
    for xi in range(x+2,X,5):
        for zi in range(z+2,Z,5):put(xi,height-1,zi,"sea_lantern")
    for xi in (x+4,X-4):
        fill(xi,height+1,Z-4,xi+2,height+1,Z-2,"stone_bricks")
        put(xi+1,height+2,Z-3,"iron_bars")

# Canvas shelters, supply lockers, tarps, a field clinic and the muster circle.
level(95,5,122,31,"packed_mud")
for x,z in [(96,5),(105,5),(114,5),(96,19),(114,19),(96,26),(114,26)]:
    fill(x,0,z,x+6,0,z+5,"spruce_planks")
    for dx in range(7):
        y=3+min(dx,6-dx)//2
        fill(x+dx,y,z,x+dx,y,z+5,"green_terracotta" if dx!=3 else "yellow_terracotta")
    for xi in (x,x+6):
        fill(xi,1,z,xi,3,z+5,"green_terracotta")
    for xi in (x+1,x+5):
        fill(xi,1,z+1,xi,1,z+4,"white_wool")
    put(x+3,3,z+2,"glowstone")
for x in (95,122):
    fill(x,1,5,x,2,31,"iron_bars")
    fill(x,1,11,x,2,17,"air")
for x,z in [(104,19),(115,29),(100,12),(115,12),(104,23)]:
    fill(x,1,z,x+1,1,z+1,"oak_planks")
    put(x,2,z,"crafting_table")
for z in range(6,31):
    put(110,0,z,"andesite")
for x in range(95,121):put(x,0,14,"andesite")
for x in (107,113):
    lamp(x,27)
fill(111,1,20,111,9,20,"iron_bars")
fill(112,8,20,115,9,20,"red_wool")
put(107,1,21,"glowstone")
for x,z in [(106,21),(108,21),(107,20),(107,22)]:put(x,1,z,"andesite")

# A supermarket straight through two loading entrances. Shelves and tills stay off the aisle.
shed(96,35,121,51,"white_concrete","red_terracotta",7)
fill(107,1,35,113,5,35,"air")
fill(107,0,35,113,0,46,"light_gray_concrete")
for x in (100,104,108,114,118):
    for z in (38,47):
        fill(x,1,z,x,2,z+2,"bookshelf")
        fill(x,3,z,x,3,z+2,"spruce_planks")
        if x==108:fill(x,1,38,x,3,40,"air")
for x in (99,103,107,111,115,119):
    put(x,6,34,"yellow_concrete")
    put(x,6,52,"white_concrete")
for x in (99,101,103):
    put(x,1,45,"quartz_block")
    put(x,2,45,"black_concrete")
for z in range(40,47):
    for x in (94,95,96,97,98):put(x,0,z,"green_terracotta" if z in (40,46) or x in (94,98) else "light_gray_concrete")

# Abandoned brick school, upper classroom and library atrium.
shed(47,36,72,50,"brick_block","deepslate_bricks",6)
for x in range(48,72):
    for z in (37,49):
        put(x,1,z,"bookshelf")
for x in (49,53,57,61,65,69):
    for z in (39,47):
        put(x,1,z,"oak_planks")
        put(x+1,1,z,"spruce_planks")
fill(48,1,37,48,4,40,"green_terracotta")
fill(48,1,46,48,4,49,"green_terracotta")
fill(49,7,36,70,11,50,"brick_block")
fill(50,7,37,69,10,49,"air")
for z in (36,50):
    for x in (51,55,59,63,67):fill(x,8,z,x+1,9,z,"gray_stained_glass")
fill(48,11,35,71,11,51,"deepslate_bricks")
fill(56,7,41,62,11,45,"air")
fill(56,11,41,62,11,45,"white_stained_glass")
fill(56,6,41,62,6,45,"air")
for i in range(7):
    fill(63+i,i+1,48,63+i,i+1,49,"spruce_planks")
    if i>1:fill(63+i,i+2,48,63+i,7,49,"air")
for z in (37,49):
    fill(51,1,z,54,4,z,"bookshelf")
    fill(51,7,z,54,9,z,"bookshelf")
for x in (51,66):fill(x,10,39,x+2,10,39,"sea_lantern")
for x in (75,90):
    for z in (38,48):
        fill(x,1,z,x+1,5,z+1,"polished_deepslate")
        fill(x,2,z,x+1,2,z+1,"yellow_concrete")
    fill(x,6,38,x+1,6,49,"gray_concrete")
    for z in (40,45):put(x,5,z,"red_stained_glass")
for x in range(79,89,2):
    fill(x,1,46,x+1,1,46,"black_concrete")
    put(x,2,46,"yellow_concrete")

# Refuge cabin with a pitched roof, wood pile, brick stove and narrow chimney.
shed(23,36,41,50,"spruce_planks","oak_planks",5)
for z in range(35,52):
    h=5+min(z-35,51-z)//2
    fill(22,h,z,42,h,z,"spruce_planks")
    for x in (23,41):fill(x,5,z,x,h,z,"oak_planks")
for x in (24,40):
    for z in (37,49):fill(x,1,z,x,5,z,"log")
fill(27,1,37,29,3,38,"brick_block")
fill(28,4,37,28,10,37,"brick_block")
put(28,1,38,"glowstone")
fill(32,1,38,37,1,38,"white_wool")
fill(32,1,48,36,1,48,"spruce_planks")
for x in (32,36):put(x,2,48,"bookshelf")
for x,z in [(29,40),(31,40),(30,39)]:put(x,1,z,"cobblestone")
put(30,1,40,"glowstone")
for x in (19,44):pine(x,0,49,8)


# A maintenance bore under the wooded ridge and an amber-lit sealed anomaly.
def tunnel(x,z,Z,r,wall):
    fill(x-r,0,z,x+r,0,Z,"polished_deepslate")
    fill(x-r,1,z,x+r,5,Z,"air")
    fill(x-r,6,z,x+r,6,Z,wall)
    for s in (-1,1):
        side=x+s*r
        fill(side,1,z,side,6,Z,wall)
        fill(side,2,z,side,2,Z,"yellow_terracotta")
        fill(side-s,5,z,side-s,5,Z,"deepslate_tiles")
        fill(side-s,0,z,side-s,0,Z,"yellow_concrete")
    for zi in range(z,Z+1,4):
        for s in (-1,1):
            fill(x+s*r-s,1,zi,x+s*r-s,5,zi,"polished_deepslate")
            put(x+s*(r-2),4,zi,"red_stained_glass")
        fill(x-r,5,zi,x+r,5,zi,"polished_deepslate")
        fill(x-1,5,zi,x+1,5,zi,"sea_lantern")
tunnel(14,49,69,5,"stone_bricks")
fill(16,1,52,17,1,56,"iron_block")
put(17,2,54,"redstone_lamp")
fill(19,0,60,26,5,66,"yellow_terracotta")
fill(19,1,61,25,4,65,"air")
fill(19,0,61,25,0,65,"packed_mud")
fill(22,5,62,22,5,64,"sea_lantern")
for x in (20,24):fill(x,1,61,x,4,62,"yellow_terracotta")
fill(25,1,63,25,4,65,"yellow_concrete")
fill(19,1,61,19,4,65,"light_gray_stained_glass")

# Road bridge, riveted truss, service bays and loading equipment.
for z in (73,83):
    fill(30,1,z,44,1,z,"iron_bars")
    for x in (30,37,44):fill(x,1,z,x,6,z,"mangrove_planks")
    fill(30,6,z,44,6,z,"mangrove_planks")
    for i in range(14):
        put(i+30,2+abs(i%7-3),z,"mangrove_planks")
for x in (30,37,44):
    fill(x,6,73,x,6,83,"iron_block")
    put(x,5,78,"glowstone")
level(18,68,29,72,"smooth_stone")
fill(18,1,68,29,5,68,"brick_block")
fill(18,5,68,29,5,72,"red_terracotta")
for x in (18,29):fill(x,1,72,x,5,72,"iron_block")
for x in (20,26):fill(x,1,69,x+1,2,69,"black_concrete")
put(24,1,69,"crafting_table")
for x,z in [(47,71),(52,84),(65,84),(71,70)]:
    fill(x,1,z,x+3,2,z+1,"yellow_terracotta")
    for xx in (x,x+3):fill(xx,1,z,xx,2,z+1,"oak_planks")
for x in (48,69):
    fill(x,1,73,x,7,73,"iron_block")
    put(x,4,73,"red_concrete")
fill(48,7,73,69,7,73,"gray_concrete")
for x in range(51,68,4):put(x,6,73,"sea_lantern")
# Broken cargo fuselage with a cavernous open side, torn wings and tail fin.
level(73,82,97,95,"packed_mud")
for x in range(74,97):
    z=86+(x-74)//7
    y=2 if x<87 else 1
    if x in (86,87): continue
    fill(x,y,z-2,x,y,z+2,"light_gray_concrete")
    fill(x,y+1,z-2,x,y+3,z+2,"air")
    fill(x,y+1,z+2,x,y+3,z+2,"gray_concrete")
    if x<81 or x>85:
        fill(x,y+1,z-2,x,y+3,z-2,"white_concrete")
        put(x,y+1,z-2,"red_terracotta")
        if x%2:put(x,y+2,z-2,"black_stained_glass")
    if x<85 or x>90:fill(x,y+4,z-1,x,y+4,z+1,"light_gray_concrete")
fill(74,3,84,74,5,88,"black_stained_glass")
for i in range(5):
    fill(91+i,6+i,89,96,6+i,89,"red_terracotta")
    fill(82+i,2,89+i,86+i,2,89+i,"light_gray_concrete")
fill(81,1,82,85,1,83,"stone_bricks")
for x,z in [(78,83),(81,90),(86,87),(96,83),(91,92),(97,87),(93,85)]:
    put(x,1,z,"black_concrete")
    put(x+1,1,z,"cobbled_deepslate")
# Radio mast, barrier control and final tunnel. Keep the stage direction clear.
fill(106,1,67,112,4,73,"air")
for z in (74,82):
    for x in (102,116):lamp(x,z)
tunnel(109,92,105,6,"deepslate_bricks")
for x in (99,119):
    fill(x,1,89,x,9,94,"stone_bricks")
    fill(x,8,89,x,8,94,"red_concrete")
fill(99,9,89,119,9,90,"stone_bricks")
for x in range(100,120):
    put(x,8,89,"yellow_concrete" if x%4<2 else "black_concrete")
fill(104,1,90,105,2,92,"iron_block")
put(105,3,91,"red_concrete")
for x in (102,116):
    for z in (91,105):put(x,5,z,"sea_lantern")

# End arena. Both sides have disused ticket booths, guard rails and a canopy.
level(58,98,100,122,"andesite")
road(58,100,111)
for z in (101,118):
    for x in (63,82):
        fill(x,1,z,x+3,3,z+2,"white_concrete")
        fill(x,2,z,x+3,2,z+2,"gray_stained_glass")
        fill(x-1,4,z-1,x+4,4,z+3,"green_terracotta")
        fill(x+2,5,z+1,x+2,8,z+1,"iron_block")
        for step in (1,2,3):
            put(x+3+step,1,z+1,"yellow_concrete" if step%2 else "polished_deepslate")
fill(62,9,100,87,9,121,"gray_concrete")
fill(67,9,104,80,9,117,"light_gray_stained_glass")
for x in (65,84):
    fill(x,8,101,x,8,120,"green_terracotta")
    for z in range(102,120,4):put(x,8,z,"sea_lantern")
for z in (105,117):
    for x in range(8,54,6):
        fill(x,1,z,x+3,1,z,"stone_bricks")
        put(x,2,z,"red_terracotta")
for x in (13,21):
    for z in (107,115):lamp(x,z)
for x in range(13,22):
    for z in range(107,116):
        if 3.25<hypot(x-17,z-111)<4.6:put(x,0,z,"white_concrete")
for z in (109,113):fill(15,0,z,19,0,z,"yellow_concrete")
fill(17,0,109,17,0,113,"yellow_concrete")
for x,z in [(12,10),(28,18),(43,10),(66,18),(86,10),(112,32),(94,40),(44,39),(9,46),
            (19,72),(48,82),(73,74),(94,82),(105,86),(115,107),(55,108),(31,115)]:lamp(x,z)


# Chapter props sit at the roadside rather than on top of cinematic/interaction anchors.
# Numbered rescue convoy: white ambulance, broken side windows, missing right rear panel.
level(27,5,40,10,"andesite")
for x in range(28,40):
    fill(x,2,6,x,2,9,"light_gray_concrete")
    for z in (6,9):
        put(x,3,z,"red_terracotta")
        put(x,4,z,"white_concrete" if x in (28,32,37,39) else "gray_stained_glass")
    fill(x,5,6,x,5,9,"white_concrete")
for x in (30,37):
    for z in (6,9):put(x,1,z,"black_concrete")
fill(28,3,7,28,4,8,"gray_stained_glass")
fill(33,3,9,35,4,9,"air")
fill(31,6,7,31,6,8,"red_stained_glass")
put(29,2,9,"sea_lantern")
put(37,4,9,"red_concrete")
put(37,5,9,"red_concrete")
put(37,3,9,"red_concrete")
for x in (36,38):put(x,4,9,"red_concrete")
# Clinic triage desk and portable crafting bench.
fill(52,1,18,54,1,18,"white_concrete")
put(53,2,18,"red_concrete")
put(58,1,18,"white_wool")
put(59,1,18,"white_wool")
fill(78,1,17,82,1,17,"oak_planks")
put(80,1,17,"crafting_table")
put(78,2,17,"iron_block")
put(82,2,17,"bookshelf")
for x in (77,83):fill(x,1,17,x,4,17,"log")
fill(77,4,17,83,4,18,"green_terracotta")
put(80,3,18,"glowstone")
# Directional landmarks by the side of the lane, lit even at midnight.
for x,z in [(12,17),(57,17),(98,39),(62,40),(33,46),(18,55),(25,74),(61,74),(109,74),(74,108)]:
    put(x,0,z,"sea_lantern")
for x,z in [(113,76),(114,76),(113,75),(114,75)]:
    put(x,1,z,"polished_deepslate")
put(113,2,75,"sea_lantern")
fill(114,2,76,114,6,76,"iron_bars")
put(114,7,76,"red_concrete")
fill(114,5,75,114,5,77,"iron_bars")
# Northbound transport coach in the lay-by. A clear front window frames the empty seat.
level(10,117,27,122,"gray_concrete")
fill(11,2,118,24,2,121,"light_gray_concrete")
for z in (118,121):
    for x in (13,21,22):put(x,1,z,"black_concrete")
    fill(11,3,z,24,3,z,"green_terracotta")
    fill(11,4,z,24,5,z,"gray_stained_glass")
    for x in range(11,25,3):fill(x,4,z,x,5,z,"green_terracotta")
fill(11,6,118,24,6,121,"white_concrete")
fill(11,3,119,11,5,120,"light_gray_stained_glass")
fill(24,3,119,24,5,120,"green_terracotta")
fill(14,3,118,15,5,118,"air")
put(14,1,117,"andesite")
for x in (16,18,20,22):
    put(x,3,120,"spruce_planks")
    put(x,4,120,"spruce_planks")

# Keep three blocks of player/vehicle clearance at every bend. Guide chevrons are flush
# with the walking surface, so they never catch the escort or interactable crates.
for x,X,z,Z in [(7,116,12,16),(108,112,14,43),(12,117,41,45),(12,16,43,78),
                (14,111,76,80),(107,111,78,111),(8,119,109,113)]:
    fill(x,1,z,X,3,Z,"air")
for x,z,dx,dz in [(23,14,1,0),(45,14,1,0),(70,14,1,0),(91,14,1,0),
                  (110,31,0,1),(92,43,-1,0),(73,43,-1,0),(44,43,-1,0),
                  (20,43,-1,0),(14,70,0,1),(30,78,1,0),(49,78,1,0),
                  (70,78,1,0),(97,78,1,0),(109,86,0,1),(109,103,0,1),
                  (94,111,-1,0),(57,111,-1,0),(33,111,-1,0)]:
    for step in range(-2,3):
        put(x-abs(step)*dx-step*dz,0,z-abs(step)*dz+step*dx,"yellow_concrete")

# North frontage opposite the workshop. Keep all three interiors in sector 02
# and leave the through road z=12..16 and the mountain's outer wall untouched.
# The story places the common crates at runtime; don't bake loot or entities.
def old_frontage():
    level(65,3,94,9,"andesite")
    # The cut hillside doubles as the rear wall. The lane at x=86 keeps its lamp.
    fill(65,1,3,94,6,3,"stone_bricks")
    for x,X,wall,deck,door in [(66,75,"brick_block","oak_planks",70),
                               (77,84,"yellow_terracotta","smooth_stone",79),
                               (87,94,"white_concrete","quartz_block",89)]:
        fill(x,0,3,X,0,9,deck)
        for side in (x,X):
            fill(side,1,3,side,5,9,wall)
        fill(x,1,9,X,4,9,wall)
        fill(x+1,2,9,X-1,3,9,"light_gray_stained_glass")
        fill(door,1,9,door+1,3,9,"air")
        fill(x,5,3,X,5,9,"spruce_planks" if x==66 else "polished_deepslate")
        put(door,4,9,"glowstone")
        put(door,4,6,"sea_lantern")

    # Abandoned house. The red journal sits on the desk facing the street.
    for x in (66,69,72,75):
        fill(x,1,9,x,7,9,"log")
    fill(67,1,8,69,1,8,"spruce_planks")
    put(68,2,8,"red_carpet")
    put(67,2,8,"glowstone")
    fill(67,1,4,67,3,5,"bookshelf")
    fill(73,1,8,74,1,8,"white_wool")
    put(74,1,8,"red_wool")
    # A two-wide eastbound staircase, with an open stairwell and full landing.
    blocks["attic_step"]=index(state("oak_stairs",weirdo_direction=n.Int(0),upside_down_bit=n.Byte(0)))
    fill(69,5,4,73,5,5,"air")
    for rise in range(5):
        if rise:fill(69+rise,1,4,69+rise,rise,5,"spruce_planks")
        fill(69+rise,rise+1,4,69+rise,rise+1,5,"attic_step")
    for x in (66,75):fill(x,6,3,x,8,9,"brick_block")
    for z in (3,9):
        fill(67,6,z,74,8,z,"oak_planks")
        fill(70,6,z,71,7,z,"gray_stained_glass")
    for x in range(65,77):
        y=8+min(x-65,76-x)
        fill(x,y,2,x,y,10,"deepslate_tiles")
        if y>9:
            for z in (3,9):fill(x,9,z,x,y-1,z,"spruce_planks")
    fill(69,6,6,71,6,6,"spruce_planks")
    fill(67,6,7,67,7,8,"bookshelf")
    put(67,7,6,"glowstone")
    fill(73,6,8,74,6,8,"oak_planks")
    put(74,7,8,"glowstone")
    # Convenience store: faded striped awning, broken glazing, empty till,
    # and a central aisle leading behind the shelves to the supply crate.
    for x in range(77,85):
        fill(x,4,9,x,4,10,"red_terracotta" if x%2 else "white_wool")
    fill(79,4,9,80,4,9,"glowstone")
    fill(77,6,3,84,6,3,"stone_bricks")
    fill(78,1,4,78,2,7,"bookshelf")
    fill(81,1,6,82,2,6,"bookshelf")
    put(82,2,6,"spruce_planks")
    fill(82,1,8,83,1,8,"oak_planks")
    put(83,2,8,"black_concrete")
    put(81,2,9,"air")
    put(83,3,4,"sea_lantern")
    # Pharmacy: illuminated green cross, dispensary counter, frosted cabinets.
    fill(87,4,9,94,4,10,"green_terracotta")
    fill(89,4,9,90,4,9,"sea_lantern")
    fill(88,5,9,92,7,9,"white_concrete")
    fill(89,6,9,91,6,9,"lime_concrete")
    fill(90,5,9,90,7,9,"lime_concrete")
    put(90,6,9,"sea_lantern")
    fill(88,1,4,88,3,7,"iron_block")
    fill(88,2,5,88,2,7,"light_blue_stained_glass")
    fill(91,1,7,93,1,7,"quartz_block")
    put(93,2,7,"red_terracotta")
    fill(90,1,4,93,1,4,"white_concrete")
    fill(90,2,4,93,2,4,"light_blue_stained_glass")
    put(92,3,4,"sea_lantern")
old_frontage()

# Adapt a static window bay from the bundled 六分街 (Licraft漓清) C street,
# pvp_surface/city_160_38_224 [14:30,11:21,15:18], facing the school corridor.
front=n.load(Path(__file__).with_name("liufenjie_school_front.mcstructure"),byteorder="little")
layer=front["structure"]
tiles=np.array(layer["block_indices"][0]).reshape(front["size"])
table=[index(s) for s in layer["palette"]["default"]["block_palette"]]
face=world[52:68,1:11,35:38]
face[tiles>=0]=np.array(table)[tiles[tiles>=0]]
# The broadcast desk, signal lamps and painted circle leave the corridor open.
for x in range(55,66):
    for z in range(38,49):
        r=hypot(x-60,z-43)
        if (x,z)!=(62,40) and 3.5<=r<4.5:put(x,0,z,"yellow_concrete")
for x in (56,64):
    for z in (40,46):put(x,0,z,"sea_lantern")
fill(58,1,46,62,1,46,"polished_deepslate")
put(59,2,46,"black_concrete")
put(60,2,46,"sea_lantern")
put(61,2,46,"jukebox")
for x in (57,63):
    fill(x,1,46,x,3,46,"black_concrete")
    put(x,4,46,"red_stained_glass")
# High lintel so the player can see the vehicles down the east approach.
fill(72,4,41,72,5,45,"air")

# Bake per-tile palettes. Index -1 leaves cells already cleared by prepareArena alone.
def save_sector(i):
    x,z=(i%4)*32,(i//4)*32
    tile=world[x:x+32,:,z:z+32]
    used,dense=np.unique(tile.reshape(-1),return_inverse=True)
    assert used[0]==0
    layers=n.List[n.List]([n.List[n.Int]((dense.reshape(-1)-1).tolist()),n.List[n.Int]([-1]*tile.size)])
    default=n.Compound({"block_palette":n.List[n.Compound]([palette[j] for j in used[1:]]),
                        "block_position_data":n.Compound()})
    root=n.File({"format_version":n.Int(1),"size":n.List[n.Int](list(tile.shape)),
        "structure":n.Compound({"block_indices":layers,"entities":n.List[n.Compound]([]),
           "palette":n.Compound({"default":default})}),"structure_world_origin":n.List[n.Int]([0,0,0])},
        byteorder="little",gzipped=False)
    root.save(OUT/f"sector_{i:02d}.mcstructure")
if __name__=="__main__":
    OUT.mkdir(exist_ok=True)
    for sector in range(16):save_sector(sector)
    print("Baked 16 Dawn Valley sectors:",np.count_nonzero(world),"placed blocks.")
