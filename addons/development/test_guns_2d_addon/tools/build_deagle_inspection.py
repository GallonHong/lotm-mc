"""Player-skin arms and item on one inspection clock. Never edit the source model."""
from pathlib import Path
import json,sys,zipfile,copy
from build_dbss_skin import RP,COMPAT,read,save

def bake(jar):
    with zipfile.ZipFile(jar) as z:
        base='assets/tacz/custom/tacz_default_gun/tacz/'
        actions=json.loads(z.read(base+'animations/deagle.animation.json'))['animations']
        src=json.loads(z.read(base+'models/gun/deagle_geo.json'))['minecraft:geometry'][0]
    pivots={b['name']:b['pivot'] for b in src['bones']}
    original=read(RP/'models/entity/showcase/deagle.geo.json')['minecraft:geometry'][0]
    imported=read(RP/'animations/deagle_actions.animation.json')['animations']
    meshes=[]
    for which in ['body','arms']:
        bones=[]
        for raw in original['bones']:
            if which=='arms' and raw['name'] not in ('root','weapon','action_root','magazine','tac_gun_and_righthand'):continue
            b=copy.deepcopy(raw)
            b.pop('binding',None)
            b.pop('locators',None)
            b['name']='de10_'+b['name']
            if 'parent' in b:b['parent']='de10_'+b['parent']
            if which=='arms':b.pop('cubes',None)
            bones.append(b)
        info=dict(original['description'],identifier='geometry.tg3d.de10_'+which,visible_bounds_height=8)
        if which=='arms':
            info.update(texture_width=64,texture_height=64)
            for side,parent in [('left','magazine'),('right','tac_gun_and_righthand')]:
                # Use the same conversion as build_showcase_models.shift. The
                # source hands are motion anchors; the cubes use player UVs.
                p=[i+j for i,j in zip(pivots[side+'hand'],[0,-2.375,-4.625])]
                x,y,z=p
                for sleeve in (False,True):
                    u,v=([48,48] if sleeve else [32,48]) if side=='left' else ([40,32] if sleeve else [40,16])
                    faces={face:dict(uv=[u+i*4,v+4],uv_size=[4,12])
                           for i,face in enumerate(['east','north','west','south'])}
                    faces.update(up=dict(uv=[u+4,v],uv_size=[4,4]),down=dict(uv=[u+8,v+4],uv_size=[4,-4]))
                    name='de10_'+side
                    cube=dict(origin=[x-1.56,y-10.4,z-1.56],size=[3.12,10.6,3.12],uv=faces,inflate=.14 if sleeve else 0)
                    bones.append(dict(name=name+('_sleeve' if sleeve else '_hand'),
                           parent=name+'_hand' if sleeve else 'de10_'+parent,pivot=p,cubes=[cube]))
        meshes.append(dict(description=info,bones=bones))
    save(RP/'models/entity/showcase/deagle_inspection.geo.json',
         {'format_version':'1.16.0','minecraft:geometry':meshes})
    aliases={}
    clips={}
    for variant in ['inspect','inspect_empty']:
        clip=copy.deepcopy(imported['animation.tg3d.deagle.'+variant])
        tracks={'de10_'+k:v for k,v in clip['bones'].items()}
        # Lift both hands as a unit into the inspection frame. Match the
        # normal hand-bound pose at the first and last sample.
        length=clip['animation_length']
        hold=[5.55,20.393715,6.886207]
        pose=[2.35,24.45,14.25]
        positions={}
        for step in range(9):
            u=step/8
            phase=u*u*(3-2*u)
            point=[round(a+(b-a)*phase,5) for a,b in zip(hold,pose)]
            for time in (.34*u,length-.38*u):positions[round(time,5)]=point
        tracks['de10_root']=dict(position={str(k):positions[k] for k in sorted(positions)},rotation=[0,180,0])
        tracks['de10_weapon']=dict(position=[.85,-.4,.08],rotation=[0,-2,-4])
        for side in ['left','right']:
            tracks['de10_'+side+'_hand']=actions[variant]['bones'][side+'hand']
        clip['anim_time_update']='v.tg3d_progress * '+str(clip['animation_length'])
        clip['bones']=tracks
        key='animation.tg3d.de10.'+variant
        aliases['de10_'+variant]=key
        clips[key]=clip
    save(RP/'animations/deagle_inspection.animation.json',dict(format_version='1.10.0',animations=clips))
    passes={}
    for layer in ('body','arms'):
        rc=dict(geometry='Geometry.de10_'+layer,textures=['Texture.default' if layer=='arms' else 'Texture.de10_body'],
                materials=[{'*':'Material.default' if layer=='arms' else 'Material.octo'}])
        if layer=='arms':rc['part_visibility']=[{'de10_left_*':'v.tg3d_free_offhand'}]
        passes['controller.render.tg3d.de10_'+layer]=rc
    save(RP/'render_controllers/deagle_inspection.render_controllers.json',
         dict(format_version='1.10.0',render_controllers=passes))
    path=RP/'attachables/deagle.json'
    attach=read(path)
    item=attach['minecraft:attachable']['description']
    item['render_controllers']=[{'controller.render.tg3d.original':
        '!c.is_first_person || !(c.owning_entity -> v.de10_on)'}]
    save(path,attach)
    for folder in (RP,COMPAT):
        path=folder/'entity/player.entity.json'
        doc=read(path)
        d=doc['minecraft:client_entity']['description']
        for layer in ('body','arms'):d['geometry']['de10_'+layer]='geometry.tg3d.de10_'+layer
        d['textures']['de10_body']=item['textures']['default']
        d['animations']={k:v for k,v in d['animations'].items() if not k.startswith('de10_')}
        d['animations'].update(aliases)
        sc=d['scripts']
        sc['pre_animation']=[s for s in sc['pre_animation'] if not s.startswith('v.de10_')]+[
            "v.de10_on = v.is_first_person && v.tg3d_camera_supported && v.tg3d_has_entity && v.tg3d_kind == 5 && v.tg3d_gun == 10 && !q.is_spectator && q.is_item_name_any('slot.weapon.mainhand',0,'test_gun:deagle');",
            "v.de10_empty = v.de10_on ? q.property('test_gun:scroll_empty') : 0;"]
        sc['animate']=[a for a in sc['animate'] if 'de10_' not in str(a)]+[
            {'de10_inspect':'v.de10_on && !v.de10_empty'},{'de10_inspect_empty':'v.de10_on && v.de10_empty'}]
        d['render_controllers']=[a for a in d['render_controllers'] if 'controller.render.tg3d.de10_' not in str(a)]
        for gate in d['render_controllers']:
            k='controller.render.tg3d.player_hands'
            if isinstance(gate,dict) and k in gate:gate[k]=gate[k].removesuffix(' && !v.de10_on')+' && !v.de10_on'
        d['render_controllers'].extend({name:'v.de10_on'} for name in passes)
        save(path,doc)
if __name__=='__main__':bake(sys.argv[1])
