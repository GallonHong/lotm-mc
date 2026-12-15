"""Check active Bedrock pack links and real JavaScript module exports without executing them."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import zipfile


# Link against synthetic native modules only. All relative imports, named exports
# and file-name casing are resolved against the final ZIP, not a development tree.
LINK = r"""
const vm = require('node:vm');
const path = require('node:path').posix;
const fs = require('node:fs');
const packs = JSON.parse(fs.readFileSync(0,'utf8'));
async function verify(pack) {
 const cache = new Map(), native = new Map(), names = new Map();
 for (const source of Object.values(pack.scripts)) {
  for (const match of source.matchAll(/(?:import|export)\s*\{([^{}]*)\}\s*from\s*["'](@minecraft\/[^"']+)["']/g)) {
   if (!names.has(match[2])) names.set(match[2],new Set());
   for (const part of match[1].replace(/\/\*[^]*?\*\/|\/\/[^\n]*/g,'').split(',')) {
    const name=part.trim().split(/\s+as\s+/)[0];
    if (name) names.get(match[2]).add(name);
   }
  }
 }
 function load(file) {
  if (!Object.hasOwn(pack.scripts,file)) throw Error(pack.name+' missing '+file);
  if (!cache.has(file)) cache.set(file,new vm.SourceTextModule(pack.scripts[file],{identifier:file}));
  return cache.get(file);
 }
 const resolve=(specifier,source)=>{
  if (specifier.startsWith('.')) {
   const file=path.normalize(path.join(path.dirname(source.identifier),specifier));
   if (file.startsWith('../')) throw Error('Import outside pack '+file);
   return load(file);
  }
  if (!pack.native.includes(specifier)) throw Error(pack.name+' undeclared module '+specifier+' in '+source.identifier);
  if (!native.has(specifier)) {
   native.set(specifier,new vm.SyntheticModule([...names.get(specifier)||[], 'default'],()=>{},{identifier:specifier}));
  }
  return native.get(specifier);
 };
 for (const entry of pack.entries) {
  const mod = load(entry);
  if (mod.status==='unlinked') await mod.link(resolve);
 }
 // The VM links static imports only. The Life pack also loads the arcade
 // module lazily. Visit each literal relative import without evaluating it.
 // Map iteration includes any transitive dependencies newly discovered here.
 for (const [file,source] of cache) {
  const literal = /\bimport\s*\(\s*(['"])(\.\.?\/[^'"\r\n]+)\1\s*\)/g;
  for (const match of pack.scripts[file].matchAll(literal)) {
   const mod = resolve(match[2],source);
   if (mod.status==='unlinked') await mod.link(resolve);
  }
 }
 if (pack.listModules) {
  for (const file of [...cache.keys()].sort()) console.log(pack.name+'/'+file);
 }
 console.log(pack.name+' '+pack.version+' — '+cache.size+' reachable JS modules');
 return cache.size;
}
(async()=>{
 let count=0;
 for(const p of packs)count+=await verify(p);
 console.log('Linked '+count+' JS modules from '+packs.length+' enabled script packs. Native API behavior requires an in-game check.');
})().catch(error=>{ console.error(error.stack); process.exitCode=1; });
"""


def verify(world: Path, crc: bool, list_modules: bool = False) -> None:
    with zipfile.ZipFile(world) as archive:
        names = archive.namelist()
        if len(set(names)) != len(names):
            raise ValueError("Duplicate archive paths")
        if crc:
            broken = archive.testzip()
            if broken:
                raise ValueError(f"ZIP CRC failure at {broken}")
        active = {}
        for kind in ("behavior", "resource"):
            links = json.loads(archive.read(f"world_{kind}_packs.json"))
            for entry in links:
                uuid = entry["pack_id"]
                if uuid in active:
                    raise ValueError(f"Duplicate pack ID {uuid}")
                active[uuid] = entry["version"]
        packs = []
        linked = set()
        for name in names:
            if not name.endswith("/manifest.json") or name.count("/") != 2:
                continue
            folder = name.rsplit("/", 1)[0]
            raw = archive.read(name).decode("utf-8-sig")
            try:
                manifest = json.loads(raw)
            except json.JSONDecodeError:
                # The bundled inventory sorter ships a JSONC resource manifest.
                # Remove only the attribution block at the start and full-line
                # comments from our in-memory copy. Never rewrite the archive.
                raw = re.sub(r"^\s*/\*.*?\*/", "", raw, count=1, flags=re.DOTALL)
                manifest = json.loads("\n".join(line for line in raw.splitlines()
                                                if not line.lstrip().startswith("//")))
            header = manifest["header"]
            uuid = header["uuid"]
            if uuid not in active:
                continue
            if folder == "behavior_packs/test_guns_bp":
                player = json.loads(archive.read(folder + "/entities/player.json"))
                props = player["minecraft:entity"]["description"]["properties"]
                if len(props) > 32:
                    raise ValueError(f"minecraft:player has {len(props)} actor properties (limit 32). Bedrock rejects the entire table.")
                if not props.get("test_gun:visual_action", {}).get("client_sync"):
                    raise ValueError("Missing synchronized test_gun:visual_action")
                print(f"Player properties {len(props)}/32; visual_action synchronized")
            version = header["version"]
            if isinstance(version, str):
                version = list(map(int, version.split(".")))
            if uuid in linked or active[uuid] not in (version, header["version"]):
                raise ValueError(f"Duplicate or mismatched enabled pack {folder}")
            linked.add(uuid)
            dependencies = manifest.get("dependencies", [])
            for dep in dependencies:
                if "uuid" in dep and active.get(dep["uuid"]) != dep.get("version"):
                    raise ValueError(f"{folder} dependency mismatch {dep}")
            entries = [m["entry"] for m in manifest["modules"] if m.get("entry")]
            if not entries:
                continue
            scripts = {k[len(folder)+1:]: archive.read(k).decode("utf-8-sig")
                       for k in names if k.startswith(folder+"/") and k.endswith(".js")}
            packs.append(dict(name=folder, version=".".join(map(str, version)),
                              entries=entries, scripts=scripts, listModules=list_modules,
                              native=[d["module_name"] for d in dependencies if "module_name" in d]))
        missing = active.keys() - linked
        if missing:
            raise ValueError(f"Missing pack IDs {missing}")
        print(f"{world.name} — {len(names)} entries, {len(active)} linked packs", flush=True)
    subprocess.run(["node", "--no-warnings", "--experimental-vm-modules", "-e", LINK],
                   input=json.dumps(packs, ensure_ascii=False).encode(), check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("world", type=Path, nargs="?", default=Path("明日之后.mcworld"))
    parser.add_argument("--crc", action="store_true", help="Also decompress and verify every ZIP entry")
    parser.add_argument("--list-modules", action="store_true", help="Show linked JS paths, including literal dynamic imports")
    args = parser.parse_args()
    verify(args.world, args.crc, args.list_modules)
