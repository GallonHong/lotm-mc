"""Project the delivered DBSS mesh and print a mythic card from the same sprite.
Run: python tools/build_dbss_icons.py (Pillow and NumPy).
Uses orthographic Z-buffer projection like preview_dbss_pact.py. No asset inputs
are changed. The two inventory entries keep their registered paths.
"""
import json
from pathlib import Path
from PIL import Image
import numpy as np

rp = Path(__file__).resolve().parents[1]/'test_guns_rp'
bones = json.loads((rp/'models/entity/showcase/dbss.geo.json').read_bytes())['minecraft:geometry'][0]['bones']
tx = np.asarray(Image.open(rp/'textures/entity/showcase/dbss.png'))[:,:,:3].astype(float)

def transform(cs):
 X,Y,Z=np.deg2rad(cs)
 c,s=np.cos,np.sin
 return np.array([[c(Z),-s(Z),0],[s(Z),c(Z),0],[0,0,1]]) @ np.array([[c(Y),0,s(Y)],[0,1,0],[-s(Y),0,c(Y)]]) @ np.array([[1,0,0],[0,c(X),-s(X)],[0,s(X),c(X)]])


def sprite():
 # Supersample the geometry at 8x, accentuating the silhouette and worn edges
 # so they read at inventory scale. Hide arm meshes and animation-only effects.
 width=height=1536
 scale=32
 ct=[0,0,-6.5]
 a,b,roll=np.deg2rad([-35,26,54]);s,c=np.sin,np.cos
 view=np.array([[-s(a),0,c(a)],[s(b)*c(a),-c(b),s(b)*s(a)],[c(b)*c(a),s(b),c(b)*s(a)]])
 # Slightly broaden the silhouette at icon scale so the twin tubes and
 # tarnished relief are recognizable even in the nine-slot quick bar.
 view = transform([0,0,np.rad2deg(roll)]) @ view @ np.diag([1.32,1.26,1])
 out=np.zeros((height,width,4),dtype=np.uint8)
 dep=np.full((height,width),-10000.,dtype=np.float32)
 for o in bones:
  name=o['name']
  if name.startswith(('pact_hand','pact_sleeve','halo_','orb_','debt_eye','pact_blaze','pact_veins','vow_light')):continue
  lit = name in ('pact_ember','vow_right','pact_charm')
  for box in o.get('cubes',[]):
   p=np.array(box.get('pivot',[0,0,0]))
   rot=transform(np.array(box.get('rotation',[0,0,0]))*[-1,1,-1])
   M=view@rot
   inf=box.get('inflate',0)
   axes=M@np.diag(np.array(box['size'])+2*inf)
   org=view@(rot@(np.array(box['origin'])-inf-p)+p-ct)
   if name=='vow_right':
    basis=view@(np.array(o['pivot'])-ct)
    org=basis+(org-basis)*1.47
    axes*=1.47
   for j,ns in enumerate([['west','east'],['down','up'],['north','south']]):
    d=int(M[2,j]>0)
    uv=box['uv'].get(ns[d])
    if not uv:continue
    q=org+axes[:,j]*d
    mat=axes[:,[[2,1],[0,2],[0,1]][j]]
    if abs(np.linalg.det(mat[:2]))<1e-7:continue
    corners=np.array([q,q+mat[:,0],q+mat[:,1],q+mat[:,0]+mat[:,1]])[:,:2]*scale+[width/2,height/2]
    x0,y0=np.maximum(np.floor(corners.min(axis=0)).astype(int),0)
    x1,y1=np.minimum(np.ceil(corners.max(axis=0)).astype(int),[width,height])
    if x1<=x0 or y1<=y0:continue
    inv=np.linalg.inv(mat[:2])
    y,x=np.ogrid[y0:y1,x0:x1]
    y=(y+.5-height/2)/scale-q[1];x=(x+.5-width/2)/scale-q[0]
    u=x*inv[0,0]+y*inv[0,1];v=x*inv[1,0]+y*inv[1,1]
    depth=q[2]+mat[2,0]*u+mat[2,1]*v
    buf=dep[y0:y1,x0:x1]
    m=(u>=0)&(v>=0)&(u<1)&(v<1)&(depth>=buf)
    if not np.any(m):continue
    buf[m]=depth[m]
    uu,vv=u[m],v[m]
    t=np.array(uv['uv'])*2;r=np.array(uv['uv_size'])*2
    ix=np.clip((t[0]+r[0]*uu).astype(int),0,511)
    iy=np.clip((t[1]+r[1]*(1-vv)).astype(int),0,255)
    base=tx[iy,ix]
    n=rot[:,j]*(2*d-1)
    light=.58+.82*max(0,np.dot(n,[.48,.77,-.45]))+.25*max(0,np.dot(n,[-.56,.3,.8]))
    if lit:light=max(light,1.25)

    if name in ('wood_stock','wood_hg'):base=base*np.array([1.42,.98,1.06])
    if name=='vow_right':base=base*np.array([1.18,1.34,1.48])
    if name=='pact_ember':base=base*np.array([1.6,1.2,1.15])
    if name=='pact_shroud' and np.mean(base)>145:light*=.83
    out[y0:y1,x0:x1,:3][m]=np.minimum(255,base*light*1.13)
    out[y0:y1,x0:x1,3][m]=255
 contour=out[:,:,3]==255
 dark=np.zeros_like(contour)
 for dx,dy in [(0,9),(0,-9),(-9,0),(9,0),(-6,-6),(6,6),(6,-6),(-6,6)]:
  dark|=np.roll(contour,(dx,dy),axis=(0,1))
 out[dark & ~contour]=[21,17,25,255]
 render=Image.fromarray(out)
 l,t,r,bottom=render.getbbox()
 assert min(l,t,width-r,height-bottom)>12
 n=max(r-l,bottom-t)
 x=(l+r-n)//2; y=(t+bottom-n)//2
 # Direct sampling of the projected frame, leaving 3 transparent border pixels.
 gun=Image.new('RGBA',(128,128))
 gun.paste(render.resize((122,122),Image.Resampling.LANCZOS,(x,y,x+n,y+n)),(3,3))
 return gun

