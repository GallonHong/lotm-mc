# -*- coding: utf-8 -*-
"""LOTM Pathways 静态校验。

检查范围：
  1. 所有 JSON 可解析
  2. BP manifest 依赖的 RP uuid/版本与 RP manifest 一致
  3. 每个物品的 minecraft:icon.texture 能在 item_texture.json 找到，且贴图文件存在
  4. RP ui/_ui_defs.json 与 ui/ 目录实际文件双向一致
  5. BP 脚本里的 HUD 标题标记出现在 ui/server_form.json 中
  6. 所有 .js 通过 ESM 语法检查
  7. build.sh 版本号与 manifest 版本号一致
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

sys.stdout.reconfigure(encoding="utf-8")

ADDON = os.path.dirname(os.path.abspath(__file__))
BP = os.path.join(ADDON, "lotm_pathways_bp")
RP = os.path.join(ADDON, "lotm_pathways_rp")

errors = []
warnings = []


def err(msg):
    errors.append(msg)


def warn(msg):
    warnings.append(msg)


def load(path):
    try:
        with open(path, "r", encoding="utf-8-sig") as f:
            return json.load(f)
    except Exception as e:
        err(f"JSON 解析失败 {os.path.relpath(path, ADDON)}: {e}")
        return None


def walk_json(root):
    for dirpath, _, files in os.walk(root):
        for name in files:
            if name.endswith(".json"):
                yield os.path.join(dirpath, name)


def check_json_parses():
    for path in list(walk_json(BP)) + list(walk_json(RP)):
        load(path)


def check_manifest_dependency():
    bp = load(os.path.join(BP, "manifest.json"))
    rp = load(os.path.join(RP, "manifest.json"))
    if not bp or not rp:
        return
    rp_uuid = rp["header"]["uuid"]
    rp_ver = rp["header"]["version"]
    deps = [d for d in bp.get("dependencies", []) if "uuid" in d]
    if not deps:
        err("BP manifest 没有对 RP 的 uuid 依赖")
        return
    match = [d for d in deps if d["uuid"] == rp_uuid]
    if not match:
        err(f"BP 依赖里找不到 RP uuid {rp_uuid}")
        return
    if match[0].get("version") != rp_ver:
        err(f"BP 依赖 RP 版本 {match[0].get('version')} != RP manifest 版本 {rp_ver}")


def check_item_icons():
    tex_path = os.path.join(RP, "textures", "item_texture.json")
    data = load(tex_path)
    if not data:
        return
    tex_data = data.get("texture_data", {})

    items_dir = os.path.join(BP, "items")
    if not os.path.isdir(items_dir):
        err("缺少 items/ 目录")
        return

    for name in sorted(os.listdir(items_dir)):
        if not name.endswith(".json"):
            continue
        item = load(os.path.join(items_dir, name))
        if not item:
            continue
        desc = item.get("minecraft:item", {}).get("description", {})
        identifier = desc.get("identifier", "?")
        icon = item.get("minecraft:item", {}).get("components", {}).get("minecraft:icon")
        if not icon:
            err(f"{name}: 缺少 minecraft:icon")
            continue
        key = icon.get("texture") if isinstance(icon, dict) else icon
        if key not in tex_data:
            warn(f"{name} ({identifier}) 使用贴图键 '{key}'，item_texture.json 中无此键（可能是原版贴图）")
            continue
        paths = tex_data[key].get("textures")
        if isinstance(paths, str):
            paths = [paths]
        for rel in paths or []:
            disk = os.path.join(RP, rel.replace("/", os.sep) + ".png")
            if not os.path.isfile(disk):
                err(f"{name}: 贴图键 '{key}' 指向的文件不存在 -> {rel}.png")


def check_ui_defs():
    ui_dir = os.path.join(RP, "ui")
    defs_path = os.path.join(ui_dir, "_ui_defs.json")
    if not os.path.isdir(ui_dir):
        return
    if not os.path.isfile(defs_path):
        err("RP ui/ 目录存在但缺少 _ui_defs.json")
        return
    defs = load(defs_path)
    if not defs:
        return
    listed = set(defs.get("ui_defs", []))
    on_disk = {
        "ui/" + n for n in os.listdir(ui_dir)
        if n.endswith(".json") and not n.startswith("_")
    }
    for missing in sorted(listed - on_disk):
        err(f"_ui_defs.json 列出的 {missing} 在磁盘上不存在")
    for unlisted in sorted(on_disk - listed):
        err(f"{unlisted} 未在 _ui_defs.json 中注册（不会被加载）")


def check_hud_wiring():
    """HUD 技能条接线一致性：RP 按钮的槽位动作与 BP 施法模块必须对齐。"""
    hud_ui = os.path.join(RP, "ui", "hud_screen.json")
    hud_js = os.path.join(BP, "scripts", "modules", "lotm_hud.js")
    if not os.path.isfile(hud_ui):
        err("缺少 ui/hud_screen.json（技能条按钮）")
        return
    if not os.path.isfile(hud_js):
        err("缺少 lotm_hud.js（槽位监听施法）")
        return
    with open(hud_ui, "r", encoding="utf-8") as f:
        ui = f.read()
    for token in ("hud_actionbar_text_factory", "lotm_skill_overlay", "button.slot_8", "button.slot_9", "§r§a§a"):
        if token not in ui:
            err(f"ui/hud_screen.json 缺少 '{token}'")
    with open(hud_js, "r", encoding="utf-8") as f:
        js = f.read()
    for token in ("selectedSlot", "castSkill", "isSlotEmpty"):
        if token not in js:
            err(f"lotm_hud.js 缺少 '{token}'")
    # BP 施法入口与标记计算必须存在
    lotm_js = os.path.join(BP, "scripts", "modules", "lotm.js")
    with open(lotm_js, "r", encoding="utf-8") as f:
        lotm_src = f.read()
    for token in ("castHudSkill", "hudMarker"):
        if token not in lotm_src:
            err(f"lotm.js 缺少 '{token}'")


def check_js_syntax():
    if not shutil.which("node"):
        warn("未找到 node，跳过 JS 语法检查")
        return
    tmp = tempfile.mkdtemp(prefix="lotm-js-")
    checked = 0
    for dirpath, _, files in os.walk(BP):
        for name in files:
            if not name.endswith(".js"):
                continue
            src = os.path.join(dirpath, name)
            dst = os.path.join(tmp, f"f{checked}.mjs")
            shutil.copyfile(src, dst)
            res = subprocess.run(["node", "--check", dst], capture_output=True, text=True)
            if res.returncode != 0:
                err(f"JS 语法错误 {os.path.relpath(src, ADDON)}:\n{res.stderr.strip()}")
            checked += 1
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"  JS 语法检查: {checked} 个文件")


def check_version():
    bp = load(os.path.join(BP, "manifest.json"))
    rp = load(os.path.join(RP, "manifest.json"))
    if not bp or not rp:
        return
    bp_ver = bp["header"]["version"]
    rp_ver = rp["header"]["version"]
    if bp_ver != rp_ver:
        err(f"BP 版本 {bp_ver} != RP 版本 {rp_ver}")
    build_sh = os.path.join(ADDON, "build.sh")
    if os.path.isfile(build_sh):
        with open(build_sh, "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith("version="):
                    sh = line.strip().split("=", 1)[1].strip('"')
                    want = ".".join(str(v) for v in bp_ver)
                    if sh != want:
                        err(f"build.sh 版本 {sh} != manifest 版本 {want}")
                    break


def main():
    steps = [
        ("JSON 解析", check_json_parses),
        ("manifest 依赖", check_manifest_dependency),
        ("物品贴图", check_item_icons),
        ("UI 定义清单", check_ui_defs),
        ("HUD 标记", check_hud_wiring),
        ("JS 语法", check_js_syntax),
        ("版本一致", check_version),
    ]
    for title, fn in steps:
        before = len(errors)
        fn()
        status = "OK" if len(errors) == before else "FAIL"
        print(f"[{status}] {title}")

    if warnings:
        print("\n警告:")
        for w in warnings:
            print("  - " + w)
    if errors:
        print("\n错误:")
        for e in errors:
            print("  - " + e)
        print(f"\n共 {len(errors)} 个错误")
        return 1
    print("\n全部通过")
    return 0


if __name__ == "__main__":
    sys.exit(main())
