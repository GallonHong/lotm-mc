"""Bake a dedicated after-action report panel and its distressed skyline."""
from pathlib import Path
import json,random,math
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[2]/'apocalypse_ui_addon/apocalypse_ui_rp'
rng=random.Random(707)
R=rng.randint
img=Image.new('RGB',(960,540),'#14191a')
g=ImageDraw.Draw(img)
def rect(x,y,X,Y,c):g.rectangle((x,y,X,Y),fill=c)
def line(x,y,X,Y,c,w=1):g.line((x,y,X,Y),fill=c,width=w)
amber='#eba653'
rect(0,0,959,539,'#06090b');rect(4,4,955,535,'#635641');rect(6,6,953,533,'#192022')
rect(8,8,951,87,'#252b2b');rect(9,9,19,86,amber)
rect(8,88,951,90,'#826145')
for y in range(94,436):
 k=(y-94)/342
 rect(10,y,317,y,(round(69+152*k),round(60+60*k),round(58+4*k)))
g.ellipse((79,137,247,305),fill='#f3ae59')
for j in range(32):
 x,y=R(11,310),R(100,307);line(x,y,min(316,x+R(5,93)),y,'#be7646')
for level,col in enumerate(['#9e5836','#643d2e','#332c28','#181d1e']):
 x=10
 while x<317:
  w=R(13,39);y=R(249,315)+level*30
  if x<58 or x>255:y-=R(40,91)
  rect(x,y,min(x+w,317),436,col)
  for j in range(4):
   u=R(x,min(x+w,317));line(u,y,u,y-R(2,21),col,R(1,4))
  for j in range(y+7,401,12):
   for u in range(x+3,min(x+w-5,312),8):
    if R(0,4)==0:rect(u,j,u+3,j+5,'#ed9b47' if R(0,8)==0 else '#231e1c')
  x+=w+R(1,6)
for x,h in [(36,159),(275,203)]:
 line(x,h,x+8,416,'#161819',6)
 for v in [h+8,h+24]:line(x-18,v,x+18,v,'#161819',4)
for j in range(2):
 g.line([(36+i,169+44*i/239+math.sin(i/239*math.pi)*(108+j*21)) for i in range(240)],fill='#282120',width=2)
for r,c in [(76,'#181c1d'),(70,'#e4a04b'),(67,'#202221')]:
 g.polygon([(163+r*math.sin(j*math.pi/4),222+r*math.cos(j*math.pi/4)) for j in range(8)],fill=c)
for j in range(3):
 y=289+j*10
 g.line([(141,y),(163,y+8),(185,y)],fill=amber,width=5)
for j in range(40):
 x,y=R(16,307),R(345,430);line(x,y,x+2,y-3,'#d48a40',2)
for j in range(3):
 for k in range(2):
  x=335+203*j;y=105+105*k
  rect(x,y,x+191,y+97,'#232b2d')
  rect(x,y,x+22,y+2,'#917451')
  line(x,y+97,x+191,y+97,'#414342')
rect(335,321,932,425,'#11191a');rect(335,321,339,425,amber)
rect(9,438,950,440,'#65523b')
for i in range(17):
 x=30+6*i;line(x,465,x,508,'#867257',R(1,5))
for j in range(9):
 x=776+j*17;line(x,20,x-15,46,'#b97935',9)
for _ in range(950):
 x,y=R(0,959),R(0,539)
 if x<22 or y<16 or x>934 or y>524 or R(0,8)==0:line(x,y,x+R(1,9),y-1,'#413a30')
for y in range(img.height):
 for x in range(img.width):
  q=R(-5,5)
  img.putpixel((x,y),tuple(max(0,min(255,v+q)) for v in img.getpixel((x,y))))
