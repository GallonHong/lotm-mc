"""Read-only RandS .mcstructure audit. Requires nbtlib. Run from any directory.

Default: compare bundled NBT to the world and estimate the original 8x8 layout
cost. --jigsaws prints only the indexed offsets for the current template pools.
No world generation, archive writes, or runtime game access.
"""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import re
from zipfile import ZipFile

import nbtlib

ROOT = Path(__file__).resolve().parents[2]
BP = ROOT / 'addons/development/apocalypse_extraction_addon/extraction_bp'
LIBRARY = BP / 'structures/village/custom'
PREFIX = 'behavior_packs/extraction_bp/structures/village/custom/'
TYPES = ('minecraft:jigsaw', 'minecraft:structure_block', 'minecraft:mob_spawner')
JIG, STRUCT, SPAWN = TYPES


def scan(path):
    root = nbtlib.load(path, gzipped=False, byteorder='little')
    sx, sy, sz = map(int, root['size'])
    structure = root['structure']
    assert list(structure['palette']) == ['default'], path
    palette = structure['palette']['default']['block_palette']
    wanted = {i: str(b['name']) for i, b in enumerate(palette) if b['name'] in TYPES}
    found = {kind: [] for kind in TYPES}
    for layer, indices in enumerate(structure['block_indices']):
        assert len(indices) == sx * sy * sz, path
        if not wanted:
            continue
        for index, value in enumerate(indices):
            if value in wanted:
                assert layer == 0, (path, layer)
                x, yz = divmod(index, sy * sz)
                y, z = divmod(yz, sz)
                found[wanted[value]].append([x, y, z])
    return [sx, sy, sz], found


def choose(d, r, c, n, salt):
    return (((d+1)*73856093 ^ (r+11)*19349663 ^ (c+17)*83492791 ^ salt) & 0xffffffff) % n


def rotate(pos, size, turn):
    x, y, z = pos
    sx, _, sz = size
    return [(x,y,z), (sz-1-z,y,x), (sx-1-x,y,sz-1-z), (z,y,sx-1-x)][turn]


def layout(data, offsets, count):
    """Mirror the deterministic layout as it stood before point cleanup."""
    houses, cars = data['SMALL_HOUSES'], data['CARS']
    for d in range(count):
        name = 'b' + str((d*5)%9+1)
        sx, sy, sz = data['SIZES'][name]
        row, col = 5*(d//2%2), 5*(d%2)
        yield d, row, col, 'houses', name, 0, -offsets[name], sy
        for r in range(8):
            for c in range(8):
                if row <= r < row+sz//16 and col <= c < col+sx//16:
                    continue
                ns, ew = c in (3,4), r in (3,4)
                if not ns and not ew:
                    h = houses[choose(d,r,c,len(houses),0x19a4c3)]
                    yield d,r,c,'houses',h,choose(d,r,c,4,0x77c9),-offsets.get(h,0),max(16,data['SIZES'][h][1])
                    continue
                cross = ns and ew
                road = ('cross' if cross else 'road') + str(1+choose(d,r,c,6 if cross else 4,0x51f15e))
                turn = choose(d,r,c,4,0x29e1) if cross else int(ns)
                yield d,r,c,'streets',road,turn,0,25
                if not cross and choose(d,r,c,5,0x99d1) == 0:
                    yield d,r,c,'cars',cars[choose(d,r,c,len(cars),0x44b2)],turn,1,4


def audit(world, emit):
    text = (BP/'scripts/data/randsCityData.js').read_text('utf8')
    data = {key:json.loads(value) for key,value in re.findall(
        r'export const RANDS_ALL_(\w+) = Object.freeze\((.*)\);', text)}
    main = (BP/'scripts/main.js').read_text('utf8')
    offsets = {k:int(v) for k,v in re.findall(r'\b(b[1-9]): \{[^}]+groundOffset: (\d+)', main)}
    assert len(offsets)==9
    config = (BP/'scripts/config.js').read_text('utf8')
    centers = config.split('districtCenters: [',1)[1].split(']',1)[0].count('x:')
    assert centers==25 and 'cityBaseY: 63' in config and 'districtCellSize: 16' in config
    all_files = sorted(LIBRARY.rglob('*.mcstructure'))
    with ZipFile(world) as archive:
        members = [name for name in archive.namelist() if name.startswith(PREFIX) and name.endswith('.mcstructure')]
        assert sorted(members)==sorted(PREFIX+p.relative_to(LIBRARY).as_posix() for p in all_files)
        for path in all_files:
            assert path.read_bytes()==archive.read(PREFIX+path.relative_to(LIBRARY).as_posix()), path
    library = {}
    by_group = defaultdict(Counter)
    for path in all_files:
        key = path.relative_to(LIBRARY).with_suffix('').as_posix()
        size, markers = scan(path)
        library[key] = size, markers
        group = by_group[key.split('/')[0]]
        group['files'] += 1
        group.update({kind:len(values) for kind,values in markers.items()})
    pool = ['houses/'+name for name in sorted(set(offsets) | set(data['SMALL_HOUSES']))]
    pool += ['cars/'+name for name in data['CARS']]
    pool += ['streets/'+k+str(i+1) for k,n in [('cross',6),('road',4)] for i in range(n)]
    indexed = {}
    for key in pool:
        name = key.split('/')[1]
        size, markers = library[key]
        assert size == data['SIZES'][name], key
        assert markers[SPAWN] == data['SPAWNERS'].get(name,[]), key
        assert not markers[STRUCT], key
        indexed[name] = markers[JIG]
    if emit:
        print(json.dumps(indexed, separators=(',',':')))
        return
    assert data['JIGSAWS'] == indexed, 'Regenerate the jigsaw index with --jigsaws'
    print('Byte-identical archive members:',len(all_files),'runtime templates:',len(pool))
    for group, counts in by_group.items():
        print(group, dict(counts))
    totals, used, positions = Counter(), set(), set()
    for d,r,c,folder,name,turn,dy,height in layout(data,offsets,centers):
        used.add(name)
        size, markers = library[folder+'/'+name]
        totals[folder] += 1
        sx,_,sz = size
        if folder != 'cars':
            cells = sx*sz//256
            maximum = dy+max(56,height+2)
            minimum = dy-8
            totals['cells'] += cells
            totals['old_fill_commands'] += cells*(1+3*((maximum-minimum)//64+1))
            # Surface jigsaws, above-surface jigsaws, full structure-block
            # and spawner sweeps. Y here is relative to the road surface.
            totals['old_fill_volume'] += cells*256*(1+maximum+2*(maximum-minimum+1))
        for kind, points in markers.items():
            for raw in points:
                x,y,z = rotate(raw,size,turn)
                if folder=='cars':
                    x+=4
                    z+=4
                    assert 0<=x<16 and 0<=z<16
                y += dy
                location=(d,16*c+x,y,16*r+z)
                assert location not in positions, location
                positions.add(location)
                totals[kind] += 1
                if kind==JIG:
                    totals['surface' if y==0 else 'above' if y>0 else 'under'] += 1
                    assert y>=-2
    print('Used template count:',len(used),'totals:',dict(totals))
    print('Additional marker reads excluding covered deck:',totals['surface']+totals['above'])
    print('Original road-cross getBlock calls (independent):',centers*2*128*32)


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--world',type=Path,default=ROOT/'明日之后.mcworld')
    parser.add_argument('--jigsaws',action='store_true',help='Print template offsets as JSON on stdout')
    args=parser.parse_args()
    audit(args.world,args.jigsaws)
