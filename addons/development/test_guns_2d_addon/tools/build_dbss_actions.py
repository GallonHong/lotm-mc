"""Rebuild the DBSS action and audio bindings using the installed TaCZ jar.

Run with python tools/build_dbss_actions.py <tacz.jar>. This leaves Java
assets and all other game items unmodified.
"""
from pathlib import Path
import json
import sys
import zipfile

RP = Path(__file__).resolve().parents[1] / "test_guns_rp"
PREFIX = "assets/tacz/custom/tacz_default_gun/tacz/"
SOUND_FILE = "sounds/sound_definitions.json"
ATTACH = "attachables/dbss.json"


def read(name):
    return json.loads((RP / name).read_bytes())


def write(name, value):
    p = RP / name
    text = json.dumps(value, ensure_ascii=False, indent=2) + "\n"
    p.write_bytes(text.encode("utf8"))


def import_assets(jar):
    definitions = read(SOUND_FILE)
    with zipfile.ZipFile(jar) as z:
        source = json.loads(z.read(PREFIX + "animations/db_long.animation.json"))["animations"]
        # The manufacturer's long rig shares its handling sounds with the short rig.
        mapping = json.loads(z.read(PREFIX + "guns/display/db_long_display.json"))["sounds"]
        for action in ["inspect", "inspect_empty", "reload_tactical", "reload_empty", "shoot"]:
            clip = "dbss_" + ("long_shoot" if action == "shoot" else action)
            path = "sounds/guns/" + clip
            raw = z.read(PREFIX + "sounds/" + mapping[action].split(":")[1] + ".ogg")
            assert raw.startswith(b"OggS")
            if not (RP / (path + ".ogg")).exists():
                (RP / (path + ".ogg")).write_bytes(raw)
            definitions["sound_definitions"].setdefault("test_gun." + clip, dict(category="player", sounds=[path]))
    if definitions != read(SOUND_FILE):
        write(SOUND_FILE, definitions)
    return source


