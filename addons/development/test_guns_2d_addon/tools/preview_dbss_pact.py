"""Orthographic QA renders of the packaged DBSS mesh. Run from the project root on Windows (Pillow + NumPy)."""
import json
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
rp=Path('addons/development/test_guns_2d_addon/test_guns_rp')
bones=json.loads((rp/'models/entity/showcase/dbss.geo.json').read_bytes())['minecraft:geometry'][0]['bones']
tx=Image.open(rp/'textures/entity/showcase/dbss.png')
def transform(cs):
 X,Y,Z=np.deg2rad(cs)
 c,s=np.cos,np.sin
 return np.array([[c(Z),-s(Z),0],[s(Z),c(Z),0],[0,0,1]]) @ np.array([[c(Y),0,s(Y)],[0,1,0],[-s(Y),0,c(Y)]]) @ np.array([[1,0,0],[0,c(X),-s(X)],[0,s(X),c(X)]])

from PIL import ImageFont
import math
tx=np.asarray(tx)[:,:,:3].astype(float)
def render(width,height,scale,yaw,tilt,ct,full):
 a,b=np.deg2rad([yaw,tilt]);s,c=np.sin,np.cos
 view=np.array([[-s(a),0,c(a)],[s(b)*c(a),-c(b),s(b)*s(a)],[c(b)*c(a),s(b),c(b)*s(a)]])
 yy,xx=np.ogrid[:height,:width]
 bg= np.maximum(0,1-((xx-width*.5)/(.65*width))**2-((yy-height*.52)/(.68*height))**2)
 out=np.zeros((height,width,3))+np.array([17,17,23])+bg[:,:,None]*np.array([28,25,26])
 dep=np.zeros((height,width))-10000
 for o in bones:
  lit=o['name'] in ('pact_ember','pact_blaze','pact_veins')
  if not full and lit:continue
  for box in o.get('cubes',[]):
   p=np.array(box.get('pivot',[0,0,0]))
   rot=transform(np.array(box.get('rotation',[0,0,0]))*[-1,1,-1])
   M=view@rot
   inf=box.get('inflate',0)
   axes=M@np.diag(np.array(box['size'])+2*inf)
   org=view@(rot@(np.array(box['origin'])-inf-p)+p-ct)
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
    out[y0:y1,x0:x1][m]=base*light
 return Image.fromarray(out.clip(0,255).astype('uint8'))
im=Image.new('RGB',(1920,1080),'#121214')
im.paste(render(1920,472,45,-24,23,[0,.7,-6.4],False),(0,110))
im.paste(render(952,478,85,38,21,[0,.85,-3.48],True),(0,602))
im.paste(render(952,478,80,-50,17,[0,2,-21.15],True),(968,602))
dr=ImageDraw.Draw(im)
def label(x,y,t,sz):dr.text((x,y),t,fill='#d7b489',font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',sz))
label(58,21,'DBSS   裁决者    /    猎魔血契',44)
label(1485,42,'BEDROCK    /    MODEL STUDY',23)
dr.rectangle((18,612,204,662),fill="#18181f")
label(32,622,'01   血契纹路',22)
label(1000,622,'02   龙息觉醒',22)
im.save('DBSS-pact-preview.png')
