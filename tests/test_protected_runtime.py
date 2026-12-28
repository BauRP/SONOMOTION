"""Exercise compiled modules from the staged tree, independent of the checkout."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import urllib.request

from test_engine_process import engine_process

ROOT = Path(__file__).resolve().parents[1]
STAGE = ROOT/'build/protected/runtime'


def test_stage():
    subprocess.run([sys.executable,str(ROOT/'tests/test_artwork_release.py')],check=True,timeout=90)
    before = {f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in (ROOT/'web').glob('*.js')}
    assert before.keys()=={f.name for f in (STAGE/'web').glob('*.js')}
    for name in before:
        source = STAGE/'web'/name
        mapping = STAGE.parent/'private/maps'/(name+'.map')
        assert not (STAGE/'web'/(name+'.map')).exists()
        assert name in json.loads(mapping.read_text(encoding='utf-8'))['sources']
        if name in ('app.js','audio-worker.js','engine.js'):
            assert hashlib.sha256(source.read_bytes()).hexdigest()!=before[name]
    shutil.copytree(ROOT/'tests',STAGE/'tests',ignore=shutil.ignore_patterns('__pycache__'))
    (STAGE/'stores').mkdir()
    shutil.copyfile(ROOT/'stores/prepare.py',STAGE/'stores/prepare.py')
    for name in ('seal.py','license_service.py'):
        shutil.copyfile(ROOT/'stores'/name,STAGE/'stores'/name)
    for name in ('test_store_packs.py','test_content_access.py','test_stock_presets.py','test_desktop_session.py'):
        subprocess.run([sys.executable, 'tests/'+name],cwd=STAGE,check=True,timeout=90)
    if sys.platform != 'win32':
        for name in ('test_export_integrity.py','test_streaming.py'):
            subprocess.run([sys.executable, 'tests/'+name],cwd=STAGE,check=True,timeout=120)
        subprocess.run(['node','tests/test_export.mjs'],cwd=STAGE,check=True,timeout=360)


def test_frozen():
    app = ROOT/'dist/SONOMOTION/SONOMOTION.exe'
    web = app.parent/'_internal/web'
    assert not any(x.suffix.lower() in ('.jpg','.jpeg','.webp','.png') and x.name!='sonomotion.png'
                   for x in web.rglob('*'))
    for item in (STAGE.parent/'private/stock').glob('*.mvpreset'):
        assert item.read_bytes()==(app.parent/'_internal/Визуализации'/item.name).read_bytes()
    sys.path.insert(0,str(ROOT))
    from release_guard import check_release
    check_release(app.parent)
    with tempfile.TemporaryDirectory() as home:
        env = dict(os.environ,SONOMOTION_HOME=home)
        with engine_process([str(app),'--desktop-child'],env=env,cwd=home) as url:
            with urllib.request.urlopen(url.rstrip('/')+'/api/presets',timeout=20) as r:
                assert len(json.load(r)['presets'])==79
            import zipfile
            for item in (ROOT/'Визуализации').glob('*.mvpreset'):
                with zipfile.ZipFile(item) as original:
                    assets=json.loads(original.read('manifest.json')).get('assets',[])
                    if not assets: continue
                    url_asset=url.rstrip('/')+'/asset/'+item.stem+'/'+assets[0]
                    with urllib.request.urlopen(url_asset,timeout=10) as r:
                        assert r.read()==original.read(assets[0])
                    break
            else: raise AssertionError('Missing artwork')
            for name in ('app.js','engine.js','audio-worker.js'):
                with urllib.request.urlopen(url.rstrip('/')+'/'+name,timeout=10) as r:
                    assert r.read()==(STAGE/'web'/name).read_bytes()
    print('Frozen native engine and 79 presets verified')


if __name__ == '__main__':
    if '--frozen' in sys.argv:
        test_frozen()
    else:
        test_stage()
