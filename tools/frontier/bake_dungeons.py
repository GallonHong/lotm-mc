"""Prebuild Daily maps in a new offline Bedrock database, leaving source data untouched.

Requires Python with amulet-leveldb, nbtlib and numpy, and Node. Run from the repo
root. Only accepts empty destination columns. Never
open a live game database. Default --source is a world archive, or use a staged
directory containing db/ for a composite build.
"""
from pathlib import Path
import argparse
from collections import Counter
import hashlib
import io
import json
import shutil
import struct
import subprocess
import zipfile

import leveldb
import nbtlib as n
import numpy as np

BP = Path("addons/development/daily_world_events_addon/daily_events_bp")
JS = """
import {DUNGEON_TEMPLATES,DUNGEON_SLOTS} from "./dungeons/dungeonTemplates.js";
import {getMapSlot,getMapTiles,DEFAULT_WEEKLY_SLOTS,mapFingerprint} from "./weekly/mapsConfig.js";
const maps=Object.keys(DEFAULT_WEEKLY_SLOTS).map(id=>getMapSlot(id)).map(v=>({...v,tiles:getMapTiles(v),fingerprint:mapFingerprint(v)}));
console.log(JSON.stringify({DUNGEON_TEMPLATES,DUNGEON_SLOTS,maps}));
"""
def config():
    return json.loads(subprocess.check_output(
        ["node", "--no-warnings", "--input-type=module", "-e", JS], cwd=BP / "scripts"))

def serialize(tag):
    stream = io.BytesIO()
    n.File(tag).write(stream, byteorder="little")
    return stream.getvalue()

def plain(name):
    return serialize({"name": n.String(name), "states": n.Compound(), "version": n.Int(18168865)})

def coords(p):
    return tuple(int(p[c]) for c in "xyz")

def key(x,z):
    return struct.pack("<ii",x,z)

def encode(voxels, y, palette):
    # x,z,y order in subchunks, x,y,z order in structures.
    table, values = np.unique(voxels.transpose(0,2,1).ravel(), return_inverse=True)
    bits = next(b for b in (1,2,3,4,5,6,8,16) if 1 << b >= len(table))
    per = 32 // bits
    padded = np.pad(values.astype("<u4"), (0,(-len(values))%per))
    words = np.bitwise_or.reduce(padded.reshape(-1,per) << (np.arange(per,dtype="<u4") * bits), axis=1)
    return (bytes((9,1,y,bits<<1)) + words.astype("<u4").tobytes() + struct.pack("<i",len(table)) +
            b"".join(palette[i] for i in table))

