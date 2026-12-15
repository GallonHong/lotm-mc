"""Judgement Denied: DBSS 12-stack inspection. All times are fractions of 8 s."""
import math

P='v.tg3d_progress'
Z=[0,0,0]
I=[1,1,1]
# Sixteen material chips on the unused half of the custom glass strip.
# RGB, inverse emissive alpha, MER emission. Only the derivative is baked.
INK={
 'ink':('120d1c',234,0),'plum':('30142a',205,8),'wine':('59142c',184,18),
 'rim':('a6233c',102,96),'red':('ff1428',22,252),'fire':('ff5431',15,255),
 'heart':('ffe0ad',12,255),'steel':('b3bfd0',95,122),'moon':('f0faff',8,255),
 'black':('08050e',246,0),'gilt':('e0a054',58,204),'ruby':('b40922',40,220),
 'ash':('57405a',186,28),'blue':('9cddff',24,242),'white':('fffafa',6,255),
 'coal':('230d1a',218,5)}

def palette(atlas,mer):
    for i,(col,a,emit) in enumerate(INK.values()):
        rgb=tuple(bytes.fromhex(col))
        x,y=448+i%8*8,96+i//8*16
        atlas.paste((*rgb,a),(x,y,x+8,y+16))
        mer.paste((0,emit,92),(x,y,x+8,y+16))

