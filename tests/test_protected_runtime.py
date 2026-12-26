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
    for name in ('test_store_packs.py','test_content_access.py','test_stock_presets.py'):
        subprocess.run([sys.executable, 'tests/'+name],cwd=STAGE,check=True,timeout=90)
    if sys.platform != 'win32':
        for name in ('test_export_integrity.py','test_streaming.py'):
            subprocess.run([sys.executable, 'tests/'+name],cwd=STAGE,check=True,timeout=120)
        subprocess.run(['node','tests/test_export.mjs'],cwd=STAGE,check=True,timeout=360)


def test_frozen():
    app = ROOT/'dist/SONOMOTION/SONOMOTION.exe'
    sys.path.insert(0,str(ROOT))
    from release_guard import check_release
    check_release(app.parent)
    with tempfile.TemporaryDirectory() as home:
        env = dict(os.environ,SONOMOTION_HOME=home)
        with engine_process([str(app),'--desktop-child'],env=env,cwd=home) as url:
            with urllib.request.urlopen(url.rstrip('/')+'/api/presets',timeout=20) as r:
                assert len(json.load(r)['presets'])==81
            for name in ('app.js','engine.js','audio-worker.js'):
                with urllib.request.urlopen(url.rstrip('/')+'/'+name,timeout=10) as r:
                    assert r.read()==(STAGE/'web'/name).read_bytes()
    print('Frozen native engine and 81 presets verified')


if __name__ == '__main__':
    if '--frozen' in sys.argv:
        test_frozen()
    else:
        test_stage()
