"""Release-only Bedrock compaction, with a byte-for-byte check on world data."""
import argparse, collections, hashlib, json, os, re, subprocess, sys, tempfile, zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]

def unique(pairs):
    result=dict(pairs)
    if len(result)!=len(pairs): raise ValueError('duplicate keys')
    return result

def parse(data):
    return json.loads(data,object_pairs_hook=unique)

def encode(obj):
    return json.dumps(obj,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()

def digest(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()

def sizes(z):
    return dict(files=len(z.namelist()),raw=sum(i.file_size for i in z.infolist()),bytes=Path(z.filename).stat().st_size)

def scan(z):
    ids=set();refs=set();tokens=set()
    for k in z.namelist():
        if not k.endswith(('.json','.js','.lang','.material','.mcfunction')) or '/models/' in k:continue
        t=z.read(k).decode('utf-8-sig','replace').lower().replace('\\/','/')
        ids.update(re.findall(r'geometry\.[a-z0-9_.:-]+',t))
        refs.update(re.findall(r'(?:sounds|textures)/[^"\'\s\x60,;)\]}]+',t))
        if k.endswith('.js'):tokens.update(re.findall(r'[a-z0-9_-]+',t))
    return ids,refs,tokens

def prune(z):
    ids,refs,tokens=scan(z)
    paths={k.split('/',2)[2].lower() for k in z.namelist() if k.startswith('resource_packs/')}
    drop={};shared={}
    for k in z.namelist():
        if not k.startswith(('behavior_packs/','resource_packs/')):continue
        kind,mod,rel=k.split('/',2)
        if rel.startswith('docs/') and k.endswith('.md'):drop[k]='docs'
        if kind!='resource_packs':continue
        path=rel.rsplit('.',1)[0].lower()
        if k.endswith('.ogg'):
            if path not in refs and path+'.ogg' not in refs and rel.startswith(('sounds/sirenhead/','sounds/drones/','sounds/guns/','sounds/boss_extra/')):
                drop[k]='unregistered sound'
                continue
            if rel in shared and z.read(k)==z.read(shared[rel]):
                drop[k]='identical to '+shared[rel]
                continue
            shared[rel]=k
        if mod=='apocalypse_life_rp' and rel.startswith(('textures/drones/particle/','textures/asiagobagels/vehicles/items/')) and rel.endswith('.png'):
            if path not in refs and path+'.png' not in refs and path+'.texture_set.json' not in paths and path.split('/')[-1] not in tokens:
                drop[k]='obsolete texture'
        if mod!='test_guns_rp':continue
        if k.endswith('.png') and rel.startswith(('textures/items/vep_','textures/entity/dynamic/','textures/guns/','textures/entity/tg3d/','textures/blueprints/generated/','textures/items/pamobile/','textures/entity/pamobile/','textures/ammo/')):
            if path not in refs and path+'.png' not in refs and path+'.texture_set.json' not in paths and not path.endswith(('_mer','_normal','_heightmap')):
                if path.split('/')[-1] not in tokens and not any(v.startswith(path+'/') for v in refs):
                    drop[k]='obsolete texture'
        if rel.startswith('models/') and k.endswith('.json'):
            models=re.findall(rb'"identifier"\s*:\s*"(geometry\.[^"]+)"',z.read(k))
            if models and all(m.decode().lower() not in ids for m in models):
                drop[k]='unused geometry'
    return drop

# Bedrock discovers geometry by directory. Moving even valid model JSON to
# models/release_*.geo.json made blocks and inventory previews invisible.
TYPES={'animations':('animations','animation'),
       'animation_controllers':('animation_controllers','animation_controllers'),
       'render_controllers':('render_controllers','render_controllers')}

def compact(z,report):
    groups=collections.defaultdict(list)
    output={}
    for k in z.namelist():
        if k in report['removed'] or not k.endswith('.json') or k.endswith('/manifest.json') or not k.startswith(('behavior_packs/','resource_packs/')):continue
        # Keep the two player overrides and their shared hand animation identical.
        if k.endswith(('/entity/player.entity.json','/animations/tg3d_player_hands.animation.json')):
            continue
        data=z.read(k)
        try:obj=parse(data)
        except (ValueError,UnicodeError):
            report['preserved'].append(k);continue
        short=encode(obj)
        if len(short)<len(data):
            assert parse(short)==obj
            output[k]=short
        if not k.startswith('resource_packs/') or not isinstance(obj,dict) or len(short)>400000:continue
        _,mod,rel=k.split('/',2)
        if mod in ('test_guns_rp','apocalypse_test_guns_pose_compatibility'):continue
        folder=rel.split('/')[0]
        if folder not in TYPES:continue
        child=TYPES[folder][0]
        if set(obj)!={'format_version',child} or not isinstance(obj['format_version'],str):continue
        entry=obj[child]
        if not isinstance(entry,dict) or not entry:continue
        groups[mod,folder,obj['format_version']].append(k)
    bundles=report['bundles']
    for (mod,folder,version),keys in groups.items():
        child,suffix=TYPES[folder]
        part=[];length=0
        def flush():
            if len(part)<2:return
            entries={}
            seen=set()
            for name in part:
                value=parse(z.read(name))[child]
                if not seen.isdisjoint(value):return
                seen.update(value)
                entries.update(value)
            target=f'resource_packs/{mod}/{folder}/release_{mod}_{len(bundles):04}.{suffix}.json'
            assert target not in z.NameToInfo
            output[target]=encode({'format_version':version,child:entries})
            assert parse(output[target])[child]==entries
            bundles[target]=part.copy()
            for name in part:output.pop(name,None)
        for name in keys:
            n=len(output[name]) if name in output else z.getinfo(name).file_size
            if len(part)>=40 or length+n>900000:
                flush();part=[];length=0
            part.append(name);length+=n
        flush()
    return output


def reduce_materials(z,report,output):
    """Optional lite renderer for the Backrooms. Never remove color textures or emissive maps."""
    import io
    from PIL import Image
    prefix='resource_packs/backrooms_rp/textures/'
    kept=set()
    candidates=set()
    for k in z.namelist():
        if not k.startswith(prefix) or not k.endswith('.texture_set.json'):continue
        try:ts=parse(z.read(k))['minecraft:texture_set']
        except ValueError:continue
        def locate(v):
            if not isinstance(v,str):return set()
            return {k.rsplit('/',1)[0]+'/'+v+e for e in ('.png','.tga') if k.rsplit('/',1)[0]+'/'+v+e in z.NameToInfo}
        maps=set().union(*(locate(v) for v in ts.values()))
        mer=locate(ts.get('metalness_emissive_roughness',ts.get('metalness_emissive_roughness_subsurface')))
        if len(mer)==1 and len(ts)==2 and len(locate(ts.get('color')))==1:
            texture=next(iter(mer))
            with Image.open(io.BytesIO(z.read(texture))) as im:
                if im.convert('RGBA').getextrema()[1][1]==0:
                    report['removed'][k]='backrooms optional non-emissive material'
                    output.pop(k,None)
                    candidates.add(texture)
                    kept.update(locate(ts['color']))
                    continue
        kept.update(maps)
    listed=prefix+'textures_list.json'
    refs=set()
    for k in z.namelist():
        if k!=listed and k.endswith(('.json','.js','.lang')) and '/models/' not in k:
            refs.update(re.findall(rb'textures/xp/backrooms/[a-z0-9_./-]+',z.read(k).lower()))
    unused=set()
    for k in candidates-kept:
        rel=k.split('/',2)[2].rsplit('.',1)[0]
        if rel.lower().encode() in refs or k.split('/',2)[2].lower().encode() in refs:continue
        report['removed'][k]='backrooms unneeded material map'
        unused.add(rel)
    output[listed]=encode([v for v in parse(z.read(listed)) if v not in unused])

def share_textures(z,report):
    bypath=collections.defaultdict(list)
    for k in z.namelist():
        if not k.startswith('resource_packs/') or not k.endswith('.png') or '/textures/' not in k:continue
        bypath[k.split('/',2)[2]].append(k)
    for rel,keys in bypath.items():
        if len(keys)<2 or not all(z.read(k)==z.read(keys[0]) for k in keys):continue
        if any(k[:-4]+'.texture_set.json' in z.NameToInfo or k in report['removed'] for k in keys):continue
        # Only identical same-path textures in the paired Boss and Mobs packs.
        if {k.split('/')[1] for k in keys}!={'apocalypse_mobs_rp','apocalypse_boss_rp'}:continue
        report['removed'][keys[1]]='identical to '+keys[0]

def order(k):
    p=k.split('/',2)
    if len(p)<3:return (0,'',0,k)
    return (1,p[0]+'/'+p[1],0 if p[2]=='manifest.json' else 1,p[2])

def build(src,dest,lite=True):
    if src.resolve()==dest.resolve() or dest.suffix!='.mcworld':raise ValueError('Use a separate .mcworld output')
    dest.parent.mkdir(exist_ok=True,parents=True)
    with zipfile.ZipFile(src) as z,tempfile.TemporaryDirectory(dir=dest.parent) as work:
        assert len(z.namelist())==len(set(z.namelist())) and z.testzip() is None
        report={'sourceHash':digest(src),'input':sizes(z),'removed':prune(z),'bundles':{},'preserved':[]}
        share_textures(z,report)
        changed=compact(z,report)
        if lite:reduce_materials(z,report,changed)
        omitted=set(report['removed'])|{n for part in report['bundles'].values() for n in part}
        keys=(set(z.namelist())-omitted)|set(changed)
        assert not any('/models/' in src for group in report['bundles'].values() for src in group)
        assert not (omitted & keys)
        print('Decisions',collections.Counter(v.split(' to ')[0] for v in report['removed'].values()),len(keys),flush=True)
        tmp=Path(work)/dest.name
        with zipfile.ZipFile(tmp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as out:
            for k in sorted(keys,key=order):
                out.writestr(k,changed[k] if k in changed else z.read(k))
        with zipfile.ZipFile(tmp) as check:
            assert check.testzip() is None and set(check.namelist())==keys
            for name in keys:
                assert check.read(name)==(changed[name] if name in changed else z.read(name)),name
            for k in z.namelist():
                if k.startswith('db/') or k.endswith(('.js','.mcstructure','.dat','manifest.json')):assert check.read(k)==z.read(k)
            for k,v in report['removed'].items():
                if v.startswith('identical to '):assert z.read(k)==check.read(v[13:])
            report['output']=sizes(check)
            report['outputHash']=digest(tmp)
        subprocess.run([sys.executable,str(ROOT/'tools/check_world_script_links.py'),str(tmp)],check=True)
        assert digest(src)==report['sourceHash']
        os.replace(tmp,dest)
        dest.with_suffix('.report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
        print('Before',report['input'],'After',report['output'],len(report['bundles']),'bundles')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--source',type=Path,default=ROOT/'明日世界.mcworld')
    parser.add_argument('--output',type=Path,default=ROOT/'dist/明日世界_精简版.mcworld')
    parser.add_argument('--full-materials',action='store_true',help='Retain optional Backrooms surfaces')
    args=parser.parse_args()
    build(args.source,args.output,not args.full_materials)
