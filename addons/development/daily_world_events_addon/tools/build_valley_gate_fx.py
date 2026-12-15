"""Dawn Valley: authored cinematic cues. No terrain or gameplay effects."""
from pathlib import Path
import json,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt
rp=Path(__file__).resolve().parents[1]/'daily_events_rp'
def write(name,data):
 p=rp/name;p.parent.mkdir(parents=True,exist_ok=True)
 p.write_text(json.dumps(data,indent=2)+'\n',encoding='utf8')
age='(v.particle_age/v.particle_lifetime)'
def puff(key,tex,n,count,life,v,gravity,drag,radius,size,tint,add=False):
 fx={'description':{'identifier':'daily:gate_'+key,'basic_render_parameters':{'material':'particles_add' if add else 'particles_blend','texture':'textures/particle/'+tex}},'components':{
 'minecraft:emitter_rate_instant':{'num_particles':count},
 'minecraft:emitter_lifetime_once':{'active_time':.025},
 'minecraft:emitter_shape_sphere':{'radius':radius,'direction':'outwards'},
 'minecraft:particle_lifetime_expression':{'max_lifetime':life},
 'minecraft:particle_initial_speed':v,
 'minecraft:particle_initial_spin':{'rotation':'math.random(0,360)','rotation_rate':'math.random(-55,55)'},
 'minecraft:particle_motion_dynamic':{'linear_acceleration':[0,gravity,0],'linear_drag_coefficient':drag},
 'minecraft:particle_appearance_billboard':{'size':[size,size],'facing_camera_mode':'rotate_xyz','uv':{'texture_width':n,'texture_height':n,'uv':[0,0],'uv_size':[n,n]}},
 'minecraft:particle_appearance_tinting':{'color':tint}}}
 write('particles/valley_gate_'+key+'.particle.json',{'format_version':'1.10.0','particle_effect':fx})
puff('glare','cyber_flare',64,1,.42,0,0,0,.04,'2.3 + 4.8 * '+age,[1,.68,.32,'1 - '+age],True)
puff('fire','better_smoke',32,8,'math.random(.55,1.12)','math.random(3,8)',3.3,2.6,.36,'.46 + 1.78 * '+age,[1,'0.77 - 0.64 * '+age,'0.32 - 0.3 * '+age,'1 - '+age],True)
puff('soot','better_smoke',32,7,'math.random(1.7,2.8)','math.random(1,3.6)',1.2,1.65,.75,'.42 + 2.25 * '+age,['.36 - .26 * '+age,'.21 - .12 * '+age,'.12 - .05 * '+age,'.93 * (1 - '+age+')'])
puff('cinder','spark',8,13,'math.random(.55,1.45)','math.random(3,10)',-7.5,1.4,.4,'.074 * (1 - '+age+')',[1,.42,.11,'1 - '+age],True)
puff('dust','better_smoke',32,5,'math.random(1.2,2.45)','math.random(.6,2.4)',-1.45,1.8,.55,'.18 + .72 * '+age,[.58,.51,.42,'.55 * (1 - '+age+')'])
snd=rp/'sounds';snd.mkdir(exist_ok=True)
sr=44100;rng=np.random.default_rng(101)
t=np.arange(round(sr*4.9))/sr
def band(lo,hi):
 y=sosfilt(butter(3,[lo,hi],btype='bandpass',fs=sr,output='sos'),rng.standard_normal(len(t)))
 return y/np.std(y)
def tail(at,decay,attack=.005):
 u=np.maximum(t-at,0)
 return (1-np.exp(-u/attack))*np.exp(-u/decay)
# A broad initial report followed by two softer reflections and grit against steel.
x=.41*band(1100,8700)*tail(.001,.071,.0007)+.65*band(85,480)*tail(.012,.37)
x+=.67*np.sin(2*np.pi*(44*t-9*np.exp(-8*t)))*tail(.01,.71)+.44*band(35,130)*tail(.042,1.04)
for at,gain in [(.18,.36),(.41,.28),(.72,.14)]:
 x+=gain*band(65,590)*tail(at,.36)+.12*band(510,3100)*tail(at,.09)
for n in range(24):
 at=rng.uniform(.33,2.15);freq=rng.uniform(400,3500)
 x+=rng.uniform(.025,.085)*np.sin(2*np.pi*t*freq)*tail(at,rng.uniform(.03,.14),.0009)
x+=.046*np.sin(2*np.pi*1470*t+1.8*np.sin(15*t))*tail(.6,1.12,.18)
x+=.045*band(450,1800)*tail(1,1,.25)
x=np.tanh(x*.98)*.79*np.clip((4.9-t)/.6,0,1)
sf.write(snd/'valley_gate_fall.ogg',x,sr,format='OGG',subtype='VORBIS')
defs_path=rp/'sounds/sound_definitions.json'
defs=json.loads(defs_path.read_bytes()) if defs_path.exists() else {'format_version':'1.16.0','sound_definitions':{}}
defs['sound_definitions']['daily.valley_gate_fall']={'category':'player','sounds':['sounds/valley_gate_fall']}
for track in ('camp_wild','ambience_1','residential_night','camp_center'):
 defs['sound_definitions']['music.daily.valley.'+track]={'category':'music','sounds':[{'name':'sounds/music/faded_wasteland/'+track,'stream':True}]}
write('sounds/sound_definitions.json',defs)
y,_=sf.read(snd/'valley_gate_fall.ogg')
assert len(x)==len(y) and np.max(np.abs(y))<1
print(len(y)/sr,'seconds, peak',np.max(np.abs(y)))
