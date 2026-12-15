"""Export the seven groups in the Blockbench display project to separate Bedrock blocks."""
import base64, json
from pathlib import Path
here=Path(__file__).resolve().parent
bp=here.parent/'daily_events_bp'
rp=here.parent/'daily_events_rp'
scene=json.loads((here.parents[3]/'Archive-Wasteland.bbmodel').read_bytes())
titles={"wall_notice":"墙挂告示","notice":"值班告示架","console":"应急配电终端","file":"封存病历匣","radio":"便携式录音电台","valve":"旧式红漆阀门","cooler":"医疗冷藏箱"}
items={"roster":"灰港住户名单","key":"B1 黄铜钥匙","sample":"低温样本管","fuse":"备用保险管","log":"夜班记录簿","badge":"十三号工牌","tape":"七秒录音带","gauge":"泵站压力表","chip":"零号存储片"}
def save(path,obj):
 path.parent.mkdir(parents=True,exist_ok=True)
 path.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
def image(path,data):
 path.parent.mkdir(parents=True,exist_ok=True)
 path.write_bytes(base64.b64decode(data))
def atlas(name,entries):
 p=rp/'textures'/f'{name}_texture.json'
 obj=json.loads(p.read_bytes())
 obj['texture_data'].update({k:{'textures':'textures/'+v} for k,v in entries.items()})
 save(p,obj)
image(rp/'textures/blocks/archive_palette.png',scene['textures'][0]['source'].split(',')[1])
atlas('terrain',{'archive_palette':'blocks/archive_palette'})
for idx,key in enumerate(titles):
 cx=[-30,-10,10,30,-20,0,20][idx]
 cy,cz=(14,7) if idx<4 else (0,-6)
 cubes=[]
 for e in scene['elements']:
  if e['name']!=key:continue
  a,b=e['from'],e['to']
  origin=[cx-b[0],a[1]-cy,a[2]-cz]
  size=[round(y-x,4) for x,y in zip(a,b)]
  assert all(-8.001<=origin[i] and origin[i]+size[i]<=8.001 for i in [0,2]) and 0<=origin[1]<=16-size[1]
  uv={face:{'uv':f['uv'][:2],'uv_size':[32,32]} for face,f in e['faces'].items()}
  cubes.append({'origin':[round(v,4) for v in origin],'size':size,'uv':uv})
  if e.get('rotation'): 
   cubes[-1]['pivot']=[round(v+t/2,4) for v,t in zip(origin,size)]
   cubes[-1]['rotation']=[0,0,-e['rotation'][2]]
 assert cubes
 name='archive_'+key
 geo='geometry.daily.'+name
 save(rp/f'models/blocks/{name}.geo.json',{'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':geo,'texture_width':256,'texture_height':128,'visible_bounds_width':2,'visible_bounds_height':2,'visible_bounds_offset':[0,.5,0]},'bones':[{'name':'root','pivot':[0,0,0],'cubes':cubes}]}]})
 components={'minecraft:geometry':geo,'minecraft:material_instances':{'*':{'texture':'archive_palette','render_method':'opaque'}},
 'minecraft:collision_box':False,'minecraft:destructible_by_mining':False,'minecraft:destructible_by_explosion':False,
 'minecraft:custom_components':['daily:archive_interact'],'minecraft:light_dampening':0}
 if key=='wall_notice':components['minecraft:selection_box']={'origin':[-8,4,5],'size':[16,12,3]}
 if key in ('console','radio'):components['minecraft:light_emission']=4
 save(bp/f'blocks/{name}.json',{'format_version':'1.21.50','minecraft:block':{'description':{'identifier':'daily:'+name,'states':{'daily:facing':[0,1,2,3]}},'components':components,'permutations':[{'condition':f"q.block_state('daily:facing') == {v}",'components':{'minecraft:transformation':{'rotation':[0,angle,0]}}} for v,angle in [(1,90),(2,180),(3,-90)]]}})
icons=json.loads((here/'archive_icons.json').read_bytes())
for k,label in items.items():
 name='case_'+k
 image(rp/f'textures/items/{name}.png',icons[k])
 save(bp/f'items/{name}.json',{'format_version':'1.21.40','minecraft:item':{'description':{'identifier':'daily:'+name},'components':{'minecraft:display_name':{'value':'§r§e'+label+'§r'},'minecraft:icon':{'textures':{'default':name}},'minecraft:max_stack_size':1,'minecraft:use_modifiers':{'use_duration':32,'movement_modifier':1.0},'minecraft:custom_components':['daily:case_use']}}})
atlas('item',{'case_'+k:'items/case_'+k for k in items})
for lang in ('zh_CN','en_US'):
 p=rp/f'texts/{lang}.lang'
 text=p.read_text('utf8').rstrip()
 text='\n'.join(row for row in text.splitlines() if not row.startswith('tile.daily:archive_'))
 p.write_text(text+'\n'+''.join('tile.daily:archive_'+k+'.name='+v+'\n' for k,v in titles.items()),encoding='utf8')
print(len(titles),'Blockbench props,',len(items),'items exported')
