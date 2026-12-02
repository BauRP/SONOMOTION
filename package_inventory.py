"""Inventory the actual portable payload; not a redistribution clearance."""
import hashlib
import json
from pathlib import Path
import sys
import zipfile

MANIFEST = 'PACKAGE-INVENTORY.json'
STOCK = {'01-stage':'stage','02-sunset':'sunset','03-walk':'walk','04-club':'club',
         '05-halo':'halo','06-hud':'hud','07-miami':'miami','08-avatar':'avatar',
         '08b-boombox':'boombox','09-cassette':'cassette','10-glitch':'glitch'}
REQUIRED = ('SONOMOTION.exe', '_internal/ffmpeg.exe', '_internal/web/index.html',
            '_internal/web/app.js', '_internal/web/engine.js', '_internal/web/audio-worker.js',
            '_internal/web/export-pipeline.js', '_internal/web/style.css',
            'FFMPEG-BUILD-INFO.txt', 'THIRD-PARTY-NOTICES/inventory.json', 'README.md')


def inventory(root):
    root = Path(root)
    for name in REQUIRED:
        path = root / name
        if not path.is_file() or path.stat().st_size == 0:
            raise ValueError('Missing or empty portable file: ' + name)
    presets = list((root / '_internal/Визуализации').glob('*.mvpreset'))
    if {p.stem for p in presets} != set(STOCK) or any(not p.is_file() or p.is_symlink() or not p.stat().st_size for p in presets):
        raise ValueError('Expected exact eleven bundled presets')
    for p in presets:
        try:
            with zipfile.ZipFile(p) as archive:
                if archive.namelist().count('manifest.json') != 1:
                    raise ValueError('Expected one manifest')
                if archive.getinfo('manifest.json').file_size > 1024 * 1024:
                    raise ValueError('Oversized manifest')
                manifest = json.loads(archive.read('manifest.json'))
                if not isinstance(manifest, dict) or type(manifest.get('version')) is not int or manifest['version'] != 1 or manifest.get('id') != p.stem or manifest.get('scene') != STOCK[p.stem]:
                    raise ValueError('Wrong stock preset identity')
        except (OSError, zipfile.BadZipFile, ValueError, RuntimeError, NotImplementedError) as exc:
            raise ValueError('Invalid bundled preset: ' + p.name) from exc
    files = []
    for path in sorted(root.rglob('*')):
        name = path.relative_to(root).as_posix()
        if path.is_symlink():
            raise ValueError('Unexpected symlink: ' + name)
        if not path.is_file() or name == MANIFEST:
            continue
        digest = hashlib.sha256()
        size = 0
        with path.open('rb') as stream:
            for block in iter(lambda: stream.read(1024 * 1024), b''):
                digest.update(block)
                size += len(block)
        files.append({'path': name, 'bytes': size, 'sha256': digest.hexdigest()})
    return {'schema': 1, 'scope': 'Portable payload integrity only; redistribution clearance is separate.', 'files': files}


def write_inventory(root):
    root = Path(root)
    result = inventory(root)
    (root / MANIFEST).write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return result


def verify_inventory(root):
    root = Path(root)
    expected = json.loads((root / MANIFEST).read_text(encoding='utf-8'))
    if expected != inventory(root):
        raise ValueError('Portable payload does not match its inventory')


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] not in ('write', 'verify'):
        raise SystemExit('Usage: package_inventory.py write|verify ROOT')
    (write_inventory if sys.argv[1] == 'write' else verify_inventory)(sys.argv[2])
    print('Portable package inventory: ' + sys.argv[1] + ' PASS')
