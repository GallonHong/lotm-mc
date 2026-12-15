import json,copy,struct,zlib
from pathlib import Path
import numpy as np, soundfile as sf
base=Path(__file__).resolve().parents[1]
bp=base/'test_guns_bp'
rp=base/'test_guns_rp'
def save(path,data):
 path.parent.mkdir(exist_ok=True,parents=True)
 path.write_bytes((json.dumps(data,indent=2,ensure_ascii=False)+'\n').encode())
def read(path):return json.loads(path.read_bytes())
r=read(next((rp/'particles').glob('*directional_tracer*')))
p=r['particle_effect']
p['description']['identifier']='test_gun:loiter_ribbon'
c=p['components']
c['minecraft:particle_lifetime_expression']['max_lifetime']=.38
c['minecraft:particle_appearance_billboard']['size'][1]='v.half_width * (1.0 - 0.8 * v.particle_age / v.particle_lifetime)'
save(rp/'particles/test_gun_loiter_ribbon.particle.json',r)
# Unfiltered flat-color swatches for the original voxel meshes.
def chunk(k,b):
 return struct.pack('>I',len(b))+k+b+struct.pack('>I',zlib.crc32(k+b))
row=b'\0'+b''.join(bytes.fromhex(h)*4 for h in '222329 42484a 666d60 93978a d9d6ba eca134 ff6722 fff4c0'.split())
(rp/'textures/entity/loiter_palette.png').write_bytes(bytes.fromhex('89504e470d0a1a0a')+chunk(b'IHDR',struct.pack('>IIBBBBB',32,4,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(row*4))+chunk(b'IEND',b''))
cubes=[]
def box(x,y,z,w,h,l,color):
 uv={side:{'uv':[color*4+1,1],'uv_size':[2,2]} for side in ('north','south','east','west','up','down')}
 cubes.append({'origin':[x-w/2,y-h/2,z-l/2],'size':[w,h,l],'uv':uv})
box(0,0,0,4,4,17,2)
box(0,0,0,3,4.4,14,3)
box(0,0,-9,3.6,3.6,2,4)
box(0,0,-10.6,2.65,2.65,1.4,1)
box(0,0,-11.6,1.6,1.6,.65,0)
for z,color in [(-7,5),(-5.8,0),(4,1),(7,5)]:box(0,0,z,4.2,4.5,.7,color)
for sign in [-1,1]:
 box(sign*3.5,0,1,3.1,.48,3.5,1)
 box(sign*5.5,0,1.6,1,.5,2.3,5)
 box(sign*2.85,0,7.7,1.9,.55,3.6,0)
 box(0,sign*2.85,7.7,.55,1.9,3.6,0)
box(0,0,9,3.3,3.3,1.25,0)
box(0,0,9.8,2.5,2.5,.5,6)
box(0,0,10.2,1.6,1.6,.45,7)
for kind,scale in [('loiter_body',1),('loiter_shard',.55)]:
 model=read(bp/'entities/flyby.json')
 e=model['minecraft:entity']
 e['description']['identifier']='test_gun:'+kind
 e['components']['minecraft:timer']['time']=10 if scale==1 else 4
 save(bp/('entities/'+kind+'.json'),model)
 geo=copy.deepcopy(cubes)
 for cube in geo:
  for k in ('origin','size'):cube[k]=[round(v*scale,4) for v in cube[k]]
 name='geometry.tg3d.'+kind
 save(rp/('models/entity/'+kind+'.geo.json'),{'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':name,'texture_width':32,'texture_height':4,'visible_bounds_width':4,'visible_bounds_height':4,'visible_bounds_offset':[0,0,0]},'bones':[{'name':'body','pivot':[0,0,0],'cubes':geo}]}]})
 save(rp/('entity/'+kind+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':'test_gun:'+kind,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/loiter_palette'},'geometry':{'default':name},'animations':{'tilt':'animation.tg3d.loiter_tilt'},'scripts':{'animate':['tilt']},'render_controllers':['controller.render.tg3d.loiter']}}})
save(rp/'render_controllers/loiter.render_controllers.json',{'format_version':'1.8.0','render_controllers':{'controller.render.tg3d.loiter':{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
save(rp/'animations/loiter.animation.json',{'format_version':'1.8.0','animations':{'animation.tg3d.loiter_tilt':{'loop':True,'bones':{'body':{'rotation':['q.target_x_rotation',0,0]}}}}})
# Mono Doppler sweep, turbulent air and a short separation crack.
defs=rp/'sounds/sound_definitions.json'
d=read(defs)
rng=np.random.default_rng(64)
sr=44100
for k,seconds in [('pass',.88),('split',.65)]:
 t=np.arange(int(sr*seconds))/sr
 def osc(f):return np.sin(np.cumsum(f)*2*np.pi/sr)
 def noise(n):
  return np.convolve(rng.normal(size=len(t)),np.ones(n)/np.sqrt(n),'same')
 if k=='pass':
  sweep=1/(1+np.exp((t-.38)*19))
  f=370+870*sweep+17*np.sin(t*38)
  x=(.24*osc(f)+.08*osc(f*1.97)+.23*noise(10)+.33*noise(64)+.08*noise(2))*np.exp(-((t-.39)/.214)**2)
  x+=.28*noise(106)*np.exp(-((t-.46)/.15)**2)
 else:
  x=(.48*noise(3)+.63*noise(43)+.6*osc(62+158*np.exp(-t*23)))*np.exp(-t*9)
  for a in [.055,.09,.128]:x+=.21*noise(10)*np.exp(-abs(t-a)*78)
 x=np.tanh(x*1.2)*np.clip(t*450,0,1)*np.clip((seconds-t)*20,0,1)
 path='sounds/loiter_'+k
 sf.write(str(rp/(path+'.ogg')),x*.78,sr,format='OGG',subtype='VORBIS')
 d['sound_definitions']['test_gun.loiter_'+k]={'category':'player','max_distance':96,'sounds':[path]}
raw=defs.read_bytes()
if json.loads(raw)!=d:
 extra={k:v for k,v in d['sound_definitions'].items() if k not in json.loads(raw)['sound_definitions']}
 cut=raw.rfind(b'}',0,raw.rfind(b'}'))
 defs.write_bytes(raw[:cut].rstrip()+b',\n'+json.dumps(extra,indent=2)[2:-2].encode()+b'\n  '+raw[cut:])
