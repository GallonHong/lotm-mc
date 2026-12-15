"""Generate DBSS first-person skin and item layers from the same normalized tracks."""
import copy, json, re
import dbss_cinema as cinema
import dbss_inspection_fx as fx
from pathlib import Path
RP=Path(__file__).resolve().parents[1]/'test_guns_rp'
COMPAT=RP.parents[1]/'apocalypse_test_guns_pose_compatibility'
def read(p):return json.loads(p.read_bytes())
def save(p,d):p.write_bytes((json.dumps(d,ensure_ascii=False,indent=2)+'\n').encode('utf8'))
def convert(x):
    if isinstance(x,str):
        return (x.replace('context.owning_entity -> ','').replace('c.owning_entity -> ','')
                .replace("context.item_slot == 'main_hand'","v.bp24_on")
                .replace('context.is_first_person','v.bp24_on').replace('c.is_first_person','v.bp24_on')
                .replace('variable.tg3d_','v.bp24_').replace('v.tg3d_','v.bp24_')
                .replace('v.dbss_','v.bp24_dbss_'))
    if isinstance(x,list):return list(map(convert,x))
    if isinstance(x,dict):return {k:convert(v) for k,v in x.items()}
    return x

def bake():
    path=RP/'attachables/dbss.json'
    attach=read(path)
    desc=attach['minecraft:attachable']['description']
    supported='(c.owning_entity -> v.tg3d_camera_supported)'
    geo=read(RP/'models/entity/showcase/dbss.geo.json')['minecraft:geometry'][0]
    meshes={'body':[],'arms':[]}
    arm_names={'pact_hand_left','pact_hand_right','pact_sleeve_left','pact_sleeve_right'}
    # Keep both sets of pivots identical down to the wrist. The sleeve samples
    # the player's transparent clothing layer instead of the DBSS texture.
    for part in geo['bones']:
        for kind,out in meshes.items():
            b=copy.deepcopy(part)
            name=b['name']
            if kind=='arms' and name not in ('root','weapon','action_root','Db','rear_part','front_part',*arm_names):continue
            if kind=='body' and name in arm_names:continue
            b['name']='bp24_'+name
            if 'parent' in b:b['parent']='bp24_'+b['parent']
            b.pop('binding',None)
            if 'locators' in b:b['locators']={'bp24_flash':b['locators']['muzzle']}
            if kind=='arms':
                b.pop('locators',None)
                b.pop('cubes',None)
                if name in arm_names:
                    side=name.split('_')[-1]
                    sleeve='sleeve' in name
                    # Vanilla 64x64 arm layout. Extend backwards from each palm
                    # along the pre-existing forearm axis, out of camera view.
                    if side=='left':
                        x,y,z=.28,.24,-12.65
                        size=[3.45,20,3.45]
                        angles=[-116,26,-4]
                        uv=[48,48] if sleeve else [32,48]
                    else:
                        x,y,z=-.26,.10,1.32
                        size=[3.52,13,3.52]
                        angles=[-142,-36,9]
                        uv=[40,32] if sleeve else [40,16]
                    # Per-face UV sizes stay in skin texels, independent of mesh length.
                    u,v=uv
                    faces={face:dict(uv=[u+i*4,v+4],uv_size=[4,12])
                           for i,face in enumerate(['east','north','west','south'])}
                    faces.update(up=dict(uv=[u+4,v],uv_size=[4,4]),down=dict(uv=[u+8,v+4],uv_size=[4,-4]))
                    b['cubes']=[dict(origin=[x-size[0]/2,y,z-size[2]/2],size=size,
                                    pivot=[x,y,z],rotation=angles,uv=faces,inflate=.185 if sleeve else 0)]
            out.append(b)
    cinema.geometry(meshes['body'])
    save(RP/'particles/dbss_ascension.particle.json',cinema.ascension(read(RP/'particles/dbss_eclipse.particle.json')))
    geometries=[]
    for kind,bones in meshes.items():
        info=copy.deepcopy(geo['description'])
        info.update(identifier='geometry.tg3d.bp24_'+kind,visible_bounds_height=8)
        if kind=='arms':info.update(texture_width=64,texture_height=64)
        geometries.append(dict(description=info,bones=bones))
    fx.make_layers(geometries)
    fx.export(RP,save)
    save(RP/'models/entity/showcase/dbss_camera.geo.json',{'format_version':'1.16.0','minecraft:geometry':geometries})
    # Copy just the active item's clips. Namespace every bone, expression and
    # locator so neither the default player nor other held rigs can be animated.
    required=set(desc['animations'].values())
    source={}
    for f in (RP/'animations').rglob('*.json'):
        raw=f.read_bytes()
        if any(n.encode() in raw for n in required):
            source.update({k:v for k,v in json.loads(raw).get('animations',{}).items() if k in required})
    clips={}
    aliases={}
    gates=[]
    for i,entry in enumerate(desc['scripts']['animate']):
        alias,gate=next(iter(entry.items())) if isinstance(entry,dict) else (entry,'1')
        if alias in ('hold_third','weapon_action','aim_third'):continue
        key='animation.tg3d.bp24.'+alias
        clip=copy.deepcopy(source[desc['animations'][alias]])
        bones=clip.get('bones',{})
        if alias=='hold_first':
            # Same basis as bake_ordinary_muzzles.bake_attach, without the
            # item-slot transform that normally cancels the player's wrist.
            bones['root']=dict(position=[5.55,'20.393715 + 2.25 * (1 - v.bp24_aim)','6.886207 + 4 * (1 - v.bp24_aim)'],rotation=[0,180,0])
        if bones:clip['bones']={'bp24_'+k:v for k,v in bones.items()}
        if 'particle_effects' in clip:
            for events in clip['particle_effects'].values():
                for event in events:
                    event.update(effect='bp24_flash',locator='bp24_flash')
            gate=gate.split(' && (!c.is_first_person || !')[0]
            entry[alias]=gate+' && (!c.is_first_person || !'+supported+')'
        clips[key]=convert(clip)
        aliases['bp24_'+alias]=key
        gates.append({'bp24_'+alias:'v.bp24_on ? ('+convert(gate)+') : 0'})
    # The player model and attached gear share the vanilla root. Never scale
    # the independent first-person rig, even if the camera changes mid-rite.
    aliases['bp24_veil']='animation.tg3d.bp24.observer_veil'
    clips[aliases['bp24_veil']]=dict(loop=True,bones={'root':dict(scale=0.001)})
    cinema.register(clips,aliases,gates)
    save(RP/'animations/dbss_camera.animation.json',dict(format_version='1.10.0',animations=clips))
    original=read(RP/'render_controllers/dbss.render_controllers.json')['render_controllers']
    controllers={}
    visible=[]
    for old,raw in original.items():
        ghost=old.endswith('_shadow')
        if ghost:continue
        body=convert(copy.deepcopy(raw))
        body.update(geometry='Geometry.bp24_body',textures=['Texture.bp24_body'])
        body['part_visibility']=[{'bp24_'+k:v} for part in body['part_visibility'] for k,v in part.items() if k not in arm_names]
        body['materials']=[{k if k=='*' else 'bp24_'+k:('material.octo' if k=='*' and not ghost else
                           v.replace('material.pact_ghost','material.render').replace('material.pact_lit','material.cyber_lit').replace('material.pact_jewel','material.bp24_jewel'))}
                           for part in body['materials'] for k,v in part.items()]
        arms=dict(geometry='Geometry.bp24_arms',textures=['Texture.default'],
                  materials=[{'*':'Material.render' if ghost else 'Material.default'}],
                  part_visibility=[{'bp24_'+name:'v.tg3d_free_offhand'} for name in sorted(arm_names) if name.endswith('left')])
        # Keep one layer pair resident during both offerings. Use a spectral
        # tint rather than swapping the camera to a different controller at reload.
        for label,layer in [('body',body),('arms',arms)]:
            layer['color']=dict(r=1,g="1 - .24 * v.bp24_dbss_demon - (.18 + .34 * v.bp24_dbss_self) * v.bp24_dbss_fade",
                                 b="1 - .22 * v.bp24_dbss_demon - .43 * v.bp24_dbss_fade",a=1)
            name='controller.render.tg3d.bp24_'+label
            controllers[name]=layer
            visible.append({name:'v.bp24_on || v.bp24_plant' if label=='body' else 'v.bp24_on'})
        cinema.render(body,arms)
    # Bedrock rejects the entire file if any controller has an empty
    # part_visibility list. Keep optional effects separate from the main rig.
    effects={}
    fx.render_layers(effects,visible)
    for filename,items in [('dbss_camera',controllers),('dbss_inspection_fx',effects)]:
        for name,controller in items.items():
            if 'part_visibility' in controller and not controller['part_visibility']:
                raise ValueError(f'{name}: omit empty part_visibility')
        save(RP/f'render_controllers/{filename}.render_controllers.json',
             dict(format_version='1.10.0',render_controllers=items))
    desc['render_controllers']=[{k:v.split(' && (!c.is_first_person || !')[0]+' && (!c.is_first_person || !'+supported+')'}
                                  for pair in desc['render_controllers'] for k,v in pair.items()]
    save(path,attach)
    # Use the same timing source as the other player-owned first-person rigs.
    timeline={'v.bp24_owner_age':'q.life_time', 'v.bp24_owner_gun':'v.tg3d_gun',
              'v.bp24_owner_kind':'v.tg3d_kind', 'v.bp24_progress':'v.tg3d_progress',
              'v.bp24_duration':'v.tg3d_duration', 'v.bp24_shot':'v.tg3d_shot'}
    controller='controller.animation.tg3d.dbss_camera'
    save(RP/'animation_controllers/dbss_camera.animation_controllers.json',
         dict(format_version='1.10.0',animation_controllers={controller:dict(initial_state='held',states={'held':dict(animations=gates)})}))
    aliases['bp24_driver']=controller
    for pack in (RP,COMPAT):
        path=pack/'entity/player.entity.json'
        player=read(path)
        d=player['minecraft:client_entity']['description']
        for kind in meshes:d['geometry']['bp24_'+kind]='geometry.tg3d.bp24_'+kind
        d['textures']['bp24_body']=desc['textures']['default']
        d['materials']['bp24_jewel']=desc['materials']['pact_jewel']
        fx.bind(d)
        d['particle_effects']['bp24_flash']='test_gun:dbss_corona'
        d['animations']={k:v for k,v in d['animations'].items() if not k.startswith('bp24_')}
        d['animations'].update(aliases)
        script=d['scripts']
        script['initialize']=[s for s in script['initialize'] if not s.startswith('v.bp24_')]+convert(desc['scripts']['initialize'])
        script['pre_animation']=[s for s in script['pre_animation'] if not s.startswith('v.bp24_')]
        script['pre_animation'].append("v.bp24_on = v.is_first_person && v.tg3d_camera_supported && !q.is_spectator && q.is_item_name_any('slot.weapon.mainhand', 0, 'test_gun:dbss');")
        script['pre_animation'].append("v.bp24_veil = !v.is_first_person && v.tg3d_has_entity && v.tg3d_gun == 24 && v.tg3d_kind == 2 && q.is_item_name_any('slot.weapon.mainhand', 0, 'test_gun:dbss');")
        for line in convert(desc['scripts']['pre_animation']):
            lhs,rhs=line.split(' = ',1)
            if lhs in ('v.bp24_started','v.bp24_elapsed','v.bp24_packet','v.bp24_last_packet'):continue
            rhs=timeline.get(lhs,rhs)
            script['pre_animation'].append(lhs+' = v.bp24_on ? ('+rhs.rstrip(';')+') : 0;')
        script['animate']=[g for g in script['animate'] if not str(next(iter(g)) if isinstance(g,dict) else g).startswith('bp24_')]+[{'bp24_driver':'v.bp24_on'},{'bp24_veil':'v.bp24_veil'}]
        cinema.player(script)
        for gate in d['render_controllers']:
            key='controller.render.player.third_person'
            if isinstance(gate,dict) and key in gate:
                gate[key]=gate[key].removesuffix(' && !v.bp24_veil')+' && !v.bp24_veil'
        d['render_controllers']=[g for g in d['render_controllers'] if 'controller.render.tg3d.bp24_' not in str(g)]+visible
        save(path,player)
if __name__=='__main__':bake()
