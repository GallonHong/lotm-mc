"""A self-contained reference sheet derived from the voxels and equipped icon atlas."""
import base64,re,json
from pathlib import Path
import arena as a
a.build()
icons=Path('addons/development/test_guns_2d_addon')
rp=icons/'test_guns_rp'
atlas=json.loads((rp/'textures/item_texture.json').read_text('utf8'))['texture_data']
rows=[]
def icon(k):
    if 'test_gun_'+k not in atlas:return None
    ref=atlas['test_gun_'+k]['textures']
    return 'data:image/png;base64,'+base64.b64encode((rp/(ref+'.png')).read_bytes()).decode()
for line in (icons/'test_guns_bp/scripts/data/survivalMelee.js').read_text('utf8').splitlines():
    hit=re.match(r"\s*'test_gun:(\w+)': (\{.+\}),?$",line)
    if hit:
        id,raw=hit.groups();r=json.loads(raw)
        rows.append(dict(name=r['name'],tier=r['tier'],icon=icon(id),blueprint=icon('blueprint_'+id),dur=r['durability'],block=r['block']))
assert len(rows)==9 and all(row['icon'] for row in rows)
data=dict(voxels=base64.b64encode(a.volume.astype('uint8').tobytes()).decode(),names=a.palette,items=rows,
          goals=[list(q)+[id,name]for id,name,q in zip(a.IDS,a.NAMES,a.goals)])
template=Path(__file__).with_name('preview.html').read_text('utf8')
a.save(Path('dist/101封锁街区_分层地图与近战图鉴.html'),template.replace('/*DATA*/',a.compact(data)))

