"""Bound fire flipbooks and small-scale stellar impacts for the DBSS inspection."""
from copy import deepcopy
from math import cos, sin
import dbss_judgement as judgement

SHEETS={'kindle_back':('blocks/fire_1_dd',32,1024),
        'kindle':('blocks/fire_0_dd',32,1024),
        'sunshaft':('particle/stellar_beam',128,128),
        'reversal':('particle/stellar_beam',128,128),
        'omens':('entity/showcase/dbss_relic',256,128)}
def anchors():
    for i in range(15):
        z=round(-27.4+2.84*i,3)
        y=round(1.6 if z<-5 else .86 if z<0 else .16-.305*z,3)
        yield i,z,y,round(.218+abs(z+3.08)*.0066,4),round(.779+abs(i-7)*.0037,4)

def sheet(x,y,z,w,h,uv):
    # The camera faces the reverse of the original east-only quads while
    # inspecting. Supply both windings for materials that cull back faces.
    return dict(origin=[x,y,round(z-w/2,4)],size=[.012,h,w],
                uv={face:dict(uv=[.2,.2],uv_size=[uv-.4,uv-.4]) for face in ('east','west')})

def make_layers(geometries):
    body=geometries[0]
    db=next(b for b in body['bones'] if b['name']=='bp24_Db')
    loc=db.setdefault('locators',{})
    loc['bp24_judgement']=[2.05,.2,-7.5]
    loc['bp24_stake']=[0,2.1,-28.1]
    for key,(_,w,h) in SHEETS.items():
        # Copy only the four camera transforms. No duplicate model or hand pass.
        bones=[deepcopy(b) for b in body['bones'] if b['name'] in ('bp24_root','bp24_weapon','bp24_action_root','bp24_Db')]
        for b in bones:b.pop('locators',None)
        info=dict(body['description'],identifier='geometry.tg3d.bp24_'+key,texture_width=w,texture_height=h)
        if key in ('kindle','kindle_back'):
            behind=key=='kindle_back'
            for i,z,y,start,end in anchors():
                # Shared pivots and timing, independent flame silhouettes.
                # The cutout pass sits behind the model at all times. Only
                # the translucent veil may pass over the wood and engraving.
                if behind:
                    cube=sheet(-2.05,y,z,round(4.42+.43*cos(i*3.7),3),round(8.6+1.6*sin(i*1.65),3),32)
                else:
                    loc['bp24_wick_'+str(i)]=[1.65,y+.76,z]
                    height=3.35 if abs(z+2.5)<2.7 else 5.95+1.18*cos(i*1.35)
                    cube=sheet(1.78,round(y-.91,3),round(z+.28,3),round(3.61+.34*sin(i*4.1),3),round(height,3),32)
                bones.append(dict(name='bp24_fire_'+str(i),parent='bp24_Db',pivot=[0,y,z],cubes=[cube]))
        elif key=='omens':
            judgement.geometry(bones)
            info.update(visible_bounds_width=10,visible_bounds_height=10)
        elif key=='reversal':
            bones.append(dict(name='bp24_reversal',parent='bp24_Db',pivot=[2.11,-2.3,-7.5],
                cubes=[sheet(2.11,-2.3,-7.5,14,47,128)]))
        else:
            bones.append(dict(name='bp24_column',parent='bp24_Db',pivot=[2,.2,-7.5],
                cubes=[sheet(2,-2.3,-7.5,14,47,128)]))
        geometries.append(dict(description=info,bones=bones))

def render_layers(controllers,visible):
    for key in SHEETS:
        name='controller.render.tg3d.bp24_'+key
        rc=dict(geometry='Geometry.bp24_'+key,textures=['Texture.bp24_'+key],
                # These images encode coverage in alpha, not emission.
                materials=[{'*':'Material.render'}])
        if key in ('kindle','kindle_back'):
            behind=key=='kindle_back'
            rate=19 if behind else 23
            rc['uv_anim']=dict(offset=[0,f'math.mod(math.floor(v.tg3d_elapsed * {rate}),32) / 32'],scale=[1,1])
            if behind:
                rc['materials']=[{'*':'Material.octo'}]
                rc['color']=dict(r=1,g=.94,b=.76,a=1)
            else:
                rc['color']=dict(r=1,g=.91,b=.68,a='.46 + .055 * math.sin(v.tg3d_elapsed * 590)')
            gate='v.bp24_cinema && (v.bp24_finale ? (v.tg3d_progress > .18 && v.tg3d_progress < .89) : (v.tg3d_progress > .21 && v.tg3d_progress < .82))'
            rc['color']['g']='v.bp24_finale ? .048 : '+str(rc['color']['g'])
            rc['color']['b']='v.bp24_finale ? .15 : '+str(rc['color']['b'])
            if behind:rc['color']['r']='v.bp24_finale ? .29 : 1'
        elif key=='omens':
            gate='v.bp24_finale'
            rc['materials']=[{'*':'Material.bp24_jewel'}]
        elif key=='reversal':
            gate='v.bp24_finale && v.tg3d_progress > .57 && v.tg3d_progress < .705'
            rc['color']=dict(r=1,g=.04,b=.13,a=.91)
        else:
            rc['color']=dict(r=.8,g=.91,b=1,a='.55 * math.clamp((.88-v.tg3d_progress)*10,0,1)')
            gate='v.bp24_cinema && (v.bp24_finale ? (v.tg3d_progress > .456 && v.tg3d_progress < .658) : (v.tg3d_progress > .725 && v.tg3d_progress < .88))'
        controllers[name]=rc
        visible.append({name:gate})

