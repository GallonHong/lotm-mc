"""Camera-local DBSS ritual choreography. Coordinates use the existing rig's pixel space."""
import math
import dbss_inspection_fx as fx
import dbss_judgement as judgement

ZERO=[0,0,0]
ONE=[1,1,1]
P='v.tg3d_progress'
# Pixel centers in the derivative's existing 512x256 atlas. No base texture edits.
SWATCH={'white':(1,178),'silver':(60,198),'red':(396,254),'ember':(258,191),'gold':(261,158),'hot':(400,156)}
def box(tint,center,size,angle=0):
    u,v=SWATCH[tint]
    faces={face:dict(uv=[u/2+.125,v/2+.125],uv_size=[.25,.25])
           for face in ('up','down','north','south','east','west')}
    b=dict(origin=[round(a-s/2,4) for a,s in zip(center,size)],size=size,uv=faces)
    if angle:b.update(rotation=[angle,0,0],pivot=center)
    return b

def track(*pairs):
    return {str(round(t,5)):v for t,v in pairs}

def transform(*poses):
    return dict(position=track(*[(t,x) for t,x,r in poses]),rotation=track(*[(t,r) for t,x,r in poses]))

def clip(bones):
    return dict(loop='hold_on_last_frame',animation_length=1.0,anim_time_update=P,bones=bones)

def closeup(t,focus,depth,roll=0):
    # At -90 yaw the ornament on the +X face is nearest the viewer.
    # Compensate for the fixed camera root (5.55,22.643715,10.886207)
    # and the -0.5 vertical offset of the neutral weapon.
    x,y,z=focus
    a=math.radians(-roll)
    return (t,[round(5.55+z*math.cos(a)+y*math.sin(a),4),
               round(5.266285+z*math.sin(a)-y*math.cos(a),4),
               round(10.886207-depth-x,4)],[0,-90,roll])

def geometry(mesh):
    def part(name,pivot,cubes,parent='bp24_Db'):
        mesh.append(dict(name=('bp24_' if name.startswith('brand_') else 'bp24_fx_')+name,parent=parent,pivot=pivot,cubes=cubes))
    part('glint',[1.7,1.302,-3.08],[
        box('hot',[1.7,1.302,-3.08],[.04,.055,1.63]),
        box('white',[1.71,1.302,-3.08],[.04,1.11,.049])])
    # Ruby-red energy runs up the planted relic, then bleeds into the air.
    for i,z in enumerate([-24,-17,-10,-3,3,8]):
        part('brand_'+str(i),[0,1.5,z],[
            box('red',[0,1.6,z],[3.33,.12,.33]),
            box('ember',[0,1.6,z],[.11,3.51,.2]),
            box('red',[1.43,1.46,z],[.16,.22,5.88]),
            box('red',[-1.43,1.46,z],[.16,.22,5.88])])

def ordinary():
    ruby=[1.6,1.302,-3.08]
    cross=[1.68,1.65,-1.84]
    wide=[0,.15,-7.5]
    b={'bp24_weapon':transform((0,ZERO,ZERO),(.109,[-1.1,-.48,-.15],[0,2,4]),
          (.91,[-1.1,-.48,-.15],[0,2,4]),(1,ZERO,ZERO)),
       'bp24_action_root':transform((0,ZERO,ZERO),(.045,[1,.78,-2.1],[-6,-12,2]),
          (.11,[2.12,3.23,-8.4],[-4,-74,-5]),closeup(.17,ruby,5.6,-4),closeup(.236,ruby,5.15,2),
          closeup(.309,[1,1.2,-4.8],12,5),closeup(.412,wide,28,6),
          closeup(.504,wide,27,-3),closeup(.565,cross,6.8,-2),
          closeup(.62,cross,5.1,1),closeup(.69,cross,4.85,-1),
          closeup(.752,wide,28),closeup(.836,wide,28),closeup(.89,wide,26,-3),
          (.934,[2.5,3,-9],[-5,-64,3]),(.978,[.36,-.34,-1.28],[2,-6,0]),(1,ZERO,ZERO))}
    # The long tail exits through the edge of the frame. Shorten only
    # its off-screen depth near the eye, never switch it off with the hands.
    # Keep both wood and trim registered at the grip junction (Z=1.9).
    reach=[(0,.47),(.045,.61),(.071,1),(.95,1),(.978,.56),(1,.47)]
    for bone in ('bp24_wood_stock','bp24_pact_stock'):
        b[bone]=dict(scale=track(*[(t,[1,1,z]) for t,z in reach]),
                     position=track(*[(t,[0,0,round((1.9-4.7442)*(1-z),5)]) for t,z in reach]))
    for side,dx in [('left',-3),('right',3)]:
        b['bp24_pact_hand_'+side]=dict(position=track((0,ZERO),(.034,[dx,-3,0]),(.083,[dx,-17,0]),
              (.942,[dx,-17,0]),(.98,[dx,-2,0]),(1,ZERO)))
        sign=1 if side=='right' else -1
        b['bp24_vow_'+side]=dict(
            rotation=[f'{sign} * v.bp24_frenzy * (24 * math.sin({P} * 21500) + 11 * math.sin({P} * 33700))',
                      f'9 * v.bp24_frenzy * math.sin({P} * 17700)',0],
            position=[f'{sign} * v.bp24_frenzy * (.51 + .16 * math.sin({P} * 19200))',
                      f'.11 * v.bp24_frenzy * math.sin({P} * 25800)',f'.095 * v.bp24_frenzy * math.cos({P} * 21400)'])
    b['bp24_pact_charm']=dict(rotation=[f'v.bp24_frenzy * (34 * math.sin({P} * 17400) + 9 * math.sin({P} * 24600))',
        f'12 * v.bp24_frenzy * math.cos({P} * 17100)',f'17 * v.bp24_frenzy * math.sin({P} * 12300)'])
    b['bp24_fx_glint']=dict(scale=track((0,ZERO),(.16,ZERO),(.203,[1.25]*3),(.233,[.42]*3),(.263,ZERO),(1,ZERO)))
    return fx.ignite(clip(b),track)

