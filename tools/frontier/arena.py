"""101 封锁街区. Local X runs east, Z south. Y=0 is the first walkable level.
Run from the repository root with Python 3.12, nbtlib and numpy.
All the dimensions, path fixtures, structures and preview derive from these voxels.
"""
from pathlib import Path
import json, io, struct, heapq, math
from collections import Counter
import numpy as np
import nbtlib as n

PACK=Path('addons/development/sapi_server_addon/sapi_server_bp')
PVP=PACK/'scripts/modules/pvp'
X,Y,Z=6304,288,6336
W,H=96,80
LOW,HIGH=-8,21
A='air'; TILE='smooth_stone'; WHITE='white_concrete'; GREY='light_gray_concrete'
IRON='iron_block'; DARK='polished_deepslate'; TRIM='polished_andesite'; LAMP='sea_lantern'
WINDOW='light_blue_stained_glass'; WOOD='spruce_planks'; PANEL='sapi:front_panel'; GRID='sapi:front_grate'
ROAD='gray_concrete'; YELLOW='yellow_concrete'; SHADE='deepslate_tiles'; RED='red_concrete'; BLUE='blue_concrete'
NAMES=['旧医院','研究楼','中央便利店','商业中心','居民公寓','地下停车场']
IDS=['A1','A2','C1','B1','B2','C2']
def rotate(p):
    x,y,z=p
    return (W-1-x,y,H-1-z)
north=[(21,0,21),(78,6,18),(47,0,12)]
goals=north[:2]+[(47,0,40)]+[rotate(q) for q in north[:2]]+[(48,-6,39)]
vertical={id:(x,6 if y==0 else 0,z) for id,(x,y,z) in zip(IDS,goals)}
spawns=[(47,0,3),(48,0,76)]
def world(q):
    x,y,z=q
    return [X+x,Y+y,Z+z]
def position(q):
    x,y,z=world(q)
    return dict(x=x+.5,y=y,z=z+.5)
def compact(a):
    return json.dumps(a,ensure_ascii=False,separators=(',',':'))
def save(path,data):
    path.parent.mkdir(exist_ok=True,parents=True)
    if isinstance(data,bytes):path.write_bytes(data)
    else:path.write_text(data,encoding='utf8',newline='\n')
palette=[]
def index(name):
    if name not in palette:palette.append(name)
    return palette.index(name)
volume=np.full((W,HIGH-LOW+1,H),index(A),dtype=np.int16)
turn=False
def pos(x,y,z):
    return rotate((x,y,z)) if turn else (x,y,z)
def get(x,y,z):
    if not(0<=x<W and 0<=z<H and LOW<=y<=HIGH):return 'outside'
    return palette[volume[x,y-LOW,z]]
def fill(x,x1,y,y1,z,z1,name):
    assert 0<=x<=x1<W and 0<=z<=z1<H and LOW<=y<=y1<=HIGH,(x,x1,y,y1,z,z1,name)
    if turn:x,x1,z,z1=W-1-x1,W-1-x,H-1-z1,H-1-z
    volume[x:x1+1,y-LOW:y1-LOW+1,z:z1+1]=index(name)
def put(x,y,z,b):fill(x,x,y,y,z,z,b)
def outline(x,x1,y,y1,z,z1,b):
    for i in [x,x1]:fill(i,i,y,y1,z,z1,b)
    for i in [z,z1]:fill(x,x1,y,y1,i,i,b)
def stair(x,y,z,dx,dz,width,run):
    # Full steps. Bodies always have at least three free voxels above the tread.
    for i in range(run+1):
        for j in range(width):
            u=x+dx*i+abs(dz)*j;v=z+dz*i+abs(dx)*j
            if i:fill(u,u,y,y+i-1,v,v,TRIM if i%2 else TILE)
            fill(u,u,y+i,y+i+3,v,v,A)
def sign(x,y,z,color,flip=False):
    # A simplified skyline emblem on the corner facade.
    for i in range(-2,3):
        put(x+i,y,z,color)
        if not flip:put(x,y+i,z,color)
        else:put(x+i,y+abs(i),z,color)
