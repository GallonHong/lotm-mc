"""Build the first-person Desert Eagle action tracks from the local Java pack."""
import copy, json, sys, zipfile
from pathlib import Path
rp=Path(__file__).resolve().parents[1]/'test_guns_rp'
def read(name):
 return json.loads((rp/name).read_bytes())
def save(name,data):
 (rp/name).write_bytes((json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode())
z=zipfile.ZipFile(sys.argv[1])
prefix='assets/tacz/custom/tacz_default_gun/tacz/'
a=json.loads(z.read(prefix+'animations/deagle.animation.json'))['animations']
model='models/entity/showcase/deagle.geo.json'
geo=read(model)
bones=geo['minecraft:geometry'][0]['bones']
if not any(b['name']=='action_root' for b in bones):
 # Match the translated pivot in build_showcase_models, leaving the view pose independent.
 for b in bones:
  if b.get('parent')=='weapon' and b['name']!='muzzle':b['parent']='action_root'
 bones.insert(2,dict(name='action_root',parent='weapon',pivot=[0,1.125,0.875]))
 bones.append(dict(name='spare',parent='tac_Deagle',pivot=[0,0.125,1.875]))
 children={'tac_mag_and_bullet':'spare'}
 for b in bones[:]:
  if b.get('parent') in children:
   children[b['name']]='spare_'+b['name']
   bones.append(dict(copy.deepcopy(b),parent=children[b['parent']],name=children[b['name']]))
 save(model,geo)
names={b['name'] for b in bones}
mapping={'root':'action_root','mag_and_lefthand':'magazine','slide2':'slide','additional_magazine':'spare'}
attach=read('attachables/deagle.json')
d=attach['minecraft:attachable']['description']
pre=d['scripts']['pre_animation']
if not any('v.de_empty =' in s for s in pre):
 pre.insert(pre.index(next(s for s in pre if 'variable.tg3d_duration =' in s)), "v.de_empty = (c.owning_entity -> q.property('test_gun:scroll_empty'));")
 for i,s in enumerate(pre):
  if 'variable.tg3d_duration =' in s:pre[i]=s.replace('* 0.05;', '* (math.mod(math.floor(v.tg3d_packet / 64), 8) == 5 ? 0.1 : 0.05);')
  if 'v.tg3d_ads_linear =' in s:pre[i]=s.replace('!v.tg3d_reloading &&','!v.tg3d_reloading && !(v.tg3d_valid && v.tg3d_owner_kind == 5) &&').replace('v.tg3d_ads_step','v.tg3d_ads_step * 1.25')
for k in ['view_reload','view_reload_part']:d['animations'].pop(k,None)
animate=d['scripts']['animate']
animate[:]=[x for x in animate if not isinstance(x,dict) or not next(iter(x)).startswith(('de_','view_reload'))]
soundfile='sounds/sound_definitions.json'
sounds=read(soundfile)
clips={}
def bind(key,clip,condition):
 alias='de_'+key
 name='animation.tg3d.deagle.'+key
 d['animations'][alias]=name
 animate.append({alias:condition})
 clips[name]=clip
action='(v.tg3d_valid && (v.tg3d_owner_kind == 5 || v.tg3d_owner_kind == 2))'
bind('hide_spare',{'loop':True,'bones':{'spare':{'scale':0}}},'!c.is_first_person || !'+action)
for key in ['reload_empty','reload_tactical','inspect','inspect_empty']:
 src=a[key]
 tracks={}
 for bone,channels in src['bones'].items():
  target=mapping.get(bone,'tac_'+bone)
  if target in names:tracks[target]=channels
 duration=src['animation_length']
 kind=5 if key.startswith('inspect') else 2
 empty='' if key.endswith('empty') else '!'
 bind(key,dict(loop='hold_on_last_frame',animation_length=duration,anim_time_update=f'v.tg3d_progress * {duration}',bones=tracks),
      f'c.is_first_person && v.tg3d_valid && v.tg3d_owner_kind == {kind} && {empty}v.de_empty')
 base='deagle_'+key
 (rp/('sounds/guns/'+base+'.ogg')).write_bytes(z.read(prefix+'sounds/deagle/'+base+'.ogg'))
 sounds['sound_definitions']['test_gun.'+base]=dict(category='player',sounds=['sounds/guns/'+base])
# A sharp initial lift with a small settling movement before the next action.
bind('settle',dict(loop=True,bones={'weapon':dict(rotation=['(-2.1 * v.tg3d_recoil_motion + 0.65 * math.sin(v.tg3d_progress * 180)) * (1 - 0.65 * v.tg3d_aim)',0,0])}),
 'c.is_first_person && v.tg3d_valid && v.tg3d_owner_kind == 1')
save('attachables/deagle.json',attach)
save('animations/deagle_actions.animation.json',{'format_version':'1.8.0','animations':clips})
save(soundfile,sounds)
from build_deagle_inspection import bake
bake(sys.argv[1])
