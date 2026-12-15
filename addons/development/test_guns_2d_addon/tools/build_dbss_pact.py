"""Build the DBSS blood-pact skin and rig from the owner's local db_long.
Usage: python build_dbss_pact.py path/to/tacz.jar
The original client model and UV sheet remain untouched. Only the derivative
uses the custom atlas, extra articulation layers and Bedrock item binding.
"""
from pathlib import Path
import json, io, math, random, sys, zipfile
from PIL import Image
import dbss_judgement as judgement

rp = Path(__file__).resolve().parents[1]/'test_guns_rp'
prefix = 'assets/tacz/custom/tacz_default_gun/tacz/'
with zipfile.ZipFile(sys.argv[1]) as jar:
    source = json.loads(jar.read(prefix+'models/gun/db_long_geo.json'))['minecraft:geometry'][0]
    original = Image.open(io.BytesIO(jar.read(prefix+'textures/gun/uv/db_long.png')))
assert original.size == (256,256)
atlas = Image.new('RGBA',(512,256))
atlas.paste(original,(0,0))
mer=Image.new('RGB',atlas.size,(0,0,255))
# 2 texels per UV unit. The right half holds bespoke material strips, with
# bevels and longitudinal grain mapped to the longest axis of each face.
palette = dict(iron='302d36',edge='625957',black='18171f',silver='dabda2',
               ivory='deb587',leather='482321',gold='986944',glass='57121e',
               flame='ff963b',core='ffe5a3',vein='f2491f',oak='532027',
               darkoak='32191d',linen='895844',steel='45424a',blood='b91020')
