from pathlib import Path
import sys
import tempfile
import json
import zipfile
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from package_inventory import REQUIRED, MANIFEST, STOCK, write_inventory, verify_inventory


def reject(root):
    try:
        verify_inventory(root)
    except ValueError:
        return
    raise AssertionError('Unexpectedly accepted damaged package')


with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    for name in REQUIRED:
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(b'fixture')
    presets = root / '_internal/Визуализации'
    presets.mkdir()
    def stock(preset, scene=None):
        with zipfile.ZipFile(presets / (preset + '.mvpreset'), 'w') as z:
            z.writestr('manifest.json', json.dumps({'version':1,'id':preset,'scene':scene or STOCK[preset]}))
    for preset in STOCK:
        stock(preset)
    original = write_inventory(root)
    verify_inventory(root)
    assert write_inventory(root) == original
    assert all(f['path'] != MANIFEST for f in original['files'])
    binary = root / '_internal/ffmpeg.exe'
    binary.write_bytes(b'changed')
    reject(root)
    binary.write_bytes(b'fixture')
    verify_inventory(root)
    first = presets / '01-stage.mvpreset'
    original_preset = first.read_bytes()
    first.unlink()
    reject(root)
    first.write_bytes(original_preset)
    first.rename(presets / 'wrong.mvpreset')
    reject(root)
    (presets / 'wrong.mvpreset').rename(first)
    stock('01-stage','halo')
    reject(root)
    try:
        write_inventory(root)
    except ValueError:
        pass
    else:
        raise AssertionError('Accepted wrong stock identity before inventory creation')
    first.write_bytes(b'not a zip')
    reject(root)
    first.write_bytes(original_preset)
    verify_inventory(root)
    extra = root / 'extra.dll'
    extra.write_bytes(b'extra')
    reject(root)
    extra.unlink()
    (root / 'README.md').write_bytes(b'')
    reject(root)
    (root / 'README.md').write_bytes(b'fixture')
    verify_inventory(root)
print('Portable payload inventory, tampering, missing and extra files: PASS')
