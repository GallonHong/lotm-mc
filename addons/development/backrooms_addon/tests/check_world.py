"""Check a packaged Backrooms world without modifying any player data.

Usage: python addons/development/backrooms_addon/tests/check_world.py file.mcworld
"""
from pathlib import Path
import json
import re
import sys
from zipfile import ZipFile

HERE = Path(__file__).resolve().parents[1]


def check_block_visuals(z):
    """Bedrock looks for block meshes under models/blocks, even in slim worlds.

    Merely finding a matching identifier somewhere in the ZIP misses the
    regression where all of these meshes were merged directly under models/.
    """
    bp = "behavior_packs/backrooms_bp/"
    rp = "resource_packs/backrooms_rp/"
    geometry_ids = set()
    for key in z.namelist():
        if key.startswith(rp + "models/blocks/") and key.endswith(".json"):
            geometry_ids.update(re.findall(rb'"identifier"\s*:\s*"(geometry\.[^"]+)"', z.read(key)))

    block_textures = json.loads(z.read(rp + "blocks.json"))
    terrain = json.loads(z.read(rp + "textures/terrain_texture.json"))["texture_data"]
    flips = {f["atlas_tile"]: f["flipbook_texture"]
             for f in json.loads(z.read(rp + "textures/flipbook_textures.json"))}
    models, materials = set(), set()
    for file in (HERE / "backrooms_bp/blocks").rglob("*.json"):
        name = bp + file.relative_to(HERE / "backrooms_bp").as_posix()
        # The vendor uses JSON with comments. Collect literal references from
        # all permutations, including custom inventory-only item_visuals.
        raw = re.sub(rb'//[^\n]*|/\*.*?\*/', b'', z.read(name), flags=re.S)
        models.update(re.findall(rb'"(geometry\.[\w.:-]+)"', raw))
        materials.update(re.findall(r'"texture"\s*:\s*"(xp_backrooms:[^"]+)"', raw.decode("utf8")))
        if b'"minecraft:geometry"' not in raw and b'"construction"' in raw:
            identifier = re.search(rb'"identifier"\s*:\s*"([^"]+)"', raw)[1].decode()
            faces = block_textures[identifier]["textures"]
            materials.update([faces] if isinstance(faces, str) else faces.values())
    assert b"geometry.xp_backrooms.full_block" in models
    assert models <= geometry_ids, sorted(models - geometry_ids)
    assert materials <= terrain.keys(), sorted(materials - terrain.keys())
    for material in materials:
        for asset in re.findall(r'"(textures/xp/[^"]+)"', json.dumps(terrain[material])):
            png = rp + asset + ".png"
            assert z.read(png).startswith(b"\x89PNG\r\n\x1a\n"), png
    for pattern in ("arrow", "spotted", "striped"):
        tile = "xp_backrooms:wallpaper_" + pattern
        assert tile in materials and flips[tile] == terrain[tile]["textures"], tile
    print("Backrooms block visuals:", len(models), "geometry references,", len(materials), "atlas tiles")


def check(path):
    with ZipFile(path) as z:
        keys = set(z.namelist())
        assert len(keys) == len(z.infolist()) and z.testzip() is None
        check_block_visuals(z)
        enabled = {}
        for kind in ("behavior", "resource"):
            for item in json.loads(z.read(f"world_{kind}_packs.json")):
                assert item["pack_id"] not in enabled
                enabled[item["pack_id"]] = item["version"]
        for name in ("backrooms_dimension_bp", "backrooms_bp", "backrooms_rp"):
            parent = "behavior_packs" if name.endswith("_bp") else "resource_packs"
            prefix = f"{parent}/{name}/"
            manifest = json.loads(z.read(prefix + "manifest.json"))
            assert enabled[manifest["header"]["uuid"]] == manifest["header"]["version"]
            for dep in manifest.get("dependencies", []):
                if "uuid" in dep:
                    assert dep["version"] == enabled[dep["uuid"]]
            for f in (HERE / name / "scripts").glob("*.js"):
                assert f.read_bytes() == z.read(prefix + "scripts/" + f.name), f
        base = "behavior_packs/backrooms_bp/"
        assert not any(k.startswith((base + "feature_rules/", base + "features/")) for k in keys)
        pieces = list((HERE / "backrooms_bp" / "structures").rglob("*.mcstructure"))
        assert len(pieces) >= 659
        for p in pieces:
            name = base + p.relative_to(HERE / "backrooms_bp").as_posix()
            assert p.read_bytes() == z.read(name), name
        definitions = z.read("resource_packs/backrooms_rp/sounds/sound_definitions.json")
        scripts = {p.stem: p.read_text(encoding="utf8") for p in (HERE/"backrooms_bp"/"scripts").glob("*.js")}
        gameplay = scripts["expeditionRules"] + "\n".join(line for line in (scripts["expeditions"] + scripts["main"].split("const brFalling=")[-1]).splitlines() if "playSound(" in line and "xp_backrooms:" in line)
        for sound in re.findall(r'"(xp_backrooms:[^"]+)"', gameplay):
            assert sound.encode() in definitions, sound
        items = set()
        for k in keys:
            if k.startswith("behavior_packs/") and "/items/" in k and k.endswith(".json"):
                items.update(re.findall(rb'"identifier"\s*:\s*"([^"]+)"', z.read(k)))
        logic = scripts["main"].split("const LOCKER_LOOT = [", 1)[1].split("];", 1)[0]
        loot = set(re.findall(r'id:\s*"([^"]+)"', logic))
        loot.update(("xp_backrooms:spectral_visor","vol_arcade:core_ticket","test_gun:ump45"))
        assert len(loot) >= 10
        for item in loot:
            assert item.startswith("minecraft:") or item.encode() in items, item
        print(path.name, len(keys), "files;", len(pieces), "structures;", len(loot), "loot identifiers verified")


if __name__ == "__main__":
    if not sys.argv[1:]:
        raise SystemExit("Specify one or more .mcworld paths")
    for arg in sys.argv[1:]:
        check(Path(arg))
