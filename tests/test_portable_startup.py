"""Exercise the actual packaged application, not the Python source."""
import argparse
import secrets
import io, json, math, os, pathlib, shutil, struct, subprocess, sys, tempfile, urllib.parse, urllib.request, wave, zipfile
# The package inventory is the independent required stock contract.
ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from package_inventory import STOCK as STOCK_RENDERERS
from test_engine_process import engine_process
STOCK = set(STOCK_RENDERERS)

def check_export(post, ffmpeg, output):
    frames = 12
    source = io.BytesIO()
    with wave.open(source, 'wb') as stream:
        stream.setparams((1, 2, 24000, 0, 'NONE', 'not compressed'))
        samples = [round(3500 * math.sin(math.tau * 440 * index / 24000)) for index in range(frames * 400)]
        stream.writeframes(struct.pack(f'<{len(samples)}h', *samples))
    frame = subprocess.run([
        str(ffmpeg), '-v', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=1280x720',
        '-frames:v', '1', '-c:v', 'mjpeg', '-threads', '1', '-f', 'image2pipe', 'pipe:1',
    ], check=True, capture_output=True, timeout=30).stdout
    query = urllib.parse.urlencode({'w': 1280, 'h': 720, 'frames': frames, 'title': 'Пробное видео'})
    job = post('/api/export/start?' + query, source.getvalue())['id']
    assert post(f'/api/export/frames?id={job}&start=0&count={frames}', frame * frames) == {'written': frames}
    filename = post('/api/export/finish?id=' + job)['file']
    assert filename.startswith('Пробное видео_') and pathlib.Path(filename).name == filename
    movie = output / filename
    subprocess.run([
        str(ffmpeg), '-v', 'error', '-i', str(movie), '-map', '0:v:0', '-map', '0:a:0', '-f', 'null', '-',
    ], check=True, capture_output=True, timeout=30)
    assert movie.stat().st_size > 0 and not list(output.glob('.sonomotion-export-*'))
    return movie


def expected_catalog(with_preview3d=False, expect_saved=False):
    # Keep the expectation independent of the installed files and HTTP reply.
    ids = STOCK.copy()
    if with_preview3d:
        previews = {p.stem for p in (ROOT/'experimental').glob('*-3d.mvpreset')}
        assert previews and ids.isdisjoint(previews)
        ids.update(previews)
    if expect_saved:
        ids.add('user-fixture')
    return ids


