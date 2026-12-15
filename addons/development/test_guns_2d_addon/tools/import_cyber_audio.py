"""Import audio events and first-person particle anchors from the supplied archive."""
import json
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
RP = ROOT / 'test_guns_rp'
SOURCES = {'3516': 'malorian_3516', 'g58_dian_yinglong': 'yinglong', 'grad_overwatch': 'overwatch'}
ASSETS = 'assets/cyber_armorer/'


def sync(archive):
    definitions = RP / 'sounds/sound_definitions.json'
    audio = json.loads(definitions.read_bytes())
    locators = {}
    refs = set()
    for source, item in SOURCES.items():
        model = json.loads(archive.read(ASSETS + 'geo_models/gun/' + source + '_geo.json'))
        bones = model['minecraft:geometry'][0]['bones']
        locators[item] = next(b['pivot'] for b in bones if b['name'] == 'muzzle_flash')
        animations = json.loads(archive.read(ASSETS + 'animations/' + source + '.animation.json'))
        for name, anim in animations['animations'].items():
            if name.endswith('_backup'):
                continue
            refs.update(e['effect'] for e in anim.get('sound_effects', {}).values())
        display = json.loads(archive.read(ASSETS + 'display/guns/' + source + '_display.json'))
        refs.update(v for k, v in display['sounds'].items() if k in ('shoot', 'bolt', 'draw', 'put_away'))
    for ref in sorted(refs):
        path = ref.removeprefix('cyber_armorer:')
        assert all(part.replace('_','').isalnum() for part in path.split('/'))
        # Grad display metadata uses legacy file names for two cues.
        source = {'grad/grad_draw':'grad/draw','grad/grad_put_away':'grad/put_away'}.get(path,path)
        raw = archive.read(ASSETS + 'tacz_sounds/' + source + '.ogg')
        assert raw.startswith(b'OggS')
        sound = 'sounds/cyber/' + path
        file = RP / (sound + '.ogg')
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(raw)
        audio['sound_definitions']['test_gun.cyber_' + path.replace('/', '_')] = {
            'category': 'player', 'sounds': [sound]}
    definitions.write_text(json.dumps(audio, ensure_ascii=False, indent=2) + '\n', encoding='utf8', newline='\n')
    muzzle = ROOT / 'test_guns_bp/scripts/data/muzzles.js'
    text = muzzle.read_text(encoding='utf8')
    rows = [line for line in text.splitlines() if not any("'test_gun:" + key + "'" in line for key in locators)]
    pos = rows.index('export const MUZZLES = {') + 1
    rows[pos:pos] = [f" 'test_gun:{key}': {value}," for key, value in locators.items()]
    muzzle.write_text('\n'.join(rows) + '\n', encoding='utf8', newline='\n')
    print(len(refs), 'sound events and', len(locators), 'model locators')


if __name__ == '__main__':
    with ZipFile(ROOT.parents[1] / 'reference/Cyber Armorer-1.1.5_for114.zip') as archive:
        sync(archive)
