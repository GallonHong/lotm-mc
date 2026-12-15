"""Verify the actual shipped Bedrock map and every story spawn with a ground-level flood fill."""
import json
from collections import deque
from pathlib import Path
import subprocess
import sys
import nbtlib as n
import numpy as np

sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
import build_valley as bake

def verify():
    bp=bake.ROOT.parents[1]
    module=(bp/"scripts"/"dungeons"/"valleyMap.js").as_uri()
    code=f"import {{VALLEY_MAP}} from '{module}';console.log(JSON.stringify(VALLEY_MAP));"
    m=json.loads(subprocess.check_output(["node","--no-warnings","--input-type=module","-e",code]))
    result=np.zeros_like(bake.world)
    coverage=np.zeros((128,128),dtype=int)
    assert len(m["structures"])==16
    for tile in m["structures"]:
        raw=n.load(bp/"structures"/(tile["structureId"].replace(":","/")+".mcstructure"),byteorder="little")
        data=raw["structure"]
        assert not data["entities"]
        assert raw["format_version"]==1
        shape=tuple(int(i) for i in raw["size"])
        assert shape==tuple(tile["size"][key] for key in "xyz")
        assert len(data["block_indices"])==2
        assert all(i==-1 for i in data["block_indices"][1])
        ids=np.array(data["block_indices"][0]).reshape(shape)
        pal=data["palette"]["default"]
        assert not pal["block_position_data"]
        assert all(str(t["name"]).startswith("minecraft:") for t in pal["block_palette"])
        lookup=[bake.lookup[t.snbt()] for t in pal["block_palette"]]
        assert ids.min()>=-1 and ids.max()<len(lookup)
        x,y,z=[tile["offset"][k] for k in "xyz"]
        X,Y,Z=x+shape[0],y+shape[1],z+shape[2]
        result[x:X,y:Y,z:Z]=np.array(lookup+[0])[ids]
        coverage[x:X,z:Z]+=1
    assert np.all(coverage==1)
    assert np.array_equal(bake.world,result),"Stale packaged map. Run tools/build_valley.py."
    assert np.all(result[:,0,:]!=0)
    free=(result[:,1:4,:]==0).all(axis=1)
    # A 3x3 standing square permits a chest at a route marker and clear space on either side.
    wide={(x,z) for x in range(1,127) for z in range(1,127) if free[x-1:x+2,z-1:z+2].all()}
    origin=(int(m["entryOffset"]["x"]),int(m["entryOffset"]["z"]))
    assert origin in wide
    q=deque([origin])
    seen={origin}
    while q:
        x,z=q.popleft()
        for p in [(x+1,z),(x-1,z),(x,z+1),(x,z-1)]:
            if p in wide and p not in seen:seen.add(p);q.append(p)
    for key in ("spawnPoints","checkpoints"):
        assert len({v["id"] for v in m[key]})==len(m[key])
        for v in m[key]:
            off=v["offset"]
            assert off["y"]==1 and (off["x"],off["z"]) in seen,(key,v)
    print(f'16 Bedrock sectors, {len(m["checkpoints"])} checkpoints, {len(m["spawnPoints"])} spawn anchors and {len(seen)} connected 3x3 standing squares passed.')
if __name__=="__main__":verify()
