"""Bake three 96m environments into chunk-aligned Bedrock tiles. Python 3.10+, nbtlib and numpy."""
from pathlib import Path
from random import Random
import numpy as np
import nbtlib as n

ROOT = Path(__file__).resolve().parents[1] / 'daily_events_bp/structures/daily_dungeon'
OUT = ROOT/'alliance_early'
OUT.mkdir(exist_ok=True)
rng = Random(711)
cube = np.zeros((96, 26, 96), dtype=np.int32)
palette = []
cache = {}

def lookup(entry):
    key = entry.snbt()
    if key not in cache:
        cache[key] = len(palette)
        palette.append(entry)
    return cache[key]

def mat(name):
    if name not in cache:
        cache[name] = lookup(n.Compound({'name': n.String('minecraft:'+name),
            'states': n.Compound(), 'version': n.Int(18168865)}))
    return cache[name]

assert mat('air') == 0

def box(x, y, z, X, Y, Z, name):
    assert 0 <= x <= X < 96 and 0 <= y <= Y < 26 and 0 <= z <= Z < 96
    cube[x:X+1,y:Y+1,z:Z+1] = mat(name)

def dot(x, y, z, name):
    cube[x,y,z] = mat(name)

def paste(name,x,z):
    raw=n.load(ROOT/'imports'/(name+'.mcstructure'),byteorder='little')
    data=raw['structure']
    ids=np.array(data['block_indices'][0]).reshape(raw['size'])
    vals=np.array([lookup(s) if str(s['name'])!='minecraft:air' else 0
                   for s in data['palette']['default']['block_palette']]+[0])[ids]
    sx,sy,sz=ids.shape
    dst=cube[x:x+sx,:sy,z:z+sz]
    dst[vals>0]=vals[vals>0]

def save(name):
    for i in range(9):
        x,z=i%3*32,i//3*32
        tile=cube[x:x+32,:,z:z+32]
        used,dense=np.unique(tile.reshape(-1),return_inverse=True)
        assert used[0]==0 and np.all(tile[:,0,:])
        layers=n.List[n.List]([n.List[n.Int]((dense.reshape(-1)-1).tolist()),n.List[n.Int]([-1]*tile.size)])
        default=n.Compound({'block_palette':n.List[n.Compound]([palette[j] for j in used[1:]]),
                            'block_position_data':n.Compound()})
        root=n.File({'format_version':n.Int(1),'size':n.List[n.Int](list(tile.shape)),
            'structure':n.Compound({'block_indices':layers,'entities':n.List[n.Compound]([]),
               'palette':n.Compound({'default':default})}),'structure_world_origin':n.List[n.Int]([0,0,0])},
            byteorder='little',gzipped=False)
        root.save(OUT/f'{name}_{i}.mcstructure')

def base():
    cube.fill(0)
    for x in range(96):
        for z in range(96):
            dot(x,0,z,rng.choice(['andesite']*7+['stone','tuff','stone_bricks']))
    for a in [0,95]:
        box(a,1,0,a,6,95,'deepslate_bricks')
        box(0,1,a,95,6,a,'deepslate_bricks')
        for t in range(4,93,8):
            box(a,1,t,a,7,t,'polished_andesite')
            box(t,1,a,t,7,a,'polished_andesite')
            dot(a,5,t,'sea_lantern')
            dot(t,5,a,'sea_lantern')

def lamp(x,z):
    box(x,1,z,x,5,z,'iron_bars')
    dot(x,6,z,'glowstone')
    dot(x,7,z,'polished_deepslate')

def road(x,z,end,vertical=True):
    for t in range(z if vertical else x,end+1):
        for a in range(-7,8):
            m='gray_concrete'
            if abs(a)==7: m='smooth_stone'
            elif abs(a)==6: m='light_gray_concrete'
            elif a==0 and t%7<4: m='yellow_terracotta'
            elif rng.random()<.08: m=rng.choice(['stone','polished_deepslate'])
            dot(x+a if vertical else t,0,t if vertical else z+a,m)

