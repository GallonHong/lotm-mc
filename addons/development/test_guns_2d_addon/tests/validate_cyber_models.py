"""Check the converted Bedrock assets against the user's unmodified archive."""
import json
from pathlib import Path
from zipfile import ZipFile

base = Path(__file__).resolve().parents[1]
rp = base / 'test_guns_rp'


def read(name):
    return json.loads((rp / name).read_text(encoding='utf8'))


def geo(name):
    model = read(f'models/entity/tg3d_cyber/{name}.geo.json')['minecraft:geometry'][0]
    assert model['description']['identifier'] == 'geometry.tg3d.' + name
    bones = {b['name']: b for b in model['bones']}
    assert len(bones) == len(model['bones'])
    for b in bones.values():
        if 'parent' in b:
            assert b['parent'] in bones
        for c in b.get('cubes', []):
            assert min(c['size']) >= 0
    return bones


player = read('entity/player.entity.json')
assert player == read('../../apocalypse_test_guns_pose_compatibility/entity/player.entity.json')
d = player['minecraft:client_entity']['description']
sounds = read('sounds/sound_definitions.json')['sound_definitions']
controllers = read('render_controllers/tg3d_cyber.render_controllers.json')['render_controllers']
controllers.update(read('render_controllers/night.render_controllers.json')['render_controllers'])
items = [('3516', 'malorian_3516'), ('g58_dian_yinglong', 'yinglong'), ('grad_overwatch', 'overwatch')]
with ZipFile(base.parents[1] / 'reference/Cyber Armorer-1.1.5_for114.zip') as archive:
    for idx, (source, item) in enumerate(items, 40):
        prefix = f'cy{idx}_'
        key = 'cyber_' + item
        model, arms, tp = (geo(key + s) for s in ('', '_arms', '_tp'))
        assert set(model)==set(arms)
        anchor=model[prefix+'thirdperson_hand']['pivot']
        if item=='malorian_3516':
            assert tp['root']['binding'] and tp['weapon']['parent']=='root'
            assert set(tp).isdisjoint({prefix+'wrapper',prefix+'whole',prefix+'root'})
            for name,bone in model.items():
                if not bone.get('cubes') or name.endswith('additional_magazine'): continue
                rendered=tp[name if name.endswith('_illuminated') else name.replace('cy40_','silver_tp_')]
                assert rendered['parent']=='weapon' and len(rendered['cubes'])==len(bone['cubes'])
                for raw,cube in zip(bone['cubes'],rendered['cubes']):
                    assert raw['uv']==cube['uv']
                    for channel in ('origin','pivot'):
                        if channel not in raw: continue
                        assert all(abs(x-((y-z)*.8+o))<.00001 for x,y,z,o in zip(cube[channel],raw[channel],anchor,(0,1.35,-1.65)))
        else:
            assert set(model)==set(tp)
            assert tp[prefix+'wrapper']['binding']
            assert tp[prefix+'thirdperson_hand']['pivot']==[0,0,0]
            for n,bone in tp.items():
                if n==prefix+'wrapper': continue
                assert all(abs(x-y+z)<.00001 for x,y,z in zip(bone['pivot'],model[n]['pivot'],anchor))
        for side in ['right','left']:
            assert not any(any(prefix+side in x for prefix in ('silver_grip_','cyber_grip_')) for x in d['scripts']['animate'] if isinstance(x,dict))
        assert {b for b in arms if arms[b].get('cubes')} == {prefix + side + 'hand_pos' for side in ('left', 'right')}
        assert not any(b.get('cubes') for n, b in tp.items() if 'hud' in n or n.endswith('hand_pos'))
        assert (rp / (d['textures'][key]+'.png')).read_bytes() == archive.read(f'assets/cyber_armorer/textures/gun/uv/{source}.png')
        attach = read(f'attachables/{item}.json')['minecraft:attachable']['description']
        assert attach['identifier'] == 'test_gun:' + item
        for rc in attach['render_controllers']:
            assert next(iter(rc)) in controllers
        clips = read(f'animations/{key}.animation.json')['animations']
        original = json.loads(archive.read(f'assets/cyber_armorer/animations/{source}.animation.json'))['animations']
        for full, clip in clips.items():
            name = full.split('.')[-1]
            assert set(clip['bones']) <= set(model)
            if name == 'tp':
                assert attach['animations']['tp_hold'] == full
                assert not clip.get('override_previous_animation')
                assert clip['bones'][prefix+'wrapper']['position']==[0,24,2]
            else:
                assert d['animations'][key + '_' + name] == full
            if name in original:
                assert clip['animation_length'] == original[name]['animation_length']
                for n, track in original[name]['bones'].items():
                    for channel, frames in track.items():
                        assert clip['bones'][prefix+n][channel] == frames
                assert clip.get('sound_effects', {}).keys() == original[name].get('sound_effects', {}).keys()
            for effect in clip.get('sound_effects', {}).values():
                assert d['sound_effects'][effect['effect']] in sounds
        if item == 'overwatch':
            assert set(geo(key+'_scope')) == set(model) == set(geo(key+'_scope_tp'))
            assert 'animation.tg3d.cyber_overwatch.bolt' in clips
print('Checked Cyber Armorer geometry, skin arms, texture bytes, animation tracks, timed audio and player bindings.')
