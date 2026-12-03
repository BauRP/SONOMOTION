"""Exercise the actual packaged application, not the Python source."""
import json, os, pathlib, queue, shutil, subprocess, sys, tempfile, threading, urllib.request, zipfile
STOCK={'01-stage','02-sunset','03-walk','04-club','05-halo','06-hud','07-miami','08-avatar','08b-boombox','09-cassette','10-glitch'}

def check(executable):
    with tempfile.TemporaryDirectory(prefix='sono-portable-') as temp:
        root=pathlib.Path(temp)
        package=root/'Приложение SONOMOTION'
        shutil.copytree(executable.parent,package)
        program=package/executable.name
        local=root/'Данные пользователя'; local.mkdir()
        cwd=root/'Рабочая папка'; cwd.mkdir()
        home=local/'SONOMOTION'
        env=dict(os.environ); env.pop('SONOMOTION_HOME',None)
        env['LOCALAPPDATA']=str(local)
        opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
        def run(expect_saved):
            child=subprocess.Popen([str(program),'--no-browser'],cwd=cwd,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf-8',errors='replace')
            messages=queue.Queue()
            def read():
                for line in child.stdout: messages.put(line.strip())
                messages.put(None)
            threading.Thread(target=read,daemon=True).start()
            try:
                base=messages.get(timeout=45)
                assert base and base.startswith('http://127.0.0.1:'),base
                def get(path):
                    return opener.open(base.rstrip('/')+path,timeout=20)
                with get('/api/info') as r: info=json.load(r)
                assert info['ffmpeg'] and info['audioDecode'] and not info['ffmpegError']
                # The actual frozen executable must refuse a second writer.
                duplicate_env=dict(env,PYTHONIOENCODING='ascii:backslashreplace')
                duplicate=subprocess.run([str(program),'--no-browser'],cwd=cwd,env=duplicate_env,capture_output=True,text=True,encoding='utf-8',errors='strict',timeout=30)
                assert duplicate.returncode==2 and 'SONOMOTION уже запущен' in duplicate.stderr,duplicate
                with get('/api/info') as r: assert json.load(r)['token']==info['token']
                assert pathlib.Path(info['folder'])==home/'Визуализации'
                assert pathlib.Path(info['output'])==home/'Готовые видео'
                for name,kind in [('index.html','text/html'),('style.css','text/css'),('app.js','text/javascript'),('engine.js','text/javascript'),('audio-worker.js','text/javascript'),('audio-mix.js','text/javascript'),('export-pipeline.js','text/javascript')]:
                    with get('/'+name) as r: assert r.headers.get_content_type()==kind and r.read()
                with get('/api/presets') as r: ids={p['id'] for p in json.load(r)['presets']}
                assert ids==STOCK|({'user-fixture'} if expect_saved else set()),ids
                if expect_saved:
                    assert info['outputSettings']=={'aspect':'portrait','resolution':'720'}
                else:
                    assert info['outputSettings']=={'aspect':'landscape','resolution':'1080'}
                    request=urllib.request.Request(base.rstrip('/')+'/api/output-settings?aspect=portrait&resolution=720',data=b'',headers={'X-MVS-Token':info['token']})
                    with opener.open(request,timeout=15) as r: assert json.load(r)=={'aspect':'portrait','resolution':'720'}
            finally:
                if child.poll() is None:
                    child.terminate()
                    try: child.wait(timeout=10)
                    except subprocess.TimeoutExpired: child.kill(); child.wait(timeout=10)
                child.stdout.close()
        run(False)
        user=home/'Визуализации'/'user-fixture.mvpreset'
        with zipfile.ZipFile(user,'w') as archive:
            archive.writestr('manifest.json',json.dumps({'version':1,'id':'user-fixture','name':'User','scene':'layers','layers':[],'texts':[],'images':[],'assets':[]}))
        video=home/'Готовые видео'/'user.mp4';video.write_bytes(b'user fixture')
        before=user.read_bytes()
        run(True)
        assert user.read_bytes()==before and video.read_bytes()==b'user fixture'
        assert not list(cwd.iterdir()),'Application wrote into launch directory'
        print('Portable Windows: relocated EXE, Cyrillic paths, all UI resources, 11 stock presets, saved settings and user data PASS')

if __name__=='__main__':
    check(pathlib.Path(sys.argv[1]).resolve())