def tile(color,point,size,angle=0):
    i=list(INK).index(color)
    uv=[225+i%8*4,50+i//8*8]
    faces={k:dict(uv=uv,uv_size=[2,4]) for k in ('north','south','east','west','up','down')}
    c=dict(origin=[round(x-w/2,5) for x,w in zip(point,size)],size=[round(w,5) for w in size],uv=faces)
    if angle:c.update(pivot=point,rotation=[angle,0,0])
    return c

def line(color,x,y,z,yy,zz,width,depth=.08):
    return tile(color,[x,(y+yy)/2,(z+zz)/2],[depth,width,math.hypot(yy-y,zz-z)],
                round(math.degrees(math.atan2(yy-y,zz-z)),3))

def eyes(mesh):
    # Thin stepped lids frame a luminous iris. Leave the ruby bezel exposed.
    for s,side in [(1,'right'),(-1,'left')]:
        p=[s*1.72,1.302,-3.08]
        cubes=[]
        for j,h in enumerate([.082,.174,.264,.342,.264,.174,.082]):
            cubes.append(tile('ink',[p[0],p[1],p[2]+(j-3)*.083],[.048,h+.067,.085]))
            cubes.append(tile('fire' if j in (2,4) else 'red',[s*1.752,p[1],p[2]+(j-3)*.083],[.035,h,.083]))
        cubes.extend([tile('heart',[s*1.782,p[1],p[2]],[.027,.2,.16],45),
                      tile('black',[s*1.805,p[1],p[2]],[.028,.305,.059]),
                      tile('white',[s*1.825,p[1]+.072,p[2]-.054],[.024,.048,.054])])
        mesh.append(dict(name='pact_gaze_'+side,parent='rear_part',pivot=p,cubes=cubes))

def geometry(mesh):
    def part(name,pivot,cubes,parent='bp24_Db'):
        node=dict(name='bp24_jd_'+name,parent=parent,pivot=pivot)
        if cubes:node['cubes']=cubes
        mesh.append(node)
        return node['name']
    # Twelve wounds travel out from the gem, along the two metal rails.
    for i in range(12):
        z=-4.2-1.88*(i//2) if i%2==0 else -.48+1.86*(i//2)
        y=1.81 if z<0 else .5-.28*z
        p=[1.86,y,z]
        part('mark_'+str(i),p,[tile('ruby',p,[.065,.88,.19],24),
            tile('red',[1.91,y,z],[.044,.72,.091],24),
            tile('heart',[1.935,y+.12,z-.05],[.025,.18,.08],24)])
    part('heart',[0,1.5,-5.25],[tile('wine',[0,1.5,-5.25],[2,2.65,2.65],45),
         tile('red',[1.12,1.5,-5.25],[.37,2.22,2.22],45),
         tile('fire',[1.38,1.5,-5.25],[.21,1.55,1.55],45),
         tile('heart',[1.56,1.5,-5.25],[.25,1.01,1.01],45),
         tile('white',[1.8,1.5,-5.25],[.11,2.8,.15])])
    # A ring of broken tracery and alternating fork / chevron glyphs.
    for band,radius in enumerate((5.5,7.55)):
        tracery=[]
        for i in range(12):
            a=math.radians(30*i)
            def point(angle,r):
                return (1.48+r*math.cos(angle),-4.3+r*math.sin(angle))
            for delta in (-.145,.035):
                tracery.append(line('rim' if band else 'red',-2.5,*point(a+delta,radius),
                                    *point(a+delta+.113,radius),.078))
            a+=math.pi/12
            mid=point(a,radius)
            for s in (-1,1):
                tracery.append(line('gilt' if band else 'fire',-2.44,*mid,
                                   *point(a+s*.048,radius+(.48 if i%2 else -.44)),.096))
            tracery.append(line('red',-2.46,*point(a,radius-.26),*point(a,radius+.35),.073))
        part('dial_'+str(band),[-2.5,1.48,-4.3],tracery)
    # Paired articulated wings: leading edge, swept primaries, inner coverts.
    for s,side in [(-1,'l'),(1,'r')]:
        root=[-3.3,1,-7.5+s*1.4]
        def yz(h,w):return [1+h,-7.5+s*(1.4+w)]
        ridge=[]
        for a,b in [((0,0),(5,6)),((5,6),(11,11)),((11,11),(14,20)),((14,20),(16,24))]:
            ridge.append(line('ink',-3.3,*yz(*a),*yz(*b),1.25,.54))
            ridge.append(line('rim',-2.97,*yz(*a),*yz(*b),.32,.12))
            ridge.append(line('red',-2.86,*yz(*a),*yz(*b),.095,.09))
        name=part('wing_'+side,root,ridge)
        for j in range(9):
            h,w=13.95-j*1.46,20.6-j*2.15
            length=11.8-j*.33
            dy=-(.36+.086*j)*length
            dz=(.96-.054*j)*length
            x=-3.24+.095*j
            feather=[]
            def pt(t,offset=0):
                return yz(h+t*dy+offset,w+dz*t-1.5*t*t)
            for k,(start,end,width) in enumerate([(0,.42,2.75),(.39,.73,2.02),(.70,.92,1.23),(.90,1.07,.51)]):
                feather.append(line(['ink','coal','plum','wine'][k],x,*pt(start),*pt(end),width,.34))
                feather.append(line(['wine','rim','red','fire'][k],x+.22,*pt(start,.21),*pt(end,.21),.15 if k<3 else .09,.078))
            for k in range(3):
                t=.23+.18*k
                feather.append(line('ash' if k<2 else 'rim',x+.25,*pt(t),*pt(t+.14,-.72),.16,.055))
            feather.append(line('black',x+.36,*pt(.03),*pt(.33,-.96),1.25,.19))
            feather.append(line('wine',x+.49,*pt(.05),*pt(.36,-.88),.26,.1))
            part('pinion_'+side+str(j),[x,*yz(h,w)],feather,name)
    # Slivers burst off the beam, then the loose black feathers drift down.
    for j in range(14):
        part('shard_'+str(j),[2.48,1,-6.5],[tile('blue' if j%3 else 'moon',[2.48,1,-6.5],
            [.05,1.4+j%3*.7,.11+j%2*.08],j*27)])
    for j in range(8):
        p=[2.7,2,-7]
        part('down_'+str(j),p,[tile('ink',p,[.11,2.1,.56],21),
          tile('wine',[2.79,1.24,-6.68],[.1,.92,.35],21),
          tile('rim',[2.83,2,-7],[.04,2.56,.07],21)])

def choreography(base,closeup,track,transform,clip,fx):
    # Preserve the proven release/catch and near-plane compensation.
    b={k:v for k,v in base['bones'].items() if k in (
       'bp24_weapon','bp24_pact_hand_left','bp24_pact_hand_right','bp24_wood_stock','bp24_pact_stock')}
    ruby=[1.78,1.302,-3.08]
    cross=[1.84,1.65,-1.84]
    wide=[0,1.1,-7.5]
    b['bp24_action_root']=transform((0,Z,Z),(.045,[1,.78,-2.1],[-6,-12,2]),
        (.11,[2.12,3.23,-8.4],[-4,-74,-5]),closeup(.16,ruby,5.1,-5),closeup(.205,ruby,4.68,1),
        closeup(.258,[0,1,-4.5],15,7),closeup(.32,wide,29,4),closeup(.374,wide,28,-3),
        closeup(.422,cross,6.4,-3),closeup(.46,cross,5.15,1),closeup(.5,wide,28),
        closeup(.544,wide,28),closeup(.566,wide,28),closeup(.594,ruby,5.2),
        closeup(.613,cross,5.95,-2),closeup(.652,wide,29),closeup(.681,wide,32,2),
        closeup(.748,[0,4,-7.5],37,-1),closeup(.81,[0,4,-7.5],36,0),
        closeup(.872,wide,31,2),closeup(.896,wide,26,-2),closeup(.918,wide,25,0),
        (.94,[2.5,3,-9],[-5,-64,3]),(.978,[.36,-.34,-1.28],[2,-6,0]),(1,Z,Z))
    # Keep the chamber and its pivot together; separate fittings along local axes.
    for name,delta,rot in [('front_part',[0,1.55,-4],[4,0,0]),('pact_coffer',[0,-1.65,1.15],[-4,0,0]),
          ('lever',[0,2.15,.36],[8,0,0]),('ejector',[0,-1.7,.2],[-9,0,0]),
          ('pact_shroud',[0,1.38,-.15],[-3,0,0])]:
        b['bp24_'+name]=transform((0,Z,Z),(.219,Z,Z),(.309,delta,rot),(.364,delta,rot),(.413,Z,Z),
              (.72,Z,Z),(.789,[v*.52 for v in delta],rot),(.861,[v*.52 for v in delta],rot),(.888,Z,Z),(1,Z,Z))
    for j in range(12):
        t=.063+j*.011
        b['bp24_jd_mark_'+str(j)]=dict(scale=track((0,Z),(t,Z),(t+.016,[1,1.46,1.5]),(t+.035,I),
             (.47,I),(.529,[1,.15,.3]),(.566,Z),(.618,I),(.88,I),(.932,Z),(1,Z)))
    pulse=f'(1+.12*math.pow(.5+.5*math.sin({P}*5040),4))'
    b['bp24_jd_heart']=dict(scale=[f'{pulse}*v.bp24_core']*3)
    for j in (0,1):
        b['bp24_jd_dial_'+str(j)]=dict(rotation=[f'{P}*{368 if j else -282}',0,0],
          scale=track((0,Z),(.22,Z),(.302,I),(.367,I),(.41,Z),(.662,Z),(.725,I),(.838,I),(.878,Z),(1,Z)))
    for s,name in [(-1,'left'),(1,'right')]:
        tremor=f'v.bp24_frenzy * (32 * math.sin({P} * 21800) + 9 * math.sin({P} * 34560))'
        b['bp24_vow_'+name]=dict(
         rotation=[f'{s} * ({tremor} + 180 * v.bp24_inversion)',0,0],
         position=[f'{s}*(.46*v.bp24_frenzy+.18*v.bp24_inversion)',f'.105*v.bp24_frenzy*math.sin({P}*20300)',0])
    b['bp24_pact_charm']=dict(rotation=[f'v.bp24_frenzy*38*math.cos({P}*15400)',0,0])
    for s,side in [(-1,'l'),(1,'r')]:
        b['bp24_jd_wing_'+side]=dict(
           position=track((0,Z),(.688,Z),(.82,Z),(.869,[5.94,-1,-s*1.2]),(.893,[5.94,-1,-s*1.2]),(1,Z)),
           rotation=track((0,Z),(.685,[-s*43,0,0]),(.749,[s*6,0,0]),(.80,[s*1,0,0]),
             (.83,[-s*4,0,0]),(.874,[-s*24,0,0]),(.9,[-s*32,0,0]),(1,Z)),
           scale=track((0,Z),(.676,Z),(.708,[.8,.86,.39]),(.75,I),(.815,I),(.864,[.95,.85,.86]),(.88,[.99,.78,.75]),(.9,Z),(1,Z)))
        for j in range(9):
            t=.704+j*.004
            b['bp24_jd_pinion_'+side+str(j)]=dict(rotation=track(
                (0,Z),(t,[-s*(21+j),0,0]),(t+.053,[s*(6+j*.4),0,0]),(.809,Z),
                (.871,[-s*(42-j*2.8),0,0]),(.915,Z),(1,Z)))
    for j in range(14):
        a=math.radians(j*360/14)
        dy,dz=math.sin(a)*13,math.cos(a)*23
        t=.654+.003*(j%3)
        b['bp24_jd_shard_'+str(j)]=dict(position=track((0,Z),(t,Z),(.71,[0,dy*.8,dz*.7]),
           (.759,[-1,dy-4,dz]),(1,Z)),rotation=[f'{P}*{(j%5+1)*271}',0,0],
           scale=track((0,Z),(t,Z),(t+.009,I),(.718,I),(.759,Z),(1,Z)))
    for j in range(8):
        s=-1 if j%2 else 1
        z=s*(6+(j//2)*4.4)
        t=.742+j*.009
        b['bp24_jd_down_'+str(j)]=dict(position=track((0,Z),(t,[0,9,z]),(t+.07,[0,2,z+s*2.5]),
          (.931,[-1,-13,z-s*2]),(1,Z)),rotation=[f'{s}*{P}*{450+j*60}',0,0],
          scale=track((0,Z),(t,Z),(t+.02,I),(.881,I),(.927,Z),(1,Z)))
    # Dark fire retreats under the first shaft. It returns as a red wave.
    for i,z,y,_,_ in fx.anchors():
        delay=abs(z+3.08)*.0039
        t=.183+delay
        u=.575+delay
        b['bp24_fire_'+str(i)]=dict(scale=track((0,Z),(t,Z),(t+.04,I),(.371,[1,1.18,1]),
           (.455,[1,.77,1]),(.532,Z),(u,Z),(u+.032,[1,1.27,1]),(.822,I),(.889,Z),(1,Z)),
           rotation=[f'10*math.sin({P}*6380+{i*111})',0,0])
    # Slide the join between the red and white shafts upward, then fracture.
    b['bp24_column']=dict(position=track((0,[0,44,0]),(.46,[0,44,0]),(.5,Z),(.57,Z),(.657,[0,25,0]),(1,[0,25,0])),
         scale=track((0,Z),(.456,Z),(.49,I),(.512,[1,1,1.45]),(.548,I),(.636,I),(.658,Z),(1,Z)))
    b['bp24_reversal']=dict(scale=track((0,Z),(.57,Z),(.59,[1,.08,.6]),(.635,[1,.5,1.2]),(.658,[1,.68,1.5]),(.704,Z),(1,Z)))
    result=clip(b)
    for t,key in [(.492,'pillar'),(.503,'flare'),(.518,'ring'),(.66,'seal')]:
        fx.bind_event(result,t,key,'judgement')
    return result