img.save(root/'textures/ui/apocalypse/archive_field.png')
p=root/'ui/server_form.json'
d=json.loads(p.read_bytes())
forms=d['long_form']['controls']
default=next(f['default_long_form@common_dialogs.main_panel_no_buttons'] for f in forms if 'default_long_form@common_dialogs.main_panel_no_buttons' in f)
expr=default['bindings'][-1]
if '联盟行动报告' not in expr['source_property_name']:
 expr['source_property_name']=expr['source_property_name'].replace("(#title_text = '争夺战战绩')","(#title_text = '争夺战战绩') or (#title_text = '联盟行动报告')")
 forms.insert(0,{'archive@server_form.archive_report':{}})
panel=d['archive_report']={'type':'panel','size':[320,180],'layer':8,'bindings':[{'binding_name':'#title_text'},{'binding_type':'view','source_property_name':"(#title_text = '联盟行动报告')",'target_property_name':'#visible'}],'controls':[]}
controls=panel['controls']
controls.append({'field':{'type':'image','texture':'textures/ui/apocalypse/archive_field','keep_ratio':False,'size':['100%','100%'],'layer':1}})
entries=[]
gold=[1,.73,.37];ivory=[.97,.94,.84];gray=[.74,.78,.75]
def label(key,text,x,y,w,c,scale=1,align='center',height=13):
 o={'type':'label','text':text,'size':[w,height],'offset':[x-160,y-90],'color':c,'text_alignment':align,'font_size':'normal','font_scale_factor':scale,'shadow':False,'localize':False,'layer':5}
 if text=='#form_text':o['bindings']=[{'binding_name':text}]
 controls.append({key:o})
def value(n,x,y,w,c,scale=1,h=16):
 entries.append({'v'+str(n)+'@server_form.pvp_stat_cell':{'collection_index':n,'size':[w,h],'offset':[x-160,y-90],'$ink':c,'font_scale_factor':scale,'shadow':False}})
label('mission','#form_text',108,15,192,ivory,1.24,'left',18)
label('case','AFTER ACTION   //   07',266,21,93,gold,.77,'right')
label('rank_label','行动评级',54,118,82,ivory,1.1)
value(0,54,74,46,gold,3.3,40)
value(1,54,132,95,gold,.88)
for j,title in enumerate(['用时','击败','阵亡','总伤害','个人贡献','小队线索']):
 x=143+(j%3)*68;y=44+j//3*35
 label('stat'+str(j),title,x,y,60,gray,.88)
 value(2+j,x,y+14,64,ivory,1.13)
label('loot','行动报酬',142,124,54,gold,1)
value(8,247,124,122,gold,1.12)
label('footer','联盟档案局   /   撤离成功',122,162,135,gray,.92,'left')
entries.append({'file@server_form.pvp_close':{'collection_index':9,'offset':[105,72],'size':[94,21]}})
controls.append({'metrics':{'type':'collection_panel','collection_name':'form_buttons','size':['100%','100%'],'controls':entries}})
p.write_text(json.dumps(d,ensure_ascii=False,indent=1)+'\n',encoding='utf8')

# Layout proof using the actual offsets and example gameplay data.
sample=['A','首次通关','03:18','29','0','2418','939','0 / 1','+2000 金币   2 类物资','确认归档']
def render(o,text,ink):
 x,y=o['offset'];x=(x+160)*3;y=(y+90)*3
 align=o.get('text_alignment','center')
 if align=='left':x-=1.5*o['size'][0]
 if align=='right':x+=1.5*o['size'][0]
 font=ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',round(27*o.get('font_scale_factor',1)))
 g.text((x,y-1),text,font=font,fill=tuple(round(255*v) for v in ink),anchor={'left':'lm','right':'rm','center':'mm'}[align])
for child in controls:
 o=next(iter(child.values()))
 if o['type']=='label':render(o,o['text'].replace('#form_text','灰港防线·最后一夜'),o['color'])
for child in entries:
 o=next(iter(child.values()))
 if o['collection_index']==9:
  rect(654,455,936,517,amber);rect(657,458,933,514,'#63361b')
 render(o,sample[o['collection_index']],o.get('$ink',ivory))
img.save(root.parents[3]/'Archive-Report.png')
