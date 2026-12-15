"""Original pixel sprites and full-bright Bedrock particles for the blood pact."""
import math,json
from pathlib import Path
from PIL import Image,ImageDraw
rp=Path(__file__).resolve().parents[1]/'test_guns_rp'
atlas=Image.new('RGBA',(128,64))
draw=ImageDraw.Draw(atlas)
# Left tile: a ragged four-point sun with two layers of secondary rays.
# Right tile: the reliquary seal and broken circle, always upright.
for y in range(64):
 for x in range(64):
  u,v=x-31.5,y-31.5
  r=math.hypot(u,v)
  a=math.atan2(v,u)
  lim=7+19*abs(math.cos(2*a))**26+9*abs(math.sin(2*a))**22+3*math.sin(13*a)**2
  if r<lim:
   q=max(0,1-r/lim)
   atlas.putpixel((x,y),(255,int(80+175*q),int(18+222*q*q),int(105+150*q)))
  elif r<24:
   atlas.putpixel((x,y),(255,74,9,round(70*(1-r/24))))
  if (abs(r-20)<1.15 and abs(math.sin(a*4))>.32) or (abs(r-23)<.7 and abs(math.cos(a*4))>.78):
   atlas.putpixel((x+64,y),(255,126,30,223))
  if abs(u)<=1.6 and abs(v)<=28 or abs(v+5)<=1.6 and abs(u)<=14:
   atlas.putpixel((x+64,y),(255,239,168,255))
for x,y in [(96,6),(96,57),(82,27),(109,27)]:
 draw.polygon([(x,y-4),(x+3,y),(x,y+4),(x-3,y)],fill=(255,175,65,255))
draw.rectangle((94,25,97,28),fill=(255,255,255,255))
atlas.save(rp/'textures/particle/dbss_vow.png')
t='(v.particle_age/v.particle_lifetime)'
fade=f'(1-{t})'
def emit(name,count,life,size,color,uv,travel=None,spin=None,material="particles_add",texture="dbss_vow"):
 c={'emitter_shape_point':{},'emitter_rate_instant':{'num_particles':count},
    'emitter_lifetime_once':{'active_time':.035},'particle_lifetime_expression':{'max_lifetime':life},
    'particle_initial_speed':0,
    'particle_appearance_billboard':{'size':[size,size],'facing_camera_mode':'rotate_xyz',
       'uv':{'texture_width':128,'texture_height':64,'uv':uv[:2],'uv_size':uv[2:]}},
    'particle_appearance_tinting':{'color':color}}
 if travel:
  c['emitter_local_space']={'position':True,'rotation':True}
  c['particle_motion_parametric']={'relative_position':travel}
 if spin:c['particle_initial_spin']={'rotation':spin[0],'rotation_rate':spin[1]}
 # Leave particle_appearance_lighting absent so darkness never dims these sprites.
 data={'format_version':'1.10.0','particle_effect':{'description':{'identifier':'test_gun:dbss_'+name,
       'basic_render_parameters':{'material':material,'texture':'textures/particle/'+texture}},
       'components':{'minecraft:'+k:v for k,v in c.items()}}}
 (rp/f'particles/dbss_{name}.particle.json').write_text(json.dumps(data,indent=2)+'\n',encoding='utf8')
emit('corona',1,.105,f'.08+.39*{fade}',[1,1,.95,fade],[0,0,64,64],spin=(0,210))
# Gothic hit glyphs. A dark core needs alpha blending rather than additive light.
glyphs=Image.new("RGBA",(128,64))
pen=ImageDraw.Draw(glyphs)
for x,body,edge,trim in [
 (32,(9,5,15,255),(188,18,42,255),(68,29,48,255)),
 (96,(201,8,30,255),(47,0,14,255),(255,82,50,255))]:
 for rad in range(29,3,-1):
  pen.ellipse((x-rad,23-rad,x+rad,23+rad),fill=(179,0,35,round(105*(1-rad/30)**2)))
 for off in range(0,360,90):
  pen.arc((x-16,7,x+16,39),off+12,off+78,fill=(240,52,36,190))
  pen.arc((x-18,5,x+18,41),off+29,off+61,fill=(140,9,36,180))
 # Tapered ironwork with barbed, flared finials and a longer lower arm.
 for dx,dy,n in [(0,-1,20),(1,0,20),(-1,0,20),(0,1,37)]:
  def pt(d,w):return (x+dx*d+dy*w,23+dy*d-dx*w)
  path=[(0,4),(n-10,3),(n-7,6),(n-6,3),(n-4,3),(n,0),(n-4,-3),
        (n-6,-3),(n-7,-6),(n-10,-3),(0,-4)]
  pen.polygon([pt(*a) for a in path],fill=body,outline=edge)
  pen.line([pt(4,1),pt(n-6,1)],fill=trim)
  pen.line([pt(6,3),pt(10,7),pt(8,4)],fill=edge)
 pen.polygon([(x,16),(x+7,23),(x,30),(x-7,23)],fill=body,outline=edge)
 pen.polygon([(x,20),(x+2,23),(x,26),(x-2,23)],fill=(255,159,94,255))
glyphs.save(rp/'textures/particle/dbss_crosses.png')
for idx,name in enumerate(['black_cross','red_cross']):
 emit(name,1,.42,f'(.19+.20*math.sin(115*{t}))*(.9+.25*v.db_heat)',
      [1,1,1,f'math.min(1,3*{fade})'],[64*idx,0,64,64],[0,f'.22*{t}',0],
      [(-1 if idx else 1)*5,-12 if not idx else 12],material='particles_blend',texture='dbss_crosses')
# A small set of sparks travels the segment, each lagging by a different fraction.
dot=[94,25,4,4]
emit('comet',5,'.085 + .055*v.particle_random_1',f'(.018+.031*v.db_heat)*(.5+.5*{fade})',
 [1,'.14+.65*v.particle_random_2','.025+.16*v.db_heat',f'math.min(1,3*{fade})'],dot,
 [f'v.db_ray.{ax}*{t}*(.68+.32*v.particle_random_3)' for ax in 'xyz'],(45,210))
emit('cinders',9,'.14+.23*v.particle_random_4',f'.048*{fade}',
 [1,'.28+.66*v.particle_random_4',.08,fade],dot,
 [f'({t}*(2-{t}))*(v.db_normal.{ax}*.42 + .65*(v.particle_random_{i}-.5))'+(f'+.25*{t}-.38*{t}*{t}' if ax=='y' else '') for i,ax in enumerate('xyz',1)],(0,360))
