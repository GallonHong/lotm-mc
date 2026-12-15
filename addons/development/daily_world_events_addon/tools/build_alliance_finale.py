"""Build two self-contained 120 m finale maps. Requires numpy, nbtlib and Node."""
from pathlib import Path
from collections import deque
from math import hypot, sin
import subprocess
import json
import numpy as np
import nbtlib as n

BP = Path(__file__).resolve().parents[1] / 'daily_events_bp'
OUT = BP / 'structures/daily_dungeon/finale'
OUT.mkdir(parents=True, exist_ok=True)
palette = []
lookup = {}

def register(entry):
    key = entry.snbt()
    if key not in lookup:
        lookup[key] = len(palette)
        palette.append(entry)
    return lookup[key]

def material(name):
    return register(n.Compound({'name': n.String('minecraft:'+name), 'states': n.Compound(), 'version': n.Int(18168865)}))

kinds = {'air': material('air')}
a = np.zeros((120,26,120), dtype=np.int32)
def fill(x,y,z,X,Y,Z,name):
    if name not in kinds:
        kinds[name] = material(name)
    assert 0 <= x <= X < 120 and 0 <= z <= Z < 120 and 0 <= y <= Y < 26
    a[x:X+1,y:Y+1,z:Z+1] = kinds[name]

def put(x,y,z,b):
    fill(x,y,z,x,y,z,b)

def paste(path,x,y,z):
    obj = n.load(path, byteorder='little')
    data = obj['structure']
    table = [register(s) if str(s['name'])!='minecraft:air' else 0 for s in data['palette']['default']['block_palette']]
    src = np.array(table+[0])[np.array(data['block_indices'][0]).reshape(obj['size'])]
    X,Y,Z = src.shape
    dest = a[x:x+X,y:y+Y,z:z+Z]
    dest[src>0] = src[src>0]

def imported(key,x,z,y=1):
    paste(OUT.parent/'imports'/(key+'.mcstructure'),x,y,z)

def road(z,start=2,end=117):
    fill(start,0,z-6,end,0,z+6,'gray_concrete')
    for d in [-6,6]:
        fill(start,0,z+d,end,0,z+d,'white_concrete')
    for x in range(start,end-2,6):
        fill(x,0,z,x+2,0,z,'yellow_terracotta')
    for x in [24,89]:
        for d in range(-5,6,2):
            fill(x,0,z+d,x+3,0,z+d,'light_gray_concrete')

def beacon(x,z):
    fill(x,1,z,x,4,z,'iron_bars')
    put(x,5,z,'sea_lantern')
    put(x,6,z,'black_concrete')

def ring(x,z,r,b):
    for i in range(-r,r+1):
        for j in range(-r,r+1):
            if r-.8 < hypot(i,j) <= r:
                put(x+i,0,z+j,b)

def barrier():
    for edge in (0,119):
        fill(0,1,edge,119,10,edge,'polished_deepslate')
        fill(edge,1,0,edge,10,119,'polished_deepslate')

def city():
    a.fill(0)
    fill(0,0,0,119,0,119,'smooth_stone')
    barrier()
    for x in (16,99):
        fill(x-6,0,2,x+6,0,117,'gray_concrete')
        for z in range(4,115,6):
            fill(x,0,z,x,0,z+2,'yellow_terracotta')
    for z in (16,52,94):
        road(z)
    # Six Street window bays on the north and south perimeter.
    for x in range(4,109,16):
        for z in (2,115):
            for y in (1,11):
                paste(Path(__file__).with_name('liufenjie_school_front.mcstructure'),x,y,z)
            fill(x,21,z,x+15,21,z+2,'stone_bricks')
    for x in [2,117]:
        for z in range(7,110,12):
            h=12 + z%13
            fill(x,1,z,x,h,z+10,'brick_block')
            for y in range(3,h-1,4):
                for i in (2,6):
                    fill(x,y,z+i,x,y+1,z+i+2,'gray_stained_glass')
                    put(x,y,z+i+1,'sea_lantern')
    for x,z,key in [(26,27,'deadzone/police_station'),(48,27,'rands/house10'),(69,27,'rands/house1c'),
                    (28,63,'deadzone/radio_tower'),(68,61,'rands/house4'),(92,61,'rands/house11')]:
        imported(key,x,z,0)
        fill(x,0,z,x+15,0,z+15,'stone_bricks')
    for x,z,key in [(11,21,1),(57,8,2),(103,34,4),(81,55,1),(36,45,2),(9,70,4),(41,88,3),(26,104,1)]:
        imported('rands/cars'+str(key),x,z)
    for z in (9,23,45,59,87,101):
        for x in (7,29,51,73,95,112):
            beacon(x,z)
    fill(18,1,20,20,2,20,'spruce_planks')
    put(19,3,20,'sea_lantern')
    # Speaker gantries are switched off in sequence at runtime.
    for x,z in [(40,20),(82,20),(86,48),(40,48),(24,81)]:
        fill(x,1,z,x,6,z,'polished_deepslate')
        fill(x-1,5,z,x+1,6,z,'black_concrete')
        for i in (-1,1):
            put(x+i,5,z,'jukebox')
        put(x,7,z,'sea_lantern')
    for x,z in [(17,16),(93,52),(59,52),(16,79),(65,94),(100,94)]:
        ring(x,z,5,'yellow_terracotta')
    # The open-air broadcast square must have clearance for the tall boss.
    for x in (60,88,106):
        for z in (83,108):
            fill(x-1,1,z,x+1,1,z,'stone_bricks')
            put(x,2,z,'red_stained_glass')
    for x in range(36,85,4):
        fill(x,1,110,x,3,110,'iron_bars')
    for x in (54,78):
        fill(x,1,69,x,10,69,'iron_bars')
        put(x,11,69,'sea_lantern')
    fill(54,9,69,78,9,69,'black_concrete')

