from pathlib import Path
import sys
import tempfile
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from package_inventory import REQUIRED, MANIFEST, write_inventory, verify_inventory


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
    for i in range(11):
        (presets / f'{i}.mvpreset').write_bytes(b'preset')
    original = write_inventory(root)
    verify_inventory(root)
    assert write_inventory(root) == original
    assert all(f['path'] != MANIFEST for f in original['files'])
    binary = root / '_internal/ffmpeg.exe'
    binary.write_bytes(b'changed')
    reject(root)
    binary.write_bytes(b'fixture')
    verify_inventory(root)
    (presets / '0.mvpreset').unlink()
    reject(root)
    (presets / '0.mvpreset').write_bytes(b'preset')
    extra = root / 'extra.dll'
    extra.write_bytes(b'extra')
    reject(root)
    extra.unlink()
    (root / 'README.md').write_bytes(b'')
    reject(root)
    (root / 'README.md').write_bytes(b'fixture')
    verify_inventory(root)
print('Portable payload inventory, tampering, missing and extra files: PASS')
