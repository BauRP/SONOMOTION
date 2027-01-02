"""Exercise compiled modules from the staged tree, independent of the checkout."""
import hashlib
import json
import os
import secrets
import urllib.error
import urllib.parse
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
    subprocess.run([sys.executable,str(ROOT/"tests/test_protection_audit.py")],check=True,timeout=90)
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
    for name in ('seal.py','license_service.py','prepare_pair.py'):
        shutil.copyfile(ROOT/'stores'/name,STAGE/'stores'/name)
    # Source-mode tests rebuild stock from scratch. Only the frozen executable
    # reads sealed packs. Keep model donors out of the distributable runtime.
    fixtures=STAGE/'experimental'
    fixtures.mkdir()
    cast=STAGE/'research'/'animation'/'performers'
    try:
        shutil.copytree(ROOT/'research'/'animation'/'performers',cast)
        for donor in ('08-avatar','39-santa-beat','43-neon-dance'):
            shutil.copyfile(ROOT/'experimental'/(donor+'-3d.mvpreset'),fixtures/(donor+'-3d.mvpreset'))
        test_source_runtime()
    finally:
        shutil.rmtree(fixtures)
        shutil.rmtree(cast,ignore_errors=True)


def test_source_runtime():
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
        env.pop('SONOMOTION_WEB_SESSION',None)
        stopped = subprocess.run([str(app),'--desktop-child'],cwd=home,env=env,
                                 capture_output=True,stdin=subprocess.DEVNULL,timeout=30)
        assert stopped.returncode != 0 and b'http://127.0.0.1:' not in stopped.stdout
        env['SONOMOTION_WEB_SESSION']=secrets.token_hex(32).upper()
        with engine_process([str(app),'--desktop-child'],env=env,cwd=home) as url:
            cookie='SonoSession'+str(urllib.parse.urlsplit(url).port)+'='+env['SONOMOTION_WEB_SESSION']
            opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
            opener.addheaders=[('Cookie',cookie)]
            with opener.open(url.rstrip('/')+'/api/presets',timeout=20) as r:
                assert len(json.load(r)['presets'])==115
            import zipfile
            for pid,asset in [('15-christmas','winter.glb'),('39-santa-beat','santa.glb'),
                              ('43-neon-dance','dancer.glb'),('09-cassette','cassette-art.webp')]:
                with zipfile.ZipFile(ROOT/'Визуализации'/(pid+'.mvpreset')) as original:
                    url_asset=url.rstrip('/')+'/asset/'+pid+'/'+asset
                    with opener.open(url_asset,timeout=10) as r:
                        assert r.read()==original.read(asset)
            for name in ('app.js','engine.js','audio-worker.js'):
                with opener.open(url.rstrip('/')+'/'+name,timeout=10) as r:
                    assert r.read()==(STAGE/'web'/name).read_bytes()
            changed=web/'app.js'
            original=changed.read_bytes()
            try:
                changed.write_bytes(original+b' ')
                try:
                    opener.open(url.rstrip('/')+'/app.js',timeout=10)
                except urllib.error.HTTPError as exc:
                    assert exc.code==400
                else:
                    raise AssertionError('Served modified code')
            finally:
                changed.write_bytes(original)
    print('Frozen native engine and 115 presets verified')


if __name__ == '__main__':
    if '--frozen' in sys.argv:
        test_frozen()
    else:
        test_stage()
