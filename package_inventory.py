"""Inventory the actual portable payload; not a redistribution clearance."""
import hashlib
import json
from pathlib import Path
import sys

MANIFEST = 'PACKAGE-INVENTORY.json'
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
    if len(presets) != 11 or any(not p.is_file() or not p.stat().st_size for p in presets):
        raise ValueError('Expected eleven nonempty bundled presets')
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
