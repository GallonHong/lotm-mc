"""Check all interaction and spawn points against the actual baked sector data."""
import json
import subprocess
from collections import deque
from pathlib import Path
import nbtlib as n
import numpy as np

BP=Path(__file__).resolve().parents[1]/"daily_events_bp"
js="""
import { buildEarly } from './scripts/dungeons/allianceEarly.js';
const all={outpost_defense:{},abandoned_clinic:{},convoy_escort:{}};
buildEarly(all,{cp:(id,name,x,z)=>({id,x,z}),sp:(id,x,z)=>({id,x,z})});
console.log(JSON.stringify(all));
"""
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=BP))
for name,t in data.items():
    solid=np.zeros((96,26,96),dtype=bool)
    for sector in t["structures"]:
        raw=n.load(BP/'structures'/Path(sector['structureId'].replace(':','/')+'.mcstructure'),byteorder="little")
        assert list(raw['size'])==[32,26,32]
        assert not raw["structure"]["entities"]
        ids=np.array(raw["structure"]["block_indices"][0]).reshape(raw["size"])
        x,z=sector["offset"]["x"],sector["offset"]["z"]
        solid[x:x+32,:,z:z+32]=ids>=0
    assert np.all(solid[:,0,:])
    def key(p):return (int(p["x"]),int(p["z"]))
    q=deque([key(t['entryOffset'])]);seen=set()
    while q:
        x,z=q.popleft()
        if (x,z) in seen or min(x,z)<0 or max(x,z)>=96 or solid[x,1:3,z].any():continue
        seen.add((x,z))
        for a,b in [(x+1,z),(x-1,z),(x,z+1),(x,z-1)]:q.append((a,b))
    for p in t["checkpoints"]+t["spawnPoints"]:
        assert key(p) in seen,(name,p)
    for s in t['stages']:
        for x,y,z,*_ in s.get('shots',[]):
            assert not solid[x,y,z],(name,s['name'],x,y,z)
        for cp in [s.get('checkpoint'),s.get('optional',{}).get('checkpoint')]:
            assert not cp or cp in {p['id'] for p in t['checkpoints']}
        for g in s.get('groups',[])+[g for w in s.get('waves',[]) for g in w['groups']]:
            assert g['spawnPoint'] in {p['id'] for p in t['spawnPoints']}
    print(name,len(t["stages"]),"stages;",len(seen),"connected cells")