def check(executable, with_preview3d=False):
    staged = ROOT/'build/protected/runtime/web'
    assert staged.is_dir(), 'Missing protected web copy'
    with tempfile.TemporaryDirectory(prefix='sono-portable-') as temp:
        root=pathlib.Path(temp)
        package=root/'Приложение SONOMOTION'
        shutil.copytree(executable.parent,package)
        program=package/executable.name
        local=root/'Данные пользователя'; local.mkdir()
        cwd=root/'Рабочая папка'; cwd.mkdir()
        home=local/'SONOMOTION'
        chosen=root/'Видео пользователя'; chosen.mkdir()
        env=dict(os.environ); env.pop('SONOMOTION_HOME',None)
        env['LOCALAPPDATA']=str(local)
        opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
        def run(expect_saved):
            env['SONOMOTION_WEB_SESSION']=secrets.token_hex(32).upper()
            with engine_process([str(program),'--desktop-child'], cwd=cwd, env=env,
                                creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0)) as base:
                cookie = 'SonoSession'+str(urllib.parse.urlsplit(base).port)+'='+env['SONOMOTION_WEB_SESSION']
                opener.addheaders = [('Cookie',cookie)]
                def get(path):
                    return opener.open(base.rstrip('/')+path,timeout=20)
                with get('/api/info') as r: info=json.load(r)
                def post(path, data=b''):
                    request = urllib.request.Request(base.rstrip('/') + path, data=data, headers={'X-MVS-Token': info['token']})
                    with opener.open(request, timeout=30) as response:
                        return json.load(response)
                assert info['ffmpeg'] and info['audioDecode'] and not info['ffmpegError']
                # The actual frozen executable must refuse a second writer.
                duplicate_env=dict(env,PYTHONIOENCODING='ascii:backslashreplace')
                duplicate=subprocess.run([str(program),'--no-browser'],cwd=cwd,env=duplicate_env,capture_output=True,text=True,encoding='utf-8',errors='strict',timeout=30)
                assert duplicate.returncode==2 and 'SONOMOTION уже запущен' in duplicate.stderr,duplicate
                with get('/api/info') as r: assert json.load(r)['token']==info['token']
                assert pathlib.Path(info['folder'])==home/'Визуализации'
                expected_output=chosen if expect_saved else home/'Готовые видео'
                assert pathlib.Path(info['output']).samefile(expected_output),(info['output'],str(expected_output))
                shipped=package/'_internal'/'web'
                modules=sorted(p.name for p in (ROOT/'web').glob('*.js'))
                assert {'beam_title.js','violet_tree.js','walk_sixth.js'} <= set(modules)
                assert {p.name for p in shipped.glob('*.js')}==set(modules), 'Incorrect packaged module inventory'
                for name,kind in [('index.html','text/html'),('style.css','text/css')]+[(name,'text/javascript') for name in modules]:
                    expected=(staged/name if name.endswith('.js') else ROOT/'web'/name).read_bytes()
                    assert expected and (shipped/name).read_bytes()==expected, 'Packaged resource mismatch: '+name
                    with get('/'+name) as r:
                        assert r.headers.get_content_type()==kind and r.read()==expected, 'Installed HTTP resource mismatch: '+name
                with get('/sonomotion.png') as r:
                    icon=r.read(); assert r.headers.get_content_type()=='image/png' and icon[:8]==b'\x89PNG\r\n\x1a\n'
                    assert icon == (package/'_internal'/'web'/'sonomotion.png').read_bytes()
                with get('/api/presets') as r:
                    catalog=json.load(r)
                assert not catalog.get('errors'),catalog.get('errors')
                ids={p['id'] for p in catalog['presets']}
                expected=expected_catalog(with_preview3d,expect_saved)
                assert len(ids)==len(catalog['presets']), 'Duplicate preset ID'
                assert ids==expected,dict(missing=sorted(expected-ids),unexpected=sorted(ids-expected))
                if expect_saved:
                    assert info['outputSettings']=={'aspect':'portrait','resolution':'720'}
                else:
                    assert info['outputSettings']=={'aspect':'landscape','resolution':'1080'}
                    assert post('/api/output-settings?aspect=portrait&resolution=720') == {'aspect':'portrait','resolution':'720'}
                    assert pathlib.Path(post('/api/output-folder',json.dumps({'path':str(chosen)}).encode('utf-8'))['output']).samefile(chosen)
                    return check_export(post, package/'_internal'/'ffmpeg.exe', chosen)
        movie=run(False)
        exported=movie.read_bytes()
        user=home/'Визуализации'/'user-fixture.mvpreset'
        with zipfile.ZipFile(user,'w') as archive:
            archive.writestr('manifest.json',json.dumps({'version':1,'id':'user-fixture','name':'User','scene':'layers','layers':[],'texts':[],'images':[],'assets':[]}))
        video=home/'Готовые видео'/'user.mp4';video.write_bytes(b'user fixture')
        before=user.read_bytes()
        run(True)
        assert user.read_bytes()==before and video.read_bytes()==b'user fixture' and movie.read_bytes()==exported
        assert not list(cwd.iterdir()),'Application wrote into launch directory'
        assert list(chosen.iterdir())==[movie] and not list((home/'.export-work').iterdir())
        print(f'Portable Windows: relocated EXE, Cyrillic paths, exact UI resources, {len(STOCK)} stock presets, saved settings and user data PASS')
        print('Portable Windows: actual WAV and frame upload, MP4 with audio, Cyrillic output and restart integrity PASS')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('executable',type=pathlib.Path)
    parser.add_argument('--with-preview3d',action='store_true')
    args=parser.parse_args()
    check(args.executable.resolve(),args.with_preview3d)