def decode(data, y, index):
    assert data[:3] == bytes((9,1,y)) and data[3]%2==0
    bits = data[3]>>1
    per = 32//bits
    size = (4096+per-1)//per
    words = np.frombuffer(data,"<u4",size,offset=4)
    count = struct.unpack_from("<i",data,4+size*4)[0]
    buf = io.BytesIO(data[8+size*4:])
    ids = []
    for _ in range(count):
        item = n.File.parse(buf,byteorder="little")
        ids.append(index[serialize(item)])
    assert not buf.read()
    offsets = np.arange(4096)
    selected = (words[offsets//per] >> ((offsets%per)*bits)) & ((1<<bits)-1)
    return np.array(ids)[selected].reshape(16,16,16).transpose(0,2,1)

def field(spec,weekly):
    o = spec.get("origin",{"x":0,"y":250,"z":0})
    x0,y0,z0 = coords(o)
    assert x0%16==z0%16==0
    if weekly:
        width,height,depth = coords(spec["size"])
        tiles = [(x["name"],tuple(i-j for i,j in zip(coords(x["location"]),coords(o))),coords(x["size"])) for x in spec["tiles"]]
        lo,hi=0,height
    else:
        width,depth=spec["arenaBounds"]["max"]["x"],spec["arenaBounds"]["max"]["z"]
        tiles = [(x["structureId"],coords(x["offset"]),coords(x["size"])) for x in spec["structures"]]
        # Match the loaded area, including the ring around the exact structure.
        lo,hi=-1,max(oy+h for _name,(_x,oy,_z),(_w,h,_d) in tiles)
    sy=(lo+y0)//16
    ymax=(hi+y0+15)//16
    assert sy>=0 and ymax<=20
    ybase=y0-sy*16
    margin=0 if weekly else 16
    size_x=((width+2+15)//16)*16+margin if not weekly else width
    size_z=((depth+2+15)//16)*16+margin if not weekly else depth
    grid=np.zeros((size_x,(ymax-sy)*16,size_z),dtype=np.uint16)
    index={plain("minecraft:air"):0}
    occupied=np.zeros((size_x,size_z),dtype=bool)
    def intern(data):
        return index.setdefault(data,len(index))
    if not weekly:
        p=spec["platform"]
        grid[p["min"]["x"]+margin:p["max"]["x"]+margin+1,ybase-1,
             p["min"]["z"]+margin:p["max"]["z"]+margin+1]=intern(plain(p["block"]))
    for name,(x,y,z),(w,h,d) in tiles:
        raw=(BP/"structures"/(name.replace(":","/")+".mcstructure")).read_bytes()
        file=n.File.parse(io.BytesIO(raw),byteorder="little")
        assert tuple(file["size"])==(w,h,d)
        st=file["structure"]
        table=st["palette"]["default"]
        assert not st["entities"] and not table["block_position_data"],name
        main,fluid=st["block_indices"]
        assert not np.any(np.asarray(fluid)!=-1),name
        pal=[0 if e["name"]=="minecraft:air" else intern(serialize(e)) for e in table["block_palette"]]
        vals=np.asarray(main,dtype=np.int32).reshape(w,h,d)
        assert vals.min()>=-1 and vals.max()<len(pal)
        a,b=x+margin,z+margin
        assert not occupied[a:a+w,b:b+d].any()
        occupied[a:a+w,b:b+d]=True
        grid[a:a+w,ybase+y:ybase+y+h,b:b+d]=np.array(pal+[0],dtype=np.uint16)[vals]
    assert occupied[margin:margin+width-1,margin:margin+depth-1].all()
    if not weekly:
        p=spec["platform"]
        assert grid[p["min"]["x"]+margin:p["max"]["x"]+margin+1,ybase-1,
                    p["min"]["z"]+margin:p["max"]["z"]+margin+1].all()
    spawn=spec["spawn"] if weekly else spec["entryOffset"]
    sx,sy0,sz=coords(spawn)
    sx+=margin-x0;sy0+=ybase-(y0 if weekly else 0);sz+=margin-z0
    assert grid[sx,sy0-1,sz]!=0 and not grid[sx,sy0:sy0+2,sz].any(),(spec["id"],spawn,grid[sx,sy0-1:sy0+2,sz])
    palette=list(index)
    chunks={}
    for a in range(0,size_x,16):
        for b in range(0,size_z,16):
            chunk=grid[a:a+16,:,b:b+16]
            sections={}
            for j in range(0,chunk.shape[1],16):
                section=chunk[:,j:j+16,:]
                if not section.any():
                    continue
                y=sy+j//16
                payload=encode(section,y,palette)
                assert np.array_equal(decode(payload,y,index),section),(spec["id"],a,b,y)
                sections[bytes([47,y])]=payload
            heights=np.where(chunk!=0,(np.arange(chunk.shape[1])+sy*16+65)[None,:,None],0).max(axis=1)
            # New, empty Overworld columns use the project's current v40 plains biome records.
            biomes=(b"\x03"+bytes(512)+struct.pack("<ii",1,1))*24
            sections[b"+"]=heights.T.astype("<i2").tobytes()+biomes
            sections[b","]=bytes([40])
            sections[b"6"]=struct.pack("<i",2)
            chunks[((a-margin)//16,(b-margin)//16)]=sections
    return chunks,{"tiles":len(tiles),"blocks":int(np.count_nonzero(grid)),"chunks":len(chunks),
                   "sections":sum(len(v)-3 for v in chunks.values()),"palette":len(index)}

def generate():
    meta=config()
    places=meta["DUNGEON_SLOTS"]+[{**q,"templateId":q["id"],"weekly":True} for q in meta["maps"]]
    changes={}
    fields={}
    rows=[]
    prefixes=set()
    seen=Counter()
    for slot in places:
        name=slot["templateId"]
        weekly=bool(slot.get("weekly"))
        if name not in fields:
            fields[name]=field(slot if weekly else meta["DUNGEON_TEMPLATES"][name],weekly)
        chunks,info=fields[name]
        x,y,z=coords(slot["origin"])
        assert x%16==z%16==0 and y==(240 if weekly else 250)
        for (cx,cz),records in chunks.items():
            k=key(x//16+cx,z//16+cz)
            assert k not in prefixes,(name,x,z)
            prefixes.add(k)
            for suffix,data in records.items():
                changes[k+suffix]=data
        seen[name]+=1
        rows.append(dict(id=slot["id"],template=name,origin=slot["origin"],**info))
    assert seen==Counter({**{k:4 for k in meta["DUNGEON_TEMPLATES"]},**{m["id"]:1 for m in meta["maps"]}})
    return changes,prefixes,rows

def signature(db,changes,prefixes,verify):
    h=hashlib.sha256()
    count=matched=0
    for k,v in db.iterate():
        if k in changes:
            assert verify and changes[k]==v,("Map record conflict",k.hex())
            matched+=1
            continue
        if not verify and len(k) in (9,10) and k[:8] in prefixes:
            raise ValueError(f"Occupied arena column {k.hex()}")
        h.update(struct.pack("<II",len(k),len(v)))
        h.update(k)
        h.update(v)
        count+=1
    if verify:
        assert matched==len(changes),(matched,len(changes))
    return count,h.hexdigest()

def bake(src,stage):
    changes,prefixes,rows=generate()
    stage.mkdir(parents=True,exist_ok=False)
    if src.is_dir():
        shutil.copytree(src/"db",stage/"db")
    else:
        with zipfile.ZipFile(src) as z:
            for name in z.namelist():
                if name.startswith("db/") and len(Path(name).parts)==2 and ".." not in name:
                    z.extract(name,stage)
    path=str((stage/"db").resolve())
    db=leveldb.LevelDB(path,create_if_missing=False)
    try:
        before=signature(db,changes,prefixes,False)
        db.putBatch(changes)
    finally:
        db.close()
    db=leveldb.LevelDB(path,create_if_missing=False)
    try:
        assert signature(db,changes,prefixes,True)==before,"Unrelated records changed"
    finally:
        db.close()
    report={"base":before,"new_records":len(changes),"new_columns":len(prefixes),
            "blocks":sum(r["blocks"] for r in rows),"rooms":len(rows),"slots":rows}
    (stage/"dungeons.json").write_text(json.dumps(report,indent=2),encoding="utf8")
    print({k:v for k,v in report.items() if k!="slots"})

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("source",type=Path)
    parser.add_argument("stage",type=Path)
    args=parser.parse_args()
    bake(args.source,args.stage)