def wall(z,gap):
    fill(1,1,z,118,8,z,'gray_concrete')
    fill(1,4,z,118,4,z,'cyan_terracotta')
    fill(gap-4,1,z,gap+4,5,z,'air')
    for x in (gap-5,gap+5):
        fill(x,1,z,x,6,z,'yellow_terracotta')
        put(x,5,z,'sea_lantern')
    for x in range(5,114,12):
        if abs(x-gap)>8:
            fill(x-2,2,z,x+2,3,z,'light_gray_stained_glass')

def tank(x,z,h,tint):
    for y in (1,h):
        fill(x-1,y,z-1,x+1,y,z+1,'polished_deepslate')
        put(x,y,z,'sea_lantern')
    fill(x-1,2,z-1,x+1,h-1,z+1,tint+'_stained_glass')
    fill(x,2,z,x,h-1,z,'red_terracotta')
    put(x,h-2,z,'shroomlight')

def lab():
    a.fill(0)
    fill(0,0,0,119,0,119,'smooth_stone')
    barrier()
    for x in range(1,119):
        for z in range(1,26):
            d = min(z,x,119-x)
            h = round(max(0,7-d)*(1.6+.6*sin(.3*x)+.3*sin(.7*z)))
            fill(x,0,z,x,h,z,'andesite')
            put(x,h,z,'snow')
    road(14,7,112)
    imported('rands/cars2',24,7)
    imported('rands/cars3',82,19)
    for x in (12,36,64,92,110):
        beacon(x,21)
    for x in (40,72):
        fill(x,1,7,x,5,9,'polished_deepslate')
        fill(x,1,19,x,5,21,'polished_deepslate')
        fill(x,6,7,x,6,21,'yellow_terracotta')
        put(x,5,14,'sea_lantern')
    # Ducts, lab lighting and the painted navigation stripe.
    fill(1,9,26,118,9,54,'polished_deepslate')
    fill(1,12,77,118,12,118,'polished_deepslate')
    for z,y in [(30,8),(40,8),(49,8),(82,11),(96,11),(110,11)]:
        for x in range(6,115,10):
            fill(x,y,z,x+3,y,z,'sea_lantern')
            fill(x,y,z+1,x+3,y,z+1,'iron_bars')
    for z,gap in [(26,100),(54,16),(77,101)]:
        wall(z,gap)
    for x in (36,63,88):
        for z,Z in [(27,36),(46,53)]:
            fill(x,1,z,x,8,Z,'light_gray_concrete')
            fill(x,2,z,x,4,Z,'cyan_stained_glass')
            fill(x,1,z+3,x,4,z+5,'air')
    for x in (23,49,75,99):
        for z in (30,50):
            tank(x,z,6,'lime' if z==50 else 'cyan')
    for x in range(10,109,6):
        fill(x,0,41,x+2,0,41,'cyan_terracotta')
    # Paired bunks, personal lockers and a control desk for each shift.
    for x in (66,78,83):
        fill(x,1,28,x+1,1,31,'cyan_terracotta')
        fill(x,1,28,x+1,1,28,'white_concrete')
        fill(x,1,27,x,4,27,'iron_bars')
        fill(x,1,32,x,4,32,'iron_bars')
        fill(x,4,28,x+1,4,31,'cyan_terracotta')
        fill(x,4,28,x+1,4,28,'white_concrete')
        fill(x+2,1,28,x+2,3,29,'polished_andesite')
    for x in (12,40,70,92):
        fill(x,1,48,x+3,1,48,'light_gray_concrete')
        for dx in (0,2):
            put(x+dx,2,48,'black_concrete')
            put(x+dx,3,48,'sea_lantern')
    # A backing board for each wall notice, bolted to the ground.
    for x,z in [(48,19),(39,57),(39,105)]:
        fill(x-1,1,z,x+1,2,z,'spruce_planks')
        put(x,3,z,'sea_lantern')
    # Reconstructed fragment of Dawn Valley, preserving its original road and red cross.
    road(66,4,114)
    for x in (8,28,48,68,88,108):
        for z in (59,73):
            beacon(x,z)
    fill(34,1,55,52,6,55,'white_concrete')
    fill(41,5,56,45,5,56,'red_concrete')
    fill(43,3,56,43,7,56,'red_concrete')
    for x in (57,59,61,63,65):
        fill(x,1,75,x,6,75,'iron_bars')
    for x in (70,78):
        fill(x,1,56,x,16,56,'quartz_block')
        for y in (3,7,11,15):
            fill(x,y,56,x,y+1,56,'red_concrete')
    for y in (8,13,16):
        fill(70,y,56,78,y,56,'red_concrete')
        put(74,y,56,'sea_lantern')
    # Containment and reactor below the second bulkhead.
    for x in (114,91,68,47,21,7):
        for z in (81,113):
            tank(x,z,8,'purple' if x<50 else 'red')
    for x in (52,82):
        for z,Z in [(78,90),(102,118)]:
            fill(x,1,z,x,11,Z,'deepslate_tiles')
            fill(x,2,z,x,4,Z,'red_stained_glass')
        fill(x,6,91,x,11,101,'deepslate_tiles')
        fill(x,5,91,x,5,101,'red_terracotta')
    for x in (29,67,99):
        for r in (8,12):
            ring(x,96,r,'red_terracotta' if r==12 else 'black_concrete')
        for i in [-9,9]:
            for j in [-9,9]:
                put(x+i,0,96+j,'sea_lantern')
    for x in (6,12):
        fill(x,1,83,x,5,83,'iron_block')
        put(x,5,83,'sea_lantern')
    fill(6,6,83,12,6,83,'yellow_terracotta')