def building(x,accent,facade,med):
    # Two stairs, three cross-connections, and fixed paths independent of the timber.
    u=x+27
    fill(x,u,-1,-1,6,29,TILE)
    for h in [0,6]:
        outline(x,u,h,h+3,6,29,WOOD)
        outline(x,u,h+4,h+4,6,29,facade)
        fill(x,u,h+5,h+5,6,29,TRIM if h else TILE)
        for v in [x,u]:
            for i in [6,14,23,29]:fill(v,v,h,h+4,i,i,DARK)
            for i in [9,16,25]:fill(v,v,h+1,h+3,i,i+2,WINDOW)
        for z in [6,29]:
            for i in [x,x+8,x+19,u]:fill(i,i,h,h+4,z,z,DARK)
            for i in [x+2,x+10,x+21]:fill(i,i+4,h+1,h+3,z,z,WINDOW)
            fill(x+1,u-1,h+4,h+4,z,z,accent)
        # L-shaped reception desk; always leave the objective and stairs clear.
        fill(x+1,x+9,h,h+4,14,14,WOOD)
        fill(x+7,x+9,h,h+2,14,14,A)
        fill(x+10,x+10,h,h+4,14,24,WOOD)
        fill(x+10,x+10,h,h+2,16,18,A)
        fill(x+21,u-1,h,h+4,23,23,WOOD)
        fill(x+22,x+24,h,h+2,23,23,A)
        # North examination rooms, service lockers and counters
        fill(x+16,x+16,h,h+4,7,12,WOOD)
        fill(x+16,x+16,h+1,h+3,9,11,WINDOW)
        for i in [x+1,x+2,x+14,x+15]:
            fill(i,i,h,h+1,7,7,'bookshelf' if not med else 'chiseled_tuff')
        for k in (17,21,25):
            fill(x+1,x+2,h,h,k,k+1,WHITE if med else 'polished_granite')
            fill(x+1,x+1,h+1,h+1,k,k+1,accent)
        for k in [12,19]:
            fill(u-4,u-2,h,h,k,k,TRIM)
            put(u-2,h+1,k,accent)
        for a in [x+5,x+13,x+23]:
            for b in [10,18,26]:
                fill(a,a+1,h+4,h+4,b,b,LAMP)
        # Thin cornices and awnings on the two public facades.
        fill(x,u,h+5,h+5,30,30,DARK)
        fill(x,u,h+5,h+5,5,5,DARK)
    for v in [x,u]:
        fill(v,v,0,2,19,21,A)
        fill(v,v,0,2,10,12,A)
    for z in [6,29]:
        for i in [x+5,x+12,x+22]:fill(i,i+2,0,2,z,z,A)
    # Wood-capped steel deck. Outer lanes and both stairheads stay solid.
    for a,b,c,d in [(2,8,15,26),(11,20,14,23),(18,25,8,12),(12,17,8,12),(21,25,15,21)]:
        fill(x+a,x+b,5,5,c,d,PANEL)
    # Preserve columns and light fittings. Clear stair shafts after installing the ceiling.
    for a in [x+4,x+5,x+6,x+20,x+21,x+22]:
        fill(a,a,5,5,8,10,A) if a<x+10 else fill(a,a,5,5,26,28,A)
    stair(x+3,0,8,1,0,3,6)
    stair(x+23,0,26,-1,0,3,6)
    for i in range(x+4,x+8):fill(i,i,5,5,8,10,A)
    for i in range(x+19,x+23):fill(i,i,5,5,26,28,A)
    # Short, offset partitions form two open-ended loops. Keep the core clear.
    for h in (0,6):
        if x==5:
            # Treatment bays and connecting corridor behind reception.
            fill(x+11,x+15,h,h+3,16,16,WOOD)
            fill(x+14,x+15,h+1,h+2,16,16,WINDOW)
            fill(x+20,x+20,h,h+3,17,21,WOOD)
            fill(x+20,x+20,h,h+2,19,20,A)
            fill(x+11,x+14,h,h+3,24,24,WOOD)
            fill(x+6,x+6,h,h+2,18,21,WOOD)
            fill(x+10,x+10,h,h+2,21,22,A)
        else:
            # Lab: staggered sample rooms cut the sightline from the bridge.
            fill(x+11,x+14,h,h+3,14,14,WOOD)
            fill(x+12,x+13,h+1,h+2,14,14,WINDOW)
            fill(x+19,x+19,h,h+3,12,16,WOOD)
            fill(x+17,x+21,h,h+3,22,22,WOOD)
            fill(x+18,x+19,h,h+2,22,22,A)
            fill(x+5,x+8,h,h+3,20,20,WOOD)
            fill(x+10,x+10,h,h+2,22,23,A)
    # Street stair independent from both internal flights and the bridge.
    stair(38 if x==5 else 57,0,24,-1 if x==5 else 1,0,2,6)
    # Recessed street galleries, each accessible through two independent openings.
    lo=x+(20 if x==5 else 1)
    fill(lo,lo+6,5,5,30,32,TRIM)
    for door in (lo+1,lo+4):fill(door,door+1,6,8,29,29,A)
    fill(lo,lo+6,6,6,32,32,WOOD)
    for side in (lo,lo+6):
        fill(side,side,6,6,30,31,TRIM)
        fill(side,side,7,9,30,30,DARK)
        put(side,9,31,LAMP)
    fill(lo,lo+6,10,10,30,31,accent)
    fill(lo+3,lo+3,7,9,32,32,DARK)
    # Natural landmarks and door canopies.
    fill(x+9,x+17,3,3,30,31,accent)
    for i in [x+10,x+16]:put(i,3,31,LAMP)
    fill(x+10,x+16,6,9,29,29,WOOD)
    fill(x+10,x+16,10,10,29,29,WHITE if med else DARK)
    sign(x+13,8,30,accent,not med)
    outline(x,u,12,12,6,29,facade)
    for k in (x+3,x+21):
        fill(k,k+3,12,13,10,13,GREY)
        fill(k+1,k+2,14,14,11,12,DARK)
    # Number stripes on the two side towers.
    for a in (x,u):
        for z in [6,29]:fill(a,a,0,12,z,z,accent)