def bind_actions(source, desc):
    anim = desc["animations"]
    script = desc["scripts"]
    gates = script["animate"]
    gates[:] = [g for g in gates if not (g if isinstance(g, str) else next(iter(g))).startswith(("dbss_", "lotus_cycle", "view_reload"))]
    for name in [k for k in anim if k.startswith(("dbss_", "view_reload", "lotus_cycle"))]:
        anim.pop(name, None)
    clips = {}

    def bind(name, clip, gate=None):
        alias = "dbss_" + name
        key = "animation.tg3d.dbss." + name
        anim[alias] = key
        clips[key] = clip
        gates.append({alias: gate} if gate else alias)

    def motion(rows):
        """Normalized packet time keeps the support hand in step across reload buffs."""
        return {str(t): xyz for t, xyz in rows}

    def pose(rows):
        return {channel: motion((row[0],row[index]) for row in rows)
                for index, channel in [(1, 'position'), (2, 'rotation')]}

    def path(name, bones, gate):
        bind(name, dict(loop="hold_on_last_frame", animation_length=1.0,
                        anim_time_update="v.tg3d_progress", bones=bones), gate)

    # The unmodified Java inspection turns through 106 degrees and puts the
    # stock through the Bedrock eye. These tracks stay forward of the camera.
    zero = [0,0,0]
    draw = [(0,[-2,-4.25,0],[17,-8,17]), (.29,[-1.05,-1.7,-.55],[7,-4,7]),
            (.54,[.2,.2,-.6],[-1.5,1,-2]), (.78,[0,-.08,-.25],[.5,0,.7]), (1,zero,zero)]
    path("draw", {"action_root":pose(draw)}, "c.is_first_person && v.dbss_drawing")

    reload_pose = [
        (0,zero,zero), (.09,[.36,.23,-.68],[-2,-2,3]),
        (.20,[1.1,1,-1.6],[-7,-8,14]), (.42,[1.3,1.3,-2.1],[-9,-10,18]),
        (.67,[1.15,.8,-1.85],[-5,-7,12]), (.84,[.2,-.2,-.6],[2,-1,2]),
        (.93,[.02,.06,-.18],[-.5,0,-.4]), (1,zero,zero)]
    # The left glove inherits the fore-end hinge. Break contact, cup the
    # offering briefly and catch the fore-end again before the latch closes.
    reach = [(0,zero,zero),(.125,zero,zero),(.23,[.8,-.7,.5],[3,-2,-4]),
             (.35,[1.8,-1.2,1.3],[8,-5,-11]),(.51,[2.3,-1.06,2.3],[12,-6,-14]),
             (.62,[1.16,-.77,1.3],[6,-3,-7]),(.708,zero,zero),(1,zero,zero)]
    path("receive",{"pact_hand_left":pose(reach)},"c.is_first_person && v.dbss_prey")
    # The personal rite holds the palm at the crest through both heartbeats.
    touch = [(0,zero,zero),(.16,zero,zero),(.29,[.75,-.6,.85],[4,-1,-3]),
             (.4,[1.2,-.45,2.2],[6,-2,-5]),(.49,[1.1,-.25,2.3],[6,-2,-4]),
             (.58,[1.2,-.45,2.2],[6,-2,-5]),(.66,[1.1,-.25,2.3],[6,-2,-4]),
             (.76,zero,zero),(1,zero,zero)]
    path("pledge",{"pact_hand_left":pose(touch)},"c.is_first_person && v.dbss_self")
    opening = [(0,zero), (.14,zero), (.24,[12,0,0]), (.34,[16,0,0]),
               (.68,[16,0,0]), (.765,[0,0,0]), (.82,[1,0,0]), (.9,zero),(1,zero)]
    common = {
        "action_root":pose(reload_pose),
        "front_part":{"rotation": motion(opening)},
        "lever":{"rotation":motion([(0,zero),(.15,[0,-17,0]),(.32,zero),(.67,zero),(.78,[0,7,0]),(.9,zero),(1,zero)])},
        "ejector":{"position":motion([(0,zero),(.23,zero),(.34,[0,0,.65]),(.6,[0,0,.65]),(.7,zero),(1,zero)])}
    }
    path("offer",common,"c.is_first_person && v.dbss_prey")
    vow_pose=[(0,zero,zero),(.14,[.2,.1,-.7],[-2,-1,1]),
              (.31,[1.15,.62,-1.75],[-3,-9,-5]),(.48,[1.26,.88,-2],[-4,-9,-7]),
              (.52,[1.18,.78,-2],[-3,-9,-6]),(.66,[1.26,.88,-2],[-4,-9,-7]),
              (.78,[.48,.16,-1],[1,-3,1]),(.89,[.08,-.13,-.36],[1,0,1]),(1,zero,zero)]
    path("offer_self",dict(common,action_root=pose(vow_pose)),"c.is_first_person && v.dbss_self")
    # The stolen offering swoops in from ahead, the player's own blood
    # rises from the wrist. Emit the second point only for an empty pair.
    for source_name, timing in (("gold",(.06,.19,.35,.53)), ("red",(.12,.27,.47,.59))):
        for tag, sign in (("left",-1),("right",1)):
            a,b,c,d = (round(t + (.075 if sign>0 else 0),4) for t in timing)
            if source_name=="gold":
                offsets = [[sign*5,4,-8],[sign*4.5,2.9,-5],[sign*1.85,1.3,-1.5],zero]
            else:
                offsets = [[sign*1.4,-4.7,1.1],[sign*2.25,-3.2,.8],[sign*1.6,-.75,.5],zero]
            size = lambda s:[s]*3
            orb = dict(position=motion(zip((a,b,c,d),offsets)),
                       scale=motion([(0,zero),(a,zero),(b,size(1.25)),(c,size(.8)),(d,size(.55)),(round(d+.045,4),zero),(1,zero)]))
            gate = "v.dbss_prey" if source_name=="gold" else "v.dbss_self"
            if sign>0: gate = "v.dbss_right_gold" if source_name=="gold" else "v.dbss_right_red"
            path(source_name+"_"+tag,{"orb_"+source_name+"_"+tag:orb},"c.is_first_person && "+gate)

    look = [(0,zero,zero), (.06,[.5,.4,-1.05],[-3,-6,5]),
            (.15,[1.7,1.5,-2.6],[-8,-19,18]), (.36,[2.3,1.1,-3.1],[-5,-24,22]),
            (.49,[1.84,1.46,-3.1],[-6,-15,-6]), (.57,[1.6,1.6,-2.7],[-7,-11,-12]),
            (.77,[1.85,1.1,-2.55],[-4,-16,11]), (.84,[1.34,.69,-1.8],[-2,-10,7]),
            (.94,[0,-.11,-.6],[1,0,-1]), (1,zero,zero)]
    # During the display, keep the right hand attached and let the support
    # hand slide along the fore-end without crossing in front of the sight.
    rest = [(0,zero,zero),(.12,zero,zero),(.25,[.28,-.17,.6],[3,-2,-4]),
            (.42,[.3,-.18,1.14],[4,-1,-5]),(.55,[.1,-.12,.45],[2,-1,-2]),
            (.72,[0,0,-.25],[-1,0,1]),(.85,zero,zero),(1,zero,zero)]
    path("inspect",{"action_root":pose(look),"pact_hand_left":pose(rest)},"c.is_first_person && v.dbss_inspecting")
    # A light knock in the ordinary inspection, two pulses in the exalted one.
    path("salute",{"lever":{"rotation":motion([(0,zero),(.28,zero),(.33,[0,-13,0]),
        (.38,zero),(.61,zero),(.65,[0,-7,0]),(.69,zero),(1,zero)])}},
        "v.dbss_inspecting && !v.dbss_debt")
    path("ascend",{"vow_crown":{"position":motion([(0,zero),(.19,zero),(.27,[0,.52,0]),
        (.43,[0,.15,0]),(.62,[0,.71,0]),(.79,zero),(1,zero)])}},
        "v.dbss_full_inspect")
    path("collector",{
        "debt_eye":{"scale":motion([(0,zero),(.24,zero),(.31,[1,.1,1]),(.35,[1,1,1]),
                    (.54,[1.1,1.15,1]),(.585,[1,.07,1]),(.62,[1,1,1]),(.74,[1,.8,1]),(.8,zero),(1,zero)])},
        "vow_crown":{"rotation":motion([(0,zero),(.22,zero),(.34,[0,0,180]),(.71,[0,0,180]),(.83,zero),(1,zero)])}
    },"v.dbss_debt")

    src = source["shoot"]
    kick = src["bones"]["root"]
    for channel, keys in kick.items():
        weight = 0.34 if channel == "rotation" else 0.24
        for t, vec in keys.items():
            keys[t] = [round(x * weight, 5) for x in vec]
    length = src["animation_length"]
    bind("shoot", dict(loop="hold_on_last_frame", animation_length=length,
                       anim_time_update=f"v.tg3d_progress * {length}", bones={"action_root":kick}),
         "c.is_first_person && v.tg3d_valid && v.tg3d_owner_kind == 1 ? (1 - 0.65 * v.tg3d_aim) : 0")

    bind("pendant", dict(loop=True, bones={"pact_charm": dict(rotation=[
        "math.sin(v.tg3d_owner_age * 220) * (2 + 7 * v.tg3d_pose_run) + 10 * v.tg3d_kick - 6 * v.tg3d_reload_shape",
        0, "math.sin(v.tg3d_owner_age * 155) * (1.25 + 2.75 * v.tg3d_pose_run) - 4 * v.tg3d_kick"
    ])}))
    # The crown remains in the owner's view. The side medallions float clear
    # of the housing before their solar rings unfold.
    moving = {
        "vow_crown": dict(position=[0,"v.dbss_lift * (1 - .85 * v.tg3d_aim)",0],
                          rotation=["-13 * v.tg3d_kick",0,0]),
        "vow_light": dict(scale=["v.dbss_star",1,"v.dbss_star"])
    }
    for tag,sign in (("left",-1),("right",1)):
        moving["vow_"+tag] = dict(position=[f"{sign} * v.dbss_lift",0,0],
            rotation=[f"{sign} * (12 * v.tg3d_kick + v.dbss_turn)",0,0])
        moving["halo_"+tag] = dict(scale=[1,"v.dbss_star","v.dbss_star"],
            rotation=[f"{sign} * math.mod(v.tg3d_owner_age * 65,360) + 60 * v.tg3d_kick",0,0])
        moving["collar_"+tag] = dict(position=[0,0,f"1.4 * v.tg3d_kick + {sign} * 1.05 * v.tg3d_reload_shape"])
    for i in range(3):
        moving["shutter_"+str(i)] = dict(position=[0,
            f".43 * math.clamp(v.dbss_open - {i} * .18,0,1)",0])
    bind("reliquary",dict(loop=True,bones=moving))
    bind("gaze",dict(loop=True,bones={
        'pact_gaze_'+side:dict(scale=['v.dbss_iris','v.dbss_iris * v.dbss_blink','v.dbss_iris'])
        for side in ('left','right')
    }))
    desc["particle_effects"]["muzzle_flash"]="test_gun:dbss_corona"
    write("animations/dbss_actions.animation.json", dict(format_version="1.8.0", animations=clips))

    pre = script["pre_animation"]
    pre[:] = [line for line in pre if not line.startswith("v.dbss_")]
    aim_values = dict(x=5.0, y=1.50, z=-1.20)
    for i, line in enumerate(pre):
        if line.startswith("variable.tg3d_view_aim_"):
            axis = line.split(" =")[0][-1]
            pre[i] = f"variable.tg3d_view_aim_{axis} = {aim_values[axis]};"
        if line.startswith("variable.tg3d_duration ="):
            pre[i] = ("variable.tg3d_duration = math.mod(math.floor(v.tg3d_packet / 512), 256) * "
                      "(math.mod(math.floor(v.tg3d_packet / 64), 8) == 5 ? 0.1 : 0.05);")
        if line.startswith("v.tg3d_ads_linear ="):
            pre[i] = ("v.tg3d_ads_linear = math.clamp((v.tg3d_ads_linear ?? 0) + "
                      "((!v.dbss_busy && v.tg3d_sneaking) ? v.tg3d_ads_step : -v.tg3d_ads_step), 0, 1);")
        if line.startswith("variable.tg3d_pose_run ="):
            pre[i] = ("variable.tg3d_pose_run = v.dbss_busy ? 0 : v.tg3d_pose_run + "
                      "((!v.tg3d_sneaking && v.tg3d_sprinting && !v.tg3d_using ? 1 : 0) - "
                      "v.tg3d_pose_run) * math.clamp(q.delta_time * 12, 0, 1);")
    index = next(i for i, line in enumerate(pre) if line.startswith("variable.tg3d_reloading ="))
    pre[index+1:index+1] = [
        "v.dbss_first = c.is_first_person;",
        "v.dbss_inspecting = v.tg3d_valid && v.tg3d_owner_kind == 5;",
        "v.dbss_demon = (c.owning_entity -> q.has_property('test_gun:dbss_demon')) ? (c.owning_entity -> q.property('test_gun:dbss_demon')) : 0;",
        "v.dbss_rite = (c.owning_entity -> q.has_property('test_gun:dbss_rite')) ? (c.owning_entity -> q.property('test_gun:dbss_rite')) : 0;",
        "v.dbss_drawing = v.tg3d_valid && v.tg3d_owner_kind == 7;",
        "v.dbss_busy = v.tg3d_reloading || v.dbss_inspecting || v.dbss_drawing || (v.tg3d_valid && v.tg3d_owner_kind == 6);",
        "v.dbss_debt = v.dbss_inspecting && v.dbss_rite == 2;",
        "v.dbss_full_inspect = v.dbss_inspecting && !v.dbss_debt && v.tg3d_duration > 7.5;",
        "v.dbss_prey = v.tg3d_reloading && (v.dbss_rite == 1 || v.dbss_rite == 3);",
        "v.dbss_self = v.tg3d_reloading && !v.dbss_prey;",
        "v.dbss_empty = (c.owning_entity -> q.has_property('test_gun:scroll_empty')) ? (c.owning_entity -> q.property('test_gun:scroll_empty')) : 0;",
        "v.dbss_right_red = v.dbss_empty && (v.dbss_self || (v.tg3d_reloading && v.dbss_rite == 3));",
        "v.dbss_right_gold = v.dbss_empty && v.dbss_prey && v.dbss_rite == 1;",
        "v.dbss_level = (c.owning_entity -> q.has_property('test_gun:blood_pact')) ? (c.owning_entity -> q.property('test_gun:blood_pact')) : 0;",
        "v.dbss_awake = v.dbss_level >= 12 && !v.dbss_debt && ((c.owning_entity -> q.has_property('test_gun:dbss_awakened')) ? (c.owning_entity -> q.property('test_gun:dbss_awakened')) : 0);",
        "v.dbss_residue = v.dbss_awake ? 1 : v.dbss_debt ? 0 : math.max(0,(v.dbss_residue ?? 0) - q.delta_time * 3);",
        "v.dbss_iris = v.dbss_full_inspect ? math.clamp((v.tg3d_progress - .154)*24,0,1) * math.clamp(math.min((v.tg3d_progress - .184)*7,(1-v.tg3d_progress)*9) + 1,1,1.8) : v.dbss_residue;",
        "v.dbss_blink = v.dbss_full_inspect ? math.clamp(math.abs(v.tg3d_progress - .552)*31,0,1) : math.clamp(math.abs(math.mod(v.tg3d_owner_age,4.8) - 4.61)*12,.04,1);",
        "v.dbss_fade = v.tg3d_reloading ? math.clamp(math.sin(v.tg3d_progress * 180) * 2.5, 0, 1) : 0;",
    ]
    pre.extend([
        "v.dbss_beat = math.pow(.5 + .5 * math.sin(v.tg3d_owner_age * 285), 4) * v.dbss_level / 12;",
        "v.dbss_ritual = v.dbss_inspecting ? math.sin(v.tg3d_progress * 180) : v.tg3d_reload_shape;",
        "v.dbss_turn = v.dbss_full_inspect ? 180 * math.clamp((v.tg3d_progress - .58) * 28,0,1) : v.dbss_demon ? 180 + 6 * math.sin(v.tg3d_owner_age * 210) : v.dbss_debt ? 180 * math.clamp(math.min((v.tg3d_progress - .19) / .14, (.83 - v.tg3d_progress) / .13), 0, 1) : 180 * (v.dbss_residue ?? 0) + (v.dbss_self ? 180 : 360) * v.tg3d_reload_shape;",
        "v.dbss_ritual = v.dbss_ritual * (v.dbss_full_inspect ? 1.35 + .55 * math.sin(v.tg3d_progress * 900) : 1);",
        "v.dbss_lift = .12 * v.dbss_demon + .36 * v.tg3d_kick + .28 * v.dbss_ritual + .11 * v.dbss_beat;",
        "v.dbss_star = math.min(1.4, .001 + .43 * v.dbss_level / 12 + .57 * v.dbss_beat + 1.24 * v.tg3d_kick + v.dbss_ritual);",
        "v.dbss_open = 1.45 * v.tg3d_kick + v.dbss_ritual + .4 * v.dbss_beat;"
    ])


