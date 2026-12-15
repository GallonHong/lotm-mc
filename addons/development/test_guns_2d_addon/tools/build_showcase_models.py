"""Convert the local TaCZ/Mekanism visual resources and build the blood-pact skin.
Run with python .../build_showcase_models.py <tacz.jar> <mekanism.jar>. Needs javap and Pillow."""
import sys,json,re,zipfile,subprocess,math,random
from pathlib import Path
from PIL import Image, ImageDraw
rp=Path(__file__).resolve().parents[1]/'test_guns_rp'
def save(p,d):
 p=rp/p;p.parent.mkdir(exist_ok=True,parents=True)
 p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def geo(key,tex,w,h,muzzle):
 global bones
 bones=[dict(name='root',pivot=[0,0,0],binding='q.item_slot_to_bone_name(context.item_slot)'),
 dict(name='weapon',parent='root',pivot=[0,0,0],locators={'muzzle':muzzle})]
 a=json.loads((rp/f'attachables/{key}.json').read_bytes())
 d=a['minecraft:attachable']['description']
 d['geometry']['default']='geometry.tg3d.showcase_'+key
 d['textures']['default']='textures/entity/showcase/'+key
 if key=='deagle':
  d['animations']['view_fire_part']='animation.tg3d.showcase_slide'
 if key!='flamethrower':save(f'attachables/{key}.json',a)
 def export():
  for part in bones:
   if part.get('cubes')==[]:del part['cubes']
  save(f'models/entity/showcase/{key}.geo.json',{'format_version':'1.16.0','minecraft:geometry':[dict(description=desc,bones=bones)]})
 desc=dict(identifier=d['geometry']['default'],texture_width=w,texture_height=h,visible_bounds_width=6,visible_bounds_height=5,visible_bounds_offset=[0,0,0])
 if tex is not None:(textures/(key+'.png')).write_bytes(tex)
 return export
def bone(name,origin,parent='weapon'):
 b={'name':name,'pivot':origin,'parent':parent,'cubes':[]}
 bones.append(b);return b['cubes']
textures=rp/'textures/entity/showcase'
textures.mkdir(exist_ok=True,parents=True)
with zipfile.ZipFile(sys.argv[1]) as z:
 prefix='assets/tacz/custom/tacz_default_gun/tacz/'
 src=json.loads(z.read(prefix+'models/gun/deagle_geo.json'))['minecraft:geometry'][0]
 shoot=json.loads(z.read(prefix+'animations/deagle.animation.json'))['animations']['shoot']['bones']['slide2']['position']
 finish=geo('deagle',z.read(prefix+'textures/gun/uv/deagle.png'),256,256,[0,3.5,-7.825])
# Keep the standard display variant. Drop Java player meshes and duplicate alternatives.
def shift(v):return [round(a+b,6) for a,b in zip(v,[0,-2.375,-4.625])]
names={'root':'weapon','slide2':'slide','mag_and_lefthand':'magazine','trigger':'trigger'}
for b in src['bones']:
 k=b['name']
 if k in ['root','bullet','bullet_in_mag','bullet_in_barrel','righthand','lefthand','additional_magazine','shell','muzzle_flash','constraint'] or k.startswith('mag_extended') or b.get('parent') not in names:continue
 b['parent']=names[b['parent']];b['name']=names.setdefault(k,'tac_'+k)
 b['pivot']=shift(b['pivot'])
 for c in b.get('cubes',[]):
  for prop in ('origin','pivot'):
   if prop in c:c[prop]=shift(c[prop])
 bones.append(b)
bone('muzzle',[0,3.5,-7.825]);finish()
subprocess.run([sys.executable,str(Path(__file__).with_name('build_deagle_actions.py')),sys.argv[1]],check=True)
f=sys.argv[2]
code=subprocess.check_output(['javap','-c','-p','-classpath',f,'mekanism.client.model.ModelFlamethrower']).decode(errors='replace').split('static {};')[-1]
parts=[]
for raw in code.split('// String ')[4:]:
 name=raw.splitlines()[0].strip()
 data=[]
 for row in raw.splitlines()[1:]:
  m=re.search(r'(?:[if]const_(\d)|bipush\s+(-?\d+)|// float ([-.\d]+)f)',row)
  if m:data.append(float(next(x for x in m.groups() if x)))
  if 'anewarray' in row:break
 parts.append((name,data[:-1]))

assert len(parts)==23
with zipfile.ZipFile(f) as z:
 finish=geo('flamethrower',z.read('assets/mekanism/render/flamethrower.png'),64,64,[0,4.6,-20.5])
groups={'weapon':[],'fuel_tank':bone('fuel_tank',[-3.5,4.6,-1]),'pressure_valve':bone('pressure_valve',[0,4.1,-4]),'trigger':bone('trigger',[0,1.5,-.5])}
bones[1]['cubes']=groups['weapon']
for name,n in parts:
 if name=='Hydrogen':n=[0,0]+n
 assert len(n) in (11,14),(name,n)
 u,v,a,b,c,w,h,d,x,y,z=n[:11]
 # Java Y-down box coordinates, followed by a half turn on the local X axis.
 pivot=[-x-.5,y-12.9,-z-1.5]
 origin=[pivot[0]-a-w,pivot[1]-b-h,pivot[2]+c]
 rx,ry,rz=n[11:] or (0,0,0)
 cube=dict(origin=[round(q,6) for q in origin],size=[w,h,d],uv=[int(u),int(v)],pivot=pivot,rotation=[round(180+math.degrees(rx),4),round(math.degrees(ry),4),round(-math.degrees(rz),4)])

 group='fuel_tank' if name.startswith('Hydrogen') else 'trigger' if name.startswith('Grasp') else 'pressure_valve' if name.startswith('Ring') else 'weapon'
 groups[group].append(cube)
bone('muzzle',[0,4.6,-20.5]);finish()
# The older short DBSS mesh was superseded by the blood-pact rig.
subprocess.run([sys.executable,str(Path(__file__).with_name('build_dbss_pact.py')),sys.argv[1]],check=True)
def anim(b):return dict(loop='hold_on_last_frame',animation_length=1,anim_time_update='variable.tg3d_progress',bones=b)
slide={str(round(float(t)*4,4)):[0,0,round(v[2]*.44,4)] for t,v in shoot.items()}
slide['1.0']=[0,0,0]
save('animations/showcase.animation.json',{'format_version':'1.8.0','animations':{
 'animation.tg3d.showcase_slide':anim({'slide':{'position':slide}}),
 'animation.tg3d.lotus_cycle':anim({
 'lotus_hinge':{'rotation':{'0.0':[0,0,0],'0.14':[0,0,0],'0.31':[38,0,0],'0.72':[38,0,0],'0.84':[0,0,0],'1.0':[0,0,0]}},
 'lotus_pair':{'position':{'0.0':[0,0,0],'0.3':[0,0,0],'0.45':[0,.25,2.8],'0.54':[0,1.4,3.1],'0.7':[0,0,0],'1.0':[0,0,0]}}
 })}})