def base(tint):
    # Separate the protected spawn court from the capture lobby.
    fill(36,59,-1,-1,1,18,TILE)
    outline(37,58,0,3,7,18,WOOD)
    outline(37,58,4,4,7,18,WHITE)
    for x in (37,58):fill(x,x,0,3,7,7,DARK)
    for x in [37,58]:
        fill(x,x,0,2,10,13,A)
        fill(x,x,1,3,15,16,WINDOW)
    for x in [39,53]:
        fill(x,x+2,0,2,7,7,A)
        fill(x,x+2,0,2,18,18,A)
    fill(45,50,1,3,18,18,WINDOW)
    fill(38,57,4,4,18,18,tint)
    fill(37,58,5,5,7,18,TRIM)
    for x in (39,47,55):
        for z in (9,15):fill(x,x+1,4,4,z,z,LAMP)
    fill(42,53,0,3,6,6,DARK)
    fill(42,53,3,3,6,6,tint)
    fill(44,51,-1,-1,1,1,tint)
    for x in [37,58]:fill(x,x,0,2,2,4,tint)
    for x in [41,53]:fill(x,x+1,0,0,14,14,GREY)
    outline(42,53,-1,-1,8,17,tint)
    for x in [42,53]:
        for z in [8,17]:put(x,-1,z,LAMP)
def bridge():
    # Two accessible upper bridges. The structure stays passable after all panels are hit.
    fill(32,63,5,5,15,18,TRIM)
    for z in [15,18]:
        fill(33,62,6,6,z,z,DARK)
        fill(33,62,7,8,z,z,WINDOW)
        fill(33,62,9,9,z,z,TRIM)
    fill(32,63,6,8,16,17,A)
    fill(33,62,9,9,16,17,GREY)
    for x in range(35,62,5):
        for z in [15,18]:fill(x,x,6,8,z,z,DARK)
        put(x,9,16,LAMP)
    # Two open bays per elevated crossing. Retain the solid spawn-facing screens.
    for x in (41,52):
        fill(x,x+2,7,8,18,18,A)
        fill(x,x+2,6,6,18,18,WOOD)
        fill(x,x+2,9,9,18,18,YELLOW)
        fill(x,x+2,7,8,15,15,DARK)
    for x in [37,58]:fill(x,x,0,4,18,18,DARK)