def effect(texture,size,color,life,offset,*,mode='particles_add',frames=False,count=1):
    uv=dict(texture_width=128,texture_height=128,uv=[0,0],uv_size=[128,128])
    if frames:
        uv=dict(texture_width=32,texture_height=1024,
            uv=[0,'32 * math.mod(math.floor(v.particle_random_2 * 32 + v.particle_age * 25),32)'],uv_size=[32,32])
    comp={'minecraft:emitter_shape_point':{},'minecraft:emitter_rate_instant':dict(num_particles=count),
        'minecraft:emitter_lifetime_once':dict(active_time=.035),
        'minecraft:emitter_local_space':dict(position=True,rotation=True),
        'minecraft:particle_lifetime_expression':dict(max_lifetime=life),
        'minecraft:particle_initial_speed':0,
        'minecraft:particle_motion_parametric':dict(relative_position=offset),
        'minecraft:particle_appearance_billboard':dict(size=size,facing_camera_mode='rotate_xyz',uv=uv),
        'minecraft:particle_appearance_tinting':dict(color=color)}
    return dict(format_version='1.10.0',particle_effect=dict(description=dict(
        basic_render_parameters=dict(texture='textures/'+texture,material=mode)),components=comp))

def particles():
    t='(v.particle_age/v.particle_lifetime)'
    fade='math.sin(180*'+t+')'
    # No appearance_lighting: fire and silver radiance retain their color by night.
    return {
      'wildfire':effect('blocks/fire_1_dd',['.116+.052*v.particle_random_1','.175+.108*v.particle_random_3'],
          [1,.79,.54,fade],.31,['.02*v.particle_random_2','.068+.077*'+t,'.054*(v.particle_random_1-.5)'],frames=True,mode='particles_blend'),
      'coal':effect('particle/stellar_star',['.005+.006*v.particle_random_1','.011+.012*v.particle_random_3'],
          [1,.44,.13,fade],.34,['.04*v.particle_random_3','.065+.28*'+t,'(.15*v.particle_random_1-.075)*'+t],count=2),
      'pillar':effect('particle/stellar_beam',['.49+.2*'+fade,1.72],
          [.76,.9,1,'1-'+t],.49,[0,'1.56+1.88*math.pow(1-'+t+',14)',0]),
      'flare':effect('particle/stellar_star',['1.25*'+fade,'.19*'+fade],
          [.89,.96,1,'1-'+t],.34,[0,0,0]),
      'ring':effect('particle/stellar_ring',['.03+1.4*'+t,'.01+.24*'+t],
          [.71,.86,1,'1-'+t],.42,[0,0,0]),
      'seal':effect('particle/stellar_ring',['.02+.55*'+t,'.02+.125*'+t],
          [1,.06,.13,'1-'+t],.36,[0,0,0])}

def bind(d):
    for key,(path,_,_) in SHEETS.items():
        d['geometry']['bp24_'+key]='geometry.tg3d.bp24_'+key
        d['textures']['bp24_'+key]='textures/'+path
    for key in particles():d['particle_effects']['bp24_'+key]='test_gun:dbss_cine_'+key

def export(rp,save):
    for key,data in particles().items():
        data['particle_effect']['description']['identifier']='test_gun:dbss_cine_'+key
        save(rp/('particles/dbss_cine_'+key+'.particle.json'),data)

def bind_event(clip,time,key,locator):
    events=clip.setdefault('particle_effects',{})
    events.setdefault(str(round(time,5)),[]).append(dict(effect='bp24_'+key,locator='bp24_'+locator))

def ignite(clip,track):
    for i,z,y,start,end in anchors():
        p='v.tg3d_progress'
        scale=f'math.clamp(({p}-{start})*33,0,1)*math.clamp(({end}-{p})*39,0,1)'
        clip['bones']['bp24_fire_'+str(i)]=dict(
            scale=[1,f'({scale})*(.95+.19*math.sin({p}*6320+{i*155}))',scale],
            rotation=[f'8*math.sin({p}*3480+{i*83})',0,0])
        # Stagger emitters, stopping each shortly before its patch is quenched.
        for j in range(22):
            t=start+j*.032
            if t>end-.039:break
            # Large actor particles drift toward the camera in first person.
            # Keep the visible fire on the animated surface; only sparks detach.
            if (i+j)%5==0:bind_event(clip,t,'coal','wick_'+str(i))
    clip['bones']['bp24_column']=dict(
        position=track((0,[0,40,0]),(.726,[0,40,0]),(.77,[0,0,0]),(1,[0,0,0])),
        scale=track((0,[1,1,0]),(.724,[1,1,.22]),(.771,[1,1,.8]),(.784,[1,1,1.65]),(.866,[1,1,0]),(1,[1,1,0])))
    for t,name in [(.751,'pillar'),(.772,'flare'),(.776,'ring'),(.786,'pillar')]:
        bind_event(clip,t,name,'judgement')
    clip['particle_effects']=dict(sorted(clip['particle_effects'].items(),key=lambda kv:float(kv[0])))
    return clip
