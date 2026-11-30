import json, os, pathlib, subprocess, sys, tempfile, urllib.request, urllib.error, zipfile
ROOT = pathlib.Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as td:
    home=pathlib.Path(td); lib=home/'Визуализации'; lib.mkdir()
    payload=bytes(range(256))*4096
    with zipfile.ZipFile(lib/'range.mvpreset','w',compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr('manifest.json',json.dumps(dict(version=1,id='range',name='Range',scene='layers',texts=[],images=[],layers=[],assets=['clip.mp4'])))
        z.writestr('clip.mp4',payload)
    p=subprocess.Popen([sys.executable,str(ROOT/'server.py'),'--no-browser'],env={**os.environ,'SONOMOTION_HOME':td},stdout=subprocess.PIPE,text=True)
    try:
        base=p.stdout.readline().strip().rstrip('/'); assert base.startswith('http://127.0.0.1:')
        def get(path,headers=None): return urllib.request.urlopen(urllib.request.Request(base+path,headers=headers or {}),timeout=10)
        with get('/api/presets') as r: assert any(x['id']=='range' for x in json.load(r)['presets'])
        with get('/asset/range/clip.mp4',{'Range':'bytes=1024-2047'}) as r:
            assert r.status==206 and r.headers['Content-Range']==f'bytes 1024-2047/{len(payload)}' and r.read()==payload[1024:2048]
        with get('/asset/range/clip.mp4',{'Range':'bytes=-33'}) as r: assert r.status==206 and r.read()==payload[-33:]
        with get('/asset/range/clip.mp4') as r: assert r.status==200 and r.read()==payload
        try: get('/asset/range/clip.mp4',{'Range':f'bytes={len(payload)}-'})
        except urllib.error.HTTPError as e: assert e.code==416; e.close()
        else: raise AssertionError('Invalid range accepted')
    finally:
        p.terminate(); p.wait(timeout=10)
print('HTTP streaming, explicit and suffix ranges, invalid range: PASS')