def mythic_card(icon):
 # Same folded-corner grid and three inks as draw_wasteland_icons.mjs / Baizhan.
 ink=[tuple(bytes.fromhex(c))+(255,) for c in ('35131e','531629','722339','b44661','f48294','ffdbcf')]
 card=Image.new('RGBA',(48,48))
 for y in range(2,46):
  for x in range(2,46):
   if x-y>34:continue
   k=3 if x in (2,45) or y in (2,45) else 2 if x%6==0 or y%6==0 else 1
   if y>2 and 36<=x<45 and y<=11 and x-y>=25:k=4
   if y==3 and x<36 or x==3 and y<44:k=4
   if y==44 or x==44 and y>11:k=0
   if y==11 and x>=36 or x==36 and y<=11:k=3
   if y==40 and 6<=x<16 or y==42 and 6<=x<11:k=3
   card.putpixel((x,y),ink[k])
 stamp=icon.resize((36,36),Image.Resampling.LANCZOS)
 for y in range(36):
  for x in range(36):
   r,g,b,a=stamp.getpixel((x,y))
   if a<52:continue
   brightness=.3*r+.6*g+.1*b
   card.putpixel((x+6,y+6),ink[3 if brightness<32 or a<110 else 4 if brightness<66 else 5])
 return card

if __name__=='__main__':
 gun=sprite()
 result={'test_gun_dbss':gun,'test_gun_blueprint_dbss':mythic_card(gun)}
 atlas=json.loads((rp/'textures/item_texture.json').read_bytes())['texture_data']
 for key,img in result.items():
  dest=rp/(atlas[key]['textures']+'.png')
  assert dest.is_file() and img.getpixel((0,0))==(0,0,0,0)
  img.save(dest)
  print(dest,img.size,img.getbbox())
