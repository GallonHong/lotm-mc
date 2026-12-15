"""Rebuild the Cyber Armorer viewmodels from the supplied TaCZ asset archive."""
from copy import deepcopy
import subprocess
import json
from pathlib import Path
from zipfile import ZipFile

BASE = Path(__file__).resolve().parents[1]
RP = BASE / 'test_guns_rp'
PLAYERS = [p / 'entity/player.entity.json' for p in
           (RP, BASE.parent / 'apocalypse_test_guns_pose_compatibility')]
SOURCE = BASE.parents[1] / 'reference/Cyber Armorer-1.1.5_for114.zip'
ITEMS = [('3516', 'malorian_3516'), ('g58_dian_yinglong', 'yinglong'),
         ('grad_overwatch', 'overwatch')]
HANDS = {'lefthand_pos', 'righthand_pos'}
RC = {}
SOUNDS = {}
ANIMATE = []
RENDER = []
TEXTURES = {}
GEOMETRY = {}
ALIASES = {}


def read(path):
    return json.loads(path.read_text(encoding='utf8'))


def save(path, obj, compact=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    data = json.dumps(obj, ensure_ascii=False, indent=None if compact else 2,
                      separators=(',', ':') if compact else None, allow_nan=False)
    path.write_text(data + '\n', encoding='utf8', newline='\n')


def silver_pistol_bones(bones):
    # Third person uses the same item slot and rest pose as the other pistols.
    # Collapse the camera rig before exporting so none of its tracks can move the attachment.
    output=[{'name':'root','pivot':[0,0,0],'binding':'q.item_slot_to_bone_name(context.item_slot)'},
            {'name':'weapon','parent':'root','pivot':[0,0,0]}]
    def point(coords):
        return [round(x*.8+offset,6) for x,offset in zip(coords,(0,1.35,-1.65))]
    for b in bones:
        if not b.get('cubes'):
            continue
        assert not any(b.get('rotation',[]))
        # Keep emissive material names. All parent and animated tracks are independent.
        name=b['name'] if b['name'].endswith('_illuminated') else b['name'].replace('cy40_','silver_tp_')
        cubes=deepcopy(b['cubes'])
        for cube in cubes:
            for channel in ('origin','pivot'):
                if channel in cube:
                    cube[channel]=point(cube[channel])
            cube['size']=[round(v*.8,6) for v in cube['size']]
            if 'inflate' in cube:
                cube['inflate']*=.8
        output.append({'name':name,'parent':'weapon','pivot':point(b['pivot']),'cubes':cubes})
    return output


def export_item(z, source, item, index, *, scale=None):
    def asset(path):
        return z.read('assets/cyber_armorer/' + path)

    def geometry(path):
        return json.loads(asset('geo_models/' + path + '.json'))['minecraft:geometry'][0]

    def texture(key, path):
        name = 'textures/entity/tg3d_cyber/' + key
        file = RP / (name + '.png')
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(asset('textures/' + path + '.png'))
        return name

    key = 'cyber_' + item
    prefix = f'cy{index}_'
    fp = f'(v.trio_camera && v.tg3d_trio_held == {index})'
    model = geometry('gun/' + source + '_geo')
    bones = {b['name']: b for b in model['bones']}
    assert len(bones) == len(model['bones'])
    clips = json.loads(asset('animations/' + source + '.animation.json'))['animations']
    arm_sample = read(RP / 'models/entity/tg3d_trio/scroll_arm.geo.json')['minecraft:geometry'][0]
    arms = {b['name'][3:]: b['cubes'][0]['uv'] for b in arm_sample['bones'] if 'cubes' in b}
    skin = texture(item, 'gun/uv/' + source)
    scope = None
    if item == 'overwatch':
        scope = geometry('attachment/scope_01_overwatch')
        scope_skin = texture(item + '_scope', 'attachment/uv/scope_01_overwatch')
        mount = bones['scope_pos']['pivot']
        for b in scope['bones']:
            b.setdefault('parent', 'scope_pos')
            for part in [b] + b.get('cubes', []):
                for attr in ('pivot', 'origin'):
                    if attr in part:
                        part[attr] = [round(i+j, 6) for i, j in zip(part[attr], mount)]
            assert b['name'] not in bones
            bones[b['name']] = b
    # TaCZ instances the spare magazine dynamically during the reload.
    if 'additional_magazine' in bones:
        bones['additional_magazine']['cubes'] = deepcopy(bones['magazine']['cubes'])
    layers = [('', skin), ('_arms', None)]
    if scope:
        layers.append(('_scope', scope_skin))
    attach = {'identifier': 'test_gun:' + item, 'materials': {'default': 'entity_alphatest',
              'lit': 'entity_emissive_alpha'}, 'textures': {}, 'geometry': {},
              'animations': {alias: 'animation.tg3d.' + key + '.tp' for alias in ('tp_hold', 'fallback')},
              'scripts': {'animate': [{'tp_hold': '!c.is_first_person'},
                                      {'fallback': 'c.is_first_person && !(c.owning_entity -> v.tg3d_camera_supported)'}]}, 'render_controllers': []}
    for tp in (False, True):
        for suffix, tex in layers:
            if tp and not tex:
                continue
            name = key + suffix + ('_tp' if tp else '')
            desc = dict((scope if suffix == '_scope' else model)['description'],
                        identifier='geometry.tg3d.' + name, visible_bounds_width=8,
                        visible_bounds_height=8, visible_bounds_offset=[0, 0, 0])
            if not tex:
                desc.update(texture_width=64, texture_height=64)
            wrapper = {'name': prefix+'wrapper', 'pivot': [0, 0, 0]}
            if tp:
                wrapper['binding'] = 'q.item_slot_to_bone_name(context.item_slot)'
            out = [wrapper]
            lit = []
            for n, original in bones.items():
                b = deepcopy(original)
                b['name'] = prefix+n
                b['parent'] = prefix+b.get('parent', 'wrapper')
                layer = '_arms' if n in HANDS else '_scope' if scope and original in scope['bones'] else ''
                if layer != suffix or (tp and ('hud' in n or 'division' in n or n in
                                               ('additional_magazine', 'bullet_shell'))):
                    b.pop('cubes', None)
                elif n in HANDS:
                    b['cubes'][0]['uv'] = arms[n]
                elif 'illuminated' in n or 'hud' in n:
                    lit.append(prefix+n)
                for cube in b.get('cubes', []):
                    # An exported flat UV face has a -0.00037 high bounding box.
                    if -0.001 < cube['size'][1] < 0:
                        cube['size'][1] = 0
                if tp:
                    # Bake the grip into every layer, including the separate scope.
                    # Never rely on a first-person root track to align the hand.
                    anchor = bones['thirdperson_hand']['pivot']
                    for part in [b] + b.get('cubes', []):
                        for attr in ('pivot','origin'):
                            if attr in part:
                                part[attr] = [round(x-y,6) for x,y in zip(part[attr],anchor)]
                out.append(b)
            if tp and item == 'malorian_3516':
                out = silver_pistol_bones(out)
                attach['animations'] = {'tp_hold':'animation.tg3d.silver_slot','fallback':'animation.tg3d.hold_third'}
            save(RP / f'models/entity/tg3d_cyber/{name}.geo.json',
                 {'format_version': '1.16.0' if tp else '1.12.0', 'minecraft:geometry': [{'description': desc, 'bones': out}]}, True)
            rc = 'controller.render.tg3d.' + name
            if tp:
                alias = suffix.strip('_') or 'default'
                attach['geometry'][alias] = desc['identifier']
                attach['textures'][alias] = tex
                attach['render_controllers'].append({rc: '!c.is_first_person || !(c.owning_entity -> v.tg3d_camera_supported)'})
            else:
                alias = name
                GEOMETRY[name] = desc['identifier']
                if tex:
                    TEXTURES[name] = tex
                RENDER.append({rc: fp})
            RC[rc] = {'geometry': 'Geometry.'+alias, 'materials': [{'*': 'Material.default'}] +
                      [{n: 'Material.lit' if tp else 'Material.cyber_lit'} for n in lit],
                      'textures': ['Texture.' + (alias if tex else 'default')]}
            if not tp and suffix == '_scope':
                # The original mod uses a stencil to see through solid glass.
                RC[rc]['part_visibility'] = [{'*': True},
                    *[{prefix+n: 'v.trio_ads <= 0.96'} for n in ('scope_body', 'bone2', 'ocular')],
                    {prefix+'division_illuminated': 'v.trio_ads > 0.96'}]
            if not tp and not suffix and 'additional_magazine' in bones:
                RC[rc]['part_visibility'] = [{'*': True}, {prefix+'additional_magazine': 'v.trio_action == 2'}]
            if not tp and not suffix and 'hud_root' in bones:
                visibility = RC[rc].setdefault('part_visibility', [{'*': True}])
                visibility.extend({prefix+n: 'v.trio_ads > 0.85 && !v.cyber_draw'} for n in bones if 'hud' in n)
    save(RP / f'attachables/{item}.json', {'format_version': '1.10.0', 'minecraft:attachable': {'description': attach}})
    anims = {}

    def add(name, clip, cond=None):
        full = 'animation.tg3d.' + key + '.' + name
        assert set(clip['bones']) <= set(bones) | {'wrapper'}
        clip['bones'] = {prefix+n: v for n, v in clip['bones'].items()}
        for s in clip.get('sound_effects', {}).values():
            alias = 'cyber_' + s['effect'].split(':')[1].replace('/', '_')
            SOUNDS[alias] = 'test_gun.' + alias
            s['effect'] = alias
        anims[full] = clip
        if cond:
            alias = key + '_' + name
            ALIASES[alias] = full
            ANIMATE.append({alias: fp + ' && (' + cond + ')' if cond != '1' else fp})

    add('tp', {'loop': True,
         'bones': {'wrapper': {'position': [0, 24, 2], 'rotation': [85, 0, 0],
         'scale': scale if scale is not None else {'yinglong':.69,'overwatch':.64,'malorian_3516':.74,'guts':.68}[item]}}})
    if item == 'malorian_3516':
        del anims['animation.tg3d.' + key + '.tp']
    hip = bones['idle_view']['pivot']
    ads = bones['iron_view']['pivot'] if not scope else [0, 14.40791, 18.77778]

    def pose(p):
        return [round(p[0]*.9, 5), round(27.41-p[1]*.9, 5), round(p[2]*.9, 5)]

    position = [a if a == b else f'math.lerp({a},{b},v.trio_ads)' for a, b in zip(pose(hip), pose(ads))]
    add('space', {'loop': True, 'bones': {'wrapper': {'rotation': [0, 180, 0], 'position': position, 'scale': .9}}}, '1')
    idle = clips['static_idle']
    add('hold', deepcopy(idle), '!v.cyber_draw && v.trio_action != 2 && v.trio_action != 5' +
        (' && !(v.trio_action == 1 && v.tg3d_progress >= 0.2)' if scope else ''))
    for n, cond in [('draw', 'v.cyber_draw'), ('shoot', 'v.trio_action == 1'),
                    ('reload_tactical', 'v.trio_action == 2 && !v.cyber_empty'),
                    ('reload_empty', 'v.trio_action == 2 && v.cyber_empty'),
                    ('inspect', 'v.trio_action == 5 && !v.cyber_empty'),
                    ('inspect_empty', 'v.trio_action == 5 && v.cyber_empty'),
                    ('bolt', 'v.trio_action == 1 && v.tg3d_progress >= 0.2')]:
        if n not in clips:
            continue
        clip = clips[n]
        length = clip['animation_length']
        clock = f'v.tg3d_progress * {length}'
        if n == 'draw':
            clock = 'q.life_time - v.tg3d_trio_equipped_at'
        elif n == 'shoot':
            clock = 'v.tg3d_elapsed' if scope else f'math.min(v.tg3d_elapsed, {length})'
        elif n == 'bolt':
            clock = f'(v.tg3d_progress - 0.2) * {length} / 0.8'
        if n != 'shoot':
            for bone, channels in idle['bones'].items():
                clip['bones'][bone] = {**channels, **clip['bones'].get(bone, {})}
        clip.update(loop='hold_on_last_frame', anim_time_update=clock)
        add(n, clip, cond)
    if 'run' in clips:
        add('run', clips['run'], 'v.cyber_run && v.cyber_stride_age >= 0.4167')
        for phase, duration, active in [('run_start', .4167, 'v.cyber_run'), ('run_end', .6667, '!v.cyber_run')]:
            clip = clips[phase]
            clip.update(loop='hold_on_last_frame', anim_time_update='v.cyber_stride_age')
            add(phase, clip, f'{active} && !v.cyber_draw && v.trio_action == 0 && !v.tg3d_ads_requested && v.cyber_stride_age < {duration}')
    else:
        stride = read(RP / 'animations/tg3d_stride.animation.json')['animations']['animation.tg3d.stride.scroll']
        stride['bones'] = {'root': stride['bones']['pa_root']}
        add('run', stride, '1')
        ANIMATE[-1][key+'_run'] = fp + ' && !v.cyber_draw ? v.trio_run : 0'
    save(RP / f'animations/{key}.animation.json', {'format_version': '1.8.0', 'animations': anims})


def third_person_pose():
    # Player controllers already apply standard pistol/rifle and observer motion.
    # Only the attachable owns the hand-slot correction.
    assert 'animation.tg3d.silver_slot' in read(RP / 'animations/tg3d_cyber_grip.animation.json')['animations']


def patch_player(path):
    obj = read(path)
    d = obj['minecraft:client_entity']['description']
    for field, entries in [('geometry', GEOMETRY), ('textures', TEXTURES),
                           ('animations', ALIASES), ('sound_effects', SOUNDS)]:
        d[field].update(entries)
    d['materials']['cyber_lit'] = 'entity_emissive_alpha'
    scripts = d['scripts']
    initial = 'v.cyber_draw = 0; v.cyber_run = 0; v.cyber_stride_at = -2;'
    if initial not in scripts['initialize']:
        scripts['initialize'].append(initial)
    pre = scripts['pre_animation']
    if not any(x.startswith('v.cyber_held =') for x in pre):
        i = next(i for i, x in enumerate(pre) if x.startswith('variable.tg3d_trio_held ='))
        expr = '0'
        for idx, (_, item) in enumerate(ITEMS, 40):
            expr = f"(q.is_item_name_any('slot.weapon.mainhand',0,'test_gun:{item}') ? {idx} : {expr})"
        pre[i] = pre[i].replace('? 39 : 0', '? 39 : v.cyber_held')
        pre.insert(i, f'v.cyber_held = v.tg3d_has_entity ? {expr} : 0;')
        i = next(i for i, x in enumerate(pre) if x.startswith('v.scroll_draw =')) + 1
        pre[i:i] = [
            "v.cyber_empty = v.cyber_held && q.has_property('test_gun:scroll_empty') ? q.property('test_gun:scroll_empty') : 0;",
            "v.cyber_draw = v.trio_camera && v.cyber_held && (v.tg3d_trio_prev != v.cyber_held || v.cyber_draw) && !q.is_sprinting && v.trio_action == 0 && !v.tg3d_ads_requested && q.life_time - v.tg3d_trio_equipped_at < (v.cyber_held == 40 ? 1.25 : (v.cyber_held == 41 ? 1.1667 : 1));",
            "v.cyber_prev_run = v.cyber_run;",
            "v.cyber_run = v.trio_camera && v.cyber_held == 40 && v.trio_action == 0 && q.is_sprinting && !v.tg3d_ads_requested;",
            "v.cyber_stride_at = v.cyber_prev_run != v.cyber_run ? q.life_time : v.cyber_stride_at;",
            "v.cyber_stride_age = q.life_time - v.cyber_stride_at;",
        ]
        i = next(i for i, x in enumerate(pre) if x.startswith('v.ob_kind = v.ob_active') and '> 32' in x)
        pre.insert(i+1, "v.ob_kind = v.ob_active && v.tg3d_kind && v.tg3d_gun > 39 && v.tg3d_gun <= 42 ? ((v.tg3d_gun == 40 ? q.is_item_name_any('slot.weapon.mainhand',0,'test_gun:malorian_3516') : (v.tg3d_gun == 41 ? q.is_item_name_any('slot.weapon.mainhand',0,'test_gun:yinglong') : q.is_item_name_any('slot.weapon.mainhand',0,'test_gun:overwatch'))) ? v.tg3d_kind : 0) : v.ob_kind;")
        for i, line in enumerate(pre):
            if line.startswith('v.ob_long ='):
                pre[i] = line.replace("'test_gun:svd'", "'test_gun:overwatch','test_gun:svd'")
    for i, line in enumerate(pre):
        if line.startswith('variable.is_holding_pistol =') and 'malorian_3516' not in line:
            pre[i] = line.replace("'test_gun:glock'", "'test_gun:malorian_3516', 'test_gun:glock'")
        if line.startswith('variable.is_holding_rifle =') and 'yinglong' not in line:
            pre[i] = line.replace("'test_gun:ak47'", "'test_gun:yinglong', 'test_gun:overwatch', 'test_gun:ak47'")
    for entry in d['render_controllers']:
        k = 'controller.render.tg3d.player_hands'
        if isinstance(entry, dict) and k in entry and '!v.cyber_held' not in entry[k]:
            entry[k] += ' && !v.cyber_held'
        k = 'controller.render.tg3d.trio.hands'
        if isinstance(entry, dict) and k in entry and '!v.cyber_held' not in entry[k]:
            entry[k] += ' && !v.cyber_held'
    for owner, prop, values in [(d, 'render_controllers', RENDER), (scripts, 'animate', ANIMATE)]:
        keys = {next(iter(x)) for x in values}
        owner[prop] = [x for x in owner[prop] if not isinstance(x, dict) or not keys.intersection(x)] + values
    assert '? 39 : v.cyber_held' in str(pre)
    save(path, obj)


if __name__ == '__main__':
    with ZipFile(SOURCE) as archive:
        for number, pair in enumerate(ITEMS, 40):
            export_item(archive, *pair, number)
    save(RP / 'render_controllers/tg3d_cyber.render_controllers.json',
         {'format_version': '1.8.0', 'render_controllers': RC})
    third_person_pose()
    for player in PLAYERS:
        patch_player(player)
    # Attachments are recreated above; restore the shared light layers last.
    subprocess.run(['node', str(BASE / 'tools/build_night_materials.mjs')], check=True)
