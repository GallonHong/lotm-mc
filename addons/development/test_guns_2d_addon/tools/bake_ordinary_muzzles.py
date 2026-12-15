"""Bake first-person muzzle positions from the shipped RP. Run with --write after a pose change."""
import argparse
import ast
import json
import math
import operator
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RP = ROOT / "test_guns_rp"
OUTPUT = ROOT / "test_guns_bp/scripts/data/ordinaryMuzzlePoses.js"
ZERO = [0, 0, 0]
LEGENDARY = {"ak47_commander", "kc17_creation", "dualblade_saint"}
OPERATORS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv}


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def number(value, variables):
    if not isinstance(value, str):
        return value
    for name, val in variables.items():
        value = value.replace("variable." + name, str(val))

    def calculate(node):
        if isinstance(node, ast.Constant) and type(node.value) in (float, int):
            return node.value
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
            return -calculate(node.operand)
        if isinstance(node, ast.BinOp) and type(node.op) in OPERATORS:
            return OPERATORS[type(node.op)](calculate(node.left), calculate(node.right))
        if isinstance(node, ast.Compare) and len(node.ops) == 1 and isinstance(node.ops[0], ast.Eq):
            return int(calculate(node.left) == calculate(node.comparators[0]))
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id == "lerp":
            a, b, f = map(calculate, node.args)
            return a + (b - a) * f
        raise ValueError(f"Unsupported muzzle expression {value!r}")
    return calculate(ast.parse(value.replace("math.lerp", "lerp"), mode="eval").body)


def rotate(point, angles):
    x, y, z = point
    # Bedrock geometry space; roll after yaw after pitch.
    for axis, angle in enumerate((-angles[0], angles[1], -angles[2])):
        c, s = math.cos(math.radians(angle)), math.sin(math.radians(angle))
        if axis == 0:
            y, z = c*y-s*z, s*y+c*z
        elif axis == 1:
            x, z = c*x+s*z, -s*x+c*z
        else:
            x, y = c*x-s*y, s*x+c*y
    return [x, y, z]


def vec(channel, default, variables):
    values = channel if channel is not None else default
    if not isinstance(values, list):
        values = [values] * 3
    return [number(v, variables) for v in values]


def transform(point, bone, hip, aim, phase, variables):
    def blend(key, default):
        a = vec(hip.get(key), default, variables)
        b = vec(aim.get(key), default, variables)
        return [lo + (hi-lo)*phase for lo, hi in zip(a, b)]
    pivot = bone.get("pivot", ZERO)
    scale = blend("scale", [1,1,1])
    offset = blend("position", ZERO)
    angles = [x+y for x,y in zip(bone.get("rotation",ZERO),blend("rotation",ZERO))]
    local = [(x-p)*s for x,p,s in zip(point,pivot,scale)]
    return [x+p+o for x,p,o in zip(rotate(local,angles),pivot,offset)]


def muzzle_chain(geometry):
    bones = {b["name"]: b for b in geometry["bones"]}
    owner, point = next((b,p) for b in bones.values() for k,p in b.get("locators",{}).items()
                        if "muzzle" in k.lower() and not k.endswith("2"))
    if isinstance(point, dict):
        point = point["offset"]
    chain = []
    while owner:
        chain.append(owner)
        owner = bones.get(owner.get("parent"))
    return chain, point


def bake_native(chain, point, hip, aim, phase):
    variables = {"tg3d_prism_ads": phase}
    for bone in chain:
        key = bone["name"]
        point = transform(point, bone, hip.get(key,{}), aim.get(key,{}), phase, variables)
    return [point[0],point[1]-27.41,point[2]]


def param(attach, player, axis, gun):
    name = "variable.tg3d_view_aim_" + axis + " = "
    local = next((s[len(name):].strip(";") for s in attach["scripts"]["pre_animation"] if s.startswith(name)), "0")
    if "owning_entity" not in local:
        return float(local)
    rule = next((s for s in player["scripts"]["pre_animation"] if s.startswith(name)), "")
    for options, val in re.findall(r"is_item_name_any\(([^)]*)\)\s*\?\s*(-?[\d.]+)",rule):
        if f"'test_gun:{gun}'" in options:
            return float(val)
    return 0