def room(x,z,X,Z,trim,wall='white_concrete',h=6):
    box(x,0,z,X,0,Z,'smooth_stone')
    for a in (x,X):
        box(a,1,z,a,h,Z,wall)
        box(a,2,z+2,a,3,Z-2,'light_gray_stained_glass')
        box(a,4,z,a,4,Z,trim)
        for t in range(z+2,Z,6): box(a,1,t,a,h,t,wall)
    for a in (z,Z):
        box(x,1,a,X,h,a,wall)
        box(x+2,2,a,X-2,3,a,'light_gray_stained_glass')
        box(x,4,a,X,4,a,trim)
        for t in range(x+2,X,6): box(t,1,a,t,h,a,wall)
    box(x,h,z,X,h,Z,'polished_deepslate')
    for u in range(x+3,X-1,7):
        for v in range(z+3,Z-1,7): box(u,h-1,v,u+1,h-1,v,'sea_lantern')
    for a in [x+2,X-3]:box(a,h+1,z+2,a+1,h+1,z+4,'stone_bricks')

def opening(x,z,side=False,r=2):
    a,b=(0,r) if side else (r,0)
    box(x-a,1,z-b,x+a,3,z+b,'air')
    box(x-a,4,z-b,x+a,4,z+b,'yellow_terracotta')
    dot(x,4,z,'sea_lantern')

def desk(x,z):
    box(x-2,1,z,x+2,1,z,'spruce_planks')
    dot(x-1,2,z,'black_concrete')
    dot(x+1,2,z,'jukebox')

def bus(x,z):
    for side in [x-2,x+2]:
        for wheel in [z+2,z+10]:dot(side,1,wheel,'black_concrete')
        box(side,2,z,side,4,z+12,'yellow_terracotta')
        box(side,3,z+1,side,3,z+11,'gray_stained_glass')
        for w in range(z+2,z+11,3):dot(side,3,w,'black_concrete')
        dot(side,2,z,'sea_lantern')
    box(x-1,1,z,x+1,1,z+12,'gray_concrete')
    box(x-2,5,z,x+2,5,z+12,'white_concrete')
    for end in [z,z+12]:
        box(x-1,2,end,x+1,2,end,'yellow_terracotta')
        box(x-1,3,end,x+1,4,end,'light_blue_stained_glass')
    box(x+2,2,z+1,x+2,4,z+2,'air')

def harbor():
    base()
    road(44,2,92)
    road(2,66,86,False)
    for z in [9,24,42,55,78,90]:
        for x in [36,52]:lamp(x,z)
    paste('deadzone/police_station',9,3)
    paste('deadzone/industrial_0_1',57,3)
    paste('rands/house3',4,35)
    paste('deadzone/radio_tower',6,73)
    room(24,28,34,49,'green_terracotta','brick_block')
    opening(34,37,True)
    desk(29,31)
    box(25,1,46,30,2,47,'bookshelf')
    room(56,28,75,51,'orange_terracotta')
    opening(56,38,True)
    desk(65,32)
    for x in [59,66,73]:box(x,1,48,x,3,49,'bookshelf')
    for z in (29,36,43,50):
        box(80,1,z,90,3,z+4,'red_terracotta' if z%2 else 'cyan_terracotta')
        for x in range(81,91,2):box(x,1,z,x,3,z,'polished_deepslate')
    room(5,52,26,57,'blue_concrete',h=5)
    opening(26,55,True,1)
    for x in (8,14,20):dot(x,1,54,'iron_block')
    for x in (30,58):
        box(x,1,54,x+3,1,55,'cobblestone_wall')
        box(x,1,77,x+3,1,78,'polished_deepslate')
    box(73,0,74,94,0,94,'blue_stained_glass')
    for x in [76,87]:
        box(x,0,72,x+3,0,89,'spruce_planks')
        for z in (75,84,89):dot(x,1,z,'oak_log')
    bus(63,79)
    # Pier crane and suspended cargo over the water.
    box(89,1,77,91,16,79,'yellow_terracotta')
    box(76,16,77,93,17,79,'yellow_terracotta')
    box(80,11,78,80,15,78,'iron_bars')
    box(78,8,76,82,10,80,'red_terracotta')
    save('harbor')