def planting():
    # Clear the scope transform, lift to eye height, then drive vertically
    # downward. Keep the stock in view through the entire planted hold.
    root=transform((0,ZERO,ZERO),(.095,[2.8,4.8,-6],[26,-22,-10]),
        (.19,[5.22,10.7,-12.1],[78,-13,-5]),(.23,[5.32,10.93,-12.3],[86,-8,0]),
        (.267,[5.22,1.6,-10.75],[90,-7,0]),(.31,[5.22,2.16,-10.75],[89,-7,-1]),
        (.49,[5.22,2.62,-10.75],[90,-7,0]),(.79,[5.22,2.71,-10.75],[90,-7,0]),
        (.89,[4.9,8.5,-11.25],[78,-12,0]),(.955,[2.3,3.6,-6],[28,-13,-5]),(1,ZERO,ZERO))
    root['scale']=track((0,ONE),(.2,[.72]*3),(.84,[.72]*3),(1,ONE))
    motion=clip({'bp24_action_root':root,
        'bp24_weapon':transform((0,ZERO,ZERO),(.13,[-1.1,-.48,-.15],[0,2,4]),
             (.91,[-1.1,-.48,-.15],[0,2,4]),(1,ZERO,ZERO)),
        'bp24_pact_hand_left':dict(position=track((0,ZERO),(.23,[0,-.3,2]),(.46,[0,-.45,6]),(.8,[0,-.45,6]),(1,ZERO)))})
    fx.bind_event(motion,.267,'seal','stake')
    return motion

def brand():
    return clip({'bp24_brand_'+str(i):dict(scale=track((0,ZERO),(.24+i*.073,ZERO),
        (.36+i*.073,ONE),(.80,[1.3,1.3,1]),(.96,ZERO),(1,ZERO))) for i in range(6)})

def kneel():
    # The vanilla torso and legs have no separate shin joint. Fold the back
    # leg under the hip, bring the other foot forward, and bow over the relic.
    def bend(pos,rot):
        return transform((0,ZERO,ZERO),(.21,ZERO,ZERO),(.47,pos,rot),(.78,pos,rot),(1,ZERO,ZERO))
    k=clip({'body':bend([0,-5,0],[22,0,0]),'head':bend([0,-5,-2],[27,0,0]),
        'rightLeg':bend([0,-5,0],[56,0,3]),'leftLeg':bend([0,-5,-1.3],[-52,0,-3]),
        'rightArm':bend([0,-5,-2],[-56,-19,0]),'leftArm':bend([0,-5,-2],[-63,24,0]),
        'bp24_root':transform((0,[4.8,18,-7],[3,0,0]),(.17,[3,26,-10],[57,0,-4]),
            (.268,[2.4,18.9,-10],[90,0,0]),(.79,[2.4,18.9,-10],[90,0,0]),
            (.9,[3,23,-9],[58,0,2]),(1,[4.8,18,-7],[3,0,0]))})
    k['bones']['bp24_root']['scale']=.70
    k['override_previous_animation']=True
    return k

