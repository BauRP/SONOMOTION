"""Fail release packaging on unprotected inputs, including distribution-only builds."""
from pathlib import Path
import json
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from release_guard import check_release
from package_inventory import STOCK
from release_checks.stage_runtime import NATIVE


def check_artwork(path):
    with zipfile.ZipFile(path) as z:
        if z.comment != b'SONOART1':
            raise ValueError('Missing stock protection: '+path.name)
        m = json.loads(z.read('manifest.json'))
        names = ['manifest.json',*m.get('assets',[])]
        if (m['id'] != path.stem or m['scene'] != STOCK[path.stem] or
                sorted(names)!=sorted(z.namelist()) or len(set(names))!=len(names)):
            raise ValueError('Unexpected stock content: '+path.name)
        for name in names[1:]:
            with z.open(name) as stream:
                if stream.read(8)!=b'SONOART1' or z.getinfo(name).file_size<=36:
                    raise ValueError('Unprotected image: '+path.name)


def audit(root):
    check_release(root)
    internal = root/'_internal'
    web = internal/'web'
    scripts = {p.name for p in (ROOT/'web').glob('*.js')}
    allowed = scripts | {'sonomotion.png','index.html','style.css','fonts.json'}
    if {p.name for p in web.iterdir() if p.is_file()} != allowed:
        raise ValueError('Unexpected or missing web payload')
    for item in web.iterdir():
        if item.is_dir() and (item.name!='fonts' or any(
                not p.is_file() or p.suffix.lower() not in {'.ttf','.txt'} for p in item.iterdir())):
            raise ValueError('Unexpected web directory or asset')
    for name in scripts:
        data = (web/name).read_bytes()
        if not data or b'sourceMappingURL=' in data or b'sourcesContent":[' in data:
            raise ValueError('Exposed source map: '+name)
        if name in ('app.js','engine.js','audio-worker.js') and data==(ROOT/'web'/name).read_bytes():
            raise ValueError('Unprocessed script: '+name)
    for module in NATIVE.values():
        matches=[p for p in internal.glob(module+'.*.pyd') if p.is_file() and p.stat().st_size]
        if len(matches)!=1:
            raise ValueError('Expected one native module: '+module)
    stock = internal/'Визуализации'
    if {p.name for p in stock.iterdir()} != {name+'.mvpreset' for name in STOCK}:
        raise ValueError('Unexpected stock file set')
    for path in stock.iterdir():
        check_artwork(path)
    print(f'Protection audit PASS: {len(scripts)} scripts, {len(NATIVE)} native modules, {len(STOCK)} stock packs')


if __name__ == '__main__':
    audit(Path(sys.argv[1]))