def street_shop(x,tint):
    fill(x,x+10,-1,-1,35,44,TILE)
    outline(x,x+10,0,3,35,44,WOOD)
    for u in (x,x+10):
        for z in (35,44):fill(u,u,0,3,z,z,WHITE)
    for z in [35,44]:
        fill(x+1,x+8,1,2,z,z,WINDOW)
        fill(x+3,x+5,0,2,z,z,A)
    for u in [x,x+10]:fill(u,u,0,2,39,41,A)
    fill(x-1,x+11,4,4,34,45,tint)
    fill(x+1,x+9,5,5,36,43,TRIM)
    fill(x+2,x+3,0,1,37,37,'bookshelf')
    fill(x+7,x+8,0,0,42,42,WOOD)
    fill(x+4,x+6,3,3,39,39,LAMP)
    for z in (34,45):
        for i in range(x,x+11):put(i,3,z,WHITE if i%2 else tint)
def center():
    fill(41,54,-1,-1,34,45,TILE)
    for h in [0,6]:
        outline(41,54,h,h+3,34,45,WOOD)
        outline(41,54,h+4,h+4,34,45,'brick_block')
        for x in (41,54):
            for z in (34,45):fill(x,x,h,h+3,z,z,'brick_block')
        for x in [41,54]:
            fill(x,x,h+1,h+3,36,43,WINDOW)
            if not h:fill(x,x,0,2,38,40,A)
        for z in [34,45]:
            fill(43,52,h+1,h+3,z,z,WINDOW)
            if not h:fill(47,49,0,2,z,z,A)
            fill(42,53,h+4,h+4,z,z,'orange_concrete')
        fill(41,54,h+5,h+5,34,45,DARK)
        for x in [43,50]:
            for z in (37,42):fill(x,x+1,h+4,h+4,z,z,LAMP)
        fill(44,45,h,h+1,40,41,'bookshelf')
        fill(49,51,h,h,42,42,WOOD)
    # Continuous breakable decking inside the shell, above C1 and the garage.
    for y in (-1,5):
        fill(42,53,y,y,35,44,PANEL)
    outline(40,55,5,5,33,46,'orange_concrete')
    # Both upper entrances face away from the objective. Keep the four shop doors open.
    for x,z,dx in ((35,35,1),(60,43,-1)):
        stair(x,0,z,dx,0,2,6)
        for step in range(7):
            for lane in (0,1):
                sx,sz=x+step*dx,z+lane
                assert math.hypot(sx-47,sz-40)>4
                assert all(get(sx,step+h,sz)==A for h in range(3))
    # Walk-in city bus. Open front and rear doors.
    fill(17,27,0,0,37,40,YELLOW)
    fill(17,27,1,2,37,40,WINDOW)
    fill(17,27,3,3,37,40,WHITE)
    fill(18,26,0,2,38,39,A)
    for z in (37,40):
        for x in (17,21,24,27):fill(x,x,1,2,z,z,YELLOW)
        for x in (18,25):fill(x,x+1,0,2,z,z,A)
        for x in (20,24):put(x,0,z,DARK)
    for x in (19,25):put(x,3,38,LAMP)
    for x in (17,27):fill(x,x,0,2,38,39,A)
    # East island, benches and a transit shelter
    for a in [68,75]:
        fill(a,a+3,0,0,39,42,TRIM)
        fill(a+1,a+2,1,1,40,41,'oxidized_copper')
        for x in [a,a+3]:fill(x,x,1,3,42,42,DARK)
        fill(a,a+3,4,4,40,43,'cyan_concrete')
        put(a+1,4,41,LAMP)
    # Two entrances into the underground parking concourse, plus rear stairs.
    fill(28,67,-7,-7,30,49,TRIM)
    outline(28,67,-6,-1,30,49,DARK)
    for x in [32,45,58]:
        fill(x,x,-6,-2,36,36,IRON)
        fill(x,x,-6,-2,43,43,IRON)
        for z in (36,43):put(x,-4,z,YELLOW)
    for x in range(31,66,6):
        for z in (33,39,46):put(x,-2,z,LAMP)
    # Parking bays with paired bypasses either side of the central lane.
    for xx,zz in [(37,35),(55,43)]:
        fill(xx,xx+3,-6,-6,zz,zz+1,TRIM)
        fill(xx+1,xx+2,-5,-5,zz,zz+1,WINDOW)
        fill(xx+1,xx+2,-4,-4,zz,zz+1,ROAD)
    for xx,zz in [(41,40),(54,37)]:
        fill(xx,xx,-6,-3,zz,zz+2,WOOD)
        fill(xx,xx,-5,-4,zz+1,zz+2,WINDOW)
    for z in (34,45):
        fill(30,65,-7,-7,z,z,WHITE)
    for x in (38,54):
        for z in (32,46):fill(x,x+3,-6,-6,z,z+1,TRIM)
    for x,z,dx in [(29,37,1),(66,40,-1),(49,31,-1),(46,46,1)]:
        for i in range(2,6):fill(x+dx*i,x+dx*i,-1,-1,z,z+2,A)
        stair(x,-6,z,dx,0,3,6)
        for side in [z-1,z+3]:
            if side<30 or side>49:continue
            fill(min(x,x+dx*5),max(x,x+dx*5),0,0,side,side,TRIM)
            put(x,0,side,YELLOW)
