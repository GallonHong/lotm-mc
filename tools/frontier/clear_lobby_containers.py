"""Remove the two legacy kit caches in a staging copy of the packaged world.
Run once on the original snapshot. The caller must supply a new staging folder.
Needs amulet-leveldb, numpy and nbtlib as used by bake.py.
"""
import argparse, json, struct, zipfile
from pathlib import Path
from collections import defaultdict, Counter
import leveldb
import numpy as np
from bake import signature
from outpost import parse, pack, decode, pos, encode

boxes = ([(x,2,1321) for x in range(2008,2012)] +
         [(x,3,1321) for x in range(2008,2011)] +
         [(x,10,1328) for x in (2010,2012,2014)] +
         [(x,11,1328) for x in (2004,2006,2008)] + [(2021,3,1327)])
chests = [(2008,4,1321),(2039,18,1365),(2040,18,1365),(2041,18,1359)]
targets = {**dict.fromkeys(boxes,'shulker_box'), **dict.fromkeys(chests,'chest')}

def remove(source,stage):
    stage.mkdir(exist_ok=False,parents=True)
    with zipfile.ZipFile(source) as z:
        for name in z.namelist():
            if name.startswith('db/') and len(Path(name).parts)==2 and '..' not in name:
                z.extract(name,stage)
    def op():
        return leveldb.LevelDB(str((stage/'db').resolve()),create_if_missing=False)
    groups=defaultdict(list)
    for q in targets:
        groups[struct.pack('<ii',q[0]//16,q[2]//16)].append(q)
    db=op()
    updates={};old={};cleared=[];slots=0
    try:
        original=signature(db)
        for prefix,points in groups.items():
            assert len(set(y//16 for x,y,z in points))==1
            section=prefix+bytes((47,points[0][1]//16))
            pal,grid=parse(db.get(section))
            air=next(i for i,b in enumerate(pal) if b['name']=='minecraft:air')
            unchanged=grid.copy()
            for x,y,z in points:
                k=x%16,z%16,y%16
                assert pal[grid[k]]['name']=='minecraft:'+targets[x,y,z]
                data=db.get(prefix+b'-')
                assert struct.unpack_from('<h',data,2*((z%16)*16+x%16))[0]>y+1
                grid[k]=air
            assert np.count_nonzero(unchanged!=grid)==len(points)
            updates[section]=pack(pal,grid)
            after,indices=parse(updates[section])
            assert all(pal[a]==after[b] for a,b in zip(grid.flat,indices.flat))
            key=prefix+b'1'
            keep=[]
            for ent in decode(db.get(key)):
                q=pos(ent)
                if q not in points:
                    keep.append(ent)
                    continue
                assert ent['id']==('Chest' if q in chests else 'ShulkerBox')
                if 'pairx' in ent:assert (int(ent['pairx']),q[1],int(ent['pairz'])) in targets
                slots+=len(ent.get('Items',[]))
                cleared.append(q)
            assert keep
            updates[key]=b''.join(map(encode,keep))
            assert decode(updates[key])==keep
            for tail in (b'3', b':'):
                k=prefix+tail
                if k not in db:continue
                for tick in decode(db.get(k)):
                    assert not any(pos(m) in points for m in tick.get('tickList',[]))
        assert Counter(cleared)==Counter(list(targets))
        old={k:db.get(k) for k in updates}
        db.putBatch(updates)
    finally:
        db.close()
    db=op()
    try:
        class Undo:
            def iterate(self):
                for k,v in db.iterate():
                    yield k,old.get(k,v)
        assert original==signature(Undo())
        assert all(db.get(k)==v for k,v in updates.items())
        result=dict(original=original,verified_records=signature(db),cleared=cleared,slots=slots)
        (stage/'containers.json').write_text(json.dumps(result,indent=2))
        print('Verified',len(cleared),'containers,',slots,'occupied slots,',len(updates),'changed keys')
    finally:
        db.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('world',type=Path)
    parser.add_argument('new_stage',type=Path)
    args=parser.parse_args()
    remove(args.world,args.new_stage)