def register(clips,aliases,gates):
    for gate in gates:
        k=next(iter(gate))
        if k in ('bp24_dbss_inspect','bp24_dbss_salute','bp24_dbss_reliquary','bp24_dbss_pendant','bp24_dbss_ascend'):
            gate[k]='!v.bp24_cinema ? ('+gate[k]+') : 0'
    standard=ordinary()
    special=judgement.choreography(standard,closeup,track,transform,clip,fx)
    for key,motion in [('cinema',standard),('judgement',special),('plant_fp',planting()),('brand',brand()),('kneel',kneel())]:
        alias='bp24_'+key
        aliases[alias]='animation.tg3d.bp24.'+key
        clips[aliases[alias]]=motion
    gates.extend([{'bp24_cinema':'v.bp24_cinema && !v.bp24_finale'},{'bp24_judgement':'v.bp24_finale'},{'bp24_plant_fp':'v.bp24_on && v.bp24_cast'}])

def render(body,arms):
    body['materials'].extend([{'bp24_fx_*':'material.cyber_lit'},{'bp24_brand_*':'material.cyber_lit'}])
    # The short grip ends at Z=4.75 and stays clear of the aiming camera.
    body['part_visibility']=[g for g in body['part_visibility'] if 'bp24_pact_grip' not in g]
    for gate in body['part_visibility']:
        key=next(iter(gate))
        if key in ['bp24_wood_stock','bp24_stock_pad','bp24_pact_stock']:
            gate[key]='!v.bp24_dbss_first || v.bp24_cinema || (v.bp24_cast && v.tg3d_progress > .15 && v.tg3d_progress < .916)'
    body['part_visibility'].extend([{'bp24_fx_*':'v.bp24_cinema && !v.bp24_finale'},{'bp24_brand_*':'v.bp24_cast'}])
    for arm in ['left','right']:
        for component in ['hand','sleeve']:
            key='bp24_pact_'+component+'_'+arm
            arms['part_visibility']=[g for g in arms['part_visibility'] if key not in g]
            arms['part_visibility'].append({key:'!v.bp24_display'+(' && v.tg3d_free_offhand' if arm=='left' else '')})
    for layer in (body,arms):
        for c in ('g','b'):layer['color'][c]='('+layer['color'][c]+') * (1 - .81 * v.bp24_crimson)'

def player(script):
    pre=script['pre_animation']
    pre.extend([
        "v.bp24_cast = v.tg3d_has_entity && v.tg3d_gun == 24 && v.tg3d_kind == 6 && q.is_item_name_any('slot.weapon.mainhand', 0, 'test_gun:dbss');",
        "v.bp24_plant = v.bp24_cast && !v.is_first_person;",
        "v.bp24_crimson = v.bp24_cast ? math.clamp((v.tg3d_progress - .23) * 2.4,0,1) * math.clamp((1 - v.tg3d_progress) * 7,0,1) * (.86 + .14 * math.sin(v.tg3d_progress * 1700)) : 0;",
        "v.bp24_cinema = v.bp24_dbss_inspecting && !v.bp24_dbss_debt && v.bp24_duration > 6.5;",
        "v.bp24_finale = v.bp24_cinema && v.bp24_dbss_full_inspect;",
        "v.bp24_inversion = v.bp24_finale ? math.clamp((v.tg3d_progress-.578)*29,0,1) * (v.bp24_dbss_level >= 12 ? 1 : math.clamp((1-v.tg3d_progress)*13,0,1)) : 0;",
        "v.bp24_core = v.bp24_finale ? math.clamp((v.tg3d_progress-.226)*17,0,1) * math.clamp((.415-v.tg3d_progress)*21,0,1) : 0;",
        "v.bp24_display = v.bp24_cinema && v.tg3d_progress > .083 && v.tg3d_progress < .942;",
        "v.bp24_frenzy = v.bp24_finale ? math.clamp((v.tg3d_progress-.372)*17,0,1) * math.clamp((.49-v.tg3d_progress)*30,0,1) : v.bp24_cinema ? math.clamp((v.tg3d_progress - .535) * 8,0,1) * math.clamp((.754 - v.tg3d_progress) * 23,0,1) : 0;"
    ])
    script['animate'].extend([{'bp24_kneel':'v.bp24_plant'},{'bp24_brand':'v.bp24_cast'}])

def ascension(e):
    fx=e['particle_effect']
    fx['description']['identifier']='test_gun:dbss_ascension'
    c=fx['components']
    c['minecraft:emitter_rate_instant']['num_particles']=9
    c['minecraft:particle_lifetime_expression']['max_lifetime']=.36
    a='v.particle_age/v.particle_lifetime'
    c['minecraft:particle_motion_parametric']['relative_position']=[
        f'(.31+.14*v.particle_random_1)*math.cos(360*v.particle_random_3+87*({a}))',
        f'.39*({a})',f'(.31+.14*v.particle_random_1)*math.sin(360*v.particle_random_3+87*({a}))']
    c['minecraft:particle_appearance_billboard']['size']=['.061+.054*v.particle_random_4','.15+.06*v.particle_random_4']
    c['minecraft:particle_appearance_tinting']['color']=[1,.032,.068,f'math.sin(180*({a}))']
    return e