def build():
    global turn
    fill(0,W-1,LOW,LOW,0,H-1,DARK)
    fill(0,W-1,-1,-1,0,H-1,ROAD)
    outline(0,W-1,0,7,0,H-1,SHADE)
    for i in range(0,W,5):
        for z in (0,79):fill(i,i,0,9,z,z,TRIM);put(i,6,z,LAMP)
    for i in range(0,H,5):
        for x in (0,95):fill(x,x,0,9,i,i,TRIM);put(x,6,i,LAMP)
    # Invisible ceiling and perimeter prevent escaping via stacked cover.
    outline(0,95,8,18,0,79,'barrier')
    fill(0,95,19,19,0,79,'barrier')
    for turn in [False,True]:
        for x in (5,63):fill(x-1,x+28,-1,-1,5,30,TRIM)
        fill(2,93,-1,-1,31,31,GREY)
        for x in range(3,93,7):fill(x,x+2,-1,-1,33,33,WHITE)
        for x in [4,33,62,91]:
            fill(x,x,-1,-1,2,30,GREY)
        for x in [35,60]:
            for z in (6,20,29):
                fill(x,x,0,3,z,z,DARK);put(x,4,z,LAMP);put(x,5,z,TRIM)
        base(BLUE if turn else RED)
        building(5, 'orange_concrete' if turn else RED,'brick_block' if turn else WHITE,not turn)
        building(63,'yellow_concrete' if turn else 'cyan_concrete','hardened_clay' if turn else GREY,False)
        bridge()
        for x in [35,60]:
            for i in range(5,28,5):put(x,-1,i,YELLOW)
        for x in (39,52):
            fill(x,x+3,0,0,22,23,TRIM)
            fill(x+1,x+2,1,1,22,23,'oxidized_copper')
        for x in (44,51):
            fill(x,x+1,0,1,26,26,'polished_tuff')
        street_shop(5, 'orange_concrete' if turn else 'green_concrete')
    turn=False
    center()
    # Beacons under spawn are also an inexpensive installation check.
    for x,y,z in spawns:put(x,-2,z,LAMP)
    # Geometry for AI deposits is checked against the navigable graph below.
    for x,y,z in goals+spawns:
        assert get(x,y,z)==A and get(x,y+1,z)==A and get(x,y-1,z)!=A,(x,y,z)
    return volume


def full(name):
    return name if ':' in name else 'minecraft:'+name
def tag(name):
    return n.Compound(name=n.String(full(name)),version=n.Int(18168865),states=n.Compound())
def encode(t):
    buf=io.BytesIO()
    n.File(t).write(buf,byteorder='little')
    return buf.getvalue()