def bind_render(desc):
    desc["textures"]["default"]="textures/entity/showcase/dbss_relic"
    desc["materials"].update(pact_lit="entity_emissive_alpha", pact_ghost="entity_alphablend", pact_jewel="entity_emissive")
    regular = "controller.render.tg3d.dbss"
    shadow = regular + "_shadow"
    # Never draw a floating item on a concealed opponent. The owner alone
    # retains a translucent silhouette while reloading.
    desc["render_controllers"] = [
        {regular: "!v.tg3d_reloading && !(v.tg3d_valid && v.tg3d_owner_kind == 6 && !c.is_first_person)"},
        {shadow: "c.is_first_person && v.tg3d_reloading"}
    ]
    base = dict(geometry="geometry.default", textures=["texture.default"],
                part_visibility=[
                                 {"wood_stock":"!v.dbss_first"},
                                 {"stock_pad":"!v.dbss_first"},
                                 {"pact_stock":"!v.dbss_first"},
                                 {"pact_grip":"!v.dbss_first"},
                                 {"debt_eye":"v.dbss_debt || v.dbss_demon > 0"},
                                 {"orb_red_left":"v.dbss_self"},
                                 {"orb_red_right":"v.dbss_right_red"},
                                 {"orb_gold_left":"v.dbss_prey"},
                                 {"orb_gold_right":"v.dbss_right_gold"},
                                 {"bullet_1": "!(v.dbss_inspecting && v.dbss_empty)"},
                                 {"bullet_2": "!(v.dbss_inspecting && v.dbss_empty)"},
                                 {"pact_gaze_*": "v.dbss_full_inspect || v.dbss_residue > 0"},
                                 {"pact_ember": "v.dbss_level >= 1"},
                                 {"pact_veins": "v.dbss_level >= 6"},
                                 {"pact_blaze": "v.dbss_level >= 12"}])
    normal = dict(base, materials=[{"*": "variable.is_enchanted ? material.enchanted : material.default"},
                                   {"halo_*": "material.pact_lit"},
                                   {"debt_eye": "material.pact_lit"},
                                   {"vow_light": "material.pact_lit"},
                                   {"pact_ruby*": "material.pact_jewel"},
                                   {"pact_gaze_*":"material.pact_jewel"},
                                   {"orb_*":"material.pact_jewel"},
                                   {"pact_ember": "material.pact_lit"},
                                   {"pact_veins": "material.pact_lit"},
                                   {"pact_blaze": "material.pact_lit"}])
    ghost = dict(base, materials=[{"*": "material.pact_ghost"},
                                  {"pact_ruby*":"material.pact_jewel"},
                                  {"pact_gaze_*":"material.pact_jewel"},
                                  {"orb_*":"material.pact_jewel"},
                                  {"vow_*":"material.pact_lit"},
                                  {"halo_*":"material.pact_lit"}],
                 color=dict(r=1, g="1 - (v.dbss_self ? .56 : .17) * v.dbss_fade",
                            b="1 - .54 * v.dbss_fade", a="1 - 0.59 * v.dbss_fade"))
    write("render_controllers/dbss.render_controllers.json",
          dict(format_version="1.10.0", render_controllers={regular: normal, shadow: ghost}))


if __name__ == "__main__":
    attach = read(ATTACH)
    description = attach["minecraft:attachable"]["description"]
    bind_actions(import_assets(sys.argv[1]), description)
    bind_render(description)
    write(ATTACH, attach)
    from build_dbss_skin import bake
    bake()
