"""Build original DBSS crown, rim and feather sprites and aligned Bedrock billboards."""
from math import sin, cos, tau
from pathlib import Path
import json
from PIL import Image, ImageDraw

rp = Path(__file__).resolve().parents[1] / 'test_guns_rp'
textures = rp / 'textures/particle'
atlas = Image.new('RGBA', (256, 256))
Image.new('RGBA', (4, 4), '#fff9d4').save(textures / 'dbss_mote.png')
ink = '#100a14'
body = ImageDraw.Draw(atlas)
rim = ImageDraw.Draw(atlas)


def polar(a, r, offset=0):
    return round(63.5 + cos(a) * r) + offset, round(63.5 + sin(a) * r)


# Interlaced briars with hooked thorns and four elongated garnet finials.
for strand in range(2):
    def radius(a):
        return 43 + 3.4 * sin(a * 8 + strand * tau / 2) + 1.4 * cos(5 * a)
    for n in range(32):
        a = n * tau / 32
        curve = [a + k * tau / 256 for k in range(10)]
        body.line([polar(t, radius(t)) for t in curve], fill=ink, width=4)
        body.line([polar(t, radius(t) + .5) for t in curve], fill='#521322', width=2)
        if (n + strand) % 3:
            rim.line([polar(t, radius(t) + 1, 128) for t in curve], fill='#aa1025', width=1)
        direction = 1 if strand else -1
        r = radius(a)
        thorn = [(a - .045, r), (a - .03, r + direction * 4),
                 (a + .069, r + direction * (8 + 3 * (n % 2))),
                 (a + .025, r + direction * 4), (a + .09, r)]
        body.polygon([polar(*p) for p in thorn], fill=ink)
        rim.line([polar(*p, 128) for p in thorn[:3]], fill='#931322')
for n in range(8):
    a = n * tau / 8
    for radius, width, color in [(18, .118, ink), (13, .071, '#68101f'), (9, .04, ink)]:
        size = radius * (.68 if n % 2 else 1)
        body.polygon([polar(a,43-size), polar(a-width,43), polar(a,43+size),
                      polar(a+width,43)], fill=color)
    rim.line([polar(a-.07,43,128), polar(a,43+(8 if n%2 else 13),128),
              polar(a+.07,43,128)], fill='#be1020')
    rim.polygon([polar(a,39,128), polar(a-.035,43,128), polar(a,48,128),
                 polar(a+.035,43,128)], fill='#fb4153')

# A torn raven feather, stored below the two circular sprites.
def quill(points, color):
    body.polygon([(x, y+128) for x, y in points], fill=color)


quill([(2,30),(7,23),(4,18),(8,20),(5,13),(9,15),(8,9),(12,11),(11,6),
       (20,1),(19,9),(15,15),(18,13),(14,20),(10,21),(13,22),(7,25)],ink)
quill([(8,21),(6,15),(10,18),(10,13),(14,15),(12,8),(18,3)],'#362337')
body.line([(3,157),(9,149),(14,139),(19,131)], fill='#7f1b31')
body.line([(12,135),(19,130)], fill='#d53039')
atlas.save(textures / 'dbss_thorns.png', optimize=True)

age = '(v.particle_age/v.particle_lifetime)'
ease = f'({age}*(2-{age}))'
for key in ('thorns', 'thorn_glow', 'feathers'):
    feather = key == 'feathers'
    glow = key == 'thorn_glow'
    size = f'(.35+1.28*{ease})'
    position = [f'v.db_dir.{axis}*.28*v.db_span*{ease}' for axis in 'xyz']
    if feather:
        # The short drift stays close to the visible seal even when a wall is near.
        for i in range(3):
            position[i] += f'+(v.particle_random_{i+1}-.5)*math.min(2.8,.65*v.db_span)*{ease}'
        position[1] += f'+.63*{age}-.98*{age}*{age}'
    components = {
        'minecraft:emitter_shape_point': {},
        'minecraft:emitter_rate_instant': {'num_particles': 8 if feather else 1},
        'minecraft:emitter_lifetime_once': {'active_time': .04},
        'minecraft:particle_lifetime_expression': {'max_lifetime': '.63+.37*v.particle_random_4' if feather else .8},
        'minecraft:particle_initial_speed': 0,
        'minecraft:emitter_local_space': {'position': True, 'rotation': True},
        'minecraft:particle_motion_parametric': {'relative_position': position},
        'minecraft:particle_initial_spin': {'rotation': 'math.random(0,360)' if feather else -13,
                                            'rotation_rate': 'math.random(-260,260)' if feather else 33},
        'minecraft:particle_appearance_billboard': {
            'size': ['.045+.045*v.particle_random_4', '.075+.075*v.particle_random_4'] if feather else [size, size],
            'facing_camera_mode': 'rotate_xyz',
            'uv': {'texture_width': 256, 'texture_height': 256,
                   'uv': [0,128] if feather else [128 if glow else 0,0],
                   'uv_size': [22,32] if feather else [128,128]}
        },
        'minecraft:particle_appearance_tinting': {'color': [1,1,1,f'v.db_fade*math.sin(180*{age})']}
    }
    name = 'dbss_' + key
    desc = {'identifier': 'test_gun:' + name, 'basic_render_parameters': {
        'texture': 'textures/particle/dbss_thorns', 'material': 'particles_add' if glow else 'particles_blend'}}
    definition = {'format_version': '1.10.0', 'particle_effect': {'description': desc, 'components': components}}
    (rp/'particles'/(name+'.particle.json')).write_text(json.dumps(definition,indent=2)+'\n',encoding='utf8',newline='\n')