def ilist(values):return n.List[n.Int](map(int,values))
def structures():
    tiles=[]
    for ax in (0,48):
        for az in (0,40):
            loc=world((ax,LOW,az))
            chunk=volume[ax:ax+48,:,az:az+40]
            shape=list(chunk.shape)
            key='district_'+str(ax)+'_'+str(az)
            pal=n.Compound(block_palette=n.List[n.Compound](tag(b) for b in palette),block_position_data=n.Compound())
            layers=n.List[n.List[n.Int]]([ilist(chunk.flatten()),ilist([-1]*chunk.size)])
            root=n.Compound(format_version=n.Int(1),size=ilist(shape),
                structure=n.Compound(block_indices=layers,entities=n.List[n.Compound]([]),palette=n.Compound(default=pal)),
                structure_world_origin=ilist(loc))
            path=PACK/'structures/sapi'/(key+'.mcstructure')
            save(path,encode(root))
            tiles.append(dict(name='sapi:'+key,location=dict(zip('xyz',loc)),size=dict(zip('xyz',shape))))
    save(PVP/'arena.generated.js','// Generated by tools/frontier/arena.py\nexport const ARENA_TILES = '+json.dumps(tiles,indent=2)+';\n')

def graph():
    nodes=set()
    # No routine depends on a destructible block for support, except the load-bearing grates.
    for x in range(1,W-1):
        for z in range(1,H-1):
            for y in range(-6,7):
                if get(x,y-1,z) in (A,WOOD,WINDOW,LAMP) or get(x,y,z)!=A or get(x,y+1,z)!=A:continue
                # Avoid tables, shelves, roof ledges and other incidental raised surfaces.
                if y not in (0,6,-6) and get(x,y-1,z) not in (TILE,TRIM):continue
                if y==6 and not (25<=x<=31 and 30<=z<=31 or 64<=x<=70 and 30<=z<=31 or 64<=x<=70 and 48<=z<=49 or 25<=x<=31 and 48<=z<=49 or 5<=x<=32 or 63<=x<=90 or 41<=x<=54 and 34<=z<=45 or 15<=z<=18 or 61<=z<=64):continue
                nodes.add((x,y,z))
    def adj(p):
        x,y,z=p
        for a,c in [(x+1,z),(x-1,z),(x,z+1),(x,z-1)]:
            for h in (y,y+1,y-1):
                if (a,h,c) not in nodes:continue
                if y!=h and (get(x,max(y,h)+1,z)!=A or get(a,max(y,h)+1,c)!=A):continue
                yield (a,h,c)
    return {p:list(adj(p)) for p in nodes}
def shortest(edges,start,extra={}):
    dist={start:0};prev={start:None};heap=[(0,start)]
    while heap:
        d,q=heapq.heappop(heap)
        if d>dist[q]:continue
        for a in edges[q]:
            score=d+10+extra.get(a,0)+abs(a[1]-q[1])*6
            if score>=dist.get(a,1e8):continue
            dist[a]=score;prev[a]=q;heapq.heappush(heap,(score,a))
    return prev
def path(prev,goal):
    assert goal in prev,goal
    row=[goal]
    while prev[row[-1]]:row.append(prev[row[-1]])
    return row[::-1]
def compress(row):
    out=[row[0]]
    for a,b,c in zip(row,row[1:],row[2:]):
        if any(i+k!=2*j for i,j,k in zip(a,b,c)):out.append(b)
    return out+[row[-1]]
