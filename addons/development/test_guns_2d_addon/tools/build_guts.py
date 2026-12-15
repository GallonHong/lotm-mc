"""Convert only the supplied Carnage Guts. Keep the first-person camera off the hand-slot rig."""
import import_cyber_armorer as c
from import_cyber_armorer import read, save
import json
rp=c.RP
prefix='assets/cyber_armorer/'
with c.ZipFile(c.SOURCE) as z:
 c.export_item(z,'carnage_guts','guts',43)
 clips=json.loads(z.read(prefix+'animations/carnage_guts.animation.json'))['animations']
 path=rp/'animations/cyber_guts.animation.json'
 anim=read(path)
 del anim['animations']['animation.tg3d.cyber_guts.tp']
 for entry in c.ANIMATE:
  if 'cyber_guts_hold' in entry:entry['cyber_guts_hold']+=' && !(v.trio_action == 1 && v.tg3d_progress >= 0.2)'
 for name,cond,phase in [
  ('reload_intro','!v.cyber_empty && v.guts_time < v.guts_intro','v.guts_time/v.guts_intro'),
  ('reload_intro_empty','v.cyber_empty && v.guts_time < v.guts_intro','v.guts_time/v.guts_intro'),
  ('reload_loop','v.guts_time >= v.guts_intro && v.guts_time < v.guts_out','math.mod(math.max(0,v.guts_time-v.guts_intro)/8,1)'),
  ('reload_end','v.guts_time >= v.guts_out','(v.guts_time-v.guts_out)/8')]:
  clip=clips[name]
  clip.update(loop='hold_on_last_frame',anim_time_update=f"math.clamp({phase},0,1)*{clip['animation_length']}")
  clip['bones']={'cy43_'+n:b for n,b in {**clips['static_idle']['bones'],**clip['bones']}.items()}
  for event in clip.get('sound_effects',{}).values():
   alias='cyber_'+event['effect'].split(':')[1].replace('/','_')
   c.SOUNDS[alias]='test_gun.'+alias
   event['effect']=alias
  key='cyber_guts_'+name
  c.ALIASES[key]='animation.tg3d.cyber_guts.'+name
  anim['animations'][c.ALIASES[key]]=clip
  c.ANIMATE.append({key:'v.trio_action == 2 && '+cond})
 save(path,anim,True)
 path=rp/'models/entity/tg3d_cyber/cyber_guts_tp.geo.json'
 geo=read(path)
 g=geo['minecraft:geometry'][0]
 g['bones']=c.silver_pistol_bones([b for b in g['bones'] if b['name']!='cy43_bullet'])
 for b in g['bones']:
  b['name']=b['name'].replace('cy43_','guts_tp_')
 save(path,geo,True)
 path=rp/'attachables/guts.json'
 att=read(path)
 att['minecraft:attachable']['description']['animations']=dict.fromkeys(('tp_hold','fallback'),'animation.tg3d.hold_third')
 save(path,att)
 base='controller.render.tg3d.cyber_guts'
 c.RC[base+'_tp']['materials']=[{k.replace('cy43_','guts_tp_'):v for k,v in x.items()} for x in c.RC[base+'_tp']['materials']]
 c.RC[base+'_arms']['part_visibility']=[{'*':True},{'cy43_lefthand*':'v.tg3d_free_offhand'}]
 c.RC[base]['part_visibility']=[{'*':True},{'cy43_bullet':'v.trio_action == 2'},{'cy43_bullet_shell':'v.trio_action == 1 || v.trio_action == 2'}]
 save(rp/'render_controllers/guts.render_controllers.json',dict(format_version='1.10.0',render_controllers=c.RC))
 stride=next(e for e in c.ANIMATE if 'cyber_guts_run' in e)
 c.ANIMATE.remove(stride)
 driver='controller.animation.tg3d.guts'
 c.ALIASES['guts_driver']=driver
 save(rp/'animation_controllers/guts.animation_controllers.json',dict(format_version='1.10.0',animation_controllers={driver:{'initial_state':'default','states':{'default':{'animations':c.ANIMATE}}}}))
 path=rp/'sounds/sound_definitions.json'
 defs=read(path)
 for key,event in {**c.SOUNDS,'cyber_carnage_carnage_shoot':'test_gun.guts_shoot'}.items():
  name=key.removeprefix('cyber_carnage_')
  out='sounds/cyber/carnage/'+name
  (rp/out).parent.mkdir(parents=True,exist_ok=True)
  (rp/(out+'.ogg')).write_bytes(z.read(prefix+'tacz_sounds/carnage/'+name+'.ogg'))
  defs['sound_definitions'][event]={'category':'player','sounds':[out]}
 save(path,defs)
 path=rp/'textures/item_texture.json'
 atlas=read(path)
 for sub,item in [('items','guts'),('blueprints','blueprint_guts')]:
  icon='textures/'+sub+'/wasteland/guts'
  (rp/(icon+'.png')).write_bytes(z.read(prefix+'textures/gun/slot/carnage_guts.png'))
  atlas['texture_data']['test_gun_'+item]={'textures':icon}
 save(path,atlas)
