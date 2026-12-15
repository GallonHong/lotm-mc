"""Install a fresh copy of a local project world on Windows without touching existing saves."""
import json
import os
import re
from pathlib import Path, PureWindowsPath
import secrets
import shutil
import subprocess
import tempfile
import time
import zipfile

ROOT = Path(__file__).resolve().parents[1]


def version_key(value):
    return tuple(map(int, value.split("."))) if isinstance(value, str) else tuple(value)

PACKS = [ROOT / "dist/明日世界_精简版.mcworld", ROOT / "dist/明日世界_保留材质版.mcworld", ROOT / "明日之后.mcworld"]


def choose(items, label):
    if not items:
        raise RuntimeError("没找到 Windows 基岩版存档目录。请先登录游戏，创建一个世界后再退出游戏。")
    if len(items) == 1:
        return items[0]
    for i, (name, _) in enumerate(items, 1):
        print(f"  {i}  {name}")
    while True:
        n = input(label + "（回车选 1，Q 退出） ").strip() or "1"
        if n.lower() == "q":
            raise SystemExit()
        if n.isdecimal() and 1 <= int(n) <= len(items):
            return items[int(n)-1]


def worlds():
    base = Path(os.environ["APPDATA"]) / "Minecraft Bedrock/Users"
    targets = [(p.parents[2].name, p) for p in base.glob("*/games/com.mojang/minecraftWorlds")
               if p.is_dir() and p.parents[2].name.isdecimal()]
    if not targets:
        old = Path(os.environ["LOCALAPPDATA"]) / "Packages/Microsoft.MinecraftUWP_8wekyb3d8bbwe/LocalState/games/com.mojang/minecraftWorlds"
        if old.is_dir():
            targets.append(("旧版基岩版", old))
    return choose(targets, "选择游戏账号")[1]


def check_closed():
    result = subprocess.run(["tasklist.exe", "/FI", "IMAGENAME eq Minecraft.Windows.exe", "/NH"],
                            capture_output=True, check=True)
    if b"minecraft.windows.exe" in result.stdout.lower():
        raise RuntimeError("请先保存并完全退出 Minecraft，再运行此工具。")


def install(pack, target, guard=check_closed):
    guard()
    start = time.perf_counter()
    with zipfile.ZipFile(pack) as z:
        entries = [f for f in z.infolist() if not f.is_dir()]
        total = sum(f.file_size for f in entries)
        if total + 128 * 1024**2 > shutil.disk_usage(target).free:
            raise RuntimeError("存档盘可用空间不足。")
        required = {"level.dat", "levelname.txt", "db/CURRENT", "world_behavior_packs.json", "world_resource_packs.json"}
        if not required.issubset(z.namelist()):
            raise ValueError("世界包不完整。")
        for kind in ("behavior", "resource"):
            enabled = json.loads(z.read("world_" + kind + "_packs.json"))
            versions = set()
            for f in entries:
                parts = f.filename.split("/")
                if len(parts)==3 and parts[0]==kind+"_packs" and parts[2]=="manifest.json":
                    raw = z.read(f).decode("utf-8-sig")
                    if parts[1] == "inventory_organizer_rp":
                        raw = re.sub(r"^\s*/\*.*?\*/", "", raw, count=1, flags=re.DOTALL)
                        raw = "\n".join(line for line in raw.splitlines() if not line.lstrip().startswith("//"))
                    h = json.loads(raw)["header"]
                    versions.add((h["uuid"], version_key(h["version"])))
            if any((r["pack_id"], version_key(r["version"])) not in versions for r in enabled):
                raise ValueError("世界包内的行为包或资源包版本不匹配。")
        # Stage on the same volume, outside the worlds list. Rename is atomic on Windows.
        with tempfile.TemporaryDirectory(dir=target.parent, prefix=".world-stage-") as work:
            stage = Path(work) / "world"
            made = set()
            for index, f in enumerate(entries, 1):
                path = PureWindowsPath(f.filename)
                if path.anchor or ".." in path.parts or ":" in f.filename or any(
                        p.endswith((" ", ".")) or PureWindowsPath(p).is_reserved() for p in path.parts):
                    raise ValueError("无效路径 " + f.filename)
                out = stage.joinpath(*path.parts)
                if out.parent not in made:
                    out.parent.mkdir(parents=True, exist_ok=True)
                    made.add(out.parent)
                with z.open(f) as src, out.open("xb") as dst:
                    shutil.copyfileobj(src, dst, 262144)
                if index % 1000 == 0:
                    print(f"  {index:,} / {len(entries):,}", flush=True)
            current = (stage / "db/CURRENT").read_text("ascii").strip()
            if not current.startswith("MANIFEST-") or not current[9:].isdigit() or not (stage / "db" / current).is_file():
                raise ValueError("世界数据库清单缺失。")
            guard()
            dest = target / secrets.token_hex(6)
            if dest.exists():
                raise FileExistsError(dest)
            stage.rename(dest)
    print(f"已导入新副本，用时 {time.perf_counter()-start:.1f} 秒。原存档未改动。")
    print("打开 Minecraft，在世界列表中找「明日世界」。")
    print(dest)
    return dest


if __name__ == "__main__":
    try:
        print("明日世界 · Windows 快速导入（每次新建一个副本）")
        check_closed()
        pack = choose([(p.name, p) for p in PACKS if p.is_file()], "选择版本")[1]
        install(pack, worlds())
    except (Exception, KeyboardInterrupt) as e:
        print("导入未完成。", e)
        raise SystemExit(1)