def clinic():
    base()
    road(2,10,93,False)
    for x in (6,27,60,89): lamp(x,4)
    paste('rands/house5',3,18)
    paste('rands/house4',76,18)
    room(23,18,71,46,'cyan_terracotta',h=8)
    opening(47,18)
    box(43,7,17,51,7,17,'red_concrete')
    box(47,5,17,47,10,17,'red_concrete')
    for x in (35,59):
        box(x,1,19,x,7,45,'quartz_bricks')
        opening(x,31,True)
        opening(x,42,True,1)
    desk(47,29)
    desk(29,26)
    for x in (39,54):
        for z in (23,27,31,35):box(x,1,z,x+1,1,z,'spruce_planks')
    for z in (23,27,36,40):
        box(61,1,z,64,1,z+1,'white_wool')
        box(61,1,z,61,2,z+1,'iron_block')
        dot(64,1,z,'red_terracotta')
    for z in range(33,45,4): box(25,1,z,27,3,z,'bookshelf')
    opening(47,46)
    # Closed shaft with a second opening behind the cabin.
    for x in [43,51]:box(x,1,47,x,6,56,'iron_block')
    box(43,6,47,51,6,55,'gray_concrete')
    box(44,1,47,50,5,47,'iron_block')
    opening(47,47)
    for x in (44,50):dot(x,3,53,'red_stained_glass')
    box(45,5,50,49,5,50,'sea_lantern')
    room(9,56,86,91,'red_terracotta','polished_deepslate',h=10)
    opening(47,56)
    for x in (32,63):
        box(x,1,57,x,9,90,'gray_concrete')
        opening(x,66,True)
        opening(x,83,True)
    for x in (11,80):
        for z in range(59,90,5):
            box(x,1,z,x+4,2,z+2,'iron_block')
            box(x+1,2,z,x+3,2,z+2,'gray_concrete')
    for x in (36,58):
        for z in (62,86):
            box(x,1,z,x+1,9,z+1,'stone_bricks')
            box(x,3,z,x+1,3,z+1,'yellow_terracotta')
    for x in (21,71):desk(x,76)
    for z in [59,89]:
        box(35,1,z,59,1,z,'deepslate_tiles')
        for x in range(36,59,4):dot(x,2,z,'cyan_stained_glass')
    # Cold room floor markings terminate at the patient bay.
    for z in range(59,87,2):dot(47,0,z,'red_terracotta')
    save('clinic')

def convoy():
    base()
    for x in (16,77):road(x,2,92)
    road(9,76,84,False)
    road(9,44,68,False)
    for x in (7,25,68,86):
        for z in (8,31,58,88):lamp(x,z)
    room(34,6,62,27,'red_terracotta','brick_block')
    opening(34,17,True)
    opening(62,17,True)
    desk(39,12)
    for x in (40,47,54):box(x,1,22,x+2,2,23,'spruce_planks')
    box(25,6,6,34,6,26,'yellow_terracotta')
    for z in [8,15,23]:
        box(29,1,z,29,5,z,'iron_block')
        dot(29,2,z,'red_concrete')
        dot(28,5,z,'sea_lantern')
    for z in (37,51):box(38,1,z,63,1,z,'stone_brick_wall')
    box(44,0,28,54,0,67,'blue_stained_glass')
    road(37,44,63,False)
    for x in (39,57):
        for z in (37,51):
            box(x,1,z,x+1,10,z+1,'polished_andesite')
            dot(x,11,z,'glowstone')
        box(x,10,37,x+1,10,52,'polished_deepslate')
    room(28,53,41,66,'orange_terracotta','gray_concrete')
    opening(28,59,True)
    desk(34,56)
    room(55,54,66,66,'blue_concrete','brick_block')
    opening(61,66)
    desk(60,57)
    for x in (30,43,56):
        box(x,1,86,x+9,4,91,'green_terracotta' if x==43 else 'red_terracotta')
        for u in range(x+1,x+9,2):box(u,1,86,u,4,86,'polished_deepslate')
    # Quarantine gate and delivery shelter.
    for x in (70,84):box(x,1,6,x,7,6,'iron_block')
    box(70,7,5,84,8,7,'green_terracotta')
    for x in range(71,85,3):dot(x,7,5,'sea_lantern')
    box(75,8,5,79,8,5,'white_concrete')
    box(77,7,5,77,9,5,'white_concrete')
    save('convoy')

if __name__=='__main__':
    harbor()
    clinic()
    convoy()
    print('Baked 27 Alliance sectors')