def validate(template):
    clear = (a[:,0,:] != 0) & (a[:,1,:]==0) & (a[:,2,:]==0)
    start = template['entryOffset']
    q = deque([(start['x'],start['z'])])
    visited = set(q)
    assert clear[q[0]]
    while q:
        x,z = q.popleft()
        for pair in [(x-1,z),(x+1,z),(x,z-1),(x,z+1)]:
            if pair not in visited and clear[pair]:
                visited.add(pair)
                q.append(pair)
    bad = []
    for obj in template['checkpoints'] + template['spawnPoints']:
        x,z = obj['offset']['x'],obj['offset']['z']
        if (x,z) not in visited:
            bad.append((obj['id'], x,z))
    for stage in template['stages']:
        for row in stage.get('shots',[]):
            x,y,z = [int(i) for i in row[:3]]
            if a[x,y,z]:
                bad.append(('camera',stage['name'],x,y,z))
    print(len(visited),'walkable tiles;', len(template['stages']),'stages;',len(template['checkpoints']),'objectives')
    assert not bad, bad

def save_sector(key,i):
    x,z=(i%3)*40,(i//3)*40
    tile=a[x:x+40,:,z:z+40]
    used,dense=np.unique(tile.reshape(-1),return_inverse=True)
    assert used[0]==0
    layers=n.List[n.List]([n.List[n.Int]((dense.reshape(-1)-1).tolist()),n.List[n.Int]([-1]*tile.size)])
    default=n.Compound({'block_palette':n.List[n.Compound]([palette[j] for j in used[1:]]),
                        'block_position_data':n.Compound()})
    root=n.File({'format_version':n.Int(1),'size':n.List[n.Int](list(tile.shape)),
        'structure':n.Compound({'block_indices':layers,'entities':n.List[n.Compound]([]),
           'palette':n.Compound({'default':default})}),'structure_world_origin':n.List[n.Int]([0,0,0])},
        byteorder='little',gzipped=False)
    root.save(OUT/f'{key}_{i}.mcstructure')

if __name__=='__main__':
    js = """
import {buildFinale} from './scripts/dungeons/allianceFinale.js';
const templates={siren_blackout:{},mutation_gauntlet:{}};
buildFinale(templates,{cp:(id,name,x,z)=>({id,name,offset:{x,z}}),sp:(id,x,z)=>({id,offset:{x,z}})});
console.log(JSON.stringify(templates));
"""
    desc=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=BP))
    for key,build,template in [('city',city,'siren_blackout'),('lab',lab,'mutation_gauntlet')]:
        build()
        validate(desc[template])
        for i in range(9):
            save_sector(key,i)
