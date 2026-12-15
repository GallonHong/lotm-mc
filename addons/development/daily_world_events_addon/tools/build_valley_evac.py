"""Bake seven independently animated runners into one non-combat cinematic actor."""
import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
rp=root/'daily_events_rp'
bp=root/'daily_events_bp'
def write(path,obj):
 path.parent.mkdir(exist_ok=True,parents=True)
 path.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
entity=json.loads((bp/'entities/valley_extra.json').read_bytes())
e=entity['minecraft:entity']
e['description']['identifier']='daily:evac_horde'
e['components']['minecraft:timer']={'time':12,'looping':False,'time_down_event':{'event':'daily:expire','target':'self'}}
e['component_groups']={'gone':{'minecraft:instant_despawn':{}}}
e['events']={'daily:expire':{'add':{'component_groups':['gone']}}}
write(bp/'entities/evac_horde.json',entity)
bones=[];anim={}
for k,(x,z,lean,scale) in enumerate([(-44,-6,14,.97),(-29,7,21,.91),(-15,-3,10,1.03),(0,4,18,.98),(13,-9,24,.94),(28,3,12,1.04),(43,-1,20,1)]):
 def loc(a,b,c):return [x+a,b,z+c]
 def bone(name,pivot,parent=None,cube=None):
  v={'name':name+str(k),'pivot':loc(*pivot)}
  if parent:v['parent']=parent+str(k)
  if cube:
   origin,size,uv=cube
   v['cubes']=[{'origin':loc(*origin),'size':size,'uv':uv}]
  bones.append(v)
  return v['name']
 phase=f"(q.life_time * {575+k*18} + {k*121})"
 wave="math.sin"+phase
 base=bone('runner',(0,0,0))
 anim[base]={'scale':scale,'position':[0,'1.3 * math.abs('+wave+')',0],'rotation':[0,(k%3-1)*6,0]}
 chest=bone('torso',(0,12,0),'runner',((-4,12,-2),[8,12,4],[16,16]))
 anim[chest]={'rotation':[str(lean)+' + 3 * '+wave,'5 * '+wave,0]}
 head=bone('head',(0,24,0),'torso',((-4,24,-4),[8,8,8],[0,0]))
 anim[head]={'rotation':[-lean*.7,0,(k%4-2)*5]}
 for side,sign in [('l',1),('r',-1)]:
  leg=bone('leg'+side,(2*sign,12,0),'runner',((2*sign-2,0,-2),[4,12,4],[0,16]))
  arm=bone('arm'+side,(5*sign,22,0),'torso',((6*sign-2,12,-2),[4,12,4],[40,16]))
  anim[leg]={'rotation':[str(sign*35)+' * '+wave,0,0]}
  anim[arm]={'rotation':[str(-90-(k*7+sign*6)%26)+' - '+str(sign*14)+' * '+wave,0,sign*6]}
write(rp/'models/entity/evac_horde.geo.json',{'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':'geometry.daily.evac_horde','texture_width':64,'texture_height':64,'visible_bounds_width':9,'visible_bounds_height':4,'visible_bounds_offset':[0,1,0]},'bones':bones}]})
write(rp/'animations/evac_horde.animation.json',{'format_version':'1.8.0','animations':{'animation.daily.evac_horde':{'loop':True,'bones':anim}}})
desc={'identifier':'daily:evac_horde','materials':{'default':'entity_alphatest'},'textures':{'skin'+str(i):'textures/entity/deadzone_variants/infected_'+str(i) for i in range(4)},'geometry':{'default':'geometry.daily.evac_horde'},'animations':{'run':'animation.daily.evac_horde'},'scripts':{'initialize':['v.horde_skin = math.random_integer(0,3);'],'animate':['run']},'render_controllers':['controller.render.daily.evac_horde']}
write(rp/'entity/evac_horde.entity.json',{'format_version':'1.10.0','minecraft:client_entity':{'description':desc}})
rc={'arrays':{'textures':{'Array.skins':['Texture.skin'+str(i) for i in range(4)]}},'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Array.skins[v.horde_skin]']}
write(rp/'render_controllers/evac_horde.render_controllers.json',{'format_version':'1.8.0','render_controllers':{'controller.render.daily.evac_horde':rc}})