for path in c.PLAYERS:
 obj=read(path)
 d=obj['minecraft:client_entity']['description']
 for k,v in [('geometry',c.GEOMETRY),('textures',c.TEXTURES),('animations',c.ALIASES),('sound_effects',c.SOUNDS)]:d[k].update(v)
 for arr,extra in [(d['scripts']['animate'],[stride,{'guts_driver':'v.trio_camera && v.cyber_held == 43'}]),(d['render_controllers'],c.RENDER)]:
  for e in extra:
   if e not in arr:arr.append(e)
 a=d['scripts']['pre_animation']
 for i,line in enumerate(a[:]):
  if 'test_gun:guts' in line:continue
  if line.startswith('v.cyber_held = v.tg3d_has_entity'):
   a[i]=line.replace('? (q.is_item_name_any',"? (q.is_item_name_any('slot.weapon.mainhand',0,'test_gun:guts') ? 43 : (q.is_item_name_any",1).replace('))) : 0;', ')))) : 0;')
  elif line.startswith(('variable.is_holding_rifle =','variable.tg3d_reload_tube =','v.ob_long =')):
   a[i]=line.replace("'test_gun:m1014'","'test_gun:m1014','test_gun:guts'")
 ob='v.ob_kind = v.ob_active && v.tg3d_gun == 43 && v.cyber_held == 43 ? v.tg3d_kind : v.ob_kind;'
 if ob not in a:a.insert(1+next(i for i,x in enumerate(a) if x.startswith('v.ob_kind =') and '<= 42' in x),ob)
 for line in ["v.guts_fill = v.cyber_held == 43 && q.has_property('test_gun:guts_fill') ? q.property('test_gun:guts_fill') : 1;",
              'v.guts_intro = v.cyber_empty ? 31 : 9;',
              'v.guts_out = v.guts_intro + 8*(v.guts_fill - v.cyber_empty);',
              'v.guts_time = v.tg3d_progress*(v.guts_out+8);']:
  if line not in a:a.append(line)
 save(path,obj)
for name,radius,duration in [('trail',.4,.19),('ring',3.6,.32),('slam',6,.46)]:
 obj=read(rp/'particles/dbss_cine_ring.particle.json')
 fx=obj['particle_effect']
 fx['description']['identifier']='test_gun:guts_'+name
 comps=fx['components']
 comps['minecraft:particle_lifetime_expression']['max_lifetime']=duration
 comps['minecraft:particle_appearance_billboard'].update(size=[f'0.09+{radius}*(v.particle_age/v.particle_lifetime)']*2,facing_camera_mode='rotate_xyz' if name=='trail' else 'direction_y')
 if name!='trail':comps['minecraft:particle_appearance_billboard']['direction']={'mode':'custom','custom_direction':[0,1,0]}
 comps['minecraft:particle_appearance_tinting']['color'][:3]=[.05,.92,1] if name=='trail' else [1,.055,.46]
 save(rp/f'particles/guts_{name}.particle.json',obj)
