"""Checked, single-use staging-copy edits for the existing Bedrock v8 chunks.
Apply only to the packaged snapshot after the district bake."""
from collections import defaultdict,deque,Counter
from pathlib import Path
import argparse,struct,io,json,shutil
import leveldb,numpy as np,nbtlib as n
from bake import signature
from arena import encode

REPEATS={(2011,21,1369):'stonebrick',(2472,18,1995):'air',(2501,16,1270):'dirt'}
OLD=[(1677,23,913),(1686,23,920),(1682,27,914)]
NEW=[(1686,23,912),(1677,23,922),(1677,27,914),(1686,27,919)]
def pos(tag):return tuple(int(tag[k]) for k in 'xyz')
def decode(data):
    f=io.BytesIO(data);out=[]
    while f.tell()<len(data):out.append(n.File.parse(f,byteorder='little'))
    return out
def parse(data):
    assert data[:2]==b'\x08\x01' and (data[2]&1)==0
    bits=data[2]>>1;per=32//bits
    length=4*((4096+per-1)//per)
    count=struct.unpack_from('<i',data,3+length)[0]
    palette=decode(data[7+length:])
    assert len(palette)==count
    idx=np.arange(4096)
    values=(np.frombuffer(data[3:3+length],'<u4')[idx//per]>>((idx%per)*bits))&((1<<bits)-1)
    return palette,values.reshape(16,16,16)
def pack(palette,values):
    used,idx=np.unique(values.flatten(),return_inverse=True)
    bits=next(b for b in (1,2,3,4,5,6,8,16) if 1<<b>=len(used))
    per=32//bits;words=[0]*((4096+per-1)//per)
    for j,v in enumerate(idx):words[j//per]|=int(v)<<((j%per)*bits)
    return bytes((8,1,2*bits))+struct.pack('<%dI'%len(words),*words)+struct.pack('<i',len(used))+b''.join(encode(palette[i]) for i in used)
def design():
    changes={}
    def wall(x,X,z,Z,y,h=3,mat='planks',val=1):
        for i in range(x,X+1):
            for j in range(y,y+h):
                for k in range(z,Z+1):changes[i,j,k]=(mat,val)
    # Ground floor: pantry, repair bay with windows, staggered storage shelves.
    wall(1683,1683,912,913,23)
    wall(1683,1683,914,914,23,1,'bookshelf',0)
    wall(1684,1685,918,918,23)
    wall(1686,1687,918,918,23,1)
    wall(1686,1687,918,918,24,1,'glass',0)
    wall(1686,1687,918,918,25,1)
    wall(1684,1684,919,919,23,2,'bookshelf',0)
    wall(1679,1679,921,922,23,2,'bookshelf',0)
    wall(1676,1676,922,922,23,1,mat='planks',val=5)
    wall(1683,1683,921,922,23)
    # Landing, archive booths and a partitioned balcony store. Preserve the stair and atrium.
    wall(1680,1680,913,915,27)
    wall(1684,1684,914,915,27,2,'bookshelf',0)
    wall(1683,1686,916,916,27,1)
    wall(1683,1685,916,916,28,1,'glass',0)
    wall(1683,1686,916,916,29,1)
    wall(1686,1686,917,917,27,2,'bookshelf',0)
    wall(1682,1683,922,922,27,1,mat='planks',val=5)
    for q in NEW:changes[q]=('chest',3)
    return changes

def patch(root):
    root=Path(root)
    db=leveldb.LevelDB(str((root/'db').resolve()),create_if_missing=False)
    cache={};first={};updates={};removed=[]
    def setval(k,v):
        first[k]=db.get(k) if k in db else None
        updates[k]=v
    def chunk(q):return struct.pack('<ii',q[0]//16,q[2]//16)
    def section(q):
        k=chunk(q)+b'/\x01'
        if k not in cache:cache[k]=parse(db.get(k))
        return cache[k]
    def index(q):
        x,y,z=q;return x%16,z%16,y%16
    def get(q):
        pal,ids=section(q)
        return str(pal[ids[index(q)]]['name']).removeprefix('minecraft:')
    def put(q,name,val=0):
        pal,ids=section(q)
        b=n.File({'name':n.String('minecraft:'+name),'val':n.Short(val)})
        if b not in pal:pal.append(b)
        ids[index(q)]=pal.index(b)
    try:
        order=design()
        for q in OLD:assert get(q)=='chest',q
        for q,(name,val) in order.items():
            assert get(q)=='air',(q,get(q))
            put(q,name,val)
        for q,material in REPEATS.items():
            assert get(q)=='repeating_command_block'
            put(q,material)
            k=chunk(q)+b'3';ticks=decode(db.get(k))
            for t in ticks:
                i=t['tickList']
                matches=[m for m in i if pos(m)==q and m['blockState']['name']=='minecraft:repeating_command_block']
                assert len(matches)==1
                i.remove(matches[0])
            setval(k,b''.join(map(encode,ticks)))
            if material=='air':
                k=chunk(q)+b'-';data=bytearray(db.get(k))
                off=2*(16*(q[2]%16)+q[0]%16)
                assert struct.unpack_from('<h',data,off)[0]==q[1]+1
                struct.pack_into('<h',data,off,q[1]);setval(k,bytes(data))
        for c in sorted({chunk(q) for q in NEW+list(REPEATS)}):
            k=c+b'1'
            old=decode(db.get(k)) if k in db else []
            kept=[]
            for ent in old:
                if pos(ent) in REPEATS:
                    assert ent['id']=='CommandBlock' and ent['Command']=='kill @e[type=slime,r=35]'
                    removed.append(pos(ent))
                else:kept.append(ent)
            for x,y,z in NEW:
                if chunk((x,y,z))==c:
                    kept.append(n.Compound(id=n.String('Chest'),x=n.Int(x),y=n.Int(y),z=n.Int(z),Items=n.List[n.Compound]([]),isMovable=n.Byte(1)))
            setval(k,b''.join(map(encode,kept)))
        assert set(removed)==set(REPEATS)
        for k,(pal,ids) in cache.items():
            if not k.endswith(b'/\x01'):continue
            new=pack(pal,ids)
            oldpal,oldids=parse(db.get(k))
            current,updated=parse(new)
            # Block-by-block check preserves type and every metadata bit outside the edit list.
            x,z=struct.unpack('<ii',k[:8])
            for i,j,y in np.ndindex(16,16,16):
                q=(16*x+i,16+y,16*z+j)
                old=oldpal[oldids[i,j,y]]
                after=current[updated[i,j,y]]
                if q not in order and q not in REPEATS:assert old==after,q
            if new!=db.get(k):setval(k,new)
        # Every supply point needs a reachable adjacent standing spot with headroom.
        # Stairs are modelled as full treads. The south door opens during play.
        cells=set()
        for x in range(1676,1688):
            for z in range(912,923):
                for y in range(23,29):
                    if get((x,y-1,z)) not in ['air','fence','chest','glass','bookshelf'] and get((x,y,z))==get((x,y+1,z))=='air':
                        cells.add((x,y,z))
        start=(1681,23,922)
        assert start in cells
        seen={start};queue=deque([start])
        while queue:
            x,y,z=queue.popleft()
            for a,b in [(x+1,z),(x-1,z),(x,z+1),(x,z-1)]:
                for h in [y,y+1,y-1]:
                    dest=a,h,b
                    if dest in cells and dest not in seen and get((a,max(y,h)+1,b))==get((x,max(y,h)+1,z))=='air':
                        seen.add(dest);queue.append(dest)
        for x,y,z in OLD+NEW:
            assert get((x,y+1,z))=='air'
            assert any((a,y,b)in seen for a,b in [(x+1,z),(x-1,z),(x,z+1),(x,z-1)]),(x,y,z,'unreachable')
        for q in [(1683,23,924),(1683,24,924)]:assert get(q)=='air'
        before=signature(db)
        for k,v in updates.items():
            if v:db.put(k,v)
            else:db.delete(k)
    finally:db.close()
    # Source remains intact. Validate all reachable chunk records from a second handle.
    db=leveldb.LevelDB(str((root/'db').resolve()),create_if_missing=False)
    try:
        for k,v in updates.items():
            assert (k in db and db.get(k)==v) if v else k not in db
        cache.clear()
        for q in OLD+NEW:
            assert get(q)=='chest'
            assert len([tag for tag in decode(db.get(chunk(q)+b'1')) if pos(tag)==q and tag['id']=='Chest' and not tag['Items']])==1
        for q,name in REPEATS.items():assert get(q)==name
        print('Verified',len(order),'house edits,',len(OLD+NEW),'supplies,',len(seen),'reachable cells, removed',removed)
        data=dict(verified_records=signature(db),original=before,removed=removed,keys=[k.hex() for k in updates],house_changes=len(order),supplies=OLD+NEW)
        (root/'outpost.json').write_text(json.dumps(data,indent=2))
    finally:db.close()
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('verified_staging_directory',type=Path)
    root=parser.parse_args().verified_staging_directory
    if not (root/'verified.json').is_file() or (root/'outpost.json').exists():raise ValueError('Expected fresh district stage')
    patch(root)

