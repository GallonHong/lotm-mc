"""Original pixel surfaces and seven Blockbench groups for the Archive fixtures."""
import math,uuid,base64,json,io,random
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[4]
b=json.loads((root/'Archive-Props.bbmodel').read_bytes())
b['name']='Archive-Wasteland'
b['resolution']={'width':256,'height':128}
b['elements']=[]
for o in b['outliner']:o['children']=[]
rng=random.Random(95);R=rng.randint
colors='1c2121 343e3d 5c6964 919589 64382a 974626 b97337 d49a45 463428 806044 584634 b79b6c d5bc8e 943329 be4630 3e5246 596a57 828567 d3c9ae 205049 66e8bc 21221e 281e19 201910 134841 b49b71 c5a679 decca7 655039 7f8163 282f2e 5b2d22'.split()
atlas=Image.new('RGB',(256,128))
for k,hex in enumerate(colors):
 tile=Image.new('RGB',(32,32),'#'+hex);g=ImageDraw.Draw(tile)
 def r(x,y,X,Y,c):g.rectangle((x,y,X,Y),fill='#'+c)
 def l(x,y,X,Y,c,w=1):g.line((x,y,X,Y),fill='#'+c,width=w)
 if k==21:
  for y in range(32):
   for x in range(32):
    if (x+y//2)%12<6:tile.putpixel((x,y),(216,150,54))
 if k==22:
  for j in range(0,32,4):r(0,j,31,j+1,'121718');l(0,j+2,31,j+2,'626964')
 if k==23:
  for j in range(0,32,4):
   for x in range(j%8,32,5):r(x,j,x+2,j+1,'535952')
 if k==24:
  for j in range(2,32,4):l(0,j,31,j,'215852')
  for j in range(2,32,6):l(j,0,j,31,'1c524c')
  for j in range(30):
   y=17+int(2*math.sin(j/2)) if j not in range(10,17) else [19,17,11,5,25,19,17][j-10]
   if j:l(j-1,old,j,y,'9dffd6',2)
   old=y
  r(2,2,10,4,'5dca9e');r(22,27,29,28,'72e4b2')
 if k in (25,26,27,28):
  r(1,1,30,30,['d1b78b','c6b489','d6c8a3','bda270'][k-25])
  r(2,2,29,6,'8c3321' if k!=26 else '242c2b')
  for j in range(4,26,4):r(j,3,j+R(1,3),5,'e6d5ac')
  for j in range(9,29,3):l(4,j,R(18,28),j,'685541')
  if k==25:
   r(3,8,16,22,'e3d4ad');r(4,9,15,21,'53483d');r(7,12,12,17,'99917d');r(5,18,14,21,'99917d')
  if k==26:
   g.polygon([(15,8),(5,24),(26,24)],fill='#2d2920');r(14,13,16,18,'eac068');r(14,20,16,21,'eac068')
  if k==27:
   for j in [0,2]:l(3+j,9,26+j,28,'a33829',2);l(3+j,27,28,9+j,'a33829',2)
  g.ellipse((20,20,29,29),outline='#a54232',width=2)
 if k==29:
  r(2,2,29,29,'463e30');r(3,3,28,28,'bfaa80')
  g.ellipse((6,5,25,25),fill='#34362e');g.arc((7,6,24,24),180,320,fill='#efbd69',width=2)
  l(16,17,21,10,'e45328',2);r(13,16,18,18,'cabd9c')
 if k==30:
  r(2,2,29,29,'a87a39');r(3,3,28,28,'252924')
  g.text((6,6),'07',font=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf',17),fill='#e6c48d')
 if k==31:
  r(1,2,30,29,'d8ceb0');r(12,6,19,25,'9b3627');r(6,12,25,19,'9b3627')
 if k in (8,9,10):
  for j in range(27):
   x,y=R(0,27),R(0,31);l(x,y,x+R(2,16),y,rng.choice(['4c3323','977450','71543b']))
 if k in (0,1,2,3,4,5,6,7,13,14,15,16,17,18,21):
  for j in range(11):
   x,y=R(0,31),R(0,31)
   for q in range(R(5,17)):
    x=min(31,max(0,x+R(-1,1)));y=min(31,max(0,y+R(-1,1)))
    r(x,y,x,y,rng.choice(['613723','904b2c','492b20','ae6839']))
 for y in range(32):
  for x in range(32):
   q=R(-11,11)+(17 if y==0 or x==0 else -22 if y==31 or x==31 else 0)
   if R(1,50)==1:q+=R(-45,43)
   tile.putpixel((x,y),tuple(min(255,max(0,c+q)) for c in tile.getpixel((x,y))))
 atlas.paste(tile,(k%8*32,k//8*32))
buf=io.BytesIO();atlas.save(buf,format='PNG')
b['textures'][0].update(width=256,height=128,uv_width=256,uv_height=128,source='data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode())
def start(i):
 global idx,cx,cy,cz
 idx=i;cx=[-30,-10,10,30,-20,0,20][i];cy,cz=(14,7) if i<4 else (0,-6)
def cube(x,y,z,w,h,d,k,front=None,angle=0):
 a=[cx+8-x-w,y+cy,z-8+cz];end=[a[0]+w,a[1]+h,a[2]+d]
 item={'name':b['groups'][idx]['name'],'type':'cube','uuid':str(uuid.uuid4()),'from':a,'to':end,'origin':[(u+v)/2 for u,v in zip(a,end)],'box_uv':False,'autouv':0,'faces':{}}
 if angle:item['rotation']=[0,0,angle]
 for face in ['north','east','south','west','up','down']:
  c=front if front!=None and face=='north' else k
  u=c%8*32;v=c//8*32
  item['faces'][face]={'uv':[u,v,u+32,v+32],'texture':0}
 b['elements'].append(item);b['outliner'][idx]['children'].append(item['uuid'])
def plate(x,y,z,w,h,k,angle=0):cube(x,y,z,w,h,.16,k,k,angle)
def bolt(x,y,z):cube(x,y,z,.45,.45,.27,3)
def feet():
 for x in (1,12):
  for z in (2,11):cube(x,0,z,3,1,3,0)
for j in [0,1]:
 start(j)
 z=14 if not j else 8
 if j:
  for x in [1,13]:
   cube(x,0,3,2,1,10,4);cube(x,1,7.5,2,14,2,1);cube(x-.2,1,7,2.4,2,3,21)
 for n in range(5):cube(.4,4+n*2.17,z,15.2,2.11,1.3,[8,9,10,9,8][n])
 for x in (0,15):
  cube(x,3.8,z-.35,1,11.6,2.1,2)
  for y in (4.4,9.3,14.5):bolt(x+.25,y,z-.62)
 cube(0,14.9,z-.8,16,1,2.7,4);cube(0,3.7,z-.5,16,.7,2,0)
 plate(.9,13.2,z-.3,9.8,1.4,21)
 plate(1.4,6,z-.27,5.6,6.7,25,-6);plate(6.5,5.4,z-.52,4.3,5.7,27,9)
 plate(10.9,8.3,z-.26,3.6,5.8,26,-4)
 for x,y in [(3.9,12.1),(8.1,10.5),(12.6,13.5)]:cube(x,y,z-.8,.45,.5,.5,14)
 plate(2,12.3,z-.6,2.6,.6,11,12);plate(11.5,5.1,z-.4,2,2.6,30)
 if j:
  cube(0,4.4,z-.8,4,.6,.4,5,5,-7)
  plate(9,12,z-.4,1.5,1,28)
start(2);feet()
cube(1,1,4,13,13.5,10,15);cube(1.5,1.4,3.5,12,4,1,1,22)
cube(.6,5,1.5,13.6,1.4,12,2);plate(1,5.2,1.3,12.6,.8,21)
cube(1.5,6.4,3,12,8,1.5,1);cube(2.2,7.3,2.6,8,6,1,0,24)
cube(.5,14.3,2,14,1.3,12.4,4)
for x in [1,12.7]:
 for y in [7,13.5]:bolt(x,y,2.7)
for j in range(3):cube(11,8+1.8*j,2.2,1.3,1.25,1,[14,7,20][j])
for j in range(7):cube(1.7+j*1.7,6.4,1.9,1,.4,.8,0 if j<5 else 7)
for y in [2,10]:cube(14,y,6,1.8,3,5,4,22)
cube(14.4,5,7,1,5,1,13);cube(14.4,5,9,1,5,1,0);plate(5,2,3.1,4,3,26,5)
start(3);feet()
cube(.7,1,2,14.6,6.2,12,16);cube(.5,7,1.7,15,1,12.7,1)
cube(1,8,11.8,14,7,1,8);plate(2,9,11.5,12,5,22)
for x in [1,13.5]:
 cube(x,1,1.6,1.5,6.6,12.8,4)
 for y in [1.7,6.5]:bolt(x+.5,y,1.3)
for j in range(6):
 h=3+j%3;z=3.1+j*1.45
 cube(2+j%2,8,z,11,h,1,11,28,-3+j)
 cube(2.5+j%2,8,z+.4,10,h+.5,.5,12)
 cube(3+(j*3)%8,8+h,z,2.4,1,.4,[13,7,18][j%3])
plate(4,2,1.5,7,4,28);plate(10,2,1.2,3,3.4,30)
cube(5,5,1,5,.65,1,0);plate(2,7,1.4,3,.8,21)
start(4);feet()
cube(1,1,3,14,9,10,15);cube(1.8,2,2.4,12.4,7.4,1,1)
for x in [.6,13.6]:cube(x,.8,2,1.7,9.7,11.4,0)
cube(2.4,2.6,1.9,5.6,6,1,2,23);cube(8.5,6,1.8,5,2.5,1,0,29)
for x in [9,11.5]:
 cube(x,3,1.3,1.7,1.7,1.2,0);plate(x+.65,3.3,1.1,.4,1,7,15)
for x in [4,11]:cube(x,10,6,1,2,2,4)
cube(4,12,6,8,1,2,0);cube(2,10,10,1.3,2,1.3,4);cube(2.4,12,10,.5,4,.5,3)
cube(12,10,3,1.1,1,1,14);plate(2.4,1.1,1.65,6,.9,21);plate(3,6,1.5,4,1,11,-12)
start(5)
cube(0,2,6,16,6,6,2);cube(5,1,5,6,11,8,4)
for x in (1,13):
 cube(x,1,5,2,8,8,1);cube(x-.3,0,4,2.6,1,10,4)
 for y in [2,7.5]:bolt(x+.8,y,4.7)
cube(7.2,7,1,1.6,2,7,3);cube(6,12,7,4,3,3,3,29)
for j in range(12):
 t=j*math.pi/6
 cube(6.55+5.3*math.cos(t),7.35+5.3*math.sin(t),1,2.9,1.3,1.5,13 if j%3 else 14,None,90-j*30)
for j in [0,60,120]:cube(7.55,3,1.3,.9,10,1,13,None,j)
cube(6.7,6.7,.4,2.6,2.6,1.4,4);cube(7.35,7.35,.1,1.3,1.3,.5,3)
start(6);feet()
cube(.7,1,2,14.6,7,12,18);cube(.4,7,1.7,15.2,1,12.6,0)
cube(.4,8,1.7,15.2,2,12.6,16);cube(.5,3,1.7,15,1.5,12.6,13)
for x in [1,12.8]:
 cube(x,1,1.4,2,9,13.2,1);cube(x+.2,5.7,.85,1.6,3.5,.8,3);bolt(x+.8,6.4,.55)
for x in [4,10.5]:cube(x,10,6,1.5,1.3,2,4)
cube(4,11.3,6,8,1,2,1);plate(5,2,1.2,6,5.6,31);plate(10,7.8,1,2.8,1.5,21)
cube(4,9.99,9,8,.12,1.6,21);cube(4,10,3,5,.1,1.5,11)
(root/'Archive-Wasteland.bbmodel').write_text(json.dumps(b,ensure_ascii=False),encoding='utf8')
print(len(b['elements']),'cubes')
