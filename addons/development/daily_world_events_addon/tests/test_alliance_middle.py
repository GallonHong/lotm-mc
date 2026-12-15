"""Walk the baked alliance maps. No Bedrock runtime required."""
from pathlib import Path
import subprocess, json, math
import nbtlib as n
import numpy as np
from collections import deque

bp=Path(__file__).resolve().parents[1]/"daily_events_bp"
js="""
import {buildMiddle} from './scripts/dungeons/allianceMiddle.js';
const templates={storm_rescue:{},fogbound_hospital:{},redhorn_industrial:{},drowned_pumpstation:{}};
buildMiddle(templates,{cp:(id,name,x,z,r,y=1)=>({id,offset:{x,y,z}}),sp:(id,x,z,y=1)=>({id,offset:{x,y,z}})});
console.log(JSON.stringify(templates));
"""
maps=json.loads(subprocess.check_output(["node","--input-type=module","-e",js],cwd=bp))
for key,t in maps.items():
    solid=np.zeros((64,16,96),dtype=bool)
    for sector in t["structures"]:
        x,y,z=sector["offset"].values()
        path=bp/"structures"/(sector["structureId"].replace(":","/")+".mcstructure")
        raw=n.load(path,byteorder="little")
        assert tuple(raw["size"])==(32,16,32)
        solid[x:x+32,:,z:z+32]=np.array(raw["structure"]["block_indices"][0]).reshape(raw["size"])>=0
    assert np.all(solid[:,0,:])
    def usable(x,y,z):
        return 0<=x<64 and 1<=y<15 and 0<=z<96 and not solid[x,y:y+2,z].any() and solid[x,y-1,z]
    start=tuple(map(math.floor,t["entryOffset"].values()))
    assert usable(*start)
    reached={start}
    pending=deque([start])
    while pending:
        a,b,c=pending.popleft()
        for x,z in ((a-1,c),(a+1,c),(a,c+1),(a,c-1)):
            for y in (b,b+1,b-1):
                pos=x,y,z
                if pos not in reached and usable(*pos):
                    reached.add(pos)
                    pending.append(pos)
    for p in t["checkpoints"]+t["spawnPoints"]:
        pos=tuple(map(math.floor,p["offset"].values()))
        assert pos in reached,(key,p)
    if key=="drowned_pumpstation":
        assert (38,3,32) in reached
        assert solid[15:49,1:4,18].all() and solid[15:49,1:4,42].all()
        assert solid[15,1:4,18:43].all() and solid[48,1:4,18:43].all()
    for stage in t["stages"]:
        for shot in stage.get("shots",[]):
            assert not solid[tuple(map(math.floor,shot[:3]))],(key,stage["name"],shot)
    print(key,len(t["stages"]),"stages;",len(reached),"walkable cells")