def bake_attach(chain, point, pose, hold, phase, variables):
    variables = {**variables, "tg3d_aim": phase}
    for b in chain:
        if b.get("binding"):
            break
        k=b["name"]
        offset = vec(hold.get(k,{}).get("position"),ZERO,variables)
        channels = dict(pose.get(k,{}))
        local = vec(channels.get("position"),ZERO,variables)
        channels["position"] = [x+y for x,y in zip(offset,local)]
        point = transform(point,b,channels,channels,0,variables)
    # Hand-bound first-person rigs share a neutral slot. Zero of the sight is
    # 5.55 units to the side; the per-model ADS pose and locator supply the rest.
    lift,reach=0,0
    if variables.get("dbss_camera"):
        lift,reach=2.25*(1-phase),4*(1-phase)
    return [5.55-point[0],point[1]+20.393715+lift-27.41,6.886207+reach-point[2]]


def generate():
    player = read(RP/"entity/player.entity.json")["minecraft:client_entity"]["description"]
    clips = {k:v.get("bones",{}) for p in (RP/"animations").glob("tg3d*.json") for k,v in read(p)["animations"].items()}
    samples = [0, .5, 1]
    result = {}
    for entry in player["scripts"]["animate"]:
        if not isinstance(entry,dict):
            continue
        alias, rule = next(iter(entry.items()))
        m = re.fullmatch(r"tg3d_native_(.+)_hip", alias)
        if not m or "fire_" in alias:
            continue
        name = m[1]
        geo = read(next(RP.glob(f"models/**/{name}.weapon.geo.json")))["minecraft:geometry"][0]
        chain, point = muzzle_chain(geo)
        hip = clips[player["animations"][alias]]
        aim_alias = alias[:-3] + "aim"
        # Prism embeds its ADS lerp in the base clip and does not animate its aim alias.
        active_aim = any(isinstance(e,dict) and aim_alias in e for e in player["scripts"]["animate"])
        aim = clips[player["animations"][aim_alias]] if active_aim else hip
        positions = [bake_native(chain,point,hip,aim,f) for f in samples]
        for gun in re.findall(r"'test_gun:(\w+)'",rule):
            result[gun] = positions

    native_rule = next(s for s in player["scripts"]["pre_animation"] if s.startswith("variable.tg3d_native_fp ="))
    # All models in the first-person list keep their camera pose with either offhand state.
    force_native = set(re.findall(r"'test_gun:(\w+)'", native_rule))
    occupied = {}
    geo_by_id = {}
    for p in (RP/"models/entity").rglob("*.geo.json"):
        if "tg3d_trio" in p.parts or ("tg3d_native" in p.parts and ".lod." not in p.name) or "dynamic" in p.parts:
            continue
        for g in read(p).get("minecraft:geometry",[]):
            geo_by_id[g["description"]["identifier"]] = g
    for p in (RP/"attachables").glob("*.json"):
        a = read(p)["minecraft:attachable"]["description"]
        gun = a['identifier'].split(':')[-1]
        if gun in force_native or gun in LEGENDARY or a.get("animations",{}).get("hold_first") != "animation.tg3d.hold_first":
            continue
        reference = a['geometry']['default']
        geo = geo_by_id[reference]
        chain, point = muzzle_chain(geo)
        animations = a["animations"]
        pose = clips[animations.get("view_pose") or animations["aim_first"]]
        variables = {"tg3d_view_aim_"+axis:param(a,player,axis,gun) for axis in "xyz"}
        if gun=="dbss":variables["dbss_camera"]=True
        bucket = occupied if gun in result else result
        bucket[gun] = [bake_attach(chain,point,pose,clips[animations["hold_first"]],f,variables) for f in samples]
    # Camera geometry is authored in sixteenths and inherits the player render scale.
    lines = ["// Generated by tools/bake_ordinary_muzzles.py. Hip, half ADS, full ADS; camera right/up/forward in blocks."]
    for name, table in [("ORDINARY_MUZZLE_POSES", result), ("OCCUPIED_OFFHAND_POSES", occupied)]:
        lines.append(f"export const {name} = {{")
        for gun, poses in sorted(table.items()):
            values = [[round(v*.9375/16, 5)+0 for v in xyz] for xyz in poses]
            lines.append(f' "{gun}": {json.dumps(values)},')
        lines.append("};")
    return "\n".join(lines + [""])



if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write",action="store_true")
    args = parser.parse_args()
    data=generate()
    if args.write:
        OUTPUT.write_text(data,encoding="utf-8")
    elif not OUTPUT.exists() or OUTPUT.read_text(encoding="utf-8") != data:
        raise SystemExit("Muzzle poses differ from the packed model/animation sources")