def generate():
    edges=graph();roads=[];posts={};safe=set();botbuild={}
    first=shortest(edges,spawns[0])
    via=[(48,-6,39),(51,6,39),(47,6,16),(48,6,63),(8,0,40),(87,0,39),(47,0,40),(24,0,38)]
    for q in goals+spawns+via:assert q in first,('unreachable',q)
    for q in [(26,6,31),(29,6,31),(65,6,31),(68,6,31),(42,6,17),(53,6,17)]:
        assert q in first and rotate(q) in first,('unreachable gallery',q)
    # The upper flank must be reachable without touching the capture cylinder.
    for start in spawns:
        shopApproach=path(shortest(edges,start),vertical['C1'])
        assert all(abs(y)>2 or math.hypot(x-47,z-40)>4 for x,y,z in shopApproach)
        assert any(0<y<6 and x in (38,57) for x,y,z in shopApproach)
    # Opposite storey of the active room. Fixed targets never use hidden player positions.
    for site,dest in vertical.items():
        x,y,z=dest
        deck=-1 if dest==vertical['C2'] else 5
        assert dest in first and get(x,deck,z)==PANEL and all(get(x,h,z)==A for h in range(deck-5,deck))
        prev=shortest(edges,dest)
        for start in spawns+goals:
            approach=path(prev,start)[::-1]
            if start in spawns:
                gx,gy,gz=goals[IDS.index(site)]
                assert not any(abs(h-gy)<=2 and math.hypot(u-gx,v-gz)<=4 for u,h,v in approach)
            roads.append([-1,compress(approach)])
    for start in spawns+goals:
        extra={}
        for lane in range(3):
            prev=shortest(edges,start,extra)
            for dest in goals:
                if start==dest:continue
                row=path(prev,dest)
                roads.append([lane,compress(row)])
                if not lane:safe.update(row)
                for pos1 in row[4:-4]:extra[pos1]=10
            if not lane and start in goals:
                pts=[]
                candidates=[q for q in prev if q[1]==start[1] and 5.5<=math.dist(start,q)<=8 and len(path(prev,q))<=11]
                for i in range(3):
                    q=max(candidates,key=lambda q:min(math.dist(q,v[-1]) for v in pts) if pts else math.dist(start,q))
                    pts.append(path(prev,q))
                posts[IDS[goals.index(start)]]=pts
    # Optional marksman positions only extend the combined graph. Both factions
    # can reach the galleries and bridge windows without crossing a locked door.
    windows=[(26,6,31),(68,6,31),(42,6,17),(53,6,17)]
    for lookout in windows+[rotate(q) for q in windows]:
        prev=shortest(edges,lookout)
        for start in spawns+goals:
            roads.append([-1,compress(path(prev,start)[::-1])])
    # Secondary paths let a roaming helper or a player rejoin the nearest main route.
    for q in via:
        prev=shortest(edges,q)
        for dest in sorted(goals,key=lambda t:len(path(prev,t)))[:2]:
            roads.append([-1,compress(path(prev,dest))])
    for goal,id in zip(goals,IDS):
        x,y,z=goal
        allowed=[]
        for dx,dz in [(-3,0),(0,3),(3,0),(0,-3),(-2,-2),(2,2),(2,-2),(-2,2),(1,3),(3,1),(-3,-1),(-1,-3)]:
            pos1=x+dx,y,z+dz
            if pos1 not in edges or pos1 in safe or len(edges[pos1])<3:continue
            allowed.append(world(pos1))
        assert allowed,(goal,id)
        botbuild[id]=allowed
    # Integer keys make build restrictions constant time. Only protect critical routes.
    # Keep the stair lips accessible, even if a bot elected to take a secondary path.
    for a,neighbors in edges.items():
        for b in neighbors:
            if a[1]!=b[1]:safe.add(a);safe.add(b)
    protect={x+W*(z+H*(y-LOW)) for x,y,z in safe}
    for id in botbuild:
        botbuild[id]=[q for q in botbuild[id] if (q[0]-X,q[1]-Y,q[2]-Z) not in safe]
        assert len(botbuild[id]),id
    snip='// Generated by tools/frontier/arena.py. Coordinates are local foot positions.\n'
    constants={'VERTICAL':{id:position(q) for id,q in vertical.items()},'ORIGIN':[X,Y,Z],'SECTORS':[dict(id=id,label=name,**position(p)) for id,name,p in zip(IDS,NAMES,goals)],
               'SPAWNS':dict(zip(['red','blue'],map(position,spawns))),'DEFENSE_CELLS':botbuild,
               'RESERVED':sorted(protect)}
    save(PVP/'district.generated.js',snip+''.join('export const '+k+'='+compact(v)+';\n' for k,v in constants.items()))
    save(PVP/'roads.generated.js',snip+'export const roads=[\n'+',\n'.join(map(compact,roads))+'\n];\nexport const posts='+compact(posts)+';\n')
    print('Walkable nodes',len(edges),'connected from spawn',len(first),'roads',len(roads),'reserved',len(safe),'bot building spots',list(map(len,botbuild.values())))
    for q in spawns:
        prev=shortest(edges,q)
        print(q,dict(zip(IDS,[len(path(prev,g))-1 for g in goals])))
    return edges
if __name__=='__main__':
    build();generate();structures()
    print({name:int(np.count_nonzero(volume==index(name))) for name in [PANEL,WOOD,WINDOW]})