tiles={}
rng=random.Random(1446)
for index,(k,h) in enumerate(palette.items()):
    rgb = bytes.fromhex(h)
    x0,y0=256+128*(index%2),32*(index//2)
    tiles[k]=[x0/2,y0/2]
    for y in range(32):
        drift = rng.randrange(-5,6)
        for x in range(128):
            edge=min(x,y,127-x,31-y)
            d=drift+rng.randint(-6,6)+rng.randint(-1,1)*3
            if k in ('oak','darkoak','leather'):
                d+=round(6*math.sin(y*2.6+math.sin(x*.09)+math.sin(x*.25+y*.17)))
                if (x+8*y)%49<13 and y%3==1:d-=7
                d+=round(7*math.sin(y*.84+math.sin(x*.05)*2.3)+5*math.sin(y*1.9+x*.09))
                if k=='leather' and y in [3,28] and (x%10)<6:d+=45
            if k in ('ivory','silver','gold','edge','steel','iron'):
                d+=int(10*math.cos(y*.27)+3*math.sin(x*.13)+6*math.sin(.26*x+.15*y))
                if ((x//3*71+y//3*13)%113)<5:d+=11
                if (x+2*y)%67==4 and y<10:d+=28
                if x>18 and x<28 and y>24:d+=20
                if k=='silver':d+=int(26*math.sin(.12*x+y*.2))
            if k in ('glass','blood'):
                d+=int(35*math.sin(math.pi*x/128)*math.sin(math.pi*y/32))
                if x-3*y>6 and x-3*y<18:d+=48
                if y<6 and 75<x<95:d+=70
            if edge<2:d+=rng.randrange(7,25) if x<=1 or y<=1 else -11
            if edge<3 and rng.random()<.08:d+=32
            if k in ('core','vein','blood','flame'):
                d+=30-round(abs(15-y)*2)
            if k=='glass':
                # Facet boundaries and edge glints share the jewel UVs only.
                u,v=(x-31.5)/32,(y-15.5)/16
                ridge=max(0,1-max(abs(u),abs(v)))
                glint=max(0,1-abs(u+.52*v+.24)*9)
                facet=22 if v<-abs(u) else (5 if u>abs(v) else -13)
                # Bright cut facets with a hot, pink-white internal reflection.
                # Preserve deep red edges while avoiding a uniformly white face.
                hot=max(0,1-abs(u+.18)*1.7-abs(v+.14)*1.95)**2
                rgb=(int(211+95*ridge+38*glint+facet),int(8+42*ridge+70*glint+162*hot),int(29+44*ridge+49*glint+143*hot))
                d=max(-7,min(7,d))
                mer.putpixel((x+x0,y+y0),(0,255,26))
            # The opaque entity_emissive material reads inverse alpha as light.
            # Only jewel UVs use this encoding. PBR reads the separate MER map.
            alpha=round(12+48*(1-ridge)*(1-.6*glint)) if k=='glass' else 255
            atlas.putpixel((x+x0,y+y0),tuple(max(0,min(255,c+d)) for c in rgb)+(alpha,))
# Reserve the far half of the crimson trim strip for luminous prey blood.
tiles['prey_gold']=[224,112]
for y in range(32):
    for x in range(64):
        heat=max(0,1-abs(x-32)/32-abs(y-16)/16)
        atlas.putpixel((448+x,224+y),(255,round(151+103*heat),round(29+169*heat),round(48-37*heat)))
        mer.putpixel((448+x,224+y),(0,255,36))
def skin(mat):
    return {face:dict(uv=tiles[mat],uv_size=[32,16] if mat in ('glass','blood','prey_gold') else [64,16]) for face in ('east','west','north','south','up','down')}
def shift(vec):
    return [round(x+delta,6) for x,delta in zip(vec,[0,-7,-6.5])]
tip=shift([0,9.125,-21.75])
bones=[dict(name='root',pivot=[0,0,0],binding='q.item_slot_to_bone_name(context.item_slot)'),
       dict(name='weapon',parent='root',pivot=[0,0,0],locators=dict(muzzle=tip))]
keep={'root','Db','rear_part','rear_steel','trigger2','wood_stock','stock_pad','lever','front_part','ejector','wood_hg','barrel','barrels','steel','bullet_1','bullet_2'}
for part in source['bones']:
    name=part['name']
    if name not in keep:continue
    if name=='root':
        part.update(name='action_root',parent='weapon')
    if part.get('parent')=='root':part['parent']='action_root'
    part['pivot']=shift(part['pivot'])
    for i,cube in enumerate(part.get('cubes',[])):
        for key in ('origin','pivot'):
            if key in cube:cube[key]=shift(cube[key])
        if name in ('wood_stock','wood_hg'):
            cube['uv']=skin('oak' if i%5 else 'darkoak')
    bones.append(part)
bones.append(dict(name='muzzle',parent='front_part',pivot=tip))

def part(name,parent,pivot):
    bones.append(dict(name=name,parent=parent,pivot=shift(pivot),cubes=[]))
    return bones[-1]['cubes']

def box(group,mat,x,y,z,w,h,d,rotation=None,pivot=None):
    cube=dict(origin=shift([x-w/2,y-h/2,z-d/2]),size=[round(k,6) for k in (w,h,d)],uv=skin(mat))
    if rotation:
        cube.update(pivot=shift(pivot or [x,y,z]),rotation=[round(k,5) for k in rotation])
    group.append(cube)

def stripe(group,mat,x,y0,z0,y1,z1,width,depth):
    box(group,mat,x,(y0+y1)/2,(z0+z1)/2,depth,width,math.hypot(y1-y0,z1-z0),
        [math.degrees(math.atan2(y1-y0,z1-z0)),0,0])

front=part('pact_shroud','front_part',[0,9.125,-8])
back=part('pact_coffer','rear_part',[0,8.5,4])
stock=part('pact_stock','rear_part',[0,6.94414,11.2442])
# Only the short grip may be visible behind the action in first person.
# The full stock reaches fifteen units behind the binding, through the
# camera plane. Split by transformed bounds (not authoring-order indices).
def back_edge(c):
    rx,ry,_=map(math.radians,c.get('rotation',[0,0,0]))
    px,py,pz=c.get('pivot',[0,0,0])
    weights=(-math.sin(ry),-math.cos(ry)*math.sin(rx),math.cos(ry)*math.cos(rx))
    return pz+sum(a*(x-p)+(max(a,0)*l) for a,x,p,l in zip(weights,c['origin'],[px,py,pz],c['size']))
wood=next(b for b in bones if b['name']=='wood_stock')
grip=part('pact_grip','rear_part',[0,7,6.5])
grip.extend(c for c in wood['cubes'] if back_edge(c)<4.75)
wood['cubes']=[c for c in wood['cubes'] if back_edge(c)>=4.75]
ruby=part('pact_ruby','rear_part',[0,8.302,3.42])
spark=part('pact_ember','rear_part',[0,8.65,3.4])
veins=part('pact_veins','rear_part',[0,8.6,4.4])
hot=part('pact_blaze','front_part',[0,9.125,-14])
# Eight warm facets around each of the original octagonal tubes. Each band
# follows the opening joint, never the static weapon transform.
def hoop(group,mat,x,z,length,r,thick,angles=range(0,360,45)):
    for angle in angles:
        box(group,mat,x,9.125+r,z,.829*r,thick,length,[0,0,angle],[x,9.125,z])
for side in [-1,1]:
    tag='left' if side<0 else 'right'
    for tone,skin_base,skin_core in [('red','glass','glass'),('gold','prey_gold','prey_gold')]:
        center=[side*1.65,8.85,4.66]
        mote=part('orb_'+tone+'_'+tag,'Db',center)
        for axis in ([45,0,0],[0,45,0],[0,0,45]):
            box(mote,skin_base,*center,.391,.391,.391,axis)
        box(mote,skin_core,*center,.616,.155,.155)
        box(mote,skin_core,*center,.155,.616,.155)
        box(mote,skin_core,*center,.155,.155,.616)
    badge=part('vow_'+tag,'rear_part',[side*1.42,8.85,4.66])
    halo=part('halo_'+tag,'vow_'+tag,[side*1.5,8.85,4.66])
    for angle in range(0,360,45):
        box(halo,'flame',side*1.494,9.389,4.66,.033,.045,.326,[angle,0,0],[side*1.494,8.85,4.66])
        box(halo,'core',side*1.508,9.492,4.66,.036,.115,.046,[angle,0,0],[side*1.508,8.85,4.66])
    x=side*.625
    outside=[0,45*side,90*side,135*side,180]
    hoop(front,'ivory',x,-14.155,14.94,.576,.066,outside)
    collar=part('collar_'+tag,'front_part',[x,9.125,-14.62])
    for z,length in [(-21.34,.84),(-14.62,.48),(-8.33,.68)]:
        hoop(collar if z==-14.62 else front,'iron',x,z,length,.635,.097,outside)
    hoop(front,'edge',x,-21.73,.118,.64,.1,outside)
    hoop(front,'black',x,-21.816,.112,.523,.166,range(0,360,45))
    hoop(front,'gold',x,-20.89,.077,.612,.076,outside)
    for z in [-17.8,-11.5]:
        hoop(hot,'core',x,z,5.99,.623,.042,[0,45*side,90*side])
    # Recessed black iron upper and lower fore-end furniture.
    box(front,'iron',side*1.205,9.073,-3.32,.195,1.016,7.51)
    box(front,'edge',side*1.265,9.55,-3.25,.113,.1,7.23)
    box(front,'leather',side*.973,8.06,-4.97,.18,.84,6.12)
    for z in [-7.9,-6.99,-3.34]:
        box(front,'darkoak',side*1.049,8.119,z,.108,.78,.376,[12,0,0])
    for z in [-6.92,-1.42]:
        box(front,'black',side*1.30,9.024,z,.133,1.234,.536)
        box(front,'gold',side*1.38,8.92,z,.08,.183,.183,[45,0,0])
    box(front,'iron',side*1.24,9.095,1.638,.154,1.04,2.666)
    box(front,'steel',side*1.313,9.538,1.652,.044,.078,2.599)
    for z in [1.04,1.45,1.86]:
        box(front,'black',side*1.327,9.009,z,.051,.663,.17,[-24,0,0])
    for z in [18.676,19.24,19.8]:
        box(stock,'leather',side*.799,9.261,z,.137,1.818,.488,[-17.5,0,0],[0,5.84161,.16073])
    for z in [12.256,17.671]:
        box(stock,'gold',side*.787,9.23,z,.081,.211,.211,[-17.5,0,0],[0,5.84161,.16073])
    # Faceted side panels carry a single large raised, worn silver cross.
    box(back,'black',side*1.041,8.48,4.59,.51,2.31,2.99)
    box(back,'iron',side*1.301,8.476,4.68,.156,2.055,2.56)
    box(back,'steel',side*1.302,9.51,4.68,.136,.091,2.58)
    box(back,'edge',side*1.302,7.431,4.68,.136,.088,2.58)
    box(badge,'silver',side*1.417,8.55,4.66,.092,1.69,.205)
    box(badge,'silver',side*1.416,8.854,4.66,.089,.196,1.18)
    box(badge,'edge',side*1.391,8.55,4.66,.048,1.823,.321)
    box(badge,'edge',side*1.391,8.854,4.66,.048,.306,1.318)
    box(badge,'core',side*1.47,8.572,4.601,.024,1.575,.036)
    box(badge,'core',side*1.47,8.898,4.672,.024,.038,1.112)
    for y in [7.76,9.35]:
        box(badge,'silver',side*1.431,y,4.66,.079,.127,.29)
    box(badge,'gold',side*1.499,8.85,4.66,.053,.18,.18,[45,0,0])
    inset=part('pact_ruby_'+tag,'vow_'+tag,[side*1.534,8.85,4.66])
    box(inset,'glass',side*1.534,8.85,4.66,.042,.114,.114,[45,0,0])
    for y in [7.514,9.436]:
        box(back,'edge',side*1.37,y,5.56,.074,.098,.909)
    box(back,'iron',side*1.141,9.545,4.571,.338,.312,2.864,[0,0,-34*side])
    box(back,'edge',side*1.074,9.706,4.572,.103,.066,2.887)
    box(front,'edge',side*.88,9.766,-2.58,.126,.112,7.64)
    for z in [-6.218,-5.834,-5.45,-5.066]:
        box(front,'steel',side*.764,9.742,z,.688,.084,.17)
    for z in [-7.77,-6.82,-3.29]:
        box(front,'linen',side*1.11,8.11,z,.077,.719,.049,[12,0,0])
    # Amber louvers, canted and inset just behind the crest.
    box(back,'black',side*.984,8.395,6.646,.422,1.28,1.372)
    for z in [6.221,6.595,6.969]:
        box(back,'gold',side*1.211,8.39,z,.084,.826,.206,[-12,0,0])
        box(back,'flame',side*1.26,8.39,z,.029,.714,.114,[-12,0,0])
        box(spark,'core',side*1.282,8.39,z,.03,.687,.093,[-12,0,0])
    for j in range(3):
        box(stock,'leather',side*.797,9.18,7.5+j*.48,.142,1.472,.432,[-17.5,0,0],[0,5.84161,.16073])
    for y,z in [(7.75,5.735),(9.208,5.735),(9.208,3.617)]:
        box(back,'edge',side*1.396,y,z,.065,.142,.142,[45,0,0])
    # Wax and silver hunter's seal, and a loop of knotted dark cord.
    for m,xx,size in [('black',1.426,.827),('silver',1.482,.612),('glass',1.549,.464)]:
        box(ruby if m=='glass' else back,m,side*xx,8.302,3.42,.102,size,size,[45,0,0])
    box(ruby,'glass',side*1.612,8.302,3.42,.059,.412,.412,[45,0,0])
    box(spark,'flame',side*1.655,8.39,3.363,.046,.119,.119,[45,0,0])
    box(back,'gold',side*1.484,8.302,3.42,.081,.527,.527)
    for y,z in [(8.779,3.42),(7.825,3.42),(8.302,3.897),(8.302,2.943)]:
        box(back,'silver',side*1.508,y,z,.094,.155,.155,[45,0,0])
    box(ruby,'glass',side*1.659,8.361,3.36,.043,.142,.142,[45,0,0])
    box(back,'silver',side*1.642,8.444,3.391,.026,.052,.053)
    for y,z,y2,z2 in [(8.3,3.42,9.637,3.714),(8.3,3.42,7.43,3.93),(7.43,3.93,7.345,4.36),
                      (7.345,4.36,7.47,4.772),(7.47,4.772,7.87,5.17)]:
        stripe(back,'black',side*1.411,y,z,y2,z2,.098,.104)
    # Hairline branching cracks illuminate after the initial gem.
    cracks=[(8.206,3.51),(7.94,3.94),(8.06,4.198),(7.859,4.623),(7.983,5.333),(7.837,5.593),(8.211,5.96)]
    for p,q in zip(cracks,cracks[1:]):
        stripe(veins,'vein',side*1.421,*p,*q,.045,.032)
    stripe(veins,'flame',side*1.42,7.99,5.33,8.38,5.55,.032,.032)
    stripe(veins,'vein',side*1.42,8.38,5.55,8.646,5.41,.027,.036)
# Rear-facing louvers read clearly in first person.
box(back,'iron',0,9.016,5.868,1.987,.721,1.438)
box(back,'black',0,9.058,6.605,1.088,.623,.093)
box(back,'black',0,9.402,5.605,1.658,.154,1.833)
box(back,'steel',0,9.499,5.59,1.446,.072,1.678)
box(back,'iron',0,9.546,5.6,1.348,.038,1.502)
crest=part('vow_crown','rear_part',[0,9.58,5.346])
glow=part('vow_light','vow_crown',[0,9.63,5.346])
box(glow,'core',0,9.632,5.607,.085,.018,1.302)
box(glow,'core',0,9.632,5.346,.774,.018,.078)
box(crest,'silver',0,9.583,5.607,.136,.045,1.373)
box(crest,'silver',0,9.583,5.346,.845,.045,.127)
for side in [-1,1]:
    box(back,'edge',side*.684,9.399,6.464,.166,.182,.476,[22,0,0])
    # A pair of player-facing cabochons below the crest. Clear the moving
    # shutters and the center of the sight, including during the debt reveal.
    box(back,'edge',side*.715,9.048,6.715,.418,.418,.143,[0,0,45])
    box(back,'silver',side*.715,9.048,6.798,.334,.334,.065,[0,0,45])
    box(ruby,'glass',side*.715,9.048,6.855,.276,.276,.089,[0,0,45])
    for j in range(3):
        box(stock,'leather',side*.367,9.915,7.5+j*.48,.766,.113,.438,[-17.5,0,0],[0,5.84161,.16073])
for i,x in enumerate([-.298,0,.298]):
    shutter=part('shutter_'+str(i),'rear_part',[x,9.058,6.76])
    box(shutter,'iron',x,9.058,6.76,.164,.461,.05)
    box(shutter,'flame',x,9.058,6.792,.096,.33,.021)
    box(back,'flame',x,9.058,6.671,.145,.435,.055)
    box(spark,'core',x,9.058,6.721,.096,.407,.055)
# A single suspended medallion on the side facing the player.
charm=part('pact_charm','rear_part',[1.443,7.948,3.437])
for j in range(5):
    box(charm,'gold' if j%2==0 else 'edge',1.443,7.793-j*.21,3.437,.132,.239,.119,[0,0,10*(-1)**j])
for m,x,size in [('gold',1.448,.853),('iron',1.516,.684)]:
    for angle in [0,45]:
        box(charm,m,x,6.39,3.437,.088,size,size,[angle,0,0])
box(charm,'silver',1.583,6.386,3.437,.063,.677,.083)
box(charm,'silver',1.583,6.519,3.437,.063,.083,.437)
pendant=part('pact_ruby_pendant','pact_charm',[1.625,6.519,3.437])
box(pendant,'glass',1.625,6.519,3.437,.051,.123,.123,[45,0,0])
for k in range(8):
    box(charm,'silver',1.562,6.746,3.437,.054,.066,.067,[k*45,0,0],[1.562,6.39,3.437])
# The illuminated eye opens above the three amber louvers during the ritual.
eye=part('debt_eye','vow_crown',[0,9.464,6.811])
for side in (-1,1):
    for vertical in (-1,1):
        box(eye,'gold',side*.244,9.464+vertical*.096,6.8,.52,.064,.08,
            [0,0,19*side*vertical])
    box(eye,'blood',side*.128,9.464,6.815,.257,.173,.07)
box(eye,'vein',0,9.464,6.84,.241,.241,.046,[0,0,45])
box(eye,'black',0,9.464,6.87,.061,.248,.03)
box(eye,'core',.05,9.53,6.89,.048,.053,.022)
judgement.palette(atlas,mer)
judgement.eyes(bones)
# Retain motion anchors only. The camera pass renders both arms from Texture.default.
part('pact_hand_right','rear_part',[0,7.25,8.15])
part('pact_hand_left','front_part',[0,7.62,-6])
part('pact_sleeve_left','pact_hand_left',[.55,6.796,-5.09])
part('pact_sleeve_right','pact_hand_right',[-.44,6.309,8.3])
for b in bones:
    if b.get('cubes')==[]:del b['cubes']
# Export only after validating all animation anchors.
names={b['name'] for b in bones}
assert len(bones)==len(names) and all(b.get('parent','root') in names for b in bones)
assert names.issuperset(keep-{'root'})
geo=dict(description=dict(identifier='geometry.tg3d.showcase_dbss',texture_width=256,
                         texture_height=128,visible_bounds_width=6,visible_bounds_height=5,
                         visible_bounds_offset=[0,0,0]),bones=bones)
(rp/'models/entity/showcase/dbss.geo.json').write_text(json.dumps({'format_version':'1.16.0',
    'minecraft:geometry':[geo]},indent=2)+'\n',encoding='utf8')
atlas.save(rp/'textures/entity/showcase/dbss_relic.tga')
mer.save(rp/'textures/entity/showcase/dbss_relic_mer.png')
(rp/'textures/entity/showcase/dbss_relic.texture_set.json').write_text(json.dumps({
    'format_version':'1.16.100','minecraft:texture_set':{'color':'dbss_relic','metalness_emissive_roughness':'dbss_relic_mer'}
},indent=2)+'\n',encoding='utf8')
print('DBSS pact',len(bones),'bones',sum(len(b.get('cubes',[])) for b in bones),'cubes')
