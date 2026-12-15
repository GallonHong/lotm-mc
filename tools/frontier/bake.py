"""Bake the district into a NEW staging directory. Never open a live world for writing.
Uses amulet-leveldb, nbtlib and numpy. Compares every LevelDB record to the source.
"""
from pathlib import Path
import argparse,zipfile,struct,io,json,hashlib
import leveldb
import nbtlib as n
import numpy as np
import arena as a

def encode(section,y):
    # Bedrock persistent single-layer subchunk. Voxel order x,z,y (y contiguous).
    pal,indices=np.unique(section.transpose(0,2,1).flatten(),return_inverse=True)
    bits=next(b for b in (1,2,3,4,5,6,8,16) if 1<<b>=len(pal))
    per=32//bits
    words=[0]*((4096+per-1)//per)
    for i,v in enumerate(indices):words[i//per]|=int(v)<<((i%per)*bits)
    return (bytes((9,1,y,bits<<1))+struct.pack('<%dI'%len(words),*words)+struct.pack('<i',len(pal))+
            b''.join(a.encode(a.tag(a.palette[i]))for i in pal))

def read(data,y):
    assert data[:3]==bytes((9,1,y))
    b=data[3]>>1
    per=32//b
    size=(4096+per-1)//per
    count=struct.unpack_from('<I',data,4+size*4)[0]
    stream=io.BytesIO(data[8+size*4:])
    pal=[]
    for i in range(count):
        t=n.File.parse(stream,byteorder='little')
        assert not t['states']
        pal.append(a.palette.index(str(t['name']).removeprefix('minecraft:')))
    assert stream.read()==b''
    decoded=[pal[struct.unpack_from('<I',data,4+(i//per)*4)[0]>>((i%per)*b)&((1<<b)-1)] for i in range(4096)]
    return np.array(decoded).reshape((16,16,16)).transpose(0,2,1)

def signature(db):
    h=hashlib.sha256();count=0
    for k,v in db.iterate():
        h.update(struct.pack('<II',len(k),len(v)));h.update(k);h.update(v);count+=1
    return count,h.hexdigest()

def bake(src,stage):
    a.build()
    stage.mkdir(parents=True,exist_ok=False)
    with zipfile.ZipFile(src) as f:
        for k in f.namelist():
            if k.startswith('db/') and len(Path(k).parts)==2 and '..' not in k:f.extract(k,stage)
    db=leveldb.LevelDB(str((stage/'db').resolve()),create_if_missing=False)
    changes={};sections={};prior={}
    try:
        # Two full subchunks and eight rows of a third. All three must be absent.
        for x in range(0,a.W,16):
            for z in range(0,a.H,16):
                k=struct.pack('<ii',(x+a.X)//16,(z+a.Z)//16)
                data=db.get(k+b'+')
                assert len(data)>512 and db.get(k+b'6')==b'\2\0\0\0'
                v=a.volume[x:x+16,:,z:z+16]
                top=np.where(v!=a.index(a.A),np.arange(a.LOW,a.HIGH+1)[None,:,None]+a.Y+65,-1).max(axis=1)
                assert top.min()>np.frombuffer(data[:512],dtype='<i2').max()
                changes[k+b'+']=top.T.astype('<i2').tobytes()+data[512:]
                prior[k+b'+']=data
                for y in (17,18,19):
                    key=k+bytes((47,y))
                    assert key not in db,('Occupied staging column',x,z,y)
                    section=np.zeros((16,16,16),dtype=np.int16)
                    for j in range(16):
                        h=y*16+j-a.Y
                        if a.LOW<=h<=a.HIGH:section[:,j,:]=v[:,h-a.LOW,:]
                    changes[key]=encode(section,y);sections[key]=section
        before=signature(db)
        print('Original records:',before,flush=True)
        db.putBatch(changes)
    finally:db.close()
    db=leveldb.LevelDB(str((stage/'db').resolve()),create_if_missing=False)
    try:
        h=hashlib.sha256();count=0
        for key,v in db.iterate():
            if key in changes:
                assert v==changes[key]
                if key in sections:
                    assert np.array_equal(read(v,key[-1]),sections[key])
                    continue
                v=prior[key]
            h.update(struct.pack('<II',len(key),len(v)));h.update(key);h.update(v);count+=1
        assert before==(count,h.hexdigest()),'Unrelated records changed'
        assert all(key in db for key in changes)
        info=dict(original_records=count,original_sha256=before[1],new_sections=len(sections),heightmaps=len(prior),changed_keys=len(changes))
        print(info)
        (stage/'verified.json').write_text(json.dumps(info,indent=2))
    finally:db.close()
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('source',type=Path);ap.add_argument('staging_directory',type=Path)
    args=ap.parse_args();bake(args.source,args.staging_directory)

